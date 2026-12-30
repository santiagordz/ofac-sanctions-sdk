# Require Node.js 20 or newer

## Status

Accepted in commit `704b06b` (2026-12-20).

## Context

Version 0.1.0 declared Node.js 18 or newer and ran CI on Node.js 18, 20, and 22. The commit message gives the reason for the change as "cheerio/undici". In the lockfile at that commit, cheerio 1.2.0 and its dependency undici 7.30.5 both declare `node >=20.18.1`.

## Decision

Set `engines.node` to `>=20` and run CI on Node.js 20, 22, and 24.

## Consequences

Node.js 18 is no longer in the supported range or in CI.
