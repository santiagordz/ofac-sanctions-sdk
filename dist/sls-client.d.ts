/**
 * Client for the official OFAC Sanctions List Service (SLS) REST API.
 * https://sanctionslistservice.ofac.treas.gov
 *
 * Plain GET endpoints returning JSON or XML. No credentials are required, but
 * SLS answers HTTP 403 when a request has no User-Agent header, so one is
 * always sent.
 */
import type { OFACSlsClientOptions, SlsChangeDelta, SlsCustomListParams, SlsDownloadedFile, SlsDownloadFilename, SlsEntitiesQuery, SlsEntitiesResult, SlsEntity, SlsEntityResult, SlsPublication } from "./sls-types.js";
/** Default base URL of the official SLS API. */
export declare const SLS_BASE_URL = "https://sanctionslistservice.ofac.treas.gov";
/** The 28 file names documented for /api/download/{filename}. */
export declare const SLS_DOWNLOAD_FILENAMES: readonly ["SDN_ENHANCED.ZIP", "SDN_ENHANCED.XML", "SDN_ADVANCED.XML", "SDN_ADVANCED.ZIP", "SDN.XML.ZIP", "SDN.XML", "SDN.CSV", "ADD.CSV", "ALT.CSV", "SDN_COMMENTS.CSV", "SDN.FF", "ADD.FF", "ALT.FF", "SDN_COMMENTS.FF", "CONS_ENHANCED.ZIP", "CONS_ADVANCED.ZIP", "CONS_ENHANCED.XML", "CONS_ADVANCED.XML", "CONSOLIDATED.XML", "CONSOLIDATED.ZIP", "CONS_PRIM.CSV", "CONS_ADD.CSV", "CONS_ALT.CSV", "CONS_COMMENTS.CSV", "CONS_PRIM.FF", "CONS_ADD.FF", "CONS_ALT.FF", "CONS_COMMENTS.FF"];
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
export declare class OFACSlsClient {
    private readonly userAgent;
    private readonly baseUrl;
    private readonly fetchImpl;
    constructor(options?: OFACSlsClientOptions);
    private url;
    private get;
    private getJsonArray;
    /** `GET /alive`: `true` when SLS answers HTTP 200, `false` on any other status. */
    alive(): Promise<boolean>;
    /** `GET /sanctions-lists`: the names of all sanctions lists (e.g. "SDN List"). */
    getSanctionsLists(): Promise<string[]>;
    /** `GET /sanctions-programs`: all sanctions program codes (e.g. "CUBA"). */
    getSanctionsPrograms(): Promise<string[]>;
    /**
     * `GET /entities` with optional `id`, `list` and `program` filters.
     * Returns the parsed entities. Without filters SLS returns every entity
     * (a response of ~100 MB), so prefer filtering.
     */
    getEntities(params?: SlsEntitiesQuery): Promise<SlsEntity[]>;
    /** Like `getEntities()`, but also returns the raw XML and `dataAsOf`. */
    getEntitiesWithRaw(params?: SlsEntitiesQuery): Promise<SlsEntitiesResult>;
    /** `GET /entities/{id}`: the parsed entity, or `null` if SLS has no such entity. */
    getEntity(id: number | string): Promise<SlsEntity | null>;
    /** Like `getEntity()`, but also returns the raw XML and `dataAsOf`. */
    getEntityWithRaw(id: number | string): Promise<SlsEntityResult>;
    /** `GET /entities/{id}`: the raw enhanced XML for one entity. */
    getEntityXml(id: number | string): Promise<string>;
    /** `GET /changes/latest`: the latest published delta file, parsed. */
    getLatestChanges(): Promise<SlsChangeDelta>;
    /** `GET /changes/{publication-id}`: the delta file of one publication, parsed. */
    getChanges(publicationId: number | string): Promise<SlsChangeDelta>;
    private toDelta;
    /**
     * `GET /changes/history/{year}[/{month}[/{day}]]`: publications in a period.
     * Month and day are optional; `day` requires `month`.
     */
    getChangeHistory(year: number, month?: number, day?: number): Promise<SlsPublication[]>;
    /**
     * `GET /api/download/{filename}`: downloads one of the official list files
     * (see `SLS_DOWNLOAD_FILENAMES`). SLS redirects to storage; redirects are followed.
     */
    downloadFile(filename: SlsDownloadFilename): Promise<SlsDownloadedFile>;
    /**
     * `GET /api/Customize/GetCustomizeList?listType=SDN|CONS[&publicationDate=...]`:
     * the customized dataset as an enhanced-XML string.
     */
    getCustomList(params: SlsCustomListParams): Promise<string>;
}
//# sourceMappingURL=sls-client.d.ts.map