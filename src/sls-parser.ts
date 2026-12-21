/**
 * XML parsers for the official OFAC Sanctions List Service (SLS).
 * Handles both the enhanced XML (`/entities`) and delta files (`/changes`),
 * which share the same `<sanctionsData><entities><entity>` shape.
 */

import * as cheerio from "cheerio";
import type { Cheerio, CheerioAPI } from "cheerio";
import type { AnyNode, Element } from "domhandler";
import type {
  SlsAddress,
  SlsAddressTranslation,
  SlsDateRange,
  SlsDeltaAction,
  SlsEntity,
  SlsFeature,
  SlsIdentityDocument,
  SlsLegalAuthority,
  SlsName,
  SlsRelationship,
  SlsSanctionsListRef,
  SlsSanctionsProgramRef,
  SlsSanctionsTypeRef,
  SlsTranslation,
  SlsTypedValue,
} from "./sls-types.js";

type El = Cheerio<AnyNode>;

export interface ParsedSlsDocument {
  entities: SlsEntity[];
  dataAsOf?: string;
  datePublished?: string;
  publicationType?: string;
}

function load(xml: string): CheerioAPI {
  return cheerio.load(xml, { xmlMode: true });
}

let $: CheerioAPI;

function kids(el: El, name: string): El[] {
  return el
    .children(name)
    .toArray()
    .map((c) => $(c as Element));
}

function kid(el: El, name: string): El | undefined {
  const k = kids(el, name);
  return k.length > 0 ? k[0] : undefined;
}

function text(el: El | undefined): string | undefined {
  if (!el) return undefined;
  const t = el.text().trim();
  return t === "" ? undefined : t;
}

function childText(el: El, name: string): string | undefined {
  return text(kid(el, name));
}

function num(v: string | undefined): number | undefined {
  if (v === undefined) return undefined;
  const n = Number(v);
  return Number.isFinite(n) ? n : undefined;
}

function bool(v: string | undefined): boolean | undefined {
  if (v === undefined) return undefined;
  const s = v.trim().toLowerCase();
  if (s === "true" || s === "1") return true;
  if (s === "false" || s === "0") return false;
  return undefined;
}

function attr(el: El | undefined, name: string): string | undefined {
  const v = el?.attr(name);
  return v === undefined || v === "" ? undefined : v;
}

function action(el: El): SlsDeltaAction | undefined {
  return attr(el, "action");
}

/** Drops keys whose value is undefined so optional fields are truly absent. */
function compact<T extends object>(obj: T): T {
  for (const k of Object.keys(obj) as (keyof T)[]) {
    if (obj[k] === undefined) delete obj[k];
  }
  return obj;
}

function parseDateRange(el: El | undefined): SlsDateRange | undefined {
  if (!el) return undefined;
  return compact<SlsDateRange>({
    id: num(attr(el, "id")),
    fromDateBegin: childText(el, "fromDateBegin"),
    fromDateEnd: childText(el, "fromDateEnd"),
    toDateBegin: childText(el, "toDateBegin"),
    toDateEnd: childText(el, "toDateEnd"),
    isApproximate: bool(childText(el, "isApproximate")),
    isDateRange: bool(childText(el, "isDateRange")),
  });
}

function parseTypedValues(container: El | undefined, itemName: string): SlsTypedValue[] {
  if (!container) return [];
  return kids(container, itemName).map((p) => {
    const typeEl = kid(p, "type");
    return compact<SlsTypedValue>({
      id: num(attr(p, "id")),
      typeRefId: num(attr(typeEl, "refId")),
      type: text(typeEl) ?? "",
      value: childText(p, "value") ?? "",
      action: action(p),
    });
  });
}

