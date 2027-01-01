/**
 * OFAC Sanctions List Search SDK
 * https://sanctionssearch.ofac.treas.gov/
 *
 * Unofficial client built from the HTTP traffic of the public ASP.NET WebForms
 * search tool. Uses Node 18+ native fetch and cheerio for HTML parsing.
 * No credentials are required: a fresh session is obtained automatically.
 */
import { OFACSlsClient } from "./sls-client.js";
import type { EntityDetails, ListUpdateInfo, OFACSanctionsClientOptions, SearchParams, SearchResponse } from "./types.js";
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
export declare class OFACSanctionsClient {
    private cookieJar;
    private session;
    /** In-flight homepage fetch; concurrent callers share one cookie+viewstate pair. */
    private sessionPromise;
    private userAgent;
    private slsClient;
    constructor(options?: OFACSanctionsClientOptions);
    /**
     * Client for the official OFAC Sanctions List Service (SLS) REST API
     * (entities, delta files, publication history, file downloads).
     * Created lazily on first access and reuses this client's User-Agent.
     */
    get sls(): OFACSlsClient;
    private isSessionValid;
    private ensureSession;
    private fetchHomepage;
    /**
     * Search the sanctions list.
     *
     * @throws {OFACValidationError} if any parameter value is not in the site's
     *   allowed set.
     * @throws {OFACHTTPError} on unexpected HTTP errors.
     */
    search(params?: SearchParams): Promise<SearchResponse>;
    private doSearch;
    private parseSearchResults;
    /**
     * Fetch and parse a Details.aspx page for a given OFAC record ID.
     *
     * @throws {OFACHTTPError} on unexpected HTTP errors.
     */
    getDetails(id: number | string): Promise<EntityDetails>;
    private parseDetails;
    /** Returns the allowed SDN types (excluding "All"). */
    getTypes(): Promise<string[]>;
    /** Returns all program codes accepted by the search form. */
    getPrograms(): Promise<string[]>;
    /** Returns all country names accepted by the search form. */
    getCountries(): Promise<string[]>;
    /** Returns all list values accepted by the search form (e.g. "SDN", "Non-SDN"). */
    getLists(): Promise<string[]>;
    /** Returns the SDN and Non-SDN list publication dates from the homepage. */
    getListUpdates(): Promise<ListUpdateInfo>;
    /**
     * Force a session refresh on the next API call.
     * Useful after a long pause or if you suspect the session has expired.
     */
    invalidateSession(): void;
}
//# sourceMappingURL=client.d.ts.map