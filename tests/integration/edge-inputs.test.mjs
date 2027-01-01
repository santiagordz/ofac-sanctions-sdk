import { test, afterEach } from "node:test";
import assert from "node:assert/strict";
import { OFACSanctionsClient, OFACHTTPError } from "../../dist/index.js";
import { fixture, mockFetch } from "../helpers.mjs";

let mock;
afterEach(() => mock?.restore());

test("empty, whitespace, unicode, punctuation and very long names are posted without throwing", async () => {
  mock = mockFetch({ search: fixture("search_none.html") });
  const client = new OFACSanctionsClient();
  const names = [
    "",
    "   ",
    "José Pérez",
    "محمد",
    "Владимир Путин",
    "习近平",
    "O'Brien, Jr.",
    "A".repeat(100_000),
  ];
  for (const name of names) {
    const res = await client.search({ name });
    assert.equal(res.count, 0);
    assert.deepEqual(res.matches, []);
  }
  const posts = mock.calls.filter((c) => c.method === "POST");
  assert.equal(posts.length, names.length);
  assert.equal(posts.at(-1).body.get("ctl00$MainContent$txtLastName").length, 100_000);
});

test("malformed search HTML yields zero matches instead of throwing", async () => {
  mock = mockFetch({ search: "<html><body>no results markup</body></html>" });
  const res = await new OFACSanctionsClient().search({ name: "Maduro" });
  assert.equal(res.count, 0);
  assert.deepEqual(res.matches, []);
});

test("search network failure surfaces the underlying TypeError (not wrapped)", async () => {
  mock = {
    restore() {
      /* replaced below */
    },
  };
  const original = globalThis.fetch;
  globalThis.fetch = async () => {
    throw new TypeError("fetch failed");
  };
  mock.restore = () => {
    globalThis.fetch = original;
  };
  await assert.rejects(
    () => new OFACSanctionsClient().search({ name: "Maduro" }),
    (err) => err instanceof TypeError && err.message === "fetch failed"
  );
});

test("homepage HTTP 500 throws OFACHTTPError for catalog helpers", async () => {
  const original = globalThis.fetch;
  globalThis.fetch = async () => new Response("fail", { status: 500 });
  mock = {
    restore() {
      globalThis.fetch = original;
    },
  };
  await assert.rejects(
    () => new OFACSanctionsClient().getTypes(),
    (err) => err instanceof OFACHTTPError && err.status === 500
  );
});

test("repeated invalidateSession forces a fresh homepage GET", async () => {
  mock = mockFetch({ search: fixture("search_none.html") });
  const client = new OFACSanctionsClient();
  await client.search({ name: "a" });
  client.invalidateSession();
  await client.search({ name: "b" });
  client.invalidateSession();
  await client.getLists();
  assert.equal(mock.calls.filter((c) => c.method === "GET").length, 3);
});

test("idNumber, address, city and state free-text filters are forwarded", async () => {
  mock = mockFetch({ search: fixture("search_none.html") });
  await new OFACSanctionsClient().search({
    idNumber: "abc-123",
    address: "1 Main St",
    city: "Havana",
    state: "LA",
  });
  const post = mock.calls.find((c) => c.method === "POST");
  assert.equal(post.body.get("ctl00$MainContent$txtID"), "abc-123");
  assert.equal(post.body.get("ctl00$MainContent$txtAddress"), "1 Main St");
  assert.equal(post.body.get("ctl00$MainContent$txtCity"), "Havana");
  assert.equal(post.body.get("ctl00$MainContent$txtState"), "LA");
});
