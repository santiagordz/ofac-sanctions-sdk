import { test } from "node:test";
import assert from "node:assert/strict";
import {
  OFACSanctionsClient,
  OFACSlsClient,
  OFACValidationError,
  OFACHTTPError,
  SLS_BASE_URL,
  SLS_DOWNLOAD_FILENAMES,
} from "../../dist/index.js";

test("public runtime exports match the documented value surface", () => {
  assert.equal(typeof OFACSanctionsClient, "function");
  assert.equal(typeof OFACSlsClient, "function");
  assert.equal(typeof OFACValidationError, "function");
  assert.equal(typeof OFACHTTPError, "function");
  assert.equal(SLS_BASE_URL, "https://sanctionslistservice.ofac.treas.gov");
  assert.equal(SLS_DOWNLOAD_FILENAMES.length, 28);
  assert.ok(SLS_DOWNLOAD_FILENAMES.includes("SDN.CSV"));
  assert.ok(SLS_DOWNLOAD_FILENAMES.includes("CONS_PRIM.CSV"));
});

test("error classes are distinguishable Error subclasses with stable name", () => {
  const v = new OFACValidationError("bad");
  const h = new OFACHTTPError(500, "boom");
  assert.ok(v instanceof Error);
  assert.ok(h instanceof Error);
  assert.equal(v.name, "OFACValidationError");
  assert.equal(h.name, "OFACHTTPError");
  assert.equal(h.status, 500);
  assert.notEqual(v.name, h.name);
});

test("OFACSanctionsClient exposes documented instance methods", () => {
  const c = new OFACSanctionsClient();
  for (const m of [
    "search",
    "getDetails",
    "getTypes",
    "getPrograms",
    "getCountries",
    "getLists",
    "getListUpdates",
    "invalidateSession",
  ]) {
    assert.equal(typeof c[m], "function", m);
  }
  assert.ok(c.sls instanceof OFACSlsClient);
});

test("OFACSlsClient exposes documented instance methods", () => {
  const c = new OFACSlsClient();
  for (const m of [
    "alive",
    "getSanctionsLists",
    "getSanctionsPrograms",
    "getEntities",
    "getEntitiesWithRaw",
    "getEntity",
    "getEntityWithRaw",
    "getEntityXml",
    "getLatestChanges",
    "getChanges",
    "getChangeHistory",
    "downloadFile",
    "getCustomList",
  ]) {
    assert.equal(typeof c[m], "function", m);
  }
});