function parseName(n: El): SlsName {
  const alias = kid(n, "aliasType");
  const translations: SlsTranslation[] = [];
  const trs = kid(n, "translations");
  if (trs) {
    for (const t of kids(trs, "translation")) {
      const script = kid(t, "script");
      translations.push(
        compact<SlsTranslation>({
          id: num(attr(t, "id")),
          isPrimary: bool(childText(t, "isPrimary")) ?? false,
          script: text(script),
          scriptRefId: num(attr(script, "refId")),
          formattedFirstName: childText(t, "formattedFirstName"),
          formattedLastName: childText(t, "formattedLastName"),
          formattedFullName: childText(t, "formattedFullName"),
          nameParts: parseTypedValues(kid(t, "nameParts"), "namePart"),
        })
      );
    }
  }
  return compact<SlsName>({
    id: num(attr(n, "id")),
    isPrimary: bool(childText(n, "isPrimary")) ?? false,
    isLowQuality: bool(childText(n, "isLowQuality")) ?? false,
    aliasType: text(alias),
    aliasTypeRefId: num(attr(alias, "refId")),
    translations,
    action: action(n),
  });
}

function parseAddress(a: El): SlsAddress {
  const country = kid(a, "country");
  const translations: SlsAddressTranslation[] = [];
  const trs = kid(a, "translations");
  if (trs) {
    for (const t of kids(trs, "translation")) {
      const script = kid(t, "script");
      translations.push(
        compact<SlsAddressTranslation>({
          id: num(attr(t, "id")),
          isPrimary: bool(childText(t, "isPrimary")) ?? false,
          script: text(script),
          scriptRefId: num(attr(script, "refId")),
          addressParts: parseTypedValues(kid(t, "addressParts"), "addressPart"),
        })
      );
    }
  }
  return compact<SlsAddress>({
    id: num(attr(a, "id")),
    country: text(country),
    countryRefId: num(attr(country, "refId")),
    translations,
    action: action(a),
  });
}

function parseFeature(f: El): SlsFeature {
  const typeEl = kid(f, "type");
  return compact<SlsFeature>({
    id: num(attr(f, "id")),
    type: text(typeEl) ?? "",
    featureTypeId: num(attr(typeEl, "featureTypeId")),
    versionId: num(childText(f, "versionId")),
    value: childText(f, "value") ?? "",
    valueRefId: num(childText(f, "valueRefId")),
    valueDate: parseDateRange(kid(f, "valueDate")),
    isPrimary: bool(childText(f, "isPrimary")) ?? false,
    reliability: childText(f, "reliability"),
    comments: childText(f, "comments"),
    action: action(f),
  });
}

function parseIdentityDocument(d: El): SlsIdentityDocument {
  const typeEl = kid(d, "type");
  const nameEl = kid(d, "name");
  const country = kid(d, "issuingCountry");
  const idFeaturesEl = kid(d, "idFeatures");
  return compact<SlsIdentityDocument>({
    id: num(attr(d, "id")),
    type: text(typeEl) ?? "",
    typeRefId: num(attr(typeEl, "refId")),
    name: text(nameEl),
    nameId: num(attr(nameEl, "nameId")),
    nameTranslationId: num(attr(nameEl, "nameTranslationId")),
    documentNumber: childText(d, "documentNumber"),
    isValid: bool(childText(d, "isValid")),
    issuingCountry: text(country),
    issuingCountryRefId: num(attr(country, "refId")),
    issuingAuthority: childText(d, "issuingAuthority"),
    issuingLocation: childText(d, "issuingLocation"),
    issueDate: parseDateRange(kid(d, "issueDate")),
    expirationDate: parseDateRange(kid(d, "expirationDate")),
    idFeatures: idFeaturesEl
      ? kids(idFeaturesEl, "idFeature").map((x) => x.text().trim())
      : [],
    comments: childText(d, "comments"),
    action: action(d),
  });
}

