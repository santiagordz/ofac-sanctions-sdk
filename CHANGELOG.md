# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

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
