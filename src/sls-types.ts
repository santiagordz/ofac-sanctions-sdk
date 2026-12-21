/**
 * Types for the official OFAC Sanctions List Service (SLS) REST API.
 * https://sanctionslistservice.ofac.treas.gov
 *
 * Shapes follow the live "enhanced XML" responses (`<sanctionsData>`) and the
 * delta files served by the /changes endpoints, as observed in production.
 */

// ─── Shared building blocks ───────────────────────────────────────────────────

/**
 * Delta action attached to an element in a /changes delta file.
 * `add` and `remove` are the values observed live; other values are passed through.
 */
export type SlsDeltaAction = "add" | "remove" | (string & {});

/** Entity types used by SLS (`generalInfo > entityType`). */
export type SlsEntityType = "Individual" | "Entity" | "Vessel" | "Aircraft" | (string & {});

/** A typed value such as a name part or an address part. */
export interface SlsTypedValue {
  id?: number;
  /** Reference id of the type (e.g. 1521 = "First Name"). */
  typeRefId?: number;
  /** Type label, e.g. "First Name", "Last Name", "Entity Name", "ADDRESS1", "CITY". */
  type: string;
  value: string;
  /** Present only in delta files. */
  action?: SlsDeltaAction;
}

/** A date or date range (`valueDate`, `issueDate`, `expirationDate`, `dateRange`). Dates are ISO `YYYY-MM-DD`. */
export interface SlsDateRange {
  id?: number;
  fromDateBegin?: string;
  fromDateEnd?: string;
  toDateBegin?: string;
  toDateEnd?: string;
  isApproximate?: boolean;
  isDateRange?: boolean;
}

/** One script/language version of a name. */
export interface SlsTranslation {
  id?: number;
  isPrimary: boolean;
  /** Writing system, e.g. "Latin", "Arabic", "Cyrillic". */
  script?: string;
  scriptRefId?: number;
  formattedFirstName?: string;
  formattedLastName?: string;
  formattedFullName?: string;
  nameParts: SlsTypedValue[];
}

/** A primary name or alias. */
export interface SlsName {
  id?: number;
  isPrimary: boolean;
  isLowQuality: boolean;
  /** Alias type, e.g. "A.K.A.", "F.K.A.", "N.K.A.". Absent for the primary name. */
  aliasType?: string;
  aliasTypeRefId?: number;
  translations: SlsTranslation[];
  /** Present only in delta files. */
  action?: SlsDeltaAction;
}

/** One script/language version of an address. */
export interface SlsAddressTranslation {
  id?: number;
  isPrimary: boolean;
  script?: string;
  scriptRefId?: number;
  addressParts: SlsTypedValue[];
}

/** A postal address. */
export interface SlsAddress {
  id?: number;
  country?: string;
  countryRefId?: number;
  translations: SlsAddressTranslation[];
  /** Present only in delta files. */
  action?: SlsDeltaAction;
}

/** A characteristic such as birthdate, gender, nationality, vessel flag, etc. */
export interface SlsFeature {
  id?: number;
  /** Feature type label, e.g. "Birthdate", "Gender", "Place of Birth". */
  type: string;
  featureTypeId?: number;
  versionId?: number;
  value: string;
  valueRefId?: number;
  /** Structured date when the feature is a date (e.g. Birthdate). */
  valueDate?: SlsDateRange;
  isPrimary: boolean;
  /** Reliability label, e.g. "Reported". */
  reliability?: string;
  comments?: string;
  /** Present only in delta files. */
  action?: SlsDeltaAction;
}

/** An identification document (passport, tax id, vessel registration, digital currency address, ...). */
export interface SlsIdentityDocument {
  id?: number;
  /** Document type, e.g. "Passport", "Cedula No.", "Digital Currency Address - XBT". */
  type: string;
  typeRefId?: number;
  /** Name the document is attached to. */
  name?: string;
  nameId?: number;
  nameTranslationId?: number;
  documentNumber?: string;
  isValid?: boolean;
  issuingCountry?: string;
  issuingCountryRefId?: number;
  issuingAuthority?: string;
  issuingLocation?: string;
  issueDate?: SlsDateRange;
  expirationDate?: SlsDateRange;
  /** Extra attributes of the document, e.g. "Gender: Male". */
  idFeatures: string[];
  comments?: string;
  /** Present only in delta files. */
  action?: SlsDeltaAction;
}

