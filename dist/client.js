/**
 * OFAC Sanctions List Search SDK
 * https://sanctionssearch.ofac.treas.gov/
 *
 * Unofficial client built from the HTTP traffic of the public ASP.NET WebForms
 * search tool. Uses Node 18+ native fetch and cheerio for HTML parsing.
 * No credentials are required: a fresh session is obtained automatically.
 */
import * as cheerio from "cheerio";
import { OFACHTTPError, OFACValidationError } from "./errors.js";
import { OFACSlsClient } from "./sls-client.js";
// ─── Internal helpers ─────────────────────────────────────────────────────────
class CookieJar {
    cookies = new Map();
    addFromSetCookie(headers) {
        for (const hdr of headers) {
            // Set-Cookie: name=value; Path=/; HttpOnly; ...
            const part = hdr.split(";")[0];
            const eqIdx = part.indexOf("=");
            if (eqIdx === -1)
                continue;
            const name = part.slice(0, eqIdx).trim();
            const value = part.slice(eqIdx + 1).trim();
            this.cookies.set(name, value);
        }
    }
    getCookieHeader() {
        return [...this.cookies.entries()]
            .map(([k, v]) => `${k}=${v}`)
            .join("; ");
    }
    clear() {
        this.cookies.clear();
    }
}
const BASE_URL = "https://sanctionssearch.ofac.treas.gov";
const SESSION_TTL_MS = 8 * 60 * 1000; // 8 minutes (ASP.NET session default is ~20 min)
const DEFAULT_UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";
function extractOptions($, selectId) {
    const opts = [];
    $(`#${selectId} option`).each((_, el) => {
        const v = $(el).attr("value") ?? "";
        if (v)
            opts.push(v);
    });
    return opts;
}
function normalizeOption(value, validValues, paramName) {
    const lower = value.toLowerCase();
    const match = validValues.find((v) => v.toLowerCase() === lower);
    if (match === undefined) {
        throw new OFACValidationError(`Invalid ${paramName}: "${value}". Valid options are: ${validValues.join(", ")}`);
    }
    return match;
}
/**
 * Resolve search minScore: omitted/null → 100; otherwise a finite number in [0, 100].
 * Rejects NaN, ±Infinity, and non-number values before any search POST.
 */
function resolveMinScore(value) {
    const score = value ?? 100;
    if (typeof score !== "number" ||
        !Number.isFinite(score) ||
        score < 0 ||
        score > 100) {
        throw new OFACValidationError("minScore must be between 0 and 100.");
    }
    return score;
}
/** Extract all label→value pairs from a details panel table. */
function extractPanelFields($, panelSelector) {
    const fields = {};
    $(`${panelSelector} .fieldHeader`).each((_, el) => {
        const labelEl = $(el);
        const labelId = labelEl.attr("id") ?? "";
        if (!labelId)
            return;
        // Label id: ctl00_MainContent_X  → value span id: ctl00_MainContent_lblX
        const basename = labelId.replace(/^ctl00_MainContent_/, "");
        const valueId = `#ctl00_MainContent_lbl${basename}`;
        const valueEl = $(valueId);
        if (valueEl.length === 0)
            return;
        const labelText = labelEl.text().trim().replace(/:$/, "");
        const valueText = valueEl.text().trim();
        if (labelText)
            fields[labelText] = valueText;
    });
    return fields;
}
function parseIdentifications($) {
    const rows = [];
    const table = $("#ctl00_MainContent_gvIdentification");
    table.find("tr").slice(1).each((_, row) => {
        const cells = $(row).find("td");
        if (cells.length < 5)
            return;
        rows.push({
            type: cells.eq(0).text().trim(),
            id: cells.eq(1).text().trim(),
            country: cells.eq(2).text().replace(/\u00a0/g, "").trim(),
            issueDate: cells.eq(3).text().replace(/\u00a0/g, "").trim(),
            expireDate: cells.eq(4).text().replace(/\u00a0/g, "").trim(),
        });
    });
    return rows;
}
function parseAliases($) {
    const rows = [];
    const table = $("#ctl00_MainContent_gvAliases");
    table.find("tr").slice(1).each((_, row) => {
        const cells = $(row).find("td");
        if (cells.length < 3)
            return;
        rows.push({
            type: cells.eq(0).text().trim(),
            category: cells.eq(1).text().trim(),
            name: cells.eq(2).text().trim(),
        });
    });
    return rows;
}
function parseAddresses($) {
    const rows = [];
    const container = $("#ctl00_MainContent_pnlAddress");
    container.find("table tr").slice(1).each((_, row) => {
        const cells = $(row).find("td");
        if (cells.length < 5)
            return;
        const addr = {
            address: cells.eq(0).text().trim(),
            city: cells.eq(1).text().trim(),
            stateProvince: cells.eq(2).text().trim(),
            postalCode: cells.eq(3).text().trim(),
            country: cells.eq(4).text().trim(),
        };
        // Skip entirely empty rows
        if (addr.address ||
            addr.city ||
            addr.stateProvince ||
            addr.postalCode ||
            addr.country) {
            rows.push(addr);
        }
    });
    return rows;
}
// ─── Main client ──────────────────────────────────────────────────────────────
/**
 * SDK client for the OFAC Sanctions List Search tool.
 *
 * @example
 * ```ts
 * import { OFACSanctionsClient } from "ofac-sanctions-sdk";
 *
 * const client = new OFACSanctionsClient();
 * const results = await client.search({ name: "Maduro", minScore: 80 });
 * console.log(results.count, results.matches[0]);
 * ```
 */
