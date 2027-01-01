import { test, afterEach } from "node:test";
import assert from "node:assert/strict";
import { OFACSanctionsClient, OFACValidationError } from "../../dist/index.js";
import { fixture, mockFetch } from "../helpers.mjs";

let mock;
afterEach(() => mock?.restore());

for (const [label, params] of [
  ["program", { programs: "FAKEPROGRAM" }],
  ["country", { country: "Narnia" }],
  ["type", { type: "Dragon" }],
  ["list", { list: "FAKE_LIST" }],
  ["minScore above 100", { minScore: 150 }],
  ["minScore below 0", { minScore: -1 }],
]) {
  test("rejects invalid " + label + " with OFACValidationError", async () => {
    mock = mockFetch({ search: fixture("search_maduro_80.html") });
    const client = new OFACSanctionsClient();
    await assert.rejects(() => client.search({ name: "Maduro", ...params }), OFACValidationError);
    assert.equal(mock.calls.filter((c) => c.method === "POST").length, 0);
  });
}

test("accepts case-insensitive type, list, country and program values", async () => {
  mock = mockFetch({ search: fixture("search_vessels_cuba.html") });
  const client = new OFACSanctionsClient();
  await client.search({ type: "vEsSeL", list: "sdn", programs: "cuba" });
  const post = mock.calls.find((c) => c.method === "POST");
  assert.equal(post.body.get("ctl00$MainContent$ddlType"), "Vessel");
  assert.equal(post.body.get("ctl00$MainContent$ddlList"), "SDN");
});

test("validation errors are real Error instances with the right name", async () => {
  mock = mockFetch({ search: fixture("search_none.html") });
  const client = new OFACSanctionsClient();
  try {
    await client.search({ type: "Dragon" });
    assert.fail("expected throw");
  } catch (err) {
    assert.ok(err instanceof Error);
    assert.ok(err instanceof OFACValidationError);
    assert.equal(err.name, "OFACValidationError");
  }
});
