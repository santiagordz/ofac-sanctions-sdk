# Load a search record's details

Call `getDetails(id)` with a numeric OFAC record ID from a `SearchMatch`, or a string that parses as that id.

## Steps

```ts
import { OFACSanctionsClient } from "ofac-sanctions-sdk";

const client = new OFACSanctionsClient();
const details = await client.getDetails(25079);
console.log(details.layout, details.lastName, details.firstName, details.programs);
```

Live output:

```text
Individual FLORES DE MADURO Cilia Adela [ 'VENEZUELA' ]
```

The repository example `examples/basic.ts` loads the other layouts. Excerpt from its live output:

```text
Details 58359: layout=Entity name=VAST MART SDN BHD programs=IFSR, NPWMD
Details 15049: layout=Vessel name=FOREST programs=IRAN
Details 25512: layout=Aircraft name=EP-CFD programs=IRAN
```

## Notes

- Use `details.layout` to see which optional name fields are populated (`Individual`, `Entity`, `Vessel`, `Aircraft`, or `Unknown`).
- For the official structured XML record of the same id, use `OFACSlsClient.getEntity(id)` ([guide](./combine-search-and-sls.md)).
- Field reference: [EntityDetails](../reference/types.md#entitydetails).
