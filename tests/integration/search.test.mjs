import { test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { OFACSanctionsClient, OFACValidationError } from "../../dist/index.js";
import { fixture, mockFetch } from "../helpers.mjs";

let mock;
afterEach(() => mock?.restore());

test("parses name search results with numeric scores", async () => {
  mock = mockFetch({ search: fixture("search_maduro_80.html") });
  const client = new OFACSanctionsClient();
  const res = await client.search({ name: "Maduro", minScore: 80 });

  assert.equal(res.count, 19);
  assert.equal(res.matches.length, 19);
  const first = res.matches[0];
  assert.equal(first.name, "FLORES DE MADURO, Cilia Adela");
  assert.equal(first.id, 25079);
  assert.equal(first.type, "Individual");
  assert.equal(first.list, "SDN");
  assert.equal(first.score, 100);
  assert.equal(first.detailUrl, "https://sanctionssearch.ofac.treas.gov/Details.aspx?id=25079");
  assert.ok(res.matches.every((m) => typeof m.score === "number"));

  const multi = res.matches.find((m) => m.id === 22790);
  assert.deepEqual(multi.programs, ["IRAN-CON-ARMS-EO", "VENEZUELA"]);
  const withAddress = res.matches.find((m) => m.id === 4108);
  assert.equal(withAddress.address, "Casa No. 19, Avenida Lago, Ciudad Jardin");
});

test("returns score: null when a nameless search leaves the score blank", async () => {
  mock = mockFetch({ search: fixture("search_vessels_cuba.html") });
  const client = new OFACSanctionsClient();
  const res = await client.search({ type: "Vessel", programs: "CUBA" });

  assert.equal(res.count, 3);
  assert.deepEqual(res.matches.map((m) => m.name), ["EBANO", "MAR AZUL", "TIFON"]);
  for (const m of res.matches) {
    assert.equal(m.score, null);
    assert.equal(m.type, "Vessel");
    assert.deepEqual(m.programs, ["CUBA"]);
    assert.equal(m.address, "");
  }
});

test("returns zero matches for an empty result page", async () => {
  mock = mockFetch({ search: fixture("search_none.html") });
  const client = new OFACSanctionsClient();
  const res = await client.search({ name: "zzqxqvnotaname" });
  assert.equal(res.count, 0);
  assert.deepEqual(res.matches, []);
});

test("sends the ASP.NET form fields, session cookie and filters", async () => {
  mock = mockFetch({ search: fixture("search_vessels_cuba.html") });
  const client = new OFACSanctionsClient({ userAgent: "test-agent/1.0" });
  await client.search({
    type: "vessel",
    programs: ["cuba"],
    name: "",
    minScore: 90,
    city: "Havana",
  });

  assert.equal(mock.calls.length, 2);
  const [home, post] = mock.calls;
  assert.equal(home.method, "GET");
  assert.equal(post.method, "POST");
  assert.equal(post.body.get("__VIEWSTATE"), "/wEPFIXTUREVIEWSTATE");
  assert.ok(post.body.get("ctl00_ctl03_HiddenField").includes("AjaxControlToolkit"));
  assert.equal(post.body.get("ctl00$MainContent$ddlType"), "Vessel");
  assert.deepEqual(post.body.getAll("ctl00$MainContent$lstPrograms"), ["CUBA"]);
  assert.equal(post.body.get("ctl00$MainContent$Slider1"), "90");
  assert.equal(post.body.get("ctl00$MainContent$txtCity"), "Havana");
  assert.equal(post.body.get("ctl00$MainContent$btnSearch"), "Search");
  assert.match(String(post.headers.Cookie), /ASP\.NET_SessionId=test-session/);
  assert.equal(post.headers["User-Agent"], "test-agent/1.0");
});

test("reuses the cached session across calls", async () => {
  mock = mockFetch({ search: fixture("search_maduro_80.html") });
  const client = new OFACSanctionsClient();
  await client.search({ name: "Maduro" });
  await client.search({ name: "Maduro" });
  assert.equal(mock.calls.filter((c) => c.method === "GET").length, 1);
  client.invalidateSession();
  await client.search({ name: "Maduro" });
  assert.equal(mock.calls.filter((c) => c.method === "GET").length, 2);
});

test("retries once with a fresh session when the search redirects to error.aspx", async () => {
  mock = mockFetch({
    searchResponses: [
      new Response(null, { status: 302, headers: { location: "/error.aspx" } }),
      fixture("search_maduro_80.html"),
    ],
  });
  const client = new OFACSanctionsClient();
  const res = await client.search({ name: "Maduro", minScore: 80 });
  assert.equal(res.count, 19);
  assert.equal(mock.calls.filter((c) => c.method === "GET").length, 2);
});

test("throws OFACHTTPError on unexpected HTTP failures", async () => {
  const { OFACHTTPError } = await import("../../dist/index.js");
  mock = mockFetch({ searchResponses: [new Response("boom", { status: 500 })] });
  const client = new OFACSanctionsClient();
  await assert.rejects(
    () => client.search({ name: "Maduro" }),
    (err) => err instanceof OFACHTTPError && err.status === 500
  );
});
