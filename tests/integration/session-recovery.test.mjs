import { test, afterEach } from "node:test";
import assert from "node:assert/strict";
import { OFACSanctionsClient, OFACHTTPError } from "../../dist/index.js";
import { fixture } from "../helpers.mjs";

let restore;
afterEach(() => restore?.());

test("a failed homepage fetch does not poison the next search (retries a fresh session)", async () => {
  let gets = 0;
  const original = globalThis.fetch;
  globalThis.fetch = async (_input, init = {}) => {
    const method = (init.method ?? "GET").toUpperCase();
    if (method === "GET") {
      gets++;
      if (gets === 1) return new Response("boom", { status: 500 });
      return new Response(fixture("home.html"), {
        status: 200,
        headers: {
          "content-type": "text/html",
          "set-cookie": "ASP.NET_SessionId=retry; path=/; HttpOnly",
        },
      });
    }
    return new Response(fixture("search_none.html"), { status: 200 });
  };
  restore = () => {
    globalThis.fetch = original;
  };

  const client = new OFACSanctionsClient();
  await assert.rejects(
    () => client.search({ name: "a" }),
    (err) => err instanceof OFACHTTPError && err.status === 500
  );
  const second = await client.search({ name: "b" });
  assert.equal(second.count, 0);
  assert.equal(gets, 2);
});

test("50 concurrent cold searches share one homepage and keep cookie paired with ViewState", async () => {
  let getId = 0;
  const posts = [];
  const original = globalThis.fetch;
  globalThis.fetch = async (_input, init = {}) => {
    const method = (init.method ?? "GET").toUpperCase();
    if (method === "GET") {
      const id = ++getId;
      await new Promise((r) => setTimeout(r, 15));
      const html = fixture("home.html").replace(
        "/wEPFIXTUREVIEWSTATE",
        `/wEPVIEWSTATE-${id}`
      );
      return new Response(html, {
        status: 200,
        headers: {
          "content-type": "text/html",
          "set-cookie": `ASP.NET_SessionId=session-${id}; path=/; HttpOnly`,
        },
      });
    }
    posts.push({
      cookie: init.headers.Cookie,
      viewState: new URLSearchParams(init.body).get("__VIEWSTATE"),
    });
    return new Response(fixture("search_maduro_80.html"), { status: 200 });
  };
  restore = () => {
    globalThis.fetch = original;
  };

  const client = new OFACSanctionsClient();
  const results = await Promise.all(
    Array.from({ length: 50 }, (_, i) => client.search({ name: "N" + i }))
  );
  assert.equal(getId, 1);
  assert.equal(posts.length, 50);
  assert.ok(results.every((r) => r.count === 19));
  const cookies = new Set(posts.map((p) => p.cookie));
  const viewStates = new Set(posts.map((p) => p.viewState));
  assert.equal(cookies.size, 1);
  assert.equal(viewStates.size, 1);
  for (const p of posts) {
    const cookieSession = /ASP\.NET_SessionId=session-(\d+)/.exec(p.cookie)?.[1];
    const viewStateSession = /VIEWSTATE-(\d+)/.exec(p.viewState)?.[1];
    assert.equal(cookieSession, viewStateSession);
  }
});
