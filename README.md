# ofac-sanctions-sdk

[![CI](https://github.com/santiagordz/ofac-sanctions-sdk/actions/workflows/ci.yml/badge.svg)](https://github.com/santiagordz/ofac-sanctions-sdk/actions/workflows/ci.yml)
[![npm version](https://img.shields.io/npm/v/ofac-sanctions-sdk.svg)](https://www.npmjs.com/package/ofac-sanctions-sdk)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![Node.js >= 20](https://img.shields.io/badge/node-%3E%3D20-brightgreen.svg)](https://nodejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6.svg)](https://www.typescriptlang.org/)

An unofficial, fully typed **TypeScript SDK** for OFAC's public sanctions services, maintained by the U.S. Department of the Treasury's Office of Foreign Assets Control (OFAC):

- **`OFACSanctionsClient`**: the [OFAC Sanctions List Search](https://sanctionssearch.ofac.treas.gov/) web tool. Search the SDN and Non-SDN lists by name (with fuzzy matching), type, ID / crypto address, address, country, list and sanctions program, and fetch the full record for any result.
- **`OFACSlsClient`** *(new in 0.2.0)*: the official [Sanctions List Service (SLS) REST API](https://sanctionslistservice.ofac.treas.gov). Fetch structured entity records, delta files and publication history, download the official list files, and build custom datasets.

One dependency ([cheerio](https://cheerio.js.org/)) and Node 20+ built-in `fetch`. Works with **npm, pnpm, yarn and bun**.

> **Unofficial project.** This SDK is not affiliated with, endorsed by, or supported by OFAC or the U.S. Department of the Treasury. See [Disclaimer](#disclaimer).

## Features

- 🔎 `search()` with every filter of the official web form: name, type, ID number / digital currency address, address, city, state, country, list, program(s) and minimum match score.
- 📄 `getDetails()` parses all four record layouts: **Individual**, **Entity**, **Vessel** and **Aircraft** (identifications, aliases, addresses, programs, remarks).
- 🗂️ Catalog helpers: `getTypes()`, `getPrograms()`, `getCountries()`, `getLists()`, `getListUpdates()`.
- ✅ Input validation against the site's own dropdown values; invalid filters throw `OFACValidationError`.
- 🔐 No API key or credentials: the SDK manages the ASP.NET session automatically.
- 🏛️ Official SLS REST API client: `alive()`, catalogs, `getEntity()` / `getEntities()`, delta files (`getLatestChanges()`, `getChanges()`), `getChangeHistory()`, `downloadFile()` and `getCustomList()`.
- 📦 ESM, strict TypeScript, bundled `.d.ts` declarations and source maps.

## Installation

### From npm

```bash
npm install ofac-sanctions-sdk
pnpm add ofac-sanctions-sdk
yarn add ofac-sanctions-sdk
bun add ofac-sanctions-sdk
```

### Directly from GitHub

You can also install straight from this repository. The compiled `dist/` is committed, so this works without running any build scripts (recent npm, pnpm and bun versions block dependency build scripts by default):

```bash
npm install github:santiagordz/ofac-sanctions-sdk
pnpm add github:santiagordz/ofac-sanctions-sdk
yarn add github:santiagordz/ofac-sanctions-sdk
bun add github:santiagordz/ofac-sanctions-sdk
```

Pin a release tag for reproducible installs:

```bash
npm install github:santiagordz/ofac-sanctions-sdk#v0.1.0
```

Requires Node.js 20 or newer (or a current Bun runtime).

## Quick start

```ts
import { OFACSanctionsClient } from "ofac-sanctions-sdk";

const client = new OFACSanctionsClient();

const results = await client.search({ name: "Maduro", minScore: 80 });
console.log(results.count); // 19

for (const match of results.matches) {
  console.log(match.id, match.name, match.type, match.programs, match.score);
}

const details = await client.getDetails(results.matches[0].id);
console.log(details.layout, details.lastName, details.firstName);
```

More in [`examples/basic.ts`](./examples/basic.ts) and [`examples/sls-official-api.ts`](./examples/sls-official-api.ts).

## Two clients: which one should I use?

| | `OFACSanctionsClient` | `OFACSlsClient` |
| --- | --- | --- |
| OFAC service | Sanctions List Search (`sanctionssearch.ofac.treas.gov`) | Sanctions List Service API (`sanctionslistservice.ofac.treas.gov`) |
| Best for | **Live screening by name** with fuzzy matching and a 0–100 score | **Structured data sync**: entity records, changes, history, bulk files |
| Search by name | ✅ fuzzy (`minScore`) | ❌ no name search; filter by `id`, `list`, `program` |
| Search by ID number / crypto address, address, city | ✅ | ❌ |
| Response format | HTML (parsed by the SDK) | JSON and XML (official, structured) |
| Change tracking | List publication dates only | ✅ delta files per publication + publication history |
| Bulk downloads | ❌ | ✅ 28 official files (XML, CSV, fixed-field, ZIP) + custom datasets |
| Session handling | ASP.NET session handled automatically | Stateless plain `GET` requests |

They share the same OFAC record IDs, so you can search by name with `OFACSanctionsClient` and then load the official structured record with `client.sls.getEntity(match.id)`.

## API reference

### `new OFACSanctionsClient(options?)`

| Option | Type | Description |
| --- | --- | --- |
| `userAgent` | `string` | Custom `User-Agent` header. Defaults to `process.env.OFAC_USER_AGENT`, then a generic desktop browser User-Agent. |

The first request fetches the search page to obtain the ASP.NET session (`__VIEWSTATE`, cookies and the allowed filter values). The session is cached for 8 minutes and refreshed automatically.

### `client.search(params?)`

Returns `Promise<SearchResponse>`. All parameters are optional.

| Param | Type | Description |
| --- | --- | --- |
| `name` | `string` | Name to search (person, entity, vessel, aircraft). Enables fuzzy scoring. |
| `type` | `"Individual" \| "Entity" \| "Vessel" \| "Aircraft" \| string` | Record type, case-insensitive. |
| `idNumber` | `string` | ID number or digital currency address. |
| `address` | `string` | Street address fragment. |
| `city` | `string` | City. |
| `state` | `string` | US state abbreviation or province. |
| `country` | `string` | Country name as listed by OFAC, case-insensitive. |
| `list` | `"SDN" \| "Non-SDN" \| string` | Source list, case-insensitive. |
| `programs` | `string \| string[]` | One or more sanctions program codes, case-insensitive. |
| `minScore` | `number` | Minimum fuzzy-match score, 0–100. Defaults to `100`. |

```ts
interface SearchResponse {
  count: number;          // from the "Lookup Results: N Found" header
  matches: SearchMatch[];
}

interface SearchMatch {
  name: string;
  address: string;
  type: string;           // Individual | Entity | Vessel | Aircraft
  programs: string[];
  list: string;           // SDN | Non-SDN
  score: number | null;   // null when OFAC leaves the score blank (searches without a name)
  id: number;
  detailUrl: string;
}
```

> **Scores:** when a search does not include a `name` (for example only `type` + `programs`), OFAC does not compute a name similarity and leaves the score column blank. The SDK returns `score: null` in that case.

```ts
// Filter-only search
const vessels = await client.search({ type: "Vessel", programs: "CUBA" });
vessels.matches.forEach((m) => console.log(m.name, m.score)); // EBANO null ...

// Program on the Non-SDN list
const nonSdn = await client.search({ list: "Non-SDN", programs: "CMIC-EO13959" });

// Entities located in a country
const cubanEntities = await client.search({ type: "Entity", country: "Cuba" });
```

### `client.getDetails(id)`

Returns `Promise<EntityDetails>` for a numeric OFAC record ID (the `id` of a `SearchMatch`). Accepts `number | string`.

```ts
interface EntityDetails {
  id: number;
  layout: "Individual" | "Entity" | "Vessel" | "Aircraft" | "Unknown";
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

  identifications: Identification[]; // { type, id, country, issueDate, expireDate }
  aliases: Alias[];                  // { type, category, name }
  addresses: Address[];              // { address, city, stateProvince, postalCode, country }
  additionalFields: Record<string, string>;
}
```

#### The four detail layouts

| Layout | Example ID | Main fields populated |
| --- | --- | --- |
| `Individual` | `25079` | `lastName`, `firstName`, `title`, `dateOfBirth`, `placeOfBirth`, `nationality`, `citizenship` |
| `Entity` | `58359` | `entityName` |
| `Vessel` | `15049` | `vesselName`, `callSign`, `flag`, `tonnage`, `vesselType`, `grossRegisteredTonnage`, `owner` |
| `Aircraft` | `25512` | `entityName` (the aircraft name / tail number) |

```ts
const person = await client.getDetails(25079);
// person.layout === "Individual", person.lastName === "FLORES DE MADURO"

const vessel = await client.getDetails(15049);
// vessel.layout === "Vessel", vessel.vesselName === "FOREST", vessel.callSign === "T2DM4"

const aircraft = await client.getDetails(25512);
// aircraft.layout === "Aircraft", aircraft.entityName === "EP-CFD"
```

Use `details.layout` to narrow which fields are present.

### Catalog helpers

| Method | Returns |
| --- | --- |
| `client.getTypes()` | `Promise<string[]>`: `Aircraft`, `Entity`, `Individual`, `Vessel` |
| `client.getPrograms()` | `Promise<string[]>`: all program codes accepted by the form |
| `client.getCountries()` | `Promise<string[]>`: all country names accepted by the form |
| `client.getLists()` | `Promise<string[]>`: `Non-SDN`, `SDN` |
| `client.getListUpdates()` | `Promise<{ sdnListDate: string; nonSdnListDate: string }>` |
| `client.invalidateSession()` | `void`: forces a fresh session on the next call |

## Official SLS API: `OFACSlsClient`

```ts
import { OFACSlsClient } from "ofac-sanctions-sdk";

const sls = new OFACSlsClient();

const entity = await sls.getEntity(30629);          // parsed SlsEntity or null
const cuba = await sls.getEntities({ list: "SDN List", program: "CUBA" });
const latest = await sls.getLatestChanges();         // latest delta file
const pubs = await sls.getChangeHistory(2026, 12);   // publications in Dec 2026
```

You can also reach it from a search client: `new OFACSanctionsClient().sls`.

### `new OFACSlsClient(options?)`

| Option | Type | Description |
| --- | --- | --- |
| `userAgent` | `string` | Custom `User-Agent`. SLS responds **HTTP 403** to requests without a User-Agent, so the SDK always sends one. Defaults to `process.env.OFAC_USER_AGENT`, then `ofac-sanctions-sdk`. |
| `baseUrl` | `string` | Override the API base URL (default `https://sanctionslistservice.ofac.treas.gov`, also exported as `SLS_BASE_URL`). |
| `fetch` | `typeof fetch` | Custom `fetch` implementation (tests, proxies, custom agents). |

### Methods

| Method | Endpoint | Returns |
| --- | --- | --- |
| `alive()` | `GET /alive` | `Promise<boolean>`: `true` on HTTP 200 |
| `getSanctionsLists()` | `GET /sanctions-lists` | `Promise<string[]>`: the 8 list names, e.g. `"SDN List"`, `"CAPTA List"` |
| `getSanctionsPrograms()` | `GET /sanctions-programs` | `Promise<string[]>`: program codes, e.g. `"CUBA"` |
| `getEntity(id)` | `GET /entities/{id}` | `Promise<SlsEntity \| null>`: `null` if the id does not exist |
| `getEntityXml(id)` | `GET /entities/{id}` | `Promise<string>`: raw enhanced XML |
| `getEntityWithRaw(id)` | `GET /entities/{id}` | `Promise<{ entity, dataAsOf?, rawXml }>` |
| `getEntities(query?)` | `GET /entities?id=&list=&program=` | `Promise<SlsEntity[]>` |
| `getEntitiesWithRaw(query?)` | same | `Promise<{ entities, dataAsOf?, rawXml }>` |
| `getLatestChanges()` | `GET /changes/latest` | `Promise<SlsChangeDelta>` |
| `getChanges(publicationId)` | `GET /changes/{publication-id}` | `Promise<SlsChangeDelta>` (includes `publicationId`) |
| `getChangeHistory(year, month?, day?)` | `GET /changes/history/{year}[/{month}[/{day}]]` | `Promise<SlsPublication[]>`: `{ publicationID, datePublished }` |
| `downloadFile(filename)` | `GET /api/download/{filename}` | `Promise<SlsDownloadedFile>`: `{ filename, contentType, data: Uint8Array, byteLength, text() }` |
| `getCustomList(params)` | `GET /api/Customize/GetCustomizeList?listType=&publicationDate=` | `Promise<string>`: enhanced XML |

Notes verified against the live API:

- `/entities` filter names and values are case-insensitive. `list` must be a full list name from `getSanctionsLists()` (e.g. `"SDN List"`, not `"SDN"`); an unknown list or program returns HTTP 200 with an empty body, which the SDK returns as `[]`.
- Calling `getEntities()` without filters (or with only `list: "SDN List"`) downloads every entity (~100 MB). Filter by `program` or `id` when you can.
- `/changes/latest`, `/changes/{id}` and `/api/download/{filename}` redirect (HTTP 302) to OFAC's file storage; redirects are followed automatically.
- `getCustomList()` sends the verified query parameters `listType` (`SDN` or `CONS`) and optional `publicationDate` (`YYYY-MM-DD` or `MM/DD/YYYY`). `listType` values are case-sensitive on the server, so the SDK uppercases them. `extraParams` lets you pass additional query parameters.

### `SlsEntity`

```ts
interface SlsEntity {
  id: number;
  action?: "add" | "remove" | string; // delta files only; absent = modified
  identityId?: number;
  entityType?: "Individual" | "Entity" | "Vessel" | "Aircraft" | string;
  title?: string;
  remarks?: string;
  primaryName?: string;               // formattedFullName of the primary name
  sanctionsLists: { id?: number; refId?: number; name: string; datePublished?: string }[];
  sanctionsPrograms: { id?: number; refId?: number; name: string; action?: string }[];
  sanctionsTypes: { id?: number; refId?: number; name: string }[];
  legalAuthorities: { id?: number; refId?: number; name: string }[];
  names: SlsName[];                   // primary name + aliases, each with translations (scripts) and nameParts
  addresses: SlsAddress[];            // country + translations with addressParts (ADDRESS1, CITY, ...)
  features: SlsFeature[];             // Birthdate (with valueDate), Gender, Place of Birth, ...
  identityDocuments: SlsIdentityDocument[]; // passports, tax ids, crypto addresses, issue/expiration dates
  relationships: SlsRelationship[];   // links to other sanctioned entities
}
```

```ts
// Changes since the last publication
const delta = await sls.getLatestChanges();
for (const e of delta.entities) {
  console.log(e.action ?? "modified", e.id, e.primaryName ?? "");
}

// Save an official file
import { writeFile } from "node:fs/promises";
const file = await sls.downloadFile("SDN_ENHANCED.ZIP");
await writeFile(file.filename, file.data);

// Historical snapshot of the Consolidated (non-SDN) lists
const xml = await sls.getCustomList({ listType: "CONS", publicationDate: "2026-01-15" });
```

The 28 documented download file names are exported as `SLS_DOWNLOAD_FILENAMES` and typed as `SlsDownloadFilename`.

## Error handling

```ts
import {
  OFACSanctionsClient,
  OFACValidationError,
  OFACHTTPError,
} from "ofac-sanctions-sdk";

const client = new OFACSanctionsClient();

try {
  await client.search({ programs: "NOT-A-PROGRAM" });
} catch (err) {
  if (err instanceof OFACValidationError) {
    // A type, country, list or program is not one of the site's allowed values,
    // or minScore is outside 0–100. No search request is sent.
  } else if (err instanceof OFACHTTPError) {
    // The site returned an unexpected HTTP status (err.status) or redirect.
  } else {
    throw err; // network errors from fetch, etc.
  }
}
```

| Error | When |
| --- | --- |
| `OFACValidationError` | Invalid `type`, `country`, `list`, `programs`, or `minScore` outside 0–100 (search client); invalid id, publication id, year/month/day, file name, `listType` or `publicationDate` (SLS client). No request is sent. |
| `OFACHTTPError` | Unexpected HTTP status or redirect from OFAC. Has a `status` property (`0` when the network request itself failed). |

## Development

```bash
git clone https://github.com/santiagordz/ofac-sanctions-sdk.git
cd ofac-sanctions-sdk
npm install

npm run typecheck    # strict TypeScript checks (src + examples)
npm run build        # emits dist/ with .d.ts, declaration maps and source maps
npm test             # unit tests against saved HTML/XML fixtures (no network)
npm run test:live    # optional integration test against the live Sanctions List Search
npm run test:live:sls # optional integration test against the live SLS API
npm run example      # runs examples/basic.ts
npm run example:sls  # runs examples/sls-official-api.ts
```

The same commands work with `pnpm`, `yarn` and `bun` (e.g. `bun run test`).

## Disclaimer

- This is an **unofficial** open-source library. It is not affiliated with, endorsed by, or supported by the Office of Foreign Assets Control (OFAC) or the U.S. Department of the Treasury.
- `OFACSanctionsClient` relies on the HTML of the public web search tool, which OFAC may change at any time without notice. Parsing could break or return incomplete data.
- `OFACSlsClient` calls OFAC's documented public SLS API, but the response formats are not guaranteed to stay stable.
- Results are provided as-is, for informational purposes, and are **not** a substitute for official compliance screening or legal advice. Always verify against official OFAC sources.
- Please be considerate with request volume against the public website.

For **bulk or production screening**, use OFAC's official [Sanctions List Service](https://sanctionslist.ofac.treas.gov/), which publishes the full lists as downloadable files, including `sdn.xml` (SDN list) and the consolidated Non-SDN list (`cons_advanced.xml`).

The sanctions data is published by the U.S. government; this repository's code is MIT licensed.

## Contributing

Contributions are welcome. See [CONTRIBUTING.md](./CONTRIBUTING.md) and the [Code of Conduct](./CODE_OF_CONDUCT.md). For security issues, see [SECURITY.md](./SECURITY.md).

## License

[MIT](./LICENSE) © 2026 Santiago Rodriguez
