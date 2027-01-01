import { test, afterEach } from "node:test";
import assert from "node:assert/strict";
import { OFACSanctionsClient } from "../../dist/index.js";
import { fixture } from "../helpers.mjs";

/**
 * BUG: OFACSanctionsClient shares one CookieJar and one session field across
 * calls. Concurrent search() while the session is cold can interleave
 * fetchHomepage() clear()/set-cookie so a POST sends ViewState from one
 * homepage response with the Cookie from another. ASP.NET sessions need those
 * to match; a mismatch can redirect to error.aspx.
 * Likely location: src/client.ts CookieJar + fetchHomepage + doSearch
 * (ensureSession is not serialized).
 */
let restore;
afterEach(() => restore?.());

test("regression: concurrent cold searches must keep ViewState and session cookie paired", async () => {
  let getId = 0;
  let resolveSlow;
  const slow = new Promise((r) => {
    resolveSlow = r;
  });
  let bFinishedGet = false;
  const posts = [];
  const original = globalThis.fetch;

  globalThis.fetch = async (_input, init = {}) => {
    const method = (init.method ?? "GET").toUpperCase();
    if (method === "GET") {
      const id = ++getId;
      if (id === 1) await slow;
      const html = fixture("home.html").replace(
        "/wEPFIXTUREVIEWSTATE",
        `/wEPVIEWSTATE-${id}`
      );
      const resp = new Response(html, {
        status: 200,
        headers: {
          "content-type": "text/html",
          "set-cookie": `ASP.NET_SessionId=session-${id}; path=/; HttpOnly`,
        },
      });
      if (id === 2) bFinishedGet = true;
      return resp;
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
  const first = client.search({ name: "A" });
  await new Promise((r) => setTimeout(r, 10));
  const second = client.search({ name: "B" });
  for (let i = 0; i < 50 && !bFinishedGet; i++) {
    await new Promise((r) => setTimeout(r, 5));
  }
  resolveSlow();
  await Promise.all([first, second]);

  assert.equal(posts.length, 2);
  for (const p of posts) {
    const cookieSession = /ASP\.NET_SessionId=session-(\d+)/.exec(p.cookie)?.[1];
    const viewStateSession = /VIEWSTATE-(\d+)/.exec(p.viewState)?.[1];
    assert.equal(
      cookieSession,
      viewStateSession,
      `cookie/session mismatch: cookie=${p.cookie} viewState=${p.viewState}`
    );
  }
});
