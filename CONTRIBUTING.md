# Contributing

## Develop

1. Fork and clone the repository.
2. Use Node.js 20 or newer (`package.json` engines field; CI runs 20, 22, and 24).
3. Install and create a branch:

```bash
npm install
git checkout -b my-change
```

## Test

Before opening a pull request:

```bash
npm run typecheck
npm run build
npm test
```

`npm test` builds `dist/` and runs the fixture tests under `tests/` with no network.

If you change HTTP requests or parsing, also run the optional live checks (they call OFAC over the network):

```bash
npm run test:live
npm run test:live:sls
```

Examples:

```bash
npm run example
npm run example:sls
```

The compiled `dist/` directory is committed so the package can be installed from GitHub without a build step. If you change `src/`, run `npm run build` and commit the updated `dist/` with the source.

## Guidelines

- Keep the runtime dependency footprint minimal (currently only `cheerio`; HTTP uses Node's built-in `fetch`).
- Keep the public API typed. Update `README.md`, `docs/`, and `CHANGELOG.md` when the public API changes.
- Add or update unit tests and fixtures for behavior changes. Fixtures must never contain cookies, session IDs, tokens, or captured HAR files.
- Never commit `.env` files, HAR captures, or credentials.
- Follow the [Code of Conduct](./CODE_OF_CONDUCT.md).

## Release

Releases are published through the GitHub Actions workflow in `.github/workflows/publish.yml`:

- On a published GitHub Release, or via workflow dispatch with an optional npm dist-tag (default `latest`).
- The job runs `npm publish --provenance --access public` after `npm ci`. The package `prepublishOnly` script runs `clean`, `typecheck`, and `test`.

Do not publish from a developer machine as part of ordinary contributions. Bump the version and changelog in the release change set that the maintainer cuts.

## Bugs

Open an issue with the bug report template. Include the SDK version, Node.js version, the parameters you used, and the observed versus expected result.
