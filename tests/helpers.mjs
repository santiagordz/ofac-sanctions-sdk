import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));

export function fixture(name) {
  return readFileSync(join(here, "fixtures", name), "utf8");
}

/**
 * Installs a fake global fetch that serves fixture HTML and records requests.
 * routes: { search?: string | ((body: URLSearchParams) => Response|string), details?: Record<string,string>, searchResponses?: Array<Response|string> }
 */
export function mockFetch(routes) {
  const calls = [];
  const queue = [...(routes.searchResponses ?? [])];
  const original = globalThis.fetch;
  globalThis.fetch = async (input, init = {}) => {
    const url = String(input);
    const method = (init.method ?? "GET").toUpperCase();
    const body = typeof init.body === "string" ? new URLSearchParams(init.body) : new URLSearchParams();
    calls.push({ url, method, body, headers: init.headers ?? {} });

    if (url.includes("Details.aspx")) {
      const id = new URL(url).searchParams.get("id");
      const html = routes.details?.[id];
      if (html === undefined) return new Response("not found", { status: 404 });
      return new Response(html, { status: 200, headers: { "content-type": "text/html" } });
    }
    if (method === "POST") {
      if (queue.length > 0) {
        const next = queue.shift();
        return next instanceof Response ? next : new Response(next, { status: 200 });
      }
      const out = typeof routes.search === "function" ? routes.search(body) : routes.search;
      return out instanceof Response ? out : new Response(out ?? "", { status: 200 });
    }
    return new Response(fixture("home.html"), {
      status: 200,
      headers: { "content-type": "text/html", "set-cookie": "ASP.NET_SessionId=test-session; path=/; HttpOnly" },
    });
  };
  return {
    calls,
    restore() {
      globalThis.fetch = original;
    },
  };
}
