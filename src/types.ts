/**
 * OFAC Sanctions List Search SDK
 * https://sanctionssearch.ofac.treas.gov/
 *
 * Unofficial client built from the HTTP traffic of the public ASP.NET WebForms
 * search tool. Uses Node 18+ native fetch and cheerio for HTML parsing.
 * No credentials are required: a fresh session is obtained automatically.
 */

// ─── Public types ──────────────────────────────────────────────────────────────

/** SDN entity types accepted by the search form. */
export type SdnType = "Aircraft" | "Entity" | "Individual" | "Vessel";

/** Sanctions list values accepted by the search form. */
export type ListName = "SDN" | "Non-SDN";

/** Parameters for OFACSanctionsClient.search(). All fields are optional. */
export interface SearchParams {
  /** Name (last name, entity name, vessel name, etc.) */
  name?: string;
  /** SDN type. Case-insensitive; throws OFACValidationError for unknown values. */
  type?: SdnType | string;
  /** ID number or digital currency address. */
  idNumber?: string;
  /** Street address fragment. */
  address?: string;
  /** City name. */
  city?: string;
  /** US state abbreviation or province name. */
  state?: string;
  /** Country name. Case-insensitive; throws OFACValidationError for unknown values. */
  country?: string;
  /** Sanctions list. Case-insensitive; throws OFACValidationError for unknown values. */
  list?: ListName | string;
  /**
   * Program code(s). Single string or array. Case-insensitive; throws
   * OFACValidationError for unrecognised values.
   */
  programs?: string | string[];
  /**
   * Minimum match score, 0–100. The site's fuzzy-matching confidence threshold.
   * Defaults to 100 (exact / near-exact matches only).
   * Must be a finite number in [0, 100]; NaN, ±Infinity, and non-numbers throw
   * OFACValidationError before the search POST.
   */
  minScore?: number;
}

/** A single row in the search results table. */
export interface SearchMatch {
  /** Display name as shown in results. */
  name: string;
  /** Address snippet (may be empty). */
  address: string;
  /** Entity type (Individual, Entity, Vessel, Aircraft). */
  type: string;
  /** Sanctions programs (split from the semicolon-separated cell). */
  programs: string[];
  /** Source list (SDN or Non-SDN). */
  list: string;
  /**
   * Fuzzy-match score, 0–100, or `null` when OFAC leaves the score blank.
   * This happens on searches without a `name` (e.g. filtering only by type,
   * program or country), where no name similarity is computed.
   */
  score: number | null;
  /** Numeric OFAC record identifier. */
  id: number;
  /** Full URL to the Details.aspx page for this record. */
  detailUrl: string;
}

/** Return type of OFACSanctionsClient.search(). */
export interface SearchResponse {
  /** Total number of matching records (from "X Found" header). */
  count: number;
  /** All matches returned in the HTML (all pages, if any). */
  matches: SearchMatch[];
}

/** A single row from the Identifications table on a Details page. */
export interface Identification {
  type: string;
  id: string;
  country: string;
  issueDate: string;
  expireDate: string;
}

/** A single row from the Aliases table on a Details page. */
export interface Alias {
  type: string;
  category: string;
  name: string;
}

/** A single row from the Addresses table on a Details page. */
export interface Address {
  address: string;
  city: string;
  stateProvince: string;
  postalCode: string;
  country: string;
}

/** Discriminator for which Details.aspx panel was present. */
export type EntityLayout = "Individual" | "Entity" | "Vessel" | "Aircraft" | "Unknown";

/** Parsed data from a Details.aspx page. */
export interface EntityDetails {
  /** The numeric OFAC record ID. */
  id: number;
  /** Which panel layout was detected. */
  layout: EntityLayout;

  // ── Individual-specific ──────────────────────────────────────────────────
  lastName?: string;
  firstName?: string;
  title?: string;
  dateOfBirth?: string;
  placeOfBirth?: string;
  nationality?: string;
  citizenship?: string;

  // ── Entity / Aircraft-specific ───────────────────────────────────────────
  /** The entity or aircraft name (from the Name field in pnlDetailsOther). */
  entityName?: string;

  // ── Vessel-specific ──────────────────────────────────────────────────────
  vesselName?: string;
  callSign?: string;
  flag?: string;
  tonnage?: string;
  vesselType?: string;
  grossRegisteredTonnage?: string;
  owner?: string;

  // ── Common fields ────────────────────────────────────────────────────────
  type: string;
  list: string;
  programs: string[];
  remarks?: string;

  identifications: Identification[];
  aliases: Alias[];
  addresses: Address[];

  /**
   * Any additional label→value pairs extracted from the main details table
   * that don't map to a named field above.
   */
  additionalFields: Record<string, string>;
}

/** SDN and Non-SDN list publication dates. */
export interface ListUpdateInfo {
  /** Raw text of the SDN list date line, e.g. "12/18/2026 11:32:24 AM" */
  sdnListDate: string;
  /** Raw text of the Non-SDN list date line */
  nonSdnListDate: string;
}

/** Options for `OFACSanctionsClient`. */
export interface OFACSanctionsClientOptions {
  /**
   * Custom `User-Agent` header sent with every request.
   * Defaults to the `OFAC_USER_AGENT` environment variable, or a generic
   * desktop browser User-Agent when neither is set.
   */
  userAgent?: string;
}
