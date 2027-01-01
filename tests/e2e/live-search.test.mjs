#!/usr/bin/env node
/**
 * Optional live integration test against https://sanctionssearch.ofac.treas.gov/.
 * Requires network access. Run with: npm run test:live (tests/e2e/live-search.test.mjs)
 */
import assert from "node:assert/strict";
import { OFACSanctionsClient, OFACValidationError } from "../../dist/index.js";

const client = new OFACSanctionsClient();
let failures = 0;

async function check(label, fn) {
  try {
    const info = await fn();
    console.log("PASS  " + label + (info ? "  -> " + info : ""));
  } catch (err) {
    failures++;
    console.error("FAIL  " + label + "\n      " + (err?.stack ?? err));
  }
}

await check('search "Maduro" minScore 80 returns 19 matches with numeric scores', async () => {
  const r = await client.search({ name: "Maduro", minScore: 80 });
  assert.equal(r.count, 19);
  assert.ok(r.matches.every((m) => typeof m.score === "number"));
  return r.count + " matches";
});

await check("Vessel + CUBA returns 3 matches with score null", async () => {
  const r = await client.search({ type: "Vessel", programs: "CUBA" });
  assert.equal(r.count, 3);
  assert.ok(r.matches.every((m) => m.score === null));
  return r.matches.map((m) => m.name + " (score=" + m.score + ")").join(", ");
});

await check("details 25079 is an Individual", async () => {
  const d = await client.getDetails(25079);
  assert.equal(d.layout, "Individual");
  assert.ok(d.lastName);
  return d.lastName + ", " + d.firstName;
});

await check("details 58359 is an Entity", async () => {
  const d = await client.getDetails(58359);
  assert.equal(d.layout, "Entity");
  assert.ok(d.entityName);
  return d.entityName + " [" + d.programs.join(", ") + "]";
});

await check("details 15049 is a Vessel", async () => {
  const d = await client.getDetails(15049);
  assert.equal(d.layout, "Vessel");
  assert.ok(d.vesselName);
  return d.vesselName + " callSign=" + d.callSign + " flag=" + d.flag;
});

await check("details 25512 is an Aircraft", async () => {
  const d = await client.getDetails(25512);
  assert.equal(d.layout, "Aircraft");
  assert.ok(d.entityName);
  return d.entityName + " [" + d.programs.join(", ") + "]";
});

for (const params of [{ programs: "NOPE" }, { country: "Narnia" }, { type: "INVALID" }, { list: "Bogus" }]) {
  await check("invalid filter " + JSON.stringify(params) + " throws OFACValidationError", async () => {
    await assert.rejects(() => client.search({ name: "Maduro", ...params }), OFACValidationError);
  });
}

await check("metadata helpers return catalogs", async () => {
  const [types, lists, programs, countries, updates] = await Promise.all([
    client.getTypes(),
    client.getLists(),
    client.getPrograms(),
    client.getCountries(),
    client.getListUpdates(),
  ]);
  assert.equal(types.length, 4);
  assert.ok(programs.length > 0 && countries.length > 0);
  return "types=" + types.join("/") + " lists=" + lists.join("/") + " programs=" + programs.length + " countries=" + countries.length + " sdnUpdated=" + updates.sdnListDate;
});

if (failures > 0) {
  console.error("\n" + failures + " live check(s) failed.");
  process.exit(1);
}
console.log("\nAll live checks passed.");
