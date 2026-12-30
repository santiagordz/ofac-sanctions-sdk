# `OFACSlsClient`

Typed client for the official OFAC Sanctions List Service REST API. Source: `src/sls-client.ts`. Types: [sls-types.md](./sls-types.md). Constants: [constants.md](./constants.md). Errors: [errors.md](./errors.md).

```ts
import { OFACSlsClient } from "ofac-sanctions-sdk";

const sls = new OFACSlsClient(options?: OFACSlsClientOptions);
```

## Constructor options

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `userAgent` | `string` | `process.env.OFAC_USER_AGENT`, else `"ofac-sanctions-sdk"` | Always sent; SLS returns HTTP 403 without a User-Agent |
| `baseUrl` | `string` | `SLS_BASE_URL` (`https://sanctionslistservice.ofac.treas.gov`) | Trailing slashes stripped |
| `fetch` | `typeof fetch` | global `fetch` | Custom implementation for tests or proxies |

## `alive()`

```ts
alive(): Promise<boolean>
```

`GET /alive`. Returns `true` when the status is 200. Returns `false` on any other status or on network error (does not throw).

## `getSanctionsLists()`

```ts
getSanctionsLists(): Promise<string[]>
```

`GET /sanctions-lists`. Returns the JSON array of list names (eight names in the saved fixture, including `"SDN List"` and `"CAPTA List"`).

**Throws:** `OFACHTTPError` on non-OK HTTP, invalid JSON, or a non-array JSON body.

## `getSanctionsPrograms()`

```ts
getSanctionsPrograms(): Promise<string[]>
```

`GET /sanctions-programs`. Returns program code strings.

**Throws:** same as `getSanctionsLists()`.

## `getEntities(params?)`

```ts
getEntities(params?: SlsEntitiesQuery): Promise<SlsEntity[]>
```

`GET /entities` with optional query `id`, `list`, `program`. Returns parsed entities only.

| Param | Type | Notes |
| --- | --- | --- |
| `id` | `number \| string` | Positive integer; validated before request |
| `list` | `string` | Non-empty; use a full name from `getSanctionsLists()` |
| `program` | `string` | Non-empty; use a code from `getSanctionsPrograms()` |

Empty response body → `[]`. Without filters the server can return the full dataset (~100 MB per source comment).

**Throws:** `OFACValidationError` on bad params; `OFACHTTPError` on HTTP or network failure.

## `getEntitiesWithRaw(params?)`

```ts
getEntitiesWithRaw(params?: SlsEntitiesQuery): Promise<SlsEntitiesResult>
```

Same request as `getEntities`, plus `rawXml` and optional `dataAsOf`.

## `getEntity(id)`

```ts
getEntity(id: number | string): Promise<SlsEntity | null>
```

`GET /entities/{id}`. Returns the parsed entity, or `null` when the body is empty or contains no entities.

**Throws:** `OFACValidationError` if `id` is not a positive integer; `OFACHTTPError` on HTTP or network failure.

## `getEntityWithRaw(id)`

```ts
getEntityWithRaw(id: number | string): Promise<SlsEntityResult>
```

Same as `getEntity`, plus `rawXml` and optional `dataAsOf`. `entity` may be `null`.

## `getEntityXml(id)`

```ts
getEntityXml(id: number | string): Promise<string>
```

Returns the raw XML body for `GET /entities/{id}` (same validation and errors as above).

## `getLatestChanges()`

```ts
getLatestChanges(): Promise<SlsChangeDelta>
```

`GET /changes/latest`. Parses the delta XML. Does not set `publicationId` on the result.

**Throws:** `OFACHTTPError` on failure.

## `getChanges(publicationId)`

```ts
getChanges(publicationId: number | string): Promise<SlsChangeDelta>
```

`GET /changes/{publication-id}`. Sets `publicationId` on the returned delta.

**Throws:** `OFACValidationError` for invalid ids; `OFACHTTPError` when the server rejects the id (for example HTTP 400).

## `getChangeHistory(year, month?, day?)`

```ts
getChangeHistory(year: number, month?: number, day?: number): Promise<SlsPublication[]>
```

`GET /changes/history/{year}[/{month}[/{day}]]`. Month and day are zero-padded in the path. `day` requires `month`.

| Arg | Rules |
| --- | --- |
| `year` | Integer 1000–9999 |
| `month` | Optional integer 1–12 |
| `day` | Optional integer 1–31; requires `month` |

**Throws:** `OFACValidationError` on bad calendar args; `OFACHTTPError` on HTTP or JSON failures.

## `downloadFile(filename)`

```ts
downloadFile(filename: SlsDownloadFilename): Promise<SlsDownloadedFile>
```

`GET /api/download/{filename}` with redirects followed.

**Validation:** non-empty string matching `^[A-Za-z0-9._-]+$` and not containing `..`.

**Returns:** `{ filename, contentType, data, byteLength, text(encoding?) }`.

**Throws:** `OFACValidationError` on bad filename; `OFACHTTPError` on HTTP errors (unknown files can be HTTP 400).

## `getCustomList(params)`

```ts
getCustomList(params: SlsCustomListParams): Promise<string>
```

`GET /api/Customize/GetCustomizeList` with query parameters.

| Param | Type | Notes |
| --- | --- | --- |
| `listType` | `"SDN" \| "CONS" \| string` | Required; trimmed and uppercased; only `SDN` and `CONS` accepted after uppercasing |
| `publicationDate` | `string` | Optional; `YYYY-MM-DD` or `MM/DD/YYYY`; normalized to `YYYY-MM-DD` |
| `extraParams` | `Record<string, string>` | Optional; merged into the query except keys `listType` and `publicationDate` |

**Returns:** enhanced XML string body.

**Throws:** `OFACValidationError` on missing/invalid params or impossible dates; `OFACHTTPError` on HTTP or network failure.
