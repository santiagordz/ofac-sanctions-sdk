# Getting started

Install the package, run one search, and load one details record.

## Requirements

- Node.js 20 or newer
- Network access to `sanctionssearch.ofac.treas.gov` for the search client

## Install

```bash
npm install ofac-sanctions-sdk
```

## Search and load details

```ts
import { OFACSanctionsClient } from "ofac-sanctions-sdk";

const client = new OFACSanctionsClient();

const results = await client.search({ name: "Maduro", minScore: 80 });
console.log(results.count);

const match = results.matches[0];
console.log(match.id, match.name, match.type, match.score);

const details = await client.getDetails(match.id);
console.log(details.layout, details.lastName, details.firstName);
```

Live result against the built package (list data can change):

```text
19
25079 FLORES DE MADURO, Cilia Adela Individual 100
Individual FLORES DE MADURO Cilia Adela
```

## Next steps

- Choose between the search client and the SLS client: [Two clients](./concepts/two-clients.md)
- Fuzzy scores and `null`: [Match scores](./concepts/match-scores.md)
- Task guides: [Guides](./guides/README.md)
- Full signatures: [API reference](./reference/README.md)
