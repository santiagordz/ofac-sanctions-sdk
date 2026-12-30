# Read SLS entities

Use `OFACSlsClient` for official enhanced-XML entity records from the Sanctions List Service API.

## One entity

```ts
import { OFACSlsClient } from "ofac-sanctions-sdk";

const sls = new OFACSlsClient();
const entity = await sls.getEntity(30629);
console.log(entity?.primaryName, entity?.entityType, entity?.sanctionsPrograms.map((p) => p.name));
```

Live output:

```text
KAVE COFFEE S.A. Entity [ 'CUBA' ]
```

For an unknown id, SLS returns XML with no entities and `getEntity()` returns `null`. It does not throw.

## Filter by list and program

`list` must be a full name from `getSanctionsLists()` (for example `"SDN List"`, not `"SDN"`). An unknown list or program yields HTTP 200 with an empty body; the SDK returns `[]`.

```ts
const cuba = await sls.getEntities({ list: "SDN List", program: "CUBA" });
console.log(cuba.length);
console.log(cuba[0]?.id, cuba[0]?.primaryName);
```

Live output:

```text
77
30629 KAVE COFFEE S.A.
```

## Caution

Calling `getEntities()` with no filters downloads every entity (on the order of ~100 MB per the client docs in `src/sls-client.ts`). Prefer `id`, `list`, and/or `program`.

OFAC includes a usage warning in this data. See [OFAC's warning about SLS data](../concepts/unofficial-status-and-limits.md#ofacs-warning-about-sls-data).

## Related

- [OFACSlsClient reference](../reference/ofac-sls-client.md)
- [SlsEntity](../reference/sls-types.md#slsentity)
