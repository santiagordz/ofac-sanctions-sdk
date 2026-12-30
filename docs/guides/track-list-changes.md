# Track list changes

Use SLS publication history and delta endpoints to see what changed between publications.

## History

```ts
import { OFACSlsClient } from "ofac-sanctions-sdk";

const sls = new OFACSlsClient();
const history = await sls.getChangeHistory(2026, 12);
console.log(history.map((p) => p.publicationID).join(", "));
```

Live output for December 2026:

```text
1126, 1125, 1123, 1121, 1120, 1119, 1118, 1116, 1115
```

Month and day are optional. Day requires month. Invalid year, month, or day throws `OFACValidationError` before any request.

## Latest delta

```ts
const latest = await sls.getLatestChanges();
const added = latest.entities.filter((e) => e.action === "add").length;
const removed = latest.entities.filter((e) => e.action === "remove").length;
const modified = latest.entities.filter((e) => !e.action).length;
console.log(latest.datePublished, latest.publicationType, added, removed, modified);
```

Live output:

```text
2026-12-18T00:00:00-05:00 Standard Action 33 15 2
```

In delta files, `action` of `"add"` or `"remove"` marks the entity; when `action` is absent the entity was modified. Nested elements can also carry `action`.

## Delta by publication id

```ts
const byId = await sls.getChanges(history[0].publicationID);
console.log(byId.publicationId, byId.entities.length);
```

Live output:

```text
1126 50
```

Unknown publication ids throw `OFACHTTPError` (live example: HTTP 400).
