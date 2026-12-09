# Instructions for any AI coding agent (Codex, Claude, others)

Read these first, in order, and follow them: `CLAUDE.md` (rules), then
`docs/handoff.md` (what's built, the owner's rules, what's next, the log).
They apply to you exactly as written, whatever tool you are.

## What Kova is

A player-prop research site. Two repos work together:

| Part | Repo | Runs on | Deploys |
|---|---|---|---|
| Pages (React + Vite) and a small Worker that forwards `/api/*` | `santos4yu/kova` (this one, private) | Cloudflare Workers, kova.kovalab.workers.dev | every push to `main` |
| Data server (Python: `api/kova.py`, `dev_server.py`, the old site's data code) | `santos4yu/private-research` (PUBLIC) | Render free plan, private-research.onrender.com | every push to `main` |

Database: Upstash Redis (free). A cron-job.org timer hits the Render
server's `/version.json` every 5 minutes so it never sleeps.

## Never

- Put keys, tokens or passwords in code, commits, chat, or `VITE_*`
  variables. They live only in Render's and Cloudflare's settings.
- Push any branch except `main`, force-push, or rewrite history. Each push
  is a live deploy: run `npm run build` (and the Python tests in
  private-research) first and only push working code.
- Add fake numbers. Anything without a real source shows an empty state.
- Suggest unders. Low scores read "Pass" / "Tough matchup".
- Show the owner's email anywhere public.
- Add AI-looking UI: glows, gradient text, neon badges, side color stripes,
  explanatory footnotes under cards.

## Working on it

```
npm ci
npm run dev       # local, http://localhost:5173
npm run build     # must pass before any push
```

`src/data/api.js` is the only place pages get data. Changes to what the
data server returns go in private-research's `api/kova.py` (read that
repo's CLAUDE.md and docs/claude-handoff.md too; they apply to any agent). Check phone width (390px) and desktop;
no sideways scroll.

## The owner

Plain words, one step at a time, exact taps; mostly on a phone. Answer
questions without changing code unasked. When you finish, add a dated note
at the top of the Log in `docs/handoff.md`.
