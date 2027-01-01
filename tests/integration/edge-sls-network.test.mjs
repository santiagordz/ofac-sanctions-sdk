import { test } from "node:test";
import assert from "node:assert/strict";
import { OFACSlsClient, OFACHTTPError, OFACValidationError } from "../../dist/index.js";
import { fixture } from "../helpers.mjs";

function sls(routes) {
  const calls = [];
  const fetchImpl = async (input, init = {}) => {
    const url = new URL(String(input));
    calls.push({ path: url.pathname + url.search, headers: init.headers ?? {} });
    const hit = Object.keys(routes).find((k) => url.pathname + url.search === k || url.pathname.endsWith(k));
    const r = hit === undefined ? undefined : routes[hit];
    if (r === undefined) return new Response("not found", { status: 404 });
    if (typeof r === "function") return r(url);
    if (r instanceof Response) return r;
    if (typeof r === "string") return new Response(r, { status: 200 });
    return new Response(r.body ?? "", { status: r.status ?? 200, headers: r.headers ?? {} });
  };
  return { c: new OFACSlsClient({ fetch: fetchImpl }), calls };
}

test("SLS wraps network failures as OFACHTTPError with status 0", async () => {
  const c = new OFACSlsClient({
    fetch: async () => {
      throw new TypeError("fetch failed");
    },
  });
  await assert.rejects(
    () => c.getEntity(1),
    (err) => err instanceof OFACHTTPError && err.status === 0
  );
});

test("SLS HTTP 503 on entity request throws OFACHTTPError", async () => {
  const { c } = sls({ "/entities/1": { body: "unavailable", status: 503 } });
  await assert.rejects(
    () => c.getEntity(1),
    (err) => err instanceof OFACHTTPError && err.status === 503
  );
});

test("truncated entity XML parses to null rather than throwing", async () => {
  const { c } = sls({
    "/entities/1": "<sanctionsData><entities><entity id=\"1\"",
  });
  assert.equal(await c.getEntity(1), null);
});

test("malformed change-history JSON throws OFACHTTPError", async () => {
  const { c } = sls({ "/changes/history/2026": "not-json" });
  await assert.rejects(() => c.getChangeHistory(2026), OFACHTTPError);
});

test("alive returns false on timeout-like abort errors", async () => {
  const c = new OFACSlsClient({
    fetch: async () => {
      throw new DOMException("The operation was aborted", "AbortError");
    },
  });
  assert.equal(await c.alive(), false);
});

test("downloadFile rejects path traversal and empty names before requesting", async () => {
  const { c, calls } = sls({});
  for (const name of ["", "../etc/passwd", "a/b", "file with spaces.csv"]) {
    await assert.rejects(() => c.downloadFile(name), OFACValidationError);
  }
  assert.equal(calls.length, 0);
});

test("getEntity accepts numeric strings and returns fixture data", async () => {
  const { c } = sls({ "/entities/25079": fixture("sls_entity_25079.xml") });
  const e = await c.getEntity("25079");
  assert.equal(e.primaryName, "FLORES DE MADURO, Cilia Adela");
});
