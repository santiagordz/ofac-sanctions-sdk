# ofac-sanctions-sdk

[![CI](https://github.com/santiagordz/ofac-sanctions-sdk/actions/workflows/ci.yml/badge.svg)](https://github.com/santiagordz/ofac-sanctions-sdk/actions/workflows/ci.yml)
[![npm version](https://img.shields.io/npm/v/ofac-sanctions-sdk.svg)](https://www.npmjs.com/package/ofac-sanctions-sdk)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![Node.js >= 18](https://img.shields.io/badge/node-%3E%3D18-brightgreen.svg)](https://nodejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6.svg)](https://www.typescriptlang.org/)

An unofficial, fully typed **TypeScript SDK** for the public [OFAC Sanctions List Search](https://sanctionssearch.ofac.treas.gov/) maintained by the U.S. Department of the Treasury's Office of Foreign Assets Control (OFAC).

Search the SDN and Non-SDN lists by name, type, ID / crypto address, address, country, list and sanctions program, and fetch the full record for any result, with a single dependency ([cheerio](https://cheerio.js.org/)) and Node 20+ built-in `fetch`. Works with **npm, pnpm, yarn and bun**.

> **Unofficial project.** This SDK is not affiliated with, endorsed by, or supported by OFAC or the U.S. Department of the Treasury. See [Disclaimer](#disclaimer).

## Features

- 🔎 `search()` with every filter of the official web form: name, type, ID number / digital currency address, address, city, state, country, list, program(s) and minimum match score.
- 📄 `getDetails()` parses all four record layouts: **Individual**, **Entity**, **Vessel** and **Aircraft** (identifications, aliases, addresses, programs, remarks).
- 🗂️ Catalog helpers: `getTypes()`, `getPrograms()`, `getCountries()`, `getLists()`, `getListUpdates()`.
- ✅ Input validation against the site's own dropdown values; invalid filters throw `OFACValidationError`.
- 🔐 No API key or credentials: the SDK manages the ASP.NET session automatically.
- 📦 ESM, strict TypeScript, bundled `.d.ts` declarations and source maps.

## Installation

### From npm (once published)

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

Requires Node.js 18 or newer (or a current Bun runtime).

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

More in [`examples/basic.ts`](./examples/basic.ts).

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
| `OFACValidationError` | Invalid `type`, `country`, `list`, `programs`, or `minScore` outside 0–100. |
| `OFACHTTPError` | Unexpected HTTP status or redirect from the OFAC site. Has a `status` property. |

## Development

```bash
git clone https://github.com/santiagordz/ofac-sanctions-sdk.git
cd ofac-sanctions-sdk
npm install

npm run typecheck    # strict TypeScript checks (src + examples)
npm run build        # emits dist/ with .d.ts, declaration maps and source maps
npm test             # unit tests against saved HTML fixtures (no network)
npm run test:live    # optional integration test against the live OFAC site
npm run example      # runs examples/basic.ts
```

The same commands work with `pnpm`, `yarn` and `bun` (e.g. `bun run test`).

## Disclaimer

- This is an **unofficial** open-source library. It is not affiliated with, endorsed by, or supported by the Office of Foreign Assets Control (OFAC) or the U.S. Department of the Treasury.
- It relies on the HTML of the public web search tool, which OFAC may change at any time without notice. Parsing could break or return incomplete data.
- Results are provided as-is, for informational purposes, and are **not** a substitute for official compliance screening or legal advice. Always verify against official OFAC sources.
- Please be considerate with request volume against the public website.

For **bulk or production screening**, use OFAC's official [Sanctions List Service](https://sanctionslist.ofac.treas.gov/), which publishes the full lists as downloadable files, including `sdn.xml` (SDN list) and the consolidated Non-SDN list (`cons_advanced.xml`).

The sanctions data is published by the U.S. government; this repository's code is MIT licensed.

## Contributing

Contributions are welcome. See [CONTRIBUTING.md](./CONTRIBUTING.md) and the [Code of Conduct](./CODE_OF_CONDUCT.md). For security issues, see [SECURITY.md](./SECURITY.md).

## License

[MIT](./LICENSE) © 2026 Santiago Rodriguez
