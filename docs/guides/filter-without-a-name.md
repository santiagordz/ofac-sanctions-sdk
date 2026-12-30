# Filter without a name

Search by type, program, list, country, or other filters without a `name`. OFAC does not compute a similarity score in that case; the SDK sets `score` to `null`.

## Steps

```ts
import { OFACSanctionsClient } from "ofac-sanctions-sdk";

const client = new OFACSanctionsClient();
const vessels = await client.search({ type: "Vessel", programs: "CUBA" });

console.log(vessels.count);
for (const match of vessels.matches) {
  console.log(match.id, match.name, match.score);
}
```

Live output:

```text
3
4243 EBANO null
4238 MAR AZUL null
4249 TIFON null
```

## Notes

- Catalog helpers `getTypes()`, `getPrograms()`, `getCountries()`, and `getLists()` return the allowed filter values from the homepage.
- Invalid filter values throw `OFACValidationError` with no search POST.