export class OFACSanctionsClient {
    cookieJar = new CookieJar();
    session = null;
    /** In-flight homepage fetch; concurrent callers share one cookie+viewstate pair. */
    sessionPromise = null;
    userAgent;
    slsClient = null;
    constructor(options = {}) {
        this.userAgent = options.userAgent ?? process.env.OFAC_USER_AGENT ?? DEFAULT_UA;
    }
    /**
     * Client for the official OFAC Sanctions List Service (SLS) REST API
     * (entities, delta files, publication history, file downloads).
     * Created lazily on first access and reuses this client's User-Agent.
     */
    get sls() {
        this.slsClient ??= new OFACSlsClient({ userAgent: this.userAgent });
        return this.slsClient;
    }
    // ── Session management ──────────────────────────────────────────────────────
    isSessionValid() {
        return (this.session !== null &&
            Date.now() - this.session.fetchedAt < SESSION_TTL_MS);
    }
    async ensureSession() {
        if (this.isSessionValid())
            return this.session;
        if (!this.sessionPromise) {
            this.sessionPromise = this.fetchHomepage()
                .then(() => this.session)
                .finally(() => {
                this.sessionPromise = null;
            });
        }
        return this.sessionPromise;
    }
    async fetchHomepage() {
        this.cookieJar.clear();
        const resp = await fetch(`${BASE_URL}/`, {
            headers: {
                "User-Agent": this.userAgent,
                Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
                "Accept-Language": "en-US,en;q=0.9",
            },
            redirect: "follow",
        });
        if (!resp.ok) {
            throw new OFACHTTPError(resp.status, `Homepage GET failed: HTTP ${resp.status}`);
        }
        // Collect cookies (Node fetch Headers exposes getSetCookie())
        const setCookies = [];
        const rawHeaders = resp.headers;
        if (typeof rawHeaders.getSetCookie === "function") {
            setCookies.push(...rawHeaders.getSetCookie());
        }
        else {
            const single = rawHeaders.get("set-cookie");
            if (single)
                setCookies.push(single);
        }
        this.cookieJar.addFromSetCookie(setCookies);
        const html = await resp.text();
        const $ = cheerio.load(html);
        // Hidden fields
        const viewState = $("#__VIEWSTATE").attr("value") ?? "";
        const viewStateGenerator = $("#__VIEWSTATEGENERATOR").attr("value") ?? "";
        // The AjaxControlToolkit ToolkitScriptManager hidden field value is set by
        // the browser from a TSM JS request.  We recover it from the script src URL
        // that embeds _TSM_CombinedScripts_= in the href.
        let hiddenField = "";
        $('script[src*="_TSM_CombinedScripts_"]').each((_, el) => {
            const src = $(el).attr("src") ?? "";
            try {
                // src is relative: /default.aspx?_TSM_HiddenField_=...&_TSM_CombinedScripts_=...
                const url = new URL(src, BASE_URL);
                const combined = url.searchParams.get("_TSM_CombinedScripts_");
                if (combined)
                    hiddenField = combined;
            }
            catch {
                /* ignore malformed src */
            }
        });
        // Form option lists
        const programs = extractOptions($, "ctl00_MainContent_lstPrograms");
        const types = extractOptions($, "ctl00_MainContent_ddlType");
        const countries = extractOptions($, "ctl00_MainContent_ddlCountry");
        const lists = extractOptions($, "ctl00_MainContent_ddlList");
        // List update dates
        const sdnRaw = $("#ctl00_lblSDNPubDate").text().trim();
        const fseRaw = $("#ctl00_lblFSEPubDate").text().trim();
        const sdnListDate = sdnRaw.replace(/^SDN List last updated on:\s*/i, "");
        const nonSdnListDate = fseRaw.replace(/^Non-SDN List last updated on:\s*/i, "");
        this.session = {
            viewState,
            viewStateGenerator,
            hiddenField,
            programs,
            types,
            countries,
            lists,
            listUpdates: { sdnListDate, nonSdnListDate },
            fetchedAt: Date.now(),
        };
    }
    // ── Public API ──────────────────────────────────────────────────────────────
    /**
     * Search the sanctions list.
     *
     * @throws {OFACValidationError} if any parameter value is not in the site's
     *   allowed set.
     * @throws {OFACHTTPError} on unexpected HTTP errors.
     */
    async search(params = {}) {
        return this.doSearch(params, false);
    }
    async doSearch(params, retried) {
        // Validate minScore at the boundary before any network I/O / POST.
        const minScore = resolveMinScore(params.minScore);
        const sess = await this.ensureSession();
        // Normalise and validate option fields
        const typVal = params.type
            ? normalizeOption(params.type, sess.types, "type")
            : "";
        const countryVal = params.country
            ? normalizeOption(params.country, sess.countries, "country")
            : "";
        const listVal = params.list
            ? normalizeOption(params.list, sess.lists, "list")
            : "";
        const rawPrograms = params.programs
            ? Array.isArray(params.programs)
                ? params.programs
                : [params.programs]
            : [];
        const programVals = rawPrograms.map((p) => normalizeOption(p, sess.programs, "program"));
        // Build form body
        const body = new URLSearchParams();
        body.set("ctl00_ctl03_HiddenField", sess.hiddenField);
        body.set("__EVENTTARGET", "");
        body.set("__EVENTARGUMENT", "");
        body.set("__VIEWSTATE", sess.viewState);
        body.set("__VIEWSTATEGENERATOR", sess.viewStateGenerator);
        body.set("ctl00$MainContent$ddlType", typVal);
        body.set("ctl00$MainContent$txtAddress", params.address ?? "");
        body.set("ctl00$MainContent$txtLastName", params.name ?? "");
        body.set("ctl00$MainContent$txtCity", params.city ?? "");
        body.set("ctl00$MainContent$txtID", params.idNumber ?? "");
        body.set("ctl00$MainContent$txtState", params.state ?? "");
        body.set("ctl00$MainContent$ddlCountry", countryVal);
        body.set("ctl00$MainContent$ddlList", listVal);
        if (programVals.length > 0) {
            for (const p of programVals) {
                body.append("ctl00$MainContent$lstPrograms", p);
            }
        }
        else {
            body.set("ctl00$MainContent$lstPrograms", "");
        }
        body.set("ctl00$MainContent$Slider1", String(minScore));
        body.set("ctl00$MainContent$Slider1_Boundcontrol", String(minScore));
        body.set("ctl00$MainContent$btnSearch", "Search");
        const resp = await fetch(`${BASE_URL}/`, {
            method: "POST",
            headers: {
                "User-Agent": this.userAgent,
                "Content-Type": "application/x-www-form-urlencoded",
                Cookie: this.cookieJar.getCookieHeader(),
                Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
                "Accept-Language": "en-US,en;q=0.9",
                Referer: `${BASE_URL}/`,
                Origin: BASE_URL,
            },
            body: body.toString(),
            redirect: "manual", // Handle redirects ourselves
        });
        // A redirect to error.aspx means the session is bad; retry once
        if (resp.status === 302 || resp.status === 301) {
            const loc = resp.headers.get("location") ?? "";
            if (loc.includes("error.aspx")) {
                // Session expired – refresh and retry
                this.session = null;
                if (!retried)
                    return this.doSearch(params, true);
            }
            throw new OFACHTTPError(resp.status, `Unexpected redirect to: ${loc}`);
        }
        if (!resp.ok) {
            throw new OFACHTTPError(resp.status, `Search POST failed: HTTP ${resp.status}`);
        }
        const html = await resp.text();
        return this.parseSearchResults(html);
    }
    parseSearchResults(html) {
        const $ = cheerio.load(html);
        // Count: "Lookup Results: 443 Found"
        const resultsText = $("#ctl00_MainContent_lblResults").text().trim();
        const countMatch = resultsText.match(/(\d[\d,]*)\s+Found/i);
        const count = countMatch
            ? parseInt(countMatch[1].replace(/,/g, ""), 10)
            : 0;
        const matches = [];
        $("#gvSearchResults tr").each((_, row) => {
            const cells = $(row).find("td");
            if (cells.length < 6)
                return; // skip header / empty rows
            const nameCell = cells.eq(0);
            const link = nameCell.find("a");
            const name = link.text().trim() || nameCell.text().trim();
            const href = link.attr("href") ?? "";
            const idMatch = href.match(/id=(\d+)/i);
            const id = idMatch ? parseInt(idMatch[1], 10) : 0;
            const detailUrl = id ? `${BASE_URL}/Details.aspx?id=${id}` : "";
            const address = cells
                .eq(1)
                .text()
                .replace(/\u00a0/g, "")
                .trim();
            const type = cells.eq(2).text().trim();
            const programsRaw = cells.eq(3).text().trim();
            const programs = programsRaw
                ? programsRaw.split(";").map((s) => s.trim()).filter(Boolean)
                : [];
            const list = cells.eq(4).text().trim();
            const scoreRaw = cells.eq(5).text().trim();
            const parsedScore = scoreRaw ? Number.parseInt(scoreRaw, 10) : Number.NaN;
            const score = Number.isNaN(parsedScore) ? null : parsedScore;
            matches.push({ name, address, type, programs, list, score, id, detailUrl });
        });
        return { count, matches };
    }
    /**
     * Fetch and parse a Details.aspx page for a given OFAC record ID.
     *
     * @throws {OFACHTTPError} on unexpected HTTP errors.
     */
    async getDetails(id) {
        const numericId = typeof id === "string" ? parseInt(id, 10) : id;
        const url = `${BASE_URL}/Details.aspx?id=${numericId}`;
        // Ensure we have a cookie for the session (Details pages may require it)
        await this.ensureSession();
        const resp = await fetch(url, {
            headers: {
                "User-Agent": this.userAgent,
                Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
                "Accept-Language": "en-US,en;q=0.9",
                Cookie: this.cookieJar.getCookieHeader(),
                Referer: `${BASE_URL}/`,
            },
            redirect: "follow",
        });
        if (!resp.ok) {
            throw new OFACHTTPError(resp.status, `Details fetch failed for id=${numericId}: HTTP ${resp.status}`);
        }
        const html = await resp.text();
        return this.parseDetails(numericId, html);
    }
    parseDetails(id, html) {
        const $ = cheerio.load(html);
        // Determine layout from which panel exists
        const hasInd = $("#ctl00_MainContent_pnlDetailsInd").length > 0;
        const hasOther = $("#ctl00_MainContent_pnlDetailsOther").length > 0;
        const hasVes = $("#ctl00_MainContent_pnlDetailsVes").length > 0;
        let panelSelector;
        if (hasVes) {
            panelSelector = "#ctl00_MainContent_pnlDetailsVes";
        }
        else if (hasInd) {
            panelSelector = "#ctl00_MainContent_pnlDetailsInd";
        }
        else if (hasOther) {
            panelSelector = "#ctl00_MainContent_pnlDetailsOther";
        }
        else {
            panelSelector = "";
        }
        // Extract all label→value pairs generically
        const fields = panelSelector
            ? extractPanelFields($, panelSelector)
            : {};
        // Also pick up the well-known span IDs directly (more reliable)
        const getSpan = (spanId) => $(`#ctl00_MainContent_${spanId}`).text().trim();
        const type = getSpan("lblType") || fields["Type"] || "";
        const list = getSpan("lblSourceList") || fields["List"] || "";
        const programRaw = getSpan("lblProgram") || fields["Program"] || "";
        const programs = programRaw
            ? programRaw.split(";").map((s) => s.trim()).filter(Boolean)
            : [];
        const remarks = getSpan("lblRemarks") || fields["Remarks"] || undefined;
        // Determine final layout
        let layout;
        if (hasVes || type.toLowerCase() === "vessel") {
            layout = "Vessel";
        }
        else if (hasInd ||
            type.toLowerCase() === "individual") {
            layout = "Individual";
        }
        else if (type.toLowerCase() === "aircraft") {
            layout = "Aircraft";
        }
        else if (type.toLowerCase() === "entity" ||
            hasOther) {
            layout = "Entity";
        }
        else {
            layout = "Unknown";
        }
        // Known field names to omit from additionalFields
        const knownFields = new Set([
            "Type",
            "List",
            "Last Name",
            "First Name",
            "Title",
            "Date of Birth",
            "Place of Birth",
            "Nationality",
            "Citizenship",
            "Program",
            "Remarks",
            // Vessel (the site prefixes vessel-specific fields with "Vessel ")
            "Vessel Name",
            "Call Sign",
            "Flag",
            "Vessel Flag",
            "Tonnage",
            "Vessel Type",
            "Gross Registered Tonnage",
            "Owner",
            "Vessel Owner",
            // Entity / Aircraft
            "Name",
            "Entity Name",
            "Aircraft Name",
        ]);
        const additionalFields = {};
        for (const [k, v] of Object.entries(fields)) {
            if (!knownFields.has(k))
                additionalFields[k] = v;
        }
        const details = {
            id,
            layout,
            type,
            list,
            programs,
            remarks: remarks || undefined,
            identifications: parseIdentifications($),
            aliases: parseAliases($),
            addresses: parseAddresses($),
            additionalFields,
        };
        if (layout === "Individual") {
            details.lastName = getSpan("lblLastName") || fields["Last Name"] || undefined;
            details.firstName = getSpan("lblFirstName") || fields["First Name"] || undefined;
            details.title = getSpan("lblTitle") || fields["Title"] || undefined;
            details.dateOfBirth = getSpan("lblDOB") || fields["Date of Birth"] || undefined;
            details.placeOfBirth = getSpan("lblPOB") || fields["Place of Birth"] || undefined;
            details.nationality = getSpan("lblNationality") || fields["Nationality"] || undefined;
            details.citizenship = getSpan("lblCitizenship") || fields["Citizenship"] || undefined;
        }
        else if (layout === "Vessel") {
            details.vesselName =
                getSpan("lblVesselName") ||
                    fields["Vessel Name"] ||
                    undefined;
            details.callSign =
                getSpan("lblCallSign") ||
                    fields["Call Sign"] ||
                    undefined;
            // The site uses "Vessel Flag" as the label for flag
            details.flag =
                getSpan("lblFlag") ||
                    getSpan("lblVesselFlag") ||
                    fields["Vessel Flag"] ||
                    fields["Flag"] ||
                    undefined;
            details.tonnage =
                getSpan("lblTonnage") ||
                    fields["Tonnage"] ||
                    undefined;
            details.vesselType =
                getSpan("lblVesselType") ||
                    fields["Vessel Type"] ||
                    undefined;
            details.grossRegisteredTonnage =
                getSpan("lblGrossRegisteredTonnage") ||
                    fields["Gross Registered Tonnage"] ||
                    undefined;
            // The site uses "Vessel Owner" as the label for owner
            details.owner =
                getSpan("lblOwner") ||
                    getSpan("lblVesselOwner") ||
                    fields["Vessel Owner"] ||
                    fields["Owner"] ||
                    undefined;
        }
        else if (layout === "Aircraft") {
            // Aircraft uses pnlDetailsOther; the name field is "Aircraft Name"
            details.entityName =
                getSpan("lblAircraftName") ||
                    getSpan("lblName") ||
                    fields["Aircraft Name"] ||
                    fields["Name"] ||
                    undefined;
        }
        else {
            // Entity uses pnlDetailsOther; the name field is "Entity Name"
            details.entityName =
                getSpan("lblEntityName") ||
                    getSpan("lblName") ||
                    fields["Entity Name"] ||
                    fields["Name"] ||
                    undefined;
        }
        return details;
    }
    // ── Metadata helpers ────────────────────────────────────────────────────────
    /** Returns the allowed SDN types (excluding "All"). */
    async getTypes() {
        const sess = await this.ensureSession();
        return [...sess.types];
    }
    /** Returns all program codes accepted by the search form. */
    async getPrograms() {
        const sess = await this.ensureSession();
        return [...sess.programs];
    }
    /** Returns all country names accepted by the search form. */
    async getCountries() {
        const sess = await this.ensureSession();
        return [...sess.countries];
    }
    /** Returns all list values accepted by the search form (e.g. "SDN", "Non-SDN"). */
    async getLists() {
        const sess = await this.ensureSession();
        return [...sess.lists];
    }
    /** Returns the SDN and Non-SDN list publication dates from the homepage. */
    async getListUpdates() {
        const sess = await this.ensureSession();
        return { ...sess.listUpdates };
    }
    /**
     * Force a session refresh on the next API call.
     * Useful after a long pause or if you suspect the session has expired.
     */
    invalidateSession() {
        this.session = null;
        this.sessionPromise = null;
        this.cookieJar.clear();
    }
}
//# sourceMappingURL=client.js.map