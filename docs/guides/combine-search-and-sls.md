# Combine search with SLS

Search by name with `OFACSanctionsClient`, then load the official structured record with the same id through `client.sls` (a lazy `OFACSlsClient` that reuses the search client's User-Agent).

## Steps

```ts
import { OFACSanctionsClient } from "ofac-sanctions-sdk";

const search = new OFACSanctionsClient();
const hits = await search.search({ name: "Maduro", minScore: 80 });
const official = await search.sls.getEntity(hits.matches[0].id);
console.log(hits.matches[0].id, official?.primaryName);
```

Live output:

```text
25079 FLORES DE MADURO, Cilia Adela
```

## When to combine

- Need fuzzy name matching or address and ID filters: start with the search client.
- Need enhanced XML fields (features, identity documents, relationships, legal authorities): finish with SLS.
- Need bulk sync or deltas only: use `OFACSlsClient` alone ([two clients](../concepts/two-clients.md)).
