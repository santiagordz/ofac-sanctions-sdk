#!/usr/bin/env node
/**
 * Optional live integration test for OFACSlsClient against
 * https://sanctionslistservice.ofac.treas.gov. Requires network access.
 * Run with: npm run test:live:sls (tests/e2e/live-sls.test.mjs)
 */
import assert from "node:assert/strict";
import { OFACSlsClient, OFACSanctionsClient, OFACHTTPError, OFACValidationError } from "../../dist/index.js";

const sls = new OFACSlsClient();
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

await check("alive() is true", async () => {
  assert.equal(await sls.alive(), true);
});

await check("getSanctionsLists() returns 8 lists", async () => {
  const l = await sls.getSanctionsLists();
  assert.equal(l.length, 8);
  return l.join(" | ");
});

await check("getSanctionsPrograms() includes CUBA", async () => {
  const p = await sls.getSanctionsPrograms();
  assert.ok(p.includes("CUBA"));
  return p.length + " programs";
});

await check("getEntity(30629) is an Entity", async () => {
  const e = await sls.getEntity(30629);
  assert.equal(e.id, 30629);
  assert.equal(e.entityType, "Entity");
  assert.ok(e.names.length > 0 && e.legalAuthorities.length > 0);
  return e.primaryName;
});

await check("getEntity(25079) is an Individual with a birthdate", async () => {
  const e = await sls.getEntity(25079);
  assert.equal(e.entityType, "Individual");
  assert.ok(e.features.some((f) => f.type === "Birthdate" && f.valueDate));
  return e.primaryName;
});

await check("getEntity(unknown) is null", async () => {
  assert.equal(await sls.getEntity(999999999), null);
});

await check("getEntityXml(30629) returns enhanced XML", async () => {
  const xml = await sls.getEntityXml(30629);
  assert.match(xml, /<sanctionsData/);
  return xml.length + " chars";
});

await check('getEntities({ list: "SDN List", program: "CUBA" })', async () => {
  const r = await sls.getEntitiesWithRaw({ list: "SDN List", program: "CUBA" });
  assert.ok(r.entities.length > 0);
  assert.ok(r.entities.every((e) => e.sanctionsPrograms.some((p) => p.name === "CUBA")));
  return r.entities.length + " entities, dataAsOf " + r.dataAsOf;
});

await check("getEntities({ id, program }) returns that entity", async () => {
  const r = await sls.getEntities({ id: 30629, program: "CUBA" });
  assert.equal(r.length, 1);
  assert.equal(r[0].id, 30629);
});

let latestId;
await check("getChangeHistory(2026) / (2026, 12) / (2026, 12, 18)", async () => {
  const y = await sls.getChangeHistory(2026);
  const m = await sls.getChangeHistory(2026, 12);
  const d = await sls.getChangeHistory(2026, 12, 18);
  assert.ok(y.length >= m.length && m.length >= d.length && d.length >= 1);
  latestId = y[0].publicationID;
  return "year=" + y.length + " month=" + m.length + " day=" + d.length + " latest=" + latestId;
});

await check("getLatestChanges() parses the latest delta", async () => {
  const d = await sls.getLatestChanges();
  assert.ok(d.datePublished && d.entities.length > 0);
  return d.datePublished + " " + d.publicationType + " entities=" + d.entities.length;
});

await check("getChanges(latest publication id)", async () => {
  const d = await sls.getChanges(latestId);
  assert.equal(d.publicationId, latestId);
  assert.ok(d.entities.length > 0);
  return "publication " + latestId + " entities=" + d.entities.length;
});

await check("getChanges(unknown) throws OFACHTTPError 400", async () => {
  await assert.rejects(() => sls.getChanges(999999999), (e) => e instanceof OFACHTTPError && e.status === 400);
});

await check("downloadFile(CONS_PRIM.CSV)", async () => {
  const f = await sls.downloadFile("CONS_PRIM.CSV");
  assert.ok(f.byteLength > 1000);
  return f.byteLength + " bytes, " + f.contentType;
});

await check("downloadFile(unknown) throws OFACHTTPError 400", async () => {
  await assert.rejects(() => sls.downloadFile("nope.csv"), (e) => e instanceof OFACHTTPError && e.status === 400);
});

await check("getCustomList({ listType: CONS, publicationDate })", async () => {
  const xml = await sls.getCustomList({ listType: "CONS", publicationDate: "2026-01-15" });
  assert.match(xml, /<sanctionsData/);
  assert.match(xml, /<dataAsOf>2026-01-15/);
  return xml.length + " chars";
});

await check("invalid input throws OFACValidationError", async () => {
  await assert.rejects(() => sls.getEntity("abc"), OFACValidationError);
});

await check("OFACSanctionsClient.sls works", async () => {
  const s = new OFACSanctionsClient();
  assert.equal(await s.sls.alive(), true);
});

if (failures > 0) {
  console.error("\n" + failures + " live SLS check(s) failed.");
  process.exit(1);
}
console.log("\nAll live SLS checks passed.");
