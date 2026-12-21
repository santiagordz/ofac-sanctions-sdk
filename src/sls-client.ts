/**
 * Client for the official OFAC Sanctions List Service (SLS) REST API.
 * https://sanctionslistservice.ofac.treas.gov
 *
 * Plain GET endpoints returning JSON or XML. No credentials are required, but
 * SLS answers HTTP 403 when a request has no User-Agent header, so one is
 * always sent.
 */

import { OFACHTTPError, OFACValidationError } from "./errors.js";
import { parseSlsDocument } from "./sls-parser.js";
import type {
  OFACSlsClientOptions,
  SlsChangeDelta,
  SlsCustomListParams,
  SlsDownloadedFile,
  SlsDownloadFilename,
  SlsEntitiesQuery,
  SlsEntitiesResult,
  SlsEntity,
  SlsEntityResult,
  SlsPublication,
} from "./sls-types.js";

/** Default base URL of the official SLS API. */
export const SLS_BASE_URL = "https://sanctionslistservice.ofac.treas.gov";

const DEFAULT_UA = "ofac-sanctions-sdk";

/** The 28 file names documented for /api/download/{filename}. */
export const SLS_DOWNLOAD_FILENAMES = [
  "SDN_ENHANCED.ZIP",
  "SDN_ENHANCED.XML",
  "SDN_ADVANCED.XML",
  "SDN_ADVANCED.ZIP",
  "SDN.XML.ZIP",
  "SDN.XML",
  "SDN.CSV",
  "ADD.CSV",
  "ALT.CSV",
  "SDN_COMMENTS.CSV",
  "SDN.FF",
  "ADD.FF",
  "ALT.FF",
  "SDN_COMMENTS.FF",
  "CONS_ENHANCED.ZIP",
  "CONS_ADVANCED.ZIP",
  "CONS_ENHANCED.XML",
  "CONS_ADVANCED.XML",
  "CONSOLIDATED.XML",
  "CONSOLIDATED.ZIP",
  "CONS_PRIM.CSV",
  "CONS_ADD.CSV",
  "CONS_ALT.CSV",
  "CONS_COMMENTS.CSV",
  "CONS_PRIM.FF",
  "CONS_ADD.FF",
  "CONS_ALT.FF",
  "CONS_COMMENTS.FF",
] as const;

function positiveInt(value: number | string, label: string): string {
  const s = typeof value === "number" ? String(value) : String(value ?? "").trim();
  if (!/^\d+$/.test(s) || Number(s) <= 0 || (typeof value === "number" && !Number.isInteger(value))) {
    throw new OFACValidationError(`Invalid ${label}: "${value}". Expected a positive integer.`);
  }
  return s;
}

function nonEmpty(value: string, label: string): string {
  if (typeof value !== "string" || value.trim() === "") {
    throw new OFACValidationError(`Invalid ${label}: expected a non-empty string.`);
  }
  return value.trim();
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

/** Normalizes a date to YYYY-MM-DD; accepts YYYY-MM-DD and MM/DD/YYYY. */
function normalizeDate(value: string): string {
  const s = nonEmpty(value, "publicationDate");
  let y: number, m: number, d: number;
  let match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (match) {
    [y, m, d] = [Number(match[1]), Number(match[2]), Number(match[3])];
  } else if ((match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s))) {
    [m, d, y] = [Number(match[1]), Number(match[2]), Number(match[3])];
  } else {
    throw new OFACValidationError(
      `Invalid publicationDate: "${value}". Use YYYY-MM-DD or MM/DD/YYYY.`
    );
  }
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) {
    throw new OFACValidationError(`Invalid publicationDate: "${value}" is not a real date.`);
  }
  return `${y}-${pad2(m)}-${pad2(d)}`;
}

async function errorDetail(resp: Response): Promise<string> {
  try {
    const body = (await resp.text()).trim();
    if (!body) return "";
    return ": " + body.replace(/^"|"$/g, "").slice(0, 200);
  } catch {
    return "";
  }
}

/**
 * Typed client for the official OFAC Sanctions List Service (SLS) API.
 *
 * @example
 * ```ts
 * const sls = new OFACSlsClient();
 * const entity = await sls.getEntity(30629);
 * const latest = await sls.getLatestChanges();
 * ```
 */
export class OFACSlsClient {
  private readonly userAgent: string;
  private readonly baseUrl: string;
  private readonly fetchImpl: typeof fetch;

  constructor(options: OFACSlsClientOptions = {}) {
    this.userAgent = options.userAgent ?? process.env.OFAC_USER_AGENT ?? DEFAULT_UA;
    this.baseUrl = (options.baseUrl ?? SLS_BASE_URL).replace(/\/+$/, "");
    this.fetchImpl = options.fetch ?? ((input, init) => fetch(input, init));
  }

