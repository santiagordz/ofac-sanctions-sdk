import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { fixture } from "../helpers.mjs";
import {
  OFACSlsClient,
  OFACSanctionsClient,
  OFACHTTPError,
  OFACValidationError,
  SLS_BASE_URL,
  SLS_DOWNLOAD_FILENAMES,
} from "../../dist/index.js";

const BASE = "https://sanctionslistservice.ofac.treas.gov";

/**
 * Fake fetch for SLS. routes: path (pathname + search) -> Response | string | { body, status, headers }
 * Records every call.
 */
function slsFetch(routes) {
  const calls = [];
  const fn = async (input, init = {}) => {
    const url = new URL(String(input));
    calls.push({ url: url.toString(), path: url.pathname + url.search, headers: init.headers ?? {}, init });
    const key = url.pathname + url.search;
    const bySuffix = (k) => Object.keys(routes).find((rk) => k === rk || k.endsWith(rk));
    const hit = bySuffix(key) ?? bySuffix(url.pathname);
    let r = hit === undefined ? undefined : routes[hit];
    if (typeof r === "function") r = r(url);
    if (r === undefined) return new Response("not found", { status: 404 });
    if (r instanceof Response) return r;
    if (typeof r === "string" || r instanceof Uint8Array) return new Response(r, { status: 200 });
    return new Response(r.body ?? "", { status: r.status ?? 200, headers: r.headers ?? {} });
  };
  return { fn, calls };
}

function client(routes, opts = {}) {
  const m = slsFetch(routes);
  return { c: new OFACSlsClient({ fetch: m.fn, ...opts }), calls: m.calls };
}

describe("OFACSlsClient: utility and catalogs", () => {
  test("alive() is true on HTTP 200", async () => {
    const { c, calls } = client({ "/alive": { body: "", status: 200 } });
    assert.equal(await c.alive(), true);
    assert.equal(calls[0].url, BASE + "/alive");
    assert.ok(calls[0].headers["User-Agent"]);
  });

  test("alive() is false on HTTP 503 and on network errors", async () => {
    const { c } = client({ "/alive": { body: "", status: 503 } });
    assert.equal(await c.alive(), false);
    const down = new OFACSlsClient({ fetch: async () => { throw new TypeError("fetch failed"); } });
    assert.equal(await down.alive(), false);
  });

  test("getSanctionsLists() returns the 8 list names", async () => {
    const { c } = client({ "/sanctions-lists": fixture("sls_sanctions_lists.json") });
    const lists = await c.getSanctionsLists();
    assert.equal(lists.length, 8);
    assert.equal(lists[0], "SDN List");
    assert.ok(lists.includes("Consolidated List"));
  });

  test("getSanctionsPrograms() returns program codes", async () => {
    const { c } = client({ "/sanctions-programs": fixture("sls_sanctions_programs.json") });
    const programs = await c.getSanctionsPrograms();
    assert.ok(programs.includes("CUBA"));
    assert.ok(programs.includes("SDGT"));
  });

  test("invalid JSON from a catalog endpoint throws OFACHTTPError", async () => {
    const { c } = client({ "/sanctions-lists": "<html>oops</html>" });
    await assert.rejects(() => c.getSanctionsLists(), OFACHTTPError);
  });

  test("custom baseUrl, userAgent and SLS_BASE_URL", async () => {
    const { c, calls } = client({ "/sanctions-lists": "[]" }, { baseUrl: "https://example.test/sls/", userAgent: "my-agent/1.0" });
    await c.getSanctionsLists();
    assert.equal(calls[0].url, "https://example.test/sls/sanctions-lists");
    assert.equal(calls[0].headers["User-Agent"], "my-agent/1.0");
    assert.equal(SLS_BASE_URL, BASE);
  });
});

