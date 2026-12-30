# Errors

Exported from `src/errors.ts`.

## `OFACValidationError`

```ts
class OFACValidationError extends Error {
  constructor(message: string);
  name: "OFACValidationError";
}
```

Thrown when a parameter fails client-side validation. No HTTP request is sent for that call (search validation runs after the homepage session fetch when catalogs are needed; SLS validation of ids and dates runs before any SLS request).

### Search client (`OFACSanctionsClient.search`)

- `type`, `country`, `list`, or `programs` not in the homepage option lists
- `minScore` outside 0–100

### SLS client (`OFACSlsClient`)

- Non-positive or non-integer entity / publication ids
- Empty `list` or `program` strings in `getEntities`
- Invalid `getChangeHistory` year, month, day, or day without month
- Empty or path-like download filenames
- Invalid `getCustomList` `listType` or `publicationDate`

## `OFACHTTPError`

```ts
class OFACHTTPError extends Error {
  readonly status: number;
  constructor(status: number, message: string);
  name: "OFACHTTPError";
}
```

Thrown when an HTTP response is unexpected, or (for SLS) when `fetch` itself fails.

| Client | Typical cases | `status` |
| --- | --- | --- |
| Search | Homepage or search POST not OK; unexpected redirect | HTTP status from the response |
| SLS | Non-OK response; invalid JSON array body; network failure | Response status, or `0` when the network request failed |

### Example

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
    // Invalid filter; search POST was not sent.
  } else if (err instanceof OFACHTTPError) {
    // Unexpected HTTP status (err.status).
  } else {
    throw err;
  }
}
```

Search-client network failures from the platform `fetch` are not wrapped in `OFACHTTPError`; they propagate as the underlying error. SLS wraps network failures as `OFACHTTPError` with `status: 0`.
