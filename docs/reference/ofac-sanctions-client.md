# `OFACSanctionsClient`

Unofficial client for the OFAC Sanctions List Search HTML tool. Source: `src/client.ts`. Options and result types: [types.md](./types.md). Errors: [errors.md](./errors.md).

```ts
import { OFACSanctionsClient } from "ofac-sanctions-sdk";

const client = new OFACSanctionsClient(options?: OFACSanctionsClientOptions);
```

## Constructor options

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `userAgent` | `string` | `process.env.OFAC_USER_AGENT`, else a fixed Chrome-like desktop User-Agent string in `src/client.ts` | Sent on every request |

## `sls`

```ts
get sls(): OFACSlsClient
```

Lazy `OFACSlsClient` created on first access with `{ userAgent: this.userAgent }`. Same instance on later access.

## `search(params?)`

```ts
search(params?: SearchParams): Promise<SearchResponse>
```

Posts the search form. All fields on `SearchParams` are optional.

| Param | Type | Default | Validation |
| --- | --- | --- | --- |
| `name` | `string` | `""` on the form | Free text |
| `type` | `SdnType \| string` | empty (all) | Case-insensitive; must be in homepage type list |
| `idNumber` | `string` | `""` | Free text (ID number or digital currency address) |
| `address` | `string` | `""` | Free text |
| `city` | `string` | `""` | Free text |
| `state` | `string` | `""` | Free text |
| `country` | `string` | empty | Case-insensitive; must be in homepage country list |
| `list` | `ListName \| string` | empty | Case-insensitive; must be in homepage list options |
| `programs` | `string \| string[]` | none selected | Each value case-insensitive; must be in homepage program list |
| `minScore` | `number` | `100` | Must be between 0 and 100 inclusive |

**Returns:** `Promise<SearchResponse>` with `count` (from the "Lookup Results: N Found" header) and `matches` parsed from the results table in that HTML response.

**Throws:**

- `OFACValidationError` for invalid `type`, `country`, `list`, `programs`, or `minScore`
- `OFACHTTPError` on unexpected HTTP status or redirect
- Underlying `fetch` errors on network failure (not wrapped)

On redirect to `error.aspx`, refreshes the session and retries once.

## `getDetails(id)`

```ts
getDetails(id: number | string): Promise<EntityDetails>
```

GETs `Details.aspx?id=...` after ensuring a session. String ids are passed through `parseInt(id, 10)`.

**Returns:** `Promise<EntityDetails>` for the four layouts Individual, Entity, Vessel, and Aircraft (see [EntityDetails](./types.md#entitydetails)).

The client does not validate `id` and does not throw for an id that has no record. In a live check, `getDetails(999999999)` resolved with `layout: "Unknown"`, empty strings, and empty arrays. Check `layout` before you use the result.

**Throws:** `OFACHTTPError` when the homepage or details response is not OK. Network errors from `fetch` are not wrapped.

## Catalog helpers

Each method ensures a session, then returns a copy of cached homepage data. **Throws:** `OFACHTTPError` when the homepage response is not OK. Network errors from `fetch` are not wrapped.

| Method | Signature | Returns |
| --- | --- | --- |
| `getTypes` | `(): Promise<string[]>` | Type option values excluding empty/"All" entries from the select (fixture order: Aircraft, Entity, Individual, Vessel) |
| `getPrograms` | `(): Promise<string[]>` | Program codes from the form |
| `getCountries` | `(): Promise<string[]>` | Country names from the form |
| `getLists` | `(): Promise<string[]>` | List values (for example `Non-SDN`, `SDN`) |
| `getListUpdates` | `(): Promise<ListUpdateInfo>` | `{ sdnListDate, nonSdnListDate }` raw date strings from the homepage labels |

## `invalidateSession()`

```ts
invalidateSession(): void
```

Clears cached session state and cookies. The next API call fetches a fresh homepage.