  private url(path: string, query?: Record<string, string>): string {
    const qs = query ? new URLSearchParams(query).toString() : "";
    return `${this.baseUrl}${path}${qs ? "?" + qs : ""}`;
  }

  private async get(url: string, accept: string): Promise<Response> {
    let resp: Response;
    try {
      resp = await this.fetchImpl(url, {
        method: "GET",
        headers: { "User-Agent": this.userAgent, Accept: accept },
        redirect: "follow",
      });
    } catch (err) {
      throw new OFACHTTPError(0, `SLS request failed for ${url}: ${err instanceof Error ? err.message : String(err)}`);
    }
    if (!resp.ok) {
      throw new OFACHTTPError(
        resp.status,
        `SLS request failed for ${url}: HTTP ${resp.status}${await errorDetail(resp)}`
      );
    }
    return resp;
  }

  private async getJsonArray<T>(path: string): Promise<T[]> {
    const url = this.url(path);
    const resp = await this.get(url, "application/json");
    const body = await resp.text();
    let data: unknown;
    try {
      data = JSON.parse(body);
    } catch {
      throw new OFACHTTPError(resp.status, `SLS returned invalid JSON for ${url}`);
    }
    if (!Array.isArray(data)) {
      throw new OFACHTTPError(resp.status, `SLS returned unexpected JSON for ${url}`);
    }
    return data as T[];
  }

  // ── Utility ────────────────────────────────────────────────────────────────

  /** `GET /alive`: `true` when SLS answers HTTP 200, `false` on any other status. */
  async alive(): Promise<boolean> {
    try {
      const resp = await this.fetchImpl(this.url("/alive"), {
        method: "GET",
        headers: { "User-Agent": this.userAgent, Accept: "*/*" },
      });
      return resp.status === 200;
    } catch {
      return false;
    }
  }

  // ── Catalogs ───────────────────────────────────────────────────────────────

  /** `GET /sanctions-lists`: the names of all sanctions lists (e.g. "SDN List"). */
  async getSanctionsLists(): Promise<string[]> {
    return this.getJsonArray<string>("/sanctions-lists");
  }

  /** `GET /sanctions-programs`: all sanctions program codes (e.g. "CUBA"). */
  async getSanctionsPrograms(): Promise<string[]> {
    return this.getJsonArray<string>("/sanctions-programs");
  }

  // ── Entities ───────────────────────────────────────────────────────────────

  /**
   * `GET /entities` with optional `id`, `list` and `program` filters.
   * Returns the parsed entities. Without filters SLS returns every entity
   * (a response of ~100 MB), so prefer filtering.
   */
  async getEntities(params: SlsEntitiesQuery = {}): Promise<SlsEntity[]> {
    return (await this.getEntitiesWithRaw(params)).entities;
  }

  /** Like `getEntities()`, but also returns the raw XML and `dataAsOf`. */
  async getEntitiesWithRaw(params: SlsEntitiesQuery = {}): Promise<SlsEntitiesResult> {
    const query: Record<string, string> = {};
    if (params.id !== undefined) query.id = positiveInt(params.id, "id");
    if (params.list !== undefined) query.list = nonEmpty(params.list, "list");
    if (params.program !== undefined) query.program = nonEmpty(params.program, "program");
    const resp = await this.get(this.url("/entities", query), "application/xml");
    const rawXml = await resp.text();
    // An unknown list/program name yields HTTP 200 with an empty body.
    if (rawXml.trim() === "") return { entities: [], rawXml };
    const doc = parseSlsDocument(rawXml);
    return doc.dataAsOf !== undefined
      ? { entities: doc.entities, dataAsOf: doc.dataAsOf, rawXml }
      : { entities: doc.entities, rawXml };
  }

  /** `GET /entities/{id}`: the parsed entity, or `null` if SLS has no such entity. */
  async getEntity(id: number | string): Promise<SlsEntity | null> {
    return (await this.getEntityWithRaw(id)).entity;
  }

  /** Like `getEntity()`, but also returns the raw XML and `dataAsOf`. */
  async getEntityWithRaw(id: number | string): Promise<SlsEntityResult> {
    const sid = positiveInt(id, "entity id");
    const resp = await this.get(this.url(`/entities/${sid}`), "application/xml");
    const rawXml = await resp.text();
    if (rawXml.trim() === "") return { entity: null, rawXml };
    const doc = parseSlsDocument(rawXml);
    const entity = doc.entities.find((e) => e.id === Number(sid)) ?? doc.entities[0] ?? null;
    return doc.dataAsOf !== undefined ? { entity, dataAsOf: doc.dataAsOf, rawXml } : { entity, rawXml };
  }

