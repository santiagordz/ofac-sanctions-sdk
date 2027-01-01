import { test, afterEach } from "node:test";
import assert from "node:assert/strict";
import { OFACSanctionsClient } from "../../dist/index.js";
import { fixture, mockFetch } from "../helpers.mjs";

let mock;
afterEach(() => mock?.restore());

test("parses 1000 mocked Maduro search pages under a soft local budget", async () => {
  mock = mockFetch({ search: fixture("search_maduro_80.html") });
  const client = new OFACSanctionsClient();
  // Warm session once so the loop measures POST+parse, not homepage setup.
  await client.search({ name: "Maduro", minScore: 80 });

  const n = 1000;
  const t0 = performance.now();
  let last;
  for (let i = 0; i < n; i++) {
    last = await client.search({ name: "Maduro", minScore: 80 });
  }
  const elapsed = performance.now() - t0;
  const avg = elapsed / n;

  assert.equal(last.count, 19);
  assert.equal(last.matches[0].id, 25079);
  // Soft guard: fixture parse should stay well under 50ms/search on CI hardware.
  assert.ok(avg < 50, `avg ${avg.toFixed(2)}ms per mocked search exceeded 50ms budget (total ${elapsed.toFixed(0)}ms)`);
  console.log(`performance-parse: ${n} mocked searches in ${elapsed.toFixed(0)}ms (avg ${avg.toFixed(2)}ms)`);
});
