// Kova on Cloudflare: the built pages (dist/, served as static assets) and
// /api/* forwarded to the data server on Render, so the site has one
// address. Only reads (GET / HEAD) go through; answers are kept at the edge
// for a minute (the data server keeps its own for several).
const UPSTREAM = "https://private-research.onrender.com";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith("/api/")) return env.ASSETS.fetch(request);
    if (request.method !== "GET" && request.method !== "HEAD") {
      return new Response(JSON.stringify({ error: "Read only." }), { status: 405, headers: { "Content-Type": "application/json", Allow: "GET, HEAD" } });
    }
    const target = new URL(url.pathname + url.search, env.DATA_SERVER || UPSTREAM);
    try {
      const upstream = await fetch(target, {
        method: request.method,
        headers: { Accept: "application/json" },
        cf: { cacheEverything: true, cacheTtl: 60 },
      });
      const headers = new Headers(upstream.headers);
      // Same address now: the data server's cross-site headers aren't needed.
      for (const name of ["Access-Control-Allow-Origin", "Access-Control-Allow-Methods", "Access-Control-Allow-Headers", "Set-Cookie"]) headers.delete(name);
      return new Response(upstream.body, { status: upstream.status, headers });
    } catch {
      return new Response(JSON.stringify({ error: "The data server didn't answer." }), { status: 502, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
    }
  },
};
