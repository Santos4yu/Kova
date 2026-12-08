# Kova

Player prop research: trends, a research page for each player (hit rates,
chart, filters, matchup, shot chart, PrizePicks lines, a matchup score) and
moneylines.

```
npm ci
npm run dev      # local
npm run build    # dist/, what Cloudflare Pages serves
```

Numbers are sample data (`src/data/sample.js`) until the data server is
connected; `src/data/api.js` is the one place the pages read from.
