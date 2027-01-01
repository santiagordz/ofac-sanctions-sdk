import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));

test("package.json declares ESM-only export map pointing at dist", () => {
  assert.equal(pkg.type, "module");
  assert.equal(pkg.main, "./dist/index.js");
  assert.equal(pkg.types, "./dist/index.d.ts");
  assert.equal(pkg.exports["."].import, "./dist/index.js");
  assert.equal(pkg.exports["."].types, "./dist/index.d.ts");
  assert.equal(pkg.engines.node, ">=20");
});

test("ESM import of built entry resolves the public constructors", async () => {
  const mod = await import("../../dist/index.js");
  assert.equal(typeof mod.OFACSanctionsClient, "function");
  assert.equal(typeof mod.OFACSlsClient, "function");
});

test("Node require() of the built package resolves on current Node (require ESM)", () => {
  // README/package claim ESM only; Node 20.19+/22+ can still require() many ESM graphs.
  const require = createRequire(import.meta.url);
  const mod = require("../../dist/index.js");
  assert.equal(typeof mod.OFACSanctionsClient, "function");
  assert.equal(typeof mod.OFACSlsClient, "function");
});
