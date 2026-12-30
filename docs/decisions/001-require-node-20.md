# Require Node.js 20+

## Status

Accepted (commit `704b06b`, 2026-12-20).

## Context

The package initially mentioned broader Node support. Cheerio's dependency chain (including undici) and CI needs drove a floor of Node 20.

## Decision

Set `engines.node` to `>=20` and run CI on Node 20, 22, and 24.

## Consequences

- Installers on Node 18 and older are outside the supported range.
- Contributors should use Node 20+ locally (`CONTRIBUTING.md`).
- Source file headers that still say "Node 18+" are stale comments in code; behavior follows `package.json` engines and CI.