describe("OFACSlsClient: entities", () => {
  test("getEntity() parses an Entity (30629)", async () => {
    const { c, calls } = client({ "/entities/30629": fixture("sls_entity_30629.xml") });
    const e = await c.getEntity(30629);
    assert.equal(calls[0].path, "/entities/30629");
    assert.equal(e.id, 30629);
    assert.equal(e.entityType, "Entity");
    assert.equal(e.identityId, 22313);
    assert.equal(e.primaryName, "KAVE COFFEE S.A.");
    assert.deepEqual(e.sanctionsLists.map((l) => [l.name, l.datePublished]), [["SDN List", "2020-12-21"]]);
    assert.deepEqual(e.sanctionsPrograms.map((p) => p.name), ["CUBA"]);
    assert.deepEqual(e.sanctionsTypes.map((p) => p.name), ["Block"]);
    assert.deepEqual(e.legalAuthorities.map((p) => p.name), ["Cuban Assets Control Regulations (CACR)"]);
    assert.equal(e.names.length, 2);
    assert.equal(e.names[0].isPrimary, true);
    assert.equal(e.names[1].aliasType, "A.K.A.");
    assert.equal(e.names[0].translations[0].script, "Latin");
    assert.deepEqual(e.names[0].translations[0].nameParts.map((p) => p.type), ["Entity Name"]);
    assert.equal(e.addresses.length, 2);
    assert.deepEqual(e.addresses.map((a) => a.country), ["Panama", "Cuba"]);
    assert.deepEqual(
      e.addresses[1].translations[0].addressParts.map((p) => [p.type, p.value]),
      [["ADDRESS1", "Calle A No. 310 entre 3ra y 5ta"], ["ADDRESS2", "Municipio Playa"], ["CITY", "Havana"]]
    );
    assert.equal(e.identityDocuments[0].type, "RUC #");
    assert.equal(e.identityDocuments[0].documentNumber, "22044-123-197519");
    assert.equal(e.action, undefined);
  });

  test("getEntity() parses an Individual (25079) with aliases, features and dates", async () => {
    const { c } = client({ "/entities/25079": fixture("sls_entity_25079.xml") });
    const e = await c.getEntity("25079");
    assert.equal(e.entityType, "Individual");
    assert.equal(e.primaryName, "FLORES DE MADURO, Cilia Adela");
    const primary = e.names.find((n) => n.isPrimary);
    assert.equal(primary.translations[0].formattedFirstName, "Cilia Adela");
    assert.equal(primary.translations[0].formattedLastName, "FLORES DE MADURO");
    assert.ok(e.names.some((n) => !n.isPrimary && n.aliasType === "A.K.A."));
    const dob = e.features.find((f) => f.type === "Birthdate");
    assert.equal(dob.value, "15 Oct 1956");
    assert.equal(dob.featureTypeId, 8);
    assert.equal(dob.valueDate.fromDateBegin, "1956-10-15");
    assert.equal(dob.valueDate.isApproximate, false);
    assert.equal(e.features.find((f) => f.type === "Gender").value, "Female");
    assert.equal(e.addresses[0].translations[0].addressParts[0].type, "STATE/PROVINCE");
    assert.equal(e.identityDocuments[0].type, "Cedula No.");
  });

  test("getEntity() parses identity document dates, idFeatures and relationships (26126)", async () => {
    const { c } = client({ "/entities/26126": fixture("sls_entity_26126.xml") });
    const e = await c.getEntity(26126);
    assert.deepEqual(e.sanctionsPrograms.map((p) => p.name), ["IFSR", "SDGT", "IRGC"]);
    assert.equal(e.names.filter((n) => !n.isPrimary).length, 4);
    const doc = e.identityDocuments[0];
    assert.equal(doc.type, "Passport");
    assert.equal(doc.nameId, 41173);
    assert.equal(doc.issueDate.fromDateBegin, "2016-03-16");
    assert.equal(doc.expirationDate.fromDateBegin, "2021-03-16");
    assert.deepEqual(doc.idFeatures, ["Gender: Male"]);
    assert.equal(e.relationships[0].type, "Acting for or on behalf of");
    assert.equal(e.relationships[0].relatedEntityId, 10465);
  });

  test("getEntity() returns null for an unknown id; getEntityXml()/getEntityWithRaw() expose raw XML", async () => {
    const xml = fixture("sls_entity_30629.xml");
    const { c } = client({
      "/entities/30629": xml,
      "/entities/999999999": fixture("sls_entity_not_found.xml"),
    });
    assert.equal(await c.getEntity(999999999), null);
    assert.equal(await c.getEntityXml(30629), xml);
    const r = await c.getEntityWithRaw(30629);
    assert.equal(r.entity.id, 30629);
    assert.equal(r.rawXml, xml);
    assert.match(r.dataAsOf, /^\d{4}-\d{2}-\d{2}T/);
  });

  test("getEntities() sends id, list and program filters", async () => {
    const { c, calls } = client({ "/entities": fixture("sls_entities_cuba.xml") });
    const all = await c.getEntities({ list: "SDN List", program: "CUBA" });
    assert.equal(calls[0].path, "/entities?list=SDN+List&program=CUBA");
    assert.equal(all.length, 3);
    assert.equal(all[0].id, 30629);
    await c.getEntities({ id: 30629, program: "CUBA" });
    assert.equal(calls[1].path, "/entities?id=30629&program=CUBA");
    await c.getEntities();
    assert.equal(calls[2].path, "/entities");
    const raw = await c.getEntitiesWithRaw({ list: "SDN List", program: "CUBA" });
    assert.equal(raw.entities.length, 3);
    assert.ok(raw.rawXml.startsWith("<?xml"));
  });

  test("getEntities() returns [] when SLS answers 200 with an empty body (unknown list name)", async () => {
    const { c } = client({ "/entities": { body: "", status: 200 } });
    assert.deepEqual(await c.getEntities({ list: "SDN" }), []);
  });
});

