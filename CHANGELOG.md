# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.2.1] - 2026-12-30

### Changed

- Documentation reorganized to the project documentation standard (`README.md`, `CONTRIBUTING.md`, `SECURITY.md`, and `docs/`).

## [0.2.0] - 2026-12-21

### Added

- `OFACSlsClient`: typed client for the official OFAC Sanctions List Service (SLS) REST API (`https://sanctionslistservice.ofac.treas.gov`).
  - `alive()`, `getSanctionsLists()`, `getSanctionsPrograms()`.
  - `getEntity(id)`, `getEntityXml(id)`, `getEntityWithRaw(id)`, `getEntities({ id, list, program })`, `getEntitiesWithRaw(...)`.
  - `getLatestChanges()`, `getChanges(publicationId)`, `getChangeHistory(year, month?, day?)`.
  - `downloadFile(filename)` for the 28 official list files, `getCustomList({ listType, publicationDate })`.
  - Options: `userAgent`, `baseUrl`, custom `fetch`.
- `client.sls`: lazy `OFACSlsClient` on `OFACSanctionsClient`.
- SLS types (`SlsEntity`, `SlsName`, `SlsTranslation`, `SlsFeature`, `SlsChangeDelta`, `SlsPublication`, `SlsDownloadFilename`, ...), `SLS_BASE_URL` and `SLS_DOWNLOAD_FILENAMES`.
- XML parsing with the existing `cheerio` dependency (no new runtime dependencies).
- Example `examples/sls-official-api.ts` and live test `npm run test:live:sls`.

### Changed

- README documents both clients side by side and installation from npm.

## [0.1.0] - 2026-12-20

### Added

- Initial public release of the TypeScript SDK for the OFAC Sanctions List Search.
- `search()` with name, type, ID / digital currency address, address, city, state, country, list, program(s) and minimum score filters.
- `getDetails()` supporting all four record layouts: Individual, Entity, Vessel and Aircraft.
- Catalog helpers: `getTypes()`, `getPrograms()`, `getCountries()`, `getLists()`, `getListUpdates()`.
- `OFACValidationError` and `OFACHTTPError` error classes.
- ESM package with TypeScript declarations, unit tests with HTML fixtures, live integration test, and CI.

### Changed

- `SearchMatch.score` is now `number | null`: searches without a `name` return `null` instead of `0` when OFAC leaves the score blank.

[0.1.0]: https://github.com/santiagordz/ofac-sanctions-sdk/releases/tag/v0.1.0
[0.2.0]: https://github.com/santiagordz/ofac-sanctions-sdk/releases/tag/v0.2.0
[0.2.1]: https://github.com/santiagordz/ofac-sanctions-sdk/releases/tag/v0.2.1