function parseRelationship(r: El): SlsRelationship {
  const typeEl = kid(r, "type");
  const rel = kid(r, "relatedEntity");
  return compact<SlsRelationship>({
    id: num(attr(r, "id")),
    type: text(typeEl) ?? "",
    typeRefId: num(attr(typeEl, "refId")),
    relatedEntity: text(rel),
    relatedEntityId: num(attr(rel, "entityId")),
    quality: childText(r, "quality"),
    comments: childText(r, "comments"),
    dateRange: parseDateRange(kid(r, "dateRange")),
    action: action(r),
  });
}

function listOf<T>(el: El, container: string, item: string, fn: (x: El) => T): T[] {
  const c = kid(el, container);
  return c ? kids(c, item).map(fn) : [];
}

function parseRef<T extends { id?: number; refId?: number; name: string; action?: SlsDeltaAction }>(
  x: El
): T {
  return compact({
    id: num(attr(x, "id")),
    refId: num(attr(x, "refId")),
    name: x.text().trim(),
    action: action(x),
  }) as T;
}

function primaryNameOf(names: SlsName[]): string | undefined {
  const ordered = [...names.filter((n) => n.isPrimary), ...names.filter((n) => !n.isPrimary)];
  for (const n of ordered) {
    const trs = [...n.translations.filter((t) => t.isPrimary), ...n.translations.filter((t) => !t.isPrimary)];
    for (const t of trs) {
      if (t.formattedFullName) return t.formattedFullName;
    }
  }
  return undefined;
}

export function parseEntity(e: El): SlsEntity {
  const gi = kid(e, "generalInfo");
  const entityTypeEl = gi ? kid(gi, "entityType") : undefined;
  const names = listOf(e, "names", "name", parseName);
  const listsC = kid(e, "sanctionsLists");
  const sanctionsLists: SlsSanctionsListRef[] = listsC
    ? kids(listsC, "sanctionsList").map((x) =>
        compact<SlsSanctionsListRef>({
          ...parseRef<SlsSanctionsListRef>(x),
          datePublished: attr(x, "datePublished"),
        })
      )
    : [];
  return compact<SlsEntity>({
    id: num(attr(e, "id")) ?? NaN,
    action: action(e),
    identityId: gi ? num(childText(gi, "identityId")) : undefined,
    entityType: text(entityTypeEl),
    entityTypeRefId: num(attr(entityTypeEl, "refId")),
    title: gi ? childText(gi, "title") : undefined,
    remarks: gi ? childText(gi, "remarks") : undefined,
    primaryName: primaryNameOf(names),
    sanctionsLists,
    sanctionsPrograms: listOf(e, "sanctionsPrograms", "sanctionsProgram", (x) =>
      parseRef<SlsSanctionsProgramRef>(x)
    ),
    sanctionsTypes: listOf(e, "sanctionsTypes", "sanctionsType", (x) =>
      parseRef<SlsSanctionsTypeRef>(x)
    ),
    legalAuthorities: listOf(e, "legalAuthorities", "legalAuthority", (x) =>
      parseRef<SlsLegalAuthority>(x)
    ),
    names,
    addresses: listOf(e, "addresses", "address", parseAddress),
    features: listOf(e, "features", "feature", parseFeature),
    identityDocuments: listOf(e, "identityDocuments", "identityDocument", parseIdentityDocument),
    relationships: listOf(e, "relationships", "relationship", parseRelationship),
  });
}

/** Parses an enhanced-XML or delta `<sanctionsData>` document. */
export function parseSlsDocument(xml: string): ParsedSlsDocument {
  $ = load(xml);
  const root = $("sanctionsData").first();
  const pub = root.children("publicationInfo").first();
  const entities = root
    .children("entities")
    .children("entity")
    .toArray()
    .map((n) => parseEntity($(n)));
  return compact<ParsedSlsDocument>({
    entities,
    dataAsOf: text(pub.children("dataAsOf").first()),
    datePublished: text(pub.children("datePublished").first()),
    publicationType: text(pub.children("publicationType").first()),
  });
}
