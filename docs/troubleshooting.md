# Troubleshooting

## Symptom: `OFACValidationError` on search

**Cause:** `type`, `country`, `list`, or `programs` is not in the homepage dropdown values, or `minScore` is outside 0–100.

**Fix:** Call `getTypes()`, `getCountries()`, `getLists()`, or `getPrograms()` and use those strings (case-insensitive). Keep `minScore` between 0 and 100. No search POST is sent when validation fails.

## Symptom: `OFACValidationError` on SLS calls

**Cause:** Invalid entity or publication id, empty list/program, bad history calendar args, unsafe download filename, or invalid `listType` / `publicationDate`.

**Fix:** Use a positive integer id; non-empty list and program names; year 1000–9999 with month 1–12 and day 1–31; `listType` `SDN` or `CONS`; dates as `YYYY-MM-DD` or `MM/DD/YYYY`.

## Symptom: SLS HTTP 403

**Cause:** SLS rejects requests that have no User-Agent. This happens when `userAgent` or `OFAC_USER_AGENT` is an empty string, or when a custom `fetch` drops the header.

**Fix:** Unset the empty value so the default (`ofac-sanctions-sdk`) applies, or set a non-empty one. Keep the header in a custom `fetch`.

## Symptom: `getEntities({ list: "SDN" })` returns `[]`

**Cause:** `list` must be the full SLS list name (for example `"SDN List"`). Unknown names return HTTP 200 with an empty body; the SDK returns an empty array.

**Fix:** Call `getSanctionsLists()` and pass one of those names.

## Symptom: `getDetails()` returns `layout: "Unknown"` and empty fields

**Cause:** The page has no record for that id. The client does not validate the id or throw in this case.

**Fix:** Pass the `id` of a `SearchMatch`, and check `layout` before you use the result.

## Symptom: search redirects or intermittent failures

**Cause:** Expired ASP.NET session can redirect to `error.aspx`.

**Fix:** The client retries once after refreshing the session. Call `invalidateSession()` after long pauses if you still see failures.

## Symptom: `OFACHTTPError` with `status: 0` (SLS)

**Cause:** The underlying `fetch` threw (network down, DNS, TLS).

**Fix:** Check connectivity to `sanctionslistservice.ofac.treas.gov`. Search-client network errors are not wrapped this way; they surface as the original `fetch` error.

## Symptom: very large /entities response

**Cause:** `getEntities()` with no filters requests the full entity set.

**Fix:** Pass `id`, `list`, and/or `program`.

## Symptom: `score` is `null`

**Cause:** Searches without a `name` leave OFAC's score column blank.

**Fix:** Expected. See [Match scores](./concepts/match-scores.md).