describe("OFACSlsClient: changes", () => {
  test("getChangeHistory() builds year, year/month and year/month/day paths with zero padding", async () => {
    const { c, calls } = client({
      "/changes/history/2026": fixture("sls_history_2026.json"),
      "/changes/history/2026/12": fixture("sls_history_2026_12.json"),
      "/changes/history/2026/12/18": '[{"publicationID":1126,"datePublished":"2026-12-18T11:32:24.668933"}]',
      "/changes/history/2026/12/01": "[]",
    });
    const year = await c.getChangeHistory(2026);
    assert.equal(year.length, 128);
    assert.deepEqual(year[0], { publicationID: 1126, datePublished: "2026-12-18T11:32:24.668933" });
    assert.equal((await c.getChangeHistory(2026, 12)).length, 9);
    assert.equal((await c.getChangeHistory(2026, 12, 18))[0].publicationID, 1126);
    assert.deepEqual(await c.getChangeHistory(2026, 12, 1), []);
    assert.deepEqual(calls.map((x) => x.path), [
      "/changes/history/2026",
      "/changes/history/2026/12",
      "/changes/history/2026/12/18",
      "/changes/history/2026/12/01",
    ]);
  });

  test("getLatestChanges() parses the delta file including add/remove actions", async () => {
    const xml = fixture("sls_delta_latest.xml");
    const { c, calls } = client({ "/changes/latest": xml });
    const d = await c.getLatestChanges();
    assert.equal(calls[0].path, "/changes/latest");
    assert.equal(d.datePublished, "2026-12-18T00:00:00-05:00");
    assert.equal(d.publicationType, "Standard Action");
    assert.equal(d.entities.length, 50);
    assert.equal(d.rawXml, xml);
    assert.equal(d.publicationId, undefined);
    const actions = d.entities.reduce((acc, e) => ((acc[e.action ?? "modified"] = (acc[e.action ?? "modified"] ?? 0) + 1), acc), {});
    assert.deepEqual(actions, { modified: 2, remove: 15, add: 33 });
    const modified = d.entities.find((e) => e.id === 906);
    assert.equal(modified.sanctionsPrograms[0].action, "add");
    assert.equal(modified.addresses[0].translations[0].addressParts[0].action, "remove");
  });

  test("getChanges(publicationId) includes the publication id", async () => {
    const { c, calls } = client({ "/changes/1126": fixture("sls_delta_latest.xml") });
    const d = await c.getChanges(1126);
    assert.equal(calls[0].path, "/changes/1126");
    assert.equal(d.publicationId, 1126);
    assert.equal(d.entities.length, 50);
  });
});

