import { test, afterEach } from "node:test";
import assert from "node:assert/strict";
import { OFACSanctionsClient } from "../../dist/index.js";
import { fixture, mockFetch } from "../helpers.mjs";

let mock;
afterEach(() => mock?.restore());

test("known SDN fixture names are present with score 100 at the top", async () => {
  mock = mockFetch({ search: fixture("search_maduro_80.html") });
  const res = await new OFACSanctionsClient().search({ name: "Maduro", minScore: 80 });
  const top = res.matches.filter((m) => m.score === 100).map((m) => m.name);
  assert.ok(top.includes("FLORES DE MADURO, Cilia Adela"));
  assert.ok(top.includes("MADURO MOROS, Nicolas"));
});

test("empty-result fixture represents an innocent/non-matching name", async () => {
  mock = mockFetch({ search: fixture("search_none.html") });
  const res = await new OFACSanctionsClient().search({ name: "zzqxqvnotaname", minScore: 50 });
  assert.equal(res.count, 0);
  assert.deepEqual(res.matches, []);
});

test("filter-only vessel search keeps score null on every match", async () => {
  mock = mockFetch({ search: fixture("search_vessels_cuba.html") });
  const res = await new OFACSanctionsClient().search({ type: "Vessel", programs: "CUBA" });
  assert.ok(res.matches.length > 0);
  assert.ok(res.matches.every((m) => m.score === null));
});

test("program aliases are split on semicolons in search rows", async () => {
  mock = mockFetch({ search: fixture("search_maduro_80.html") });
  const res = await new OFACSanctionsClient().search({ name: "Maduro", minScore: 80 });
  const multi = res.matches.find((m) => m.id === 22790);
  assert.deepEqual(multi.programs, ["IRAN-CON-ARMS-EO", "VENEZUELA"]);
});