/** A relationship to another sanctioned entity. */
export interface SlsRelationship {
  id?: number;
  /** Relationship type, e.g. "Owned or Controlled By". */
  type: string;
  typeRefId?: number;
  relatedEntity?: string;
  relatedEntityId?: number;
  quality?: string;
  comments?: string;
  dateRange?: SlsDateRange;
  /** Present only in delta files. */
  action?: SlsDeltaAction;
}

/** A sanctions list an entity appears on. */
export interface SlsSanctionsListRef {
  id?: number;
  refId?: number;
  /** ISO date the entity was published on this list. */
  datePublished?: string;
  /** List name, e.g. "SDN List". */
  name: string;
  action?: SlsDeltaAction;
}

/** A sanctions program. */
export interface SlsSanctionsProgramRef {
  id?: number;
  refId?: number;
  /** Program code, e.g. "CUBA". */
  name: string;
  action?: SlsDeltaAction;
}

/** A sanctions type, e.g. "Block". */
export interface SlsSanctionsTypeRef {
  id?: number;
  refId?: number;
  name: string;
  action?: SlsDeltaAction;
}

/** A legal authority, e.g. "Cuban Assets Control Regulations (CACR)". */
export interface SlsLegalAuthority {
  id?: number;
  refId?: number;
  name: string;
  action?: SlsDeltaAction;
}

// ─── Entities ─────────────────────────────────────────────────────────────────

/** A fully parsed SLS entity (from /entities or from a delta file). */
export interface SlsEntity {
  /** OFAC entity id (same id used by Sanctions List Search Details.aspx). */
  id: number;
  /** Present only in delta files: `add`, `remove`, or absent when the entity was modified. */
  action?: SlsDeltaAction;
  identityId?: number;
  entityType?: SlsEntityType;
  entityTypeRefId?: number;
  title?: string;
  remarks?: string;
  /**
   * Convenience: `formattedFullName` of the primary translation of the primary
   * name, falling back to the first available full name.
   */
  primaryName?: string;
  sanctionsLists: SlsSanctionsListRef[];
  sanctionsPrograms: SlsSanctionsProgramRef[];
  sanctionsTypes: SlsSanctionsTypeRef[];
  legalAuthorities: SlsLegalAuthority[];
  names: SlsName[];
  addresses: SlsAddress[];
  features: SlsFeature[];
  identityDocuments: SlsIdentityDocument[];
  relationships: SlsRelationship[];
}

/** Filters for `getEntities()`. Names and values are matched case-insensitively by SLS. */
export interface SlsEntitiesQuery {
  /** Entity id. */
  id?: number | string;
  /** List name exactly as returned by `getSanctionsLists()`, e.g. "SDN List". */
  list?: string;
  /** Program code as returned by `getSanctionsPrograms()`, e.g. "CUBA". */
  program?: string;
}

/** A parsed /entities response: the entities plus publication metadata and the raw XML. */
export interface SlsEntitiesResult {
  entities: SlsEntity[];
  /** `publicationInfo > dataAsOf` timestamp, if present. */
  dataAsOf?: string;
  /** Raw XML response body. */
  rawXml: string;
}

/** A parsed single-entity response. */
export interface SlsEntityResult {
  /** The entity, or `null` when SLS has no entity with that id. */
  entity: SlsEntity | null;
  dataAsOf?: string;
  rawXml: string;
}

// ─── Changes / publications ───────────────────────────────────────────────────

/** A publication listed by /changes/history. */
export interface SlsPublication {
  publicationID: number;
  /** Timestamp without zone, as returned by SLS, e.g. "2026-12-18T11:32:24.668933". */
  datePublished: string;
}

