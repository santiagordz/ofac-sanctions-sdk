# SLS types

Exported from `src/sls-types.ts`. Shapes follow enhanced XML (`<sanctionsData>`) and delta files as parsed by `src/sls-parser.ts`.

## Scalars and small structs

### `SlsDeltaAction`

```ts
type SlsDeltaAction = "add" | "remove" | (string & {});
```

Observed live values are `"add"` and `"remove"`; other strings pass through.

### `SlsEntityType`

```ts
type SlsEntityType = "Individual" | "Entity" | "Vessel" | "Aircraft" | (string & {});
```

### `SlsTypedValue`

```ts
interface SlsTypedValue {
  id?: number;
  typeRefId?: number;
  type: string;
  value: string;
  action?: SlsDeltaAction;
}
```

### `SlsDateRange`

```ts
interface SlsDateRange {
  id?: number;
  fromDateBegin?: string;
  fromDateEnd?: string;
  toDateBegin?: string;
  toDateEnd?: string;
  isApproximate?: boolean;
  isDateRange?: boolean;
}
```

Date fields are ISO `YYYY-MM-DD` when present.

### `SlsTranslation`

```ts
interface SlsTranslation {
  id?: number;
  isPrimary: boolean;
  script?: string;
  scriptRefId?: number;
  formattedFirstName?: string;
  formattedLastName?: string;
  formattedFullName?: string;
  nameParts: SlsTypedValue[];
}
```

### `SlsName`

```ts
interface SlsName {
  id?: number;
  isPrimary: boolean;
  isLowQuality: boolean;
  aliasType?: string;
  aliasTypeRefId?: number;
  translations: SlsTranslation[];
  action?: SlsDeltaAction;
}
```

### `SlsAddressTranslation`

```ts
interface SlsAddressTranslation {
  id?: number;
  isPrimary: boolean;
  script?: string;
  scriptRefId?: number;
  addressParts: SlsTypedValue[];
}
```

### `SlsAddress`

```ts
interface SlsAddress {
  id?: number;
  country?: string;
  countryRefId?: number;
  translations: SlsAddressTranslation[];
  action?: SlsDeltaAction;
}
```

### `SlsFeature`

```ts
interface SlsFeature {
  id?: number;
  type: string;
  featureTypeId?: number;
  versionId?: number;
  value: string;
  valueRefId?: number;
  valueDate?: SlsDateRange;
  isPrimary: boolean;
  reliability?: string;
  comments?: string;
  action?: SlsDeltaAction;
}
```

### `SlsIdentityDocument`

```ts
interface SlsIdentityDocument {
  id?: number;
  type: string;
  typeRefId?: number;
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
  idFeatures: string[];
  comments?: string;
  action?: SlsDeltaAction;
}
```

### `SlsRelationship`

```ts
interface SlsRelationship {
  id?: number;
  type: string;
  typeRefId?: number;
  relatedEntity?: string;
  relatedEntityId?: number;
  quality?: string;
  comments?: string;
  dateRange?: SlsDateRange;
  action?: SlsDeltaAction;
}
```

### Refs

```ts
interface SlsSanctionsListRef {
  id?: number;
  refId?: number;
  datePublished?: string;
  name: string;
  action?: SlsDeltaAction;
}

interface SlsSanctionsProgramRef {
  id?: number;
  refId?: number;
  name: string;
  action?: SlsDeltaAction;
}

interface SlsSanctionsTypeRef {
  id?: number;
  refId?: number;
  name: string;
  action?: SlsDeltaAction;
}

interface SlsLegalAuthority {
  id?: number;
  refId?: number;
  name: string;
  action?: SlsDeltaAction;
}
```

## `SlsEntity`

```ts
interface SlsEntity {
  id: number;
  action?: SlsDeltaAction;
  identityId?: number;
  entityType?: SlsEntityType;
  entityTypeRefId?: number;
  title?: string;
  remarks?: string;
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
```

`primaryName` is the `formattedFullName` of the primary translation of the primary name, with fallback to the first available full name. `action` appears on delta file entities (`add` / `remove`); in a delta file, an absent `action` means the entity was modified.

## Query and result wrappers

```ts
interface SlsEntitiesQuery {
  id?: number | string;
  list?: string;
  program?: string;
}

interface SlsEntitiesResult {
  entities: SlsEntity[];
  dataAsOf?: string;
  rawXml: string;
}

interface SlsEntityResult {
  entity: SlsEntity | null;
  dataAsOf?: string;
  rawXml: string;
}

interface SlsPublication {
  publicationID: number;
  datePublished: string;
}

interface SlsChangeDelta {
  publicationId?: number;
  datePublished?: string;
  publicationType?: string;
  entities: SlsEntity[];
  rawXml: string;
}
```

## Downloads and custom lists

```ts
type SlsKnownDownloadFilename =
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

type SlsDownloadFilename = SlsKnownDownloadFilename | (string & {});

interface SlsDownloadedFile {
  filename: string;
  contentType: string;
  data: Uint8Array;
  byteLength: number;
  text(encoding?: string): string; // default encoding "utf-8"
}

type SlsCustomListType = "SDN" | "CONS";

interface SlsCustomListParams {
  listType: SlsCustomListType | (string & {});
  publicationDate?: string;
  extraParams?: Record<string, string>;
}

interface OFACSlsClientOptions {
  userAgent?: string;
  baseUrl?: string;
  fetch?: typeof fetch;
}
```

`SlsKnownDownloadFilename` has the same 28 names as [SLS_DOWNLOAD_FILENAMES](./constants.md#sls_download_filenames).
