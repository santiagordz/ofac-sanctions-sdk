# Match scores

`SearchMatch.score` is `number | null`.

## When it is a number

Searches that include a `name` get a fuzzy-match score from OFAC (0–100). The SDK parses the score column as an integer.

`minScore` on `search()` is the form's slider threshold. Default is `100`. Values outside 0–100 throw `OFACValidationError` before the POST.

## When it is `null`

If the search has no `name` (only filters such as type and program), OFAC leaves the score column blank. The SDK returns `score: null` instead of inventing `0` (`src/types.ts`, `src/client.ts` parse path, and `tests/search.test.mjs`).