/** A parsed delta file from /changes/latest or /changes/{publication-id}. */
export interface SlsChangeDelta {
  /** Publication id, when the delta was requested by id. */
  publicationId?: number;
  /** `publicationInfo > datePublished`, e.g. "2026-12-18T00:00:00-05:00". */
  datePublished?: string;
  /** `publicationInfo > publicationType`, e.g. "Standard Action". */
  publicationType?: string;
  /** Entities added, removed or modified in this publication (see each entity's `action`). */
  entities: SlsEntity[];
  /** Raw delta XML. */
  rawXml: string;
}

// ─── Files ────────────────────────────────────────────────────────────────────

/** The 28 official file names accepted by /api/download/{filename}. */
export type SlsKnownDownloadFilename =
  | "SDN_ENHANCED.ZIP"
  | "SDN_ENHANCED.XML"
  | "SDN_ADVANCED.XML"
  | "SDN_ADVANCED.ZIP"
  | "SDN.XML.ZIP"
  | "SDN.XML"
  | "SDN.CSV"
  | "ADD.CSV"
  | "ALT.CSV"
  | "SDN_COMMENTS.CSV"
  | "SDN.FF"
  | "ADD.FF"
  | "ALT.FF"
  | "SDN_COMMENTS.FF"
  | "CONS_ENHANCED.ZIP"
  | "CONS_ADVANCED.ZIP"
  | "CONS_ENHANCED.XML"
  | "CONS_ADVANCED.XML"
  | "CONSOLIDATED.XML"
  | "CONSOLIDATED.ZIP"
  | "CONS_PRIM.CSV"
  | "CONS_ADD.CSV"
  | "CONS_ALT.CSV"
  | "CONS_COMMENTS.CSV"
  | "CONS_PRIM.FF"
  | "CONS_ADD.FF"
  | "CONS_ALT.FF"
  | "CONS_COMMENTS.FF";

/** A downloadable file name. Other strings are allowed so future OFAC files still work. */
export type SlsDownloadFilename = SlsKnownDownloadFilename | (string & {});

/** Result of `downloadFile()`. */
export interface SlsDownloadedFile {
  /** The file name that was requested. */
  filename: string;
  /** Content-Type of the response (e.g. "text/csv", "application/zip"). */
  contentType: string;
  /** Raw bytes. */
  data: Uint8Array;
  /** Size in bytes. */
  byteLength: number;
  /** Decodes `data` as text (UTF-8 by default). */
  text(encoding?: string): string;
}

// ─── Custom dataset ───────────────────────────────────────────────────────────

/** List types accepted by /api/Customize/GetCustomizeList. */
export type SlsCustomListType = "SDN" | "CONS";

/** Parameters for `getCustomList()`. */
export interface SlsCustomListParams {
  /**
   * `SDN` (SDN List) or `CONS` (Consolidated non-SDN lists). Case-insensitive on
   * input; sent uppercased because SLS returns an empty body for other casings.
   */
  listType: SlsCustomListType | (string & {});
  /**
   * Optional publication date: `YYYY-MM-DD` or `MM/DD/YYYY`. Sent as the verified
   * `publicationDate` query parameter. Omit for the current data.
   */
  publicationDate?: string;
  /** Extra query parameters passed through verbatim. */
  extraParams?: Record<string, string>;
}

// ─── Client options ───────────────────────────────────────────────────────────

/** Options for `OFACSlsClient`. */
export interface OFACSlsClientOptions {
  /**
   * Custom `User-Agent` header. SLS rejects requests without a User-Agent with
   * HTTP 403. Defaults to `process.env.OFAC_USER_AGENT`, then `ofac-sanctions-sdk`.
   */
  userAgent?: string;
  /** Override the API base URL. Defaults to `https://sanctionslistservice.ofac.treas.gov`. */
  baseUrl?: string;
  /** Custom `fetch` implementation (useful for tests, proxies or custom agents). */
  fetch?: typeof fetch;
}
