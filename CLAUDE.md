# Working on Kova

Kova is a new player-prop research site, separate from the owner's older
site (PropScout, repo santos4yu/private-research). It reuses that site's
data code on the server side, but nothing here imports from it.

- Read `docs/handoff.md` first: what's built, the owner's rules and what's
  next. Update it when you finish a piece of work.
- Hosting: the pages on Cloudflare (Workers with static assets:
  `wrangler.jsonc` serves `dist/`; build `npm run build`, deploy
  `npx wrangler deploy`, Node from `.nvmrc`), built from `main` on every
  push. The data
  server goes on Render's free plan, kept awake by a cron-job.org timer.
  Push finished, tested work to `main`.
- Keys and secrets live only in Cloudflare / Render settings. Never in
  code, never in `VITE_*` variables, never in chat or commits.
- Test like this: `npm run build`, serve `dist`, and look at it with the
  pre-installed Playwright at phone (iPhone 13) and computer widths; check
  the page doesn't scroll sideways and the console has no errors.
- No model names in commits or files.
