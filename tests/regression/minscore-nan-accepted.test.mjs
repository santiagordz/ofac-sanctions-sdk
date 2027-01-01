import { test, afterEach } from "node:test";
import assert from "node:assert/strict";
import { OFACSanctionsClient, OFACValidationError } from "../../dist/index.js";
import { fixture, mockFetch } from "../helpers.mjs";

/**
 * BUG: minScore validation only checks `minScore < 0 || minScore > 100`.
 * NaN and non-numeric values pass that check (relational comparisons with NaN
 * are false), so the client POSTs Slider1=NaN / "true" / "[object Object]".
 * Docs (docs/concepts/match-scores.md, docs/reference/ofac-sanctions-client.md)
 * say values outside 0–100 throw OFACValidationError before the POST.
 * Likely location: src/client.ts doSearch() minScore check (~lines 325–328).
 */
let mock;
afterEach(() => mock?.restore());

test("regression: minScore NaN must throw OFACValidationError and must not POST", async () => {
  mock = mockFetch({ search: fixture("search_maduro_80.html") });
  const client = new OFACSanctionsClient();
  await assert.rejects(
    () => client.search({ name: "Maduro", minScore: Number.NaN }),
    OFACValidationError
  );
  assert.equal(mock.calls.filter((c) => c.method === "POST").length, 0);
});

test("regression: non-numeric minScore values must throw OFACValidationError", async () => {
  mock = mockFetch({ search: fixture("search_maduro_80.html") });
  const client = new OFACSanctionsClient();
  for (const bad of [true, false, "50", {}, [], ""]) {
    await assert.rejects(
      () => client.search({ name: "Maduro", minScore: bad }),
      OFACValidationError,
      `expected reject for ${JSON.stringify(bad)}`
    );
  }
  assert.equal(mock.calls.filter((c) => c.method === "POST").length, 0);
});
