# Two clients

The package exports two clients for two different OFAC public services. They share OFAC record IDs but not request styles or response formats.

## `OFACSanctionsClient`

- Service: Sanctions List Search at `https://sanctionssearch.ofac.treas.gov/`
- Transport: ASP.NET WebForms HTML (GET homepage, POST search, GET Details.aspx)
- Strength: live screening by name with fuzzy `minScore`, plus form filters (type, ID or crypto address, address, city, state, country, list, programs)
- Session: cookies and view state cached for eight minutes
- Parsing: cheerio over HTML panels

## `OFACSlsClient`

- Service: Sanctions List Service API at `https://sanctionslistservice.ofac.treas.gov` (`SLS_BASE_URL`)
- Transport: plain GET requests returning JSON or enhanced XML
- Strength: structured entities, catalogs, change history, delta files, official downloads, custom list XML
- No name search and no fuzzy score
- Stateless; always sends a `User-Agent` (SLS returns HTTP 403 without one)

## Bridge

`OFACSanctionsClient` exposes `client.sls`, a lazily created `OFACSlsClient` that reuses the search client's User-Agent (`src/client.ts`).