describe("OFACSlsClient: files and custom dataset", () => {
  test("downloadFile() returns bytes, content type and text()", async () => {
    const csv = '36,"AEROCARIBBEAN AIRLINES",-0- ,"CUBA"\n';
    const { c, calls } = client({
      "/api/download/SDN.CSV": { body: csv, status: 200, headers: { "content-type": "text/csv" } },
      "/api/download/SDN_ENHANCED.ZIP": { body: new Uint8Array([0x50, 0x4b, 0x03, 0x04]), status: 200, headers: { "content-type": "application/zip" } },
    });
    const f = await c.downloadFile("SDN.CSV");
    assert.equal(calls[0].path, "/api/download/SDN.CSV");
    assert.equal(f.filename, "SDN.CSV");
    assert.equal(f.contentType, "text/csv");
    assert.equal(f.text(), csv);
    assert.equal(f.byteLength, csv.length);
    const z = await c.downloadFile("SDN_ENHANCED.ZIP");
    assert.deepEqual([...z.data], [0x50, 0x4b, 0x03, 0x04]);
    assert.equal(SLS_DOWNLOAD_FILENAMES.length, 28);
  });

  test("getCustomList() uses listType and publicationDate query params", async () => {
    const { c, calls } = client({ "/api/Customize/GetCustomizeList": "<sanctionsData/>" });
    assert.equal(await c.getCustomList({ listType: "SDN" }), "<sanctionsData/>");
    assert.equal(calls[0].path, "/api/Customize/GetCustomizeList?listType=SDN");
    await c.getCustomList({ listType: "cons", publicationDate: "01/15/2026" });
    assert.equal(calls[1].path, "/api/Customize/GetCustomizeList?listType=CONS&publicationDate=2026-01-15");
    await c.getCustomList({ listType: "SDN", publicationDate: "2026-01-15", extraParams: { foo: "bar" } });
    assert.equal(calls[2].path, "/api/Customize/GetCustomizeList?listType=SDN&publicationDate=2026-01-15&foo=bar");
  });
});

describe("OFACSlsClient: errors", () => {
  test("HTTP 404 and 500 throw OFACHTTPError with the status", async () => {
    const { c } = client({
      "/entities/abc": { body: "", status: 404 },
      "/changes/history/2026": { body: "", status: 500 },
    });
    await assert.rejects(() => c.getEntityXml("12x").catch((e) => { throw e; }), OFACValidationError);
    await assert.rejects(() => c.getSanctionsLists(), (e) => e instanceof OFACHTTPError && e.status === 404);
    await assert.rejects(() => c.getChangeHistory(2026), (e) => e instanceof OFACHTTPError && e.status === 500);
  });

  test("unknown publication id (HTTP 400 JSON message) throws OFACHTTPError", async () => {
    const { c } = client({
      "/changes/999999": { body: '"Could not retrieve delta with publication ID 999999. Please contact OFAC Support."', status: 400, headers: { "content-type": "application/json" } },
    });
    await assert.rejects(() => c.getChanges(999999), (e) => e instanceof OFACHTTPError && e.status === 400 && /Could not retrieve delta/.test(e.message));
  });

  test("unknown download file (HTTP 400) throws OFACHTTPError", async () => {
    const { c } = client({ "/api/download/nope.csv": { body: '"File Not Found"', status: 400 } });
    await assert.rejects(() => c.downloadFile("nope.csv"), (e) => e instanceof OFACHTTPError && e.status === 400);
  });

  test("network failure throws OFACHTTPError with status 0", async () => {
    const c = new OFACSlsClient({ fetch: async () => { throw new TypeError("fetch failed"); } });
    await assert.rejects(() => c.getSanctionsPrograms(), (e) => e instanceof OFACHTTPError && e.status === 0);
  });

  test("invalid inputs throw OFACValidationError without making a request", async () => {
    const { c, calls } = client({});
    const bad = [
      () => c.getEntity("abc"),
      () => c.getEntity(0),
      () => c.getEntity(-5),
      () => c.getEntity(1.5),
      () => c.getEntities({ id: "x" }),
      () => c.getEntities({ list: "  " }),
      () => c.getChanges("latest"),
      () => c.getChangeHistory(26),
      () => c.getChangeHistory(2026, 13),
      () => c.getChangeHistory(2026, 0),
      () => c.getChangeHistory(2026, 12, 32),
      () => c.getChangeHistory(2026, undefined, 5),
      () => c.downloadFile("../etc/passwd"),
      () => c.downloadFile("a/b"),
      () => c.downloadFile(""),
      () => c.getCustomList({ listType: "SDNX" }),
      () => c.getCustomList({ listType: "SDN", publicationDate: "yesterday" }),
      () => c.getCustomList({ listType: "SDN", publicationDate: "2026-02-30" }),
      () => c.getCustomList({}),
    ];
    for (const fn of bad) await assert.rejects(fn, OFACValidationError);
    assert.equal(calls.length, 0);
  });
});

describe("OFACSanctionsClient.sls", () => {
  test("exposes a lazily created OFACSlsClient", () => {
    const s = new OFACSanctionsClient();
    assert.ok(s.sls instanceof OFACSlsClient);
    assert.equal(s.sls, s.sls);
  });
});
