import { test, afterEach } from "node:test";
import assert from "node:assert/strict";
import { OFACSanctionsClient, OFACValidationError } from "../../dist/index.js";
import { fixture, mockFetch } from "../helpers.mjs";

let mock;
afterEach(() => mock?.restore());

test("accepts minScore boundary values 0 and 100 and posts them on the form", async () => {
  mock = mockFetch({ search: fixture("search_maduro_80.html") });
  const client = new OFACSanctionsClient();

  await client.search({ name: "Maduro", minScore: 0 });
  let post = mock.calls.filter((c) => c.method === "POST").at(-1);
  assert.equal(post.body.get("ctl00$MainContent$Slider1"), "0");

  await client.search({ name: "Maduro", minScore: 100 });
  post = mock.calls.filter((c) => c.method === "POST").at(-1);
  assert.equal(post.body.get("ctl00$MainContent$Slider1"), "100");
});

test("defaults minScore to 100 when omitted or undefined", async () => {
  mock = mockFetch({ search: fixture("search_maduro_80.html") });
  const client = new OFACSanctionsClient();
  await client.search({ name: "Maduro" });
  await client.search({ name: "Maduro", minScore: undefined });
  const posts = mock.calls.filter((c) => c.method === "POST");
  assert.equal(posts[0].body.get("ctl00$MainContent$Slider1"), "100");
  assert.equal(posts[1].body.get("ctl00$MainContent$Slider1"), "100");
});

test("null minScore is treated as omitted via nullish coalescing (defaults to 100)", async () => {
  mock = mockFetch({ search: fixture("search_maduro_80.html") });
  const client = new OFACSanctionsClient();
  await client.search({ name: "Maduro", minScore: null });
  const post = mock.calls.find((c) => c.method === "POST");
  assert.equal(post.body.get("ctl00$MainContent$Slider1"), "100");
});

test("rejects Infinity and -Infinity for minScore", async () => {
  mock = mockFetch({ search: fixture("search_maduro_80.html") });
  const client = new OFACSanctionsClient();
  await assert.rejects(() => client.search({ name: "Maduro", minScore: Infinity }), OFACValidationError);
  await assert.rejects(() => client.search({ name: "Maduro", minScore: -Infinity }), OFACValidationError);
  assert.equal(mock.calls.filter((c) => c.method === "POST").length, 0);
});

test("accepts -0 as a valid minScore boundary and posts 0", async () => {
  mock = mockFetch({ search: fixture("search_maduro_80.html") });
  const client = new OFACSanctionsClient();
  await client.search({ name: "Maduro", minScore: -0 });
  const post = mock.calls.find((c) => c.method === "POST");
  assert.equal(post.body.get("ctl00$MainContent$Slider1"), "0");
});

test("rejects minScore 100.5 before any HTTP call", async () => {
  mock = mockFetch({ search: fixture("search_maduro_80.html") });
  const client = new OFACSanctionsClient();
  await assert.rejects(
    () => client.search({ name: "Maduro", minScore: 100.5 }),
    OFACValidationError
  );
  assert.equal(mock.calls.length, 0);
});