  /** `GET /entities/{id}`: the raw enhanced XML for one entity. */
  async getEntityXml(id: number | string): Promise<string> {
    return (await this.getEntityWithRaw(id)).rawXml;
  }

  // ── Changes ────────────────────────────────────────────────────────────────

  /** `GET /changes/latest`: the latest published delta file, parsed. */
  async getLatestChanges(): Promise<SlsChangeDelta> {
    const resp = await this.get(this.url("/changes/latest"), "application/xml");
    const rawXml = await resp.text();
    return this.toDelta(rawXml);
  }

  /** `GET /changes/{publication-id}`: the delta file of one publication, parsed. */
  async getChanges(publicationId: number | string): Promise<SlsChangeDelta> {
    const pid = positiveInt(publicationId, "publication id");
    const resp = await this.get(this.url(`/changes/${pid}`), "application/xml");
    const rawXml = await resp.text();
    return { ...this.toDelta(rawXml), publicationId: Number(pid) };
  }

  private toDelta(rawXml: string): SlsChangeDelta {
    const doc = parseSlsDocument(rawXml);
    const out: SlsChangeDelta = { entities: doc.entities, rawXml };
    if (doc.datePublished !== undefined) out.datePublished = doc.datePublished;
    if (doc.publicationType !== undefined) out.publicationType = doc.publicationType;
    return out;
  }

  /**
   * `GET /changes/history/{year}[/{month}[/{day}]]`: publications in a period.
   * Month and day are optional; `day` requires `month`.
   */
  async getChangeHistory(year: number, month?: number, day?: number): Promise<SlsPublication[]> {
    if (!Number.isInteger(year) || year < 1000 || year > 9999) {
      throw new OFACValidationError(`Invalid year: "${year}". Expected a four-digit year.`);
    }
    let path = `/changes/history/${year}`;
    if (month !== undefined) {
      if (!Number.isInteger(month) || month < 1 || month > 12) {
        throw new OFACValidationError(`Invalid month: "${month}". Expected 1-12.`);
      }
      path += `/${pad2(month)}`;
      if (day !== undefined) {
        if (!Number.isInteger(day) || day < 1 || day > 31) {
          throw new OFACValidationError(`Invalid day: "${day}". Expected 1-31.`);
        }
        path += `/${pad2(day)}`;
      }
    } else if (day !== undefined) {
      throw new OFACValidationError("Invalid history query: day requires month.");
    }
    return this.getJsonArray<SlsPublication>(path);
  }

  // ── Files ──────────────────────────────────────────────────────────────────

  /**
   * `GET /api/download/{filename}`: downloads one of the official list files
   * (see `SLS_DOWNLOAD_FILENAMES`). SLS redirects to storage; redirects are followed.
   */
  async downloadFile(filename: SlsDownloadFilename): Promise<SlsDownloadedFile> {
    const name = nonEmpty(filename, "filename");
    if (!/^[A-Za-z0-9._-]+$/.test(name) || name.includes("..")) {
      throw new OFACValidationError(`Invalid filename: "${filename}".`);
    }
    const resp = await this.get(this.url(`/api/download/${encodeURIComponent(name)}`), "*/*");
    const data = new Uint8Array(await resp.arrayBuffer());
    return {
      filename: name,
      contentType: resp.headers.get("content-type") ?? "",
      data,
      byteLength: data.byteLength,
      text(encoding = "utf-8") {
        return new TextDecoder(encoding).decode(data);
      },
    };
  }

  // ── Custom dataset ─────────────────────────────────────────────────────────

  /**
   * `GET /api/Customize/GetCustomizeList?listType=SDN|CONS[&publicationDate=...]`:
   * the customized dataset as an enhanced-XML string.
   */
  async getCustomList(params: SlsCustomListParams): Promise<string> {
    if (!params || typeof params !== "object") {
      throw new OFACValidationError("Invalid custom list params: listType is required.");
    }
    const listType = nonEmpty(params.listType, "listType").toUpperCase();
    if (listType !== "SDN" && listType !== "CONS") {
      throw new OFACValidationError(
        `Invalid listType: "${params.listType}". Valid options are: SDN, CONS`
      );
    }
    const query: Record<string, string> = { listType };
    if (params.publicationDate !== undefined) {
      query.publicationDate = normalizeDate(params.publicationDate);
    }
    for (const [k, v] of Object.entries(params.extraParams ?? {})) {
      if (k !== "listType" && k !== "publicationDate") query[k] = String(v);
    }
    const resp = await this.get(this.url("/api/Customize/GetCustomizeList", query), "application/xml");
    return resp.text();
  }
}
