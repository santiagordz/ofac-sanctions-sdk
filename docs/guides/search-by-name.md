# Search by name

Use `OFACSanctionsClient.search()` with a `name` and optional `minScore` for fuzzy matching on the Sanctions List Search form.

## Steps

```ts
import { OFACSanctionsClient } from "ofac-sanctions-sdk";

const client = new OFACSanctionsClient();
const results = await client.search({ name: "Maduro", minScore: 80 });

console.log(results.count);
for (const match of results.matches.slice(0, 3)) {
  console.log(match.id, match.name, match.programs.join(", "), match.score);
}
```

Live output (truncated; list data can change):

```text
19
25079 FLORES DE MADURO, Cilia Adela VENEZUELA 100
26946 MADURO GUERRA, Nicolas Ernesto VENEZUELA 100
22790 MADURO MOROS, Nicolas IRAN-CON-ARMS-EO, VENEZUELA 100
```

## Notes

- `minScore` defaults to `100` if omitted (`src/client.ts`).
- `type`, `country`, `list`, and `programs` are case-insensitive and must match the form's option lists, or the client throws `OFACValidationError` before POST.
- See [`search()`](../reference/ofac-sanctions-client.md#searchparams) and [Match scores](../concepts/match-scores.md).
