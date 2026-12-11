import { periodTotals } from "./data/periods.js";
// Kova on Cloudflare: the built pages (dist/, served as static assets) and
// /api/* forwarded to the data server on Render, so the site has one
// address. Only reads (GET / HEAD) go through.
//
// Answers are kept in Cloudflare's cache at the edge, so a phone almost
// never waits on Render:
//   - fresh (younger than FRESH for that kind of answer): served as is;
//   - stale (up to STALE old): served at once, and a new copy is fetched in
//     the background (stale-while-revalidate);
//   - older or missing: fetched from Render (UPSTREAM_TIMEOUT at most); if
//     Render fails or is too slow, any copy up to KEEP old is served instead.
const UPSTREAM = "https://private-research.onrender.com";
const UPSTREAM_TIMEOUT = 28e3; // a trends rebuild on Render takes ~21-23 s
const STALE = 60 * 60; // seconds
const KEEP = 24 * 60 * 60; // seconds
// Fresh time (seconds) by `resource`.
const FRESH = { league: 60, trends: 15, player: 120, starters: 300 };
const BORN = "X-Kova-Cached-At";

const json = (body, status, extra = {}) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...extra } });

async function fromUpstream(target) {
  const upstream = await fetch(target, {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(UPSTREAM_TIMEOUT),
  });
  const headers = new Headers(upstream.headers);
  // Same address now: the data server's cross-site headers aren't needed.
  for (const name of ["Access-Control-Allow-Origin", "Access-Control-Allow-Methods", "Access-Control-Allow-Headers", "Set-Cookie"]) headers.delete(name);
  return new Response(upstream.body, { status: upstream.status, headers });
}

// Keeps a good answer at the edge (for KEEP), stamped with when it came.
async function store(cache, key, res) {
  const copy = new Response(res.body, res);
  copy.headers.set(BORN, String(Date.now()));
  copy.headers.set("Cache-Control", `public, max-age=${KEEP}`);
  await cache.put(key, copy);
}

// What the browser gets: the browser itself keeps nothing for long (the
// edge does), and the age of the copy is visible for checking.
function toBrowser(res, state, fresh) {
  const out = new Response(res.body, res);
  out.headers.set("Cache-Control", res.ok ? `public, max-age=${Math.min(fresh, 30)}` : "no-store");
  out.headers.set("X-Kova-Cache", state);
  out.headers.delete(BORN);
  return out;
}

async function refresh(cache, key, target) {
  const res = await fromUpstream(target);
  if (res.ok) await store(cache, key, res);
  return res;
}

export default {
  async scheduled(_event, env, ctx) {
    const origin = env.DATA_SERVER || UPSTREAM;
    const target = new URL("/api/kova?resource=trends&scan=board-v5&schema=slots-v1", origin);
    // Populate the shared origin cache even when nobody has Trends open.
    ctx.waitUntil(fromUpstream(target).then(async (response) => {
      if (!response.ok) throw new Error(`Trends refresh returned ${response.status}`);
      await response.arrayBuffer();
    }));
  },
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith("/api/")) return env.ASSETS.fetch(request);
    if (request.method !== "GET" && request.method !== "HEAD") {
      return json({ error: "Read only." }, 405, { Allow: "GET, HEAD" });
    }
    if (url.pathname === "/api/periods") {
      const id = url.searchParams.get("event");
      if (!/^\d{9}$/.test(id)) return json({ error: "Invalid event" }, 400);
      const key = new Request(url.origin + "/api/periods?event=" + id);
      const saved = await caches.default.match(key);
      if (saved) return saved;
      try {
        const source = await fetch("https://site.api.espn.com/apis/site/v2/sports/basketball/nba/summary?event=" + id, { headers: { Accept: "application/json", "User-Agent": "Kova/1.0" } });
        if (!source.ok) throw new Error();
        const data = periodTotals(await source.json());
        const response = Response.json(data, { headers: { "Cache-Control": "public, max-age=21600" } });
        ctx.waitUntil(caches.default.put(key, response.clone()));
        return response;
      } catch {
        return json({ error: "Period data unavailable" }, 502);
      }
    }
    const target = new URL(url.pathname + url.search, env.DATA_SERVER || UPSTREAM);
    const resource = url.searchParams.get("resource");
    const fresh = FRESH[resource] ?? 60;
    const staleLimit = resource === "trends" ? 5 * 60 : STALE;
    const fallbackLimit = resource === "trends" ? staleLimit : KEEP;
    const cache = caches.default;
    const key = new Request(target.toString(), { method: "GET" });

    const hit = await cache.match(key);
    const age = hit ? (Date.now() - Number(hit.headers.get(BORN) || 0)) / 1000 : Infinity;
    if (hit && age < fresh) return toBrowser(hit, "fresh", fresh);
    if (hit && age < staleLimit) {
      ctx.waitUntil(refresh(cache, key, target).catch(() => {}));
      return toBrowser(hit, "stale", fresh);
    }
    try {
      const res = await fromUpstream(target);
      if (res.ok) {
        const [a, b] = res.body ? res.body.tee() : [null, null];
        ctx.waitUntil(store(cache, key, new Response(a, res)).catch(() => {}));
        return toBrowser(new Response(b, res), "miss", fresh);
      }
      if (hit && age < fallbackLimit) return toBrowser(hit, "old", fresh);
      return toBrowser(res, "miss", fresh);
    } catch {
      if (hit && age < fallbackLimit) return toBrowser(hit, "old", fresh);
      return json({ error: "The data server didn't answer." }, 502);
    }
  },
};
