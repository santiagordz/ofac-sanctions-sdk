import { test, afterEach } from "node:test";
import assert from "node:assert/strict";
import { OFACSanctionsClient } from "../../dist/index.js";
import { mockFetch } from "../helpers.mjs";

let mock;
afterEach(() => mock?.restore());

test("reads catalog options and list update dates from the homepage", async () => {
  mock = mockFetch({});
  const client = new OFACSanctionsClient();
  assert.deepEqual(await client.getTypes(), ["Aircraft", "Entity", "Individual", "Vessel"]);
  assert.deepEqual((await client.getLists()).sort(), ["Non-SDN", "SDN"]);
  const programs = await client.getPrograms();
  assert.ok(programs.includes("CUBA"));
  const countries = await client.getCountries();
  assert.ok(countries.includes("Cuba"));
  const updates = await client.getListUpdates();
  assert.match(updates.sdnListDate, /\d+\/\d+\/\d+/);
  assert.match(updates.nonSdnListDate, /\d+\/\d+\/\d+/);
  assert.equal(mock.calls.length, 1);
});

test("returns copies of cached catalogs", async () => {
  mock = mockFetch({});
  const client = new OFACSanctionsClient();
  const types = await client.getTypes();
  types.push("Mutated");
  assert.deepEqual(await client.getTypes(), ["Aircraft", "Entity", "Individual", "Vessel"]);
});
