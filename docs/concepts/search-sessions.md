# Search sessions

`OFACSanctionsClient` needs ASP.NET session state from the search homepage before it can POST a search or load catalogs.

## What is cached

On the first call (or after expiry), the client GETs `/`, stores cookies, `__VIEWSTATE`, `__VIEWSTATEGENERATOR`, the AjaxControlToolkit hidden field, dropdown option lists, and list update dates. The cache TTL is eight minutes (`SESSION_TTL_MS` in `src/client.ts`).

## Refresh behavior

- After the TTL, the next call fetches a fresh homepage.
- `invalidateSession()` clears the cache and cookies so the next call refreshes immediately.
- If a search POST redirects to `error.aspx`, the client clears the session and retries the search once.

`OFACSlsClient` does not use this session. It only needs a User-Agent header.
