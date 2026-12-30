# Search client types

Exported from `src/types.ts`.

## `SdnType`

```ts
type SdnType = "Aircraft" | "Entity" | "Individual" | "Vessel";
```

## `ListName`

```ts
type ListName = "SDN" | "Non-SDN";
```

## `SearchParams`

All fields optional.

```ts
interface SearchParams {
  name?: string;
  type?: SdnType | string;
  idNumber?: string;
  address?: string;
  city?: string;
  state?: string;
  country?: string;
  list?: ListName | string;
  programs?: string | string[];
  minScore?: number; // default 100 at call site; valid range 0–100
}
```

## `SearchMatch`

```ts
interface SearchMatch {
  name: string;
  address: string;
  type: string;
  programs: string[];
  list: string;
  score: number | null;
  id: number;
  detailUrl: string;
}
```

| Field | Meaning |
| --- | --- |
| `programs` | Split from the semicolon-separated results cell |
| `score` | Integer 0–100, or `null` when OFAC leaves the cell blank |
| `detailUrl` | `https://sanctionssearch.ofac.treas.gov/Details.aspx?id={id}` when `id` is found in the link, otherwise an empty string |
| `id` | Record id from the link, or `0` when the link has none |

## `SearchResponse`

```ts
interface SearchResponse {
  count: number;
  matches: SearchMatch[];
}
```

`count` comes from the "Lookup Results: N Found" header. `matches` holds every row in the HTML of that one search response.

## `Identification`

```ts
interface Identification {
  type: string;
  id: string;
  country: string;
  issueDate: string;
  expireDate: string;
}
```

## `Alias`

```ts
interface Alias {
  type: string;
  category: string;
  name: string;
}
```

## `Address`

```ts
interface Address {
  address: string;
  city: string;
  stateProvince: string;
  postalCode: string;
  country: string;
}
```

## `EntityLayout`

```ts
type EntityLayout = "Individual" | "Entity" | "Vessel" | "Aircraft" | "Unknown";
```

## `EntityDetails`

```ts
interface EntityDetails {
  id: number;
  layout: EntityLayout;
  type: string;
  list: string;
  programs: string[];
  remarks?: string;

  // Individual
  lastName?: string;
  firstName?: string;
  title?: string;
  dateOfBirth?: string;
  placeOfBirth?: string;
  nationality?: string;
  citizenship?: string;

  // Entity / Aircraft
  entityName?: string;

  // Vessel
  vesselName?: string;
  callSign?: string;
  flag?: string;
  tonnage?: string;
  vesselType?: string;
  grossRegisteredTonnage?: string;
  owner?: string;

  identifications: Identification[];
  aliases: Alias[];
  addresses: Address[];
  additionalFields: Record<string, string>;
}
```

`additionalFields` holds label→value pairs from the details panel that are not mapped to the named fields above.

## `ListUpdateInfo`

```ts
interface ListUpdateInfo {
  sdnListDate: string;
  nonSdnListDate: string;
}
```

Raw text after stripping the homepage label prefixes.

## `OFACSanctionsClientOptions`

```ts
interface OFACSanctionsClientOptions {
  userAgent?: string;
}
```
