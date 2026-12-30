# ofac-sanctions-sdk

Unofficial TypeScript client for two public OFAC services: the [Sanctions List Search](https://sanctionssearch.ofac.treas.gov/) web tool (`OFACSanctionsClient`) and the [Sanctions List Service (SLS) REST API](https://sanctionslistservice.ofac.treas.gov) (`OFACSlsClient`). For Node.js developers who need typed search, entity lookups, change tracking, or official list file downloads.

**Status:** published on npm as `ofac-sanctions-sdk` **0.2.0**. Requires **Node.js 20 or newer**. ESM only. One runtime dependency: [cheerio](https://cheerio.js.org/). Not affiliated with OFAC or the U.S. Department of the Treasury.

## Installation

```bash
npm install ofac-sanctions-sdk
```

## Example

```ts
import { OFACSanctionsClient } from "ofac-sanctions-sdk";

const client = new OFACSanctionsClient();
const results = await client.search({ name: "Maduro", minScore: 80 });
console.log(results.count);
console.log(results.matches[0].id, results.matches[0].name, results.matches[0].score);

const details = await client.getDetails(results.matches[0].id);
console.log(details.layout, details.lastName, details.firstName);
```

Result from a live run against the built package (values can change when OFAC updates the lists):

```text
19
25079 FLORES DE MADURO, Cilia Adela 100
Individual FLORES DE MADURO Cilia Adela
```

## Concepts and limits

- `OFACSanctionsClient` talks to the HTML search form. It manages an ASP.NET session, validates filters against the form options, and supports fuzzy name search with `minScore` (default `100`). Use it to search by name, type, ID or crypto address, address fields, country, list, or program.
- `OFACSlsClient` talks to the official SLS REST API (JSON and enhanced XML). Use it for structured entities, publication history, delta files, official downloads, and custom list snapshots. It has no name search.
- Both clients share the same OFAC record IDs. You can search with `OFACSanctionsClient` and then load `client.sls.getEntity(id)`.
- Search match `score` is `null` when the request has no `name`, because OFAC leaves the score blank.
- This SDK is unofficial. Search parsing depends on the public HTML. SLS response shapes can change. Results are not a substitute for official compliance screening or legal advice. Read [Unofficial status and data limits](https://github.com/santiagordz/ofac-sanctions-sdk/blob/main/docs/concepts/unofficial-status-and-limits.md), which includes OFAC's own warning about SLS data.

## Docs

- [Getting started](https://github.com/santiagordz/ofac-sanctions-sdk/blob/main/docs/getting-started.md)
- [Guides](https://github.com/santiagordz/ofac-sanctions-sdk/blob/main/docs/guides/README.md)
- [API reference](https://github.com/santiagordz/ofac-sanctions-sdk/blob/main/docs/reference/README.md)
- [Concepts](https://github.com/santiagordz/ofac-sanctions-sdk/blob/main/docs/concepts/README.md)
- [Troubleshooting](https://github.com/santiagordz/ofac-sanctions-sdk/blob/main/docs/troubleshooting.md)
- [Decisions](https://github.com/santiagordz/ofac-sanctions-sdk/blob/main/docs/decisions/README.md)
- [Changelog](https://github.com/santiagordz/ofac-sanctions-sdk/blob/main/CHANGELOG.md)
- [Contributing](https://github.com/santiagordz/ofac-sanctions-sdk/blob/main/CONTRIBUTING.md)
- [Security](https://github.com/santiagordz/ofac-sanctions-sdk/blob/main/SECURITY.md)
- Issues: [github.com/santiagordz/ofac-sanctions-sdk/issues](https://github.com/santiagordz/ofac-sanctions-sdk/issues)
- License: [MIT](https://github.com/santiagordz/ofac-sanctions-sdk/blob/main/LICENSE)
