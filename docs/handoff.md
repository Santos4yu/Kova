# Kova handoff

Read this before starting. Newest notes go at the top of "Log".

## The owner

- Plain words, one step at a time, exact taps; they mostly use a phone and
  get lost easily. Use they/them. Their local time is UTC-7.
- When they ask a question, answer it; don't change code unasked.
- Look (Dec 10): matte slate with muted mint for active controls. Keep
  teal/red chart result colors. Compact reference-style workspace:
  desktop left nav, chart then paired research panels, tools on right;
  phones retain compact player/photo and inline shortcuts. No glows,
  gradient text, neon badges, literal textures or side stripes.
- Product rules: free data only; never suggest unders (low scores read
  "Pass" or "Tough matchup"); defense ranks read #1 = allows the most; the
  0-100 Kova score rates the matchup and never moves with the line.
- Keys: never in code or chat. Don't show the owner's email publicly.

## Where it stands (Dec 8, real data)

- Every number is real now (SAMPLE is false; src/data/sample.js is gone).
  Pages read `/api/kova` on their own address; the Worker in
  `src/worker.js` (wrangler.jsonc `main`, `run_worker_first: ["/api/*"]`)
  forwards GET/HEAD there to the data server on Render
  (https://private-research.onrender.com, `DATA_SERVER` var), kept in
  Cloudflare's edge cache with stale-while-revalidate (see the Dec 8 speed
  note in the Log). Other methods get 405.
- The data server's side is `kova_data.py` in santos4yu/private-research
  (routed by its dev_server.py; see that repo's docs/claude-handoff.md).
  Until that commit is on private-research's main, /api/kova answers 404 on
  Render and Kova shows its "Couldn't load" state.
- `src/data/api.js`: hooks `useLeague`, `usePlayer(id)`, `useStarters(team)`,
  `useTrends`, `usePlayers(ids)` load into one store (status loading / ready
  / error with `retry`); the old plain functions read what's loaded. Loading,
  error and empty states: components/ui/State.jsx. Nothing shows placeholder
  numbers.
- Real: player search (ESPN rosters), game logs (two seasons; "Season" =
  this season, the rest feeds head to head), filters, teammates out,
  defense vs position, offense vs defense, pace, usage, shot chart, the
  Kova score, injuries, starters vs the opponent with their saved lines,
  PrizePicks lines and moves, Trends (tonight's standard lines his last 10
  cleared 6+ times), Moneylines (ESPN's listed prices, chance with the
  margin taken out).
- Empty states, no real source yet: NFL (every NFL tab says it isn't
  connected), rebound chances / potential assists per game (needs the phone
  relay's per-day tracking), the time a PrizePicks line was first posted.
- Limits: the line history (moves and nightly lines) started fresh with the
  new Upstash database, so "No line saved" is common for older games and
  moves only exist from when the timer started.
- A player with no game today or tomorrow opens his games, with the matchup
  side saying there's no matchup yet. The last player opened is remembered
  on the device.
- Still to do by the owner: cron-job.org timer every 5 minutes on the Render
  address (keeps it awake and the line history filling).

## Log

### 2026-12-12 - Game card: what the opponent allowed to his position
Owner: when a game opens from the chart, show "what that team allows to his position to the stat selected". GameCard.jsx now has a badge row under the header (all widths): "{OPP} vs {position} #rank · value STAT", e.g. "NOP vs PFs #20 · 14.8 PTS", from the game's `pregame.defenseRanks` / `pregame.defense` (the data server's season-to-date numbers going into that game; rank 1 = allows the most, same as the rest of Kova). Position is his confirmed starting slot when that team has a slot rank, else his G/F/C group. Tinted green (#1-10), amber (#11-20), red (#21-30). A "Pace #N" badge (pace rank going into the game, #1 = fastest) sits beside it. No badge for last season's games (no pregame data) or for stats the defense numbers don't cover (shooting, fantasy, first half / quarter). Popover height 430 -> 470.

### 2026-12-12 - Tonight column, saved-picks record, Kova score track record
Owner said yes to all seven ideas. Done (real data only, `src/lib/trend-context.js`, tests in tests/trend-context.test.cjs):
- Trends "Tonight" column on computers (TrendGrid.jsx `TonightCell`) and a "Tonight" filter (Anything / Teammate out / Minutes up / Back-to-back / 2+ days rest):
  - Teammate out: a teammate on tonight's ESPN out list (`player.out`) and this player's record against tonight's line in the games that teammate missed (the log's `without` names; 3+ games, this season first, else both seasons), e.g. "No Lillard 4/6"; the tooltip gives the average. Long-term absences count too (it's what the log says).
  - Minutes up: last 5 games' minutes 3+ above his season average ("Min ↑ 34"). Falling minutes are never shown.
  - Rest: `api.restDays(team)` from the league's `rest` (0 = "B2B", 2 / 3+ days shown; 1 day is normal and left blank). The old `decorate` default of 1 when the schedule is missing isn't used here.
  - Columns rebalanced: compact widths up to 1439px; Avg L10 hidden under 1180 (Diff carries it).
- Saved page (all widths): each finished pick shows Hit / Miss / Push with the real value and opponent (matched by the saved game's Eastern date in the player's game log; first-half / first-quarter stats aren't in the log, so they wait), and a record card: overall, last 7 days and by Kova score band (80+, 62-79, under 62).
- Kova score track record: SaveProp now stores the matchup score (and opponent) when a prop is saved, so the score bands fill in from picks saved from now on. It's per device (saved props live in the browser).
- Not done, blocked: line movement and goblin / demon lines on Trends need the Trends feed to carry each row's moves and alternate lines (kova_data.merge_trends in private-research; the board rows and line_moves are already there). This session wasn't allowed push access to private-research. Loading each visible player's full payload instead was rejected: ~63 KB and up to 6 s each, 25 per page.
- Phone Trends cards unchanged (A/B screenshots identical); the new chips are computer-only for now.

### 2026-12-12 - Trends hit rates as glass chips
Owner hated the full-cell heat tiles ("looks like just a column from google sheets ... why do the colors just look like green blocks"). On computers each L5 / L10 / L15 / H2H / Season cell is now a rounded chip with room around it (`.tg-chip`, TrendGrid.jsx HeatCell): a soft vertical tint of the result color with a matching thin inner edge, the % in that color, x/n underneath and a thin bar filled to the rate. Steps: 80%+ and 70%+ green (stronger / softer), 60%+ pale green, 50%+ amber, 30%+ orange-red, under 30% red; no sample is an empty dark chip with a dash. The Kova score is a small ring filled to the score in its tone color (`ScoreRing`). Row lines are lighter. Phone unchanged (A/B screenshots identical).

### 2026-12-12 - Computer depth chart redo, Trends fits the screen, chart dates
- Depth chart on computers (owner: "i hate our depth chart", with PickFinder / PropsEdge references): 56px rows, 36px round photos, one-line "J. Brunson" names (`.depth-short`, computer only), the injury tag pinned on the photo's corner, "N with · N without" games this season under each teammate (`.depth-sub`; real counts from teamPlayed / teamSat; the references show minutes, which we don't have for teammates), and the with / without buttons side by side, tinted red / green. Both new spans are hidden on phones; the phone depth chart is unchanged.
- Trends table on computers fits the window (owner: "its all on the screen no cutoff just scrollable to see the rest of the rows"): `.page-trends:has(> .tg)` is exactly the window height below the top bar (63px less under 1180, where the sections are a tab row), and the rows scroll inside `.tg-scroll` with the header pinned and the Rows / pages footer always visible. The Cards view still scrolls the page.
- Research chart: the dates under the bars were clipped on computers (axis was a fixed 52px with `overflow:hidden`); it now grows to fit.
- Checked 1024 / 1280 / 1440 / 1920 (page height equals the window, footer in view, no sideways scroll, no console errors); phone screenshots with and without the change are pixel-identical.

### 2026-12-12 - Glass on computers, premium chart bars
Owner: "can we go with that glass design for desktop as well" and the trend bars "look super bland". The last block of `src/desktop.css` (1024px and up only) brings over the phone's glass: the same tokens (sky accent, steel-blue/teal/violet light behind a fixed wallpaper), translucent cards with a light top edge and real blur (computers have few panels, so it's cheap), frosted top bar, search, sticky table header and menus, glass pills and lighter tiles inside cards. Dark shadows only, no glows.
- Chart bars: lit glass columns: color brightening toward the top with a thin bright cap, a sheen down the left side (`.bar::after`), a darker seat at the base and a soft drop shadow; combo bands get a fine light divider; hover brightens a bar. Supporting stats bars are steel-blue glass; heat tiles get a faint light from above. Trends table Save stays a plain icon+text.
- Phone unchanged: iPhone 13 screenshots with and without this change (same data) are pixel-identical. Checked 1280 / 1440 / 1920: no sideways scroll, no console errors.

### 2026-12-12 - Laptop / desktop redesign (1024px and wider)
Owner: full redesign of the computer layout after PickFinder / PropsEdge (structure and density only; Kova's own Graphite palette, no copied branding). Everything is in `src/desktop.css` (loaded last, every rule inside `@media (min-width:1024px)`) plus desktop-only components, so phones and tablets are untouched: iPhone 13 screenshots of Trends and Research are pixel-identical to before. `useDesktopResearch` and the Trends "wide" switch now flip at 1024px (were 1081 / 1080).
- Trends (`src/pages/TrendGrid.jsx`, table view): one row of filter dropdowns (Stat, Games, Teams, Position, Hit rate min, Defense, Shot chart, Sort) with Clear; compact game strip with Table/Cards on its right. Rows are 64px: photo, name + position, "O line Stat", matchup + time (+ injury tag). Columns Score | Defense (opponent logo, "Rank #N vs POS") | Avg L10 | Diff (avg minus line, % above/below) | L5 L10 L15 H2H Season as full-cell heat tiles (six tint steps, % big, x/n small) | Streak | Save. The header sticks under the top bar; every header sorts; the footer has Rows 25/50/100 and pages. Number columns grow with the screen (no empty band at 1920); 1024-1279 tightens columns and makes Save icon-only. New filter keys `team` and `pos` in Trends.jsx (phones ignore them).
- Research (`PlayerResearch` returns a separate desktop tree; pieces in `src/research/Desk.jsx`): main column + sticky right column (clamp(320px, 30%, 440px); 300px under 1280). Main card: photo, name, position, jersey, team @/vs opp + time, injury tag; PrizePicks line picker, +/- stepper, Save, Share on the right (icon-only under 1440). One scrollable stat row with each tab's real PrizePicks line underneath (blank if none) and a Game / 1H / 1Q group on the right (1H = PTS, PRA; 1Q = PTS, REB, AST). Filter row: Filters (existing panel), Opponent, Splits (home/away), Season, Without players (teammates out), quick chips Home/Away (tonight's venue) and Minutes 25+. Hit-rate strip, then a 300px chart (TrendChart got an optional `height`). Below: Supporting stats (Minutes, Usage %, FGA, 3PA, FTA bar charts, only metrics with data), Depth chart (unchanged), Game log (last 15 games that pass the filters; selected stat tinted over/under).
- Right column: Line movement (compact, step chart hidden, goblins/demons kept), then a 3x2 tile grid: Matchup (Kova score + Game outlook: ESPN win projection ring, records, DraftKings spread and price), Shooting (shot chart), Defense (defense vs position + offense vs defense), Similar (comparable starters; hidden for research-only stats), Injuries, Odds (ESPN moneylines, no-vig chance, DraftKings spread, total). The column scrolls on its own when a panel is taller than the screen (Shooting and Defense are).
- Left out (no real data): player height, potential assists / passes / rebound chances, multi-book odds and implied chance per prop, prop history.
- Gotcha: older CSS sets `order` on panels (depth chart, grade card); `.dk-main > *, .dk-panel > *` reset it.
- Checked with real data (local server proxying Render) at 1024, 1280, 1440, 1920 and iPhone 13: no sideways scroll, no console errors; tiles, 1H, filters, Without players, sort, rows per page and Position filter clicked through. 5 tests and the build pass.

### 2026-12-12 - Stat pills line up with the content
The pill row runs edge to edge (margin -14px, padding 14px) with scroll-snap, but it had no scroll-padding, so swipes and taps snapped the first pill against the card border. It now has scroll-padding-inline 14px, so pills snap to the content line (x=27 on iPhone 13, same as the injury line), plus a 14px fade on the left edge for the pill sliding out.

### 2026-12-12 - Trends cards redesigned
Owner: "complete trends redesign, compact, with the information we need ... player well visible, clear picture and badges". TrendCard (Trends.jsx) is now `.tcard`, styled in mobile.css for all widths:
- Top row: a 66x58 rounded photo (full-size ESPN headshot, team-color glow) with a team logo badge on its corner; then name with any injury tag as a small amber or red pill, "O line Stat", and the game; then on the right the big L10 record (green 70%+, red 40%-), the mini chart and "N straight" when 3+.
- One badge row: Score (tone color), L5 %, the defense matchup (soft green / average amber / tough red), and an icon-only Save at the end.
- The write-up is clamped to two lines.
- The minutes average left the card (it truncated); it's in the game line's tooltip and on Research.
- The Trends controls block is tighter on phones. Computers get an auto-fill grid of 340px+ cards.
- Measured: 104 cards average 169px on iPhone 13 (old 223px). No sideways scroll at iPhone 13 / SE, no console errors, desktop grid checked.

### 2026-12-12 - Header buttons stay on one line
Owner (upset): on their phone the four buttons wrapped onto their own row under the injury line and made the header taller. On phones the utilities row is now nowrap: four 30px icon buttons (depth chart, starters, save, share) sit right of the injury text, which shortens with an ellipsis. Checked at iPhone SE, 13 and 15 Pro Max: row 39px, same line, no sideways scroll. Never let header rows wrap or grow.

### 2026-12-12 - Dock, take 2: small and lightly frosted
Owner: the dock looked "solid"; they want it "a lot smaller so it's not in the way", with "a nice frost but minimal frost". The phone dock is now a centered capsule that fits its content (~265px x 48px): background rgba(255,255,255,.07), blur(9px) saturate(160%), a thin light edge and a soft shadow. The open tab is a 16% white pill with icon and name; the others are 46px icon buttons. Page bottom padding is 72px plus the safe area. Don't make it opaque again.

### 2026-12-12 - Shortcut buttons beside Save / Share
Owner asked for small buttons in the empty spot beside Save / Share for the depth chart and comparable starters. Research.jsx's research-actions now starts with two 34px icon buttons: ListOrdered goes to .depth-chart, and Users goes to .sv (Comparable starters). The Users button switches to the Matchup tab first and retries for up to 30 frames until the panel renders; it shows only with an opponent and a non-research stat, like the panel itself. scroll-margin-top 72px keeps targets below the pinned header. Checked at iPhone 13 and SE: both land at 72px, no errors.

### 2026-12-12 - Glass dock, pinned header, new logo
Owner: "a nice glass dock like the one in the picture" (a floating YouTube-style capsule), "fix the top header, hate the current logo", and the header moved when scrolling.
- Logo (all widths, App.jsx Logo + favicon src/assets/kova-mark.svg): a sky-to-blue rounded tile with a sheen and a drawn K in dark navy, beside a bold "kova".
- Phones: the header is position:fixed with blur (it was sticky, so it rode the iOS pull-down bounce); the workspace gets padding-top; html/body use overscroll-behavior-y:none.
- Phones: the dock is a floating glass capsule 14px from the edges and 10px above the home bar. The open section sits in a lighter pill with icon and name; the others are icon-only (names kept for screen readers via aria-label). Page bottom padding is 92px plus the safe area.
- Checked at iPhone 13, SE and 1440px: no sideways scroll, no console errors.

### 2026-12-12 - Depth chart with / without filters
Owner: "better depth chart and where we can filter the trend with and without that player in game". Each teammate in the depth chart (the player's own team only, not himself) has two buttons: without (games he sat) and with (games he played). They use the server's per-game `teamPlayed` / `teamSat` ids (private-research context.game_notes; this season only), and a game with no lineup record never matches. The filter state is a Map(id -> mode) in Research.jsx. It narrows every window, the chart, filter counts and period requests, and adds to the filter badge. Active filters show as removable chips under the controls. The depth chart shows "N games match - X% over line" with a See chart button. A button is disabled when this season has no such game.
- On phones, starter and 2nd exactly fill the width (deeper backups a swipe away), position letters aren't sticky, and long-press text selection is off on the chart.
- Checked with the local data server and real ESPN data. Without Ryan Conwell took Portis's L10 from 6 of 10 to the 2 games Conwell sat. Checked at iPhone 13, SE and 1440px: no sideways scroll, no console errors.

### 2026-12-12 - Frosted menus
Owner: dropdowns were "fully clear"; make them "like a frost". On phones every popup (dropdowns, search results, account menu, bottom sheets; they render in a portal on <body>) is a near-solid frosted panel: a 95-98% opaque slate gradient, a light top edge, blur and a deep shadow. The selected row has a soft blue frame. The older `:root[data-palette] .pop` rules (background from --panel-hi, now translucent) made them see-through.

### 2026-12-12 - Phone compact pass and depth chart
Owner: "compact everything, I hate open gaps and the bad placement, also the player depth chart" (PickFinder screenshots as a density reference only; nothing copied). Phones only, in `src/mobile.css`:
- Save and Share are icon buttons beside the injury line.
- The line row holds the PrizePicks picker, the stepper, and Defense #rank plus Shot chart. ResearchShortcuts moved into `.line-row` in Research.jsx; it stays hidden on computers.
- Opponent / Season / Home-away and an icon-only filter button share one row.
- The hit-rate strip and chart sit tight under the controls, and Minutes is shorter.
- "Back to games" is now "< Games" beside the section tabs (SideTabs.jsx).
- Game outlook is tighter.
- Depth chart: rows with a 30px photo and a left-aligned name. Starter and 2nd fit on screen and deeper backups are a swipe away. Sticky position letters, and a one-line swipeable injury key. Gotcha: `overflow-wrap:anywhere` inside table cells shrinks columns to one letter.
- Research page on iPhone 13: 5107px -> 4657px. Checked at iPhone 13 and SE: no sideways scroll, no console errors.

### 2026-12-12 - Phone redesign
Owner: "everything looks so big on the screen and cramped ... a nice redesign that looks way better, high quality colors and components". `src/mobile.css`, loaded last and only at 720px and narrower (computer layout unchanged). It uses one type scale (11 / 12.5 / 14 / 16 / 20), 4px spacing steps, 10/14px radii, flat slate surfaces and one sky accent; teal and red stay the result colors.
- The header is a single 52px bar. The four sections moved to an app-style tab bar at the bottom (safe-area aware).
- Research: smaller player header. The 22 stats are one swipeable pill row instead of a six-row grid. Controls are 34px. Chart axis labels no longer overlap. Minutes fits all 10 games without sideways scrolling. Defense vs position rows take two lines. Head-to-head and starter tiles are compact.
- Trends cards: record and Save at top right, then score / last 5 / mini chart in one row, and the write-up clamped to 3 lines. Measured average 321px -> 223px per card. Moneylines rows are tighter.
- Gotcha: older rules written with `:-webkit-any()` count as an extra class, so a couple of overrides use `.chart.chart` to win.
- Glass (owner: "I really wanted like a glass look so it looks premium and high quality"): frosted, translucent panels (white gradient, light top edge, soft shadow) over a fixed dark background lit by steel-blue, teal and violet pools. Glossy result bars, glass pills and segments. Cards fake the frost with gradients, because live blur on ~85 Trend cards scrolls badly. The header and tab bar use real blur (iOS Safari renders it; headless Chromium doesn't) and are 90%+ opaque, so they stay clean either way. This replaces the earlier "no glass" look rule for phones only.
- Checked at iPhone 13 and iPhone SE with live data on all four tabs: no sideways scroll and no console errors. 17 tests and the build pass.

### 2026-12-11 - 22 NBA research stats
Five shooting fields use the player log. Fantasy uses PrizePicks weights. First-half and Q1 use /api/periods on demand with six-hour event caching and per-stat box-score checks. Missing coverage stays out of hit rates. Research lines are labeled and unsupported grades omitted.

### 2026-12-11 � Research readability
Inter is served locally. Stat tabs use NBA abbreviations and wrap on narrow panels. Chart height follows viewport height and side scrolling remains independent.

### 2026-12-11 � Research typography and layout
Self-hosted DM Sans, neutral charcoal surfaces, larger controls and quieter scrollbars. Player identity and actions share the header. Hit rate and averages live with the chart. Checked 390px and 1440px layouts, filters and independent sidebar scrolling.

Dec 10: Updated Graphite to matte slate and muted mint. Made the desktop matchup column independently scrollable. Research filters now expand beside the chart controls, with anchored keyboard-friendly menus and a verified DraftKings logo.

Dec 10: Redesigned the Kova workspace rail, Trends controls and Research layout. Research now pairs the filtered trend with per-game minutes and shows the ESPN win projection alongside sourced DraftKings spreads.

### Dec 10: Comparable starters

Research defaults to a player's confirmed starting slot when game-level coverage exists. The panel shows up to 15 recent starts, with a toggle for an eight-minute band around the player's last-five minutes average. Archived lines drive the over, under and push breakdown.

### Dec 10: Trends table moved up

The title, update time, layout switch and sort controls share a compact header. Phone controls wrap below the title. Trends alone uses tighter stack spacing and shorter game buttons.

### Dec 10: Trends table visual refresh

Comparison rows group recent percentages into a single form strip with sample counts, use compact score and defense badges, and put the player and prop line first.

### Dec 10: Compact Trends comparison table

Wide screens open a sortable, paged table with prop history and matchup ranks. Phones open the cards. A view switch exposes both layouts without another data request. Historical percentages show their sample counts.

### Dec 10: Trends defense badges

Trend cards label the opponent's season allowance by position and prop stat. Badge, write-up, matchup sort and defense filters use the same rank. Badges require all 30 teams in the comparison.

### Dec 10: Faster player research and complete Trends cards

Trends uses stored box scores in bulk and sends compact scoring, games and shot inputs with the board. The frontend no longer fetches each card's Research payload. A two-minute Worker cron refreshes the board through the origin cache. Older lines expire or disappear at tipoff. Research requests full-game logs directly and skips unused history enrichment.

### Dec 10: Desktop navigation and initial loading

The desktop rail uses a compact frosted panel and an immediate active state. Switching pages no longer waits for an exit animation. Research starts the selected player's request alongside league data. Trends preloads only on its own NBA route, and individual data requests no longer rerender unrelated resource subscribers.

### Dec 9: Recent position ranks and NBA averages

Confirmed starter defense adds Season, Last 10 and Last 5 values and ranks. Rows compare the selected window to the average of the 30 teams. Recent coverage counts describe verified games inside each window. PickFinder documents a different sample that includes reserves.

### Dec 9: Confirmed NBA starting-position splits

Exact-position defense averages use the opposing starter's box-score totals, matched to NBA-confirmed starting positions. Research and Trends label these as starter splits. The same rankings feed matchup research, filters and the score's defense input.

### Dec 9: Defense position picker and coverage fallback

The Research position menu uses the shared filter dropdown. When a specific position lacks a usable rank, the panel labels and displays the corresponding group with its available windows. Exact-position rows show season ranks only.

### Dec 9: Five-position defense

Added season splits from dated ESPN assignments and completed box scores. Matchup, Trends, score defense and historical filters use the listed slot when coverage qualifies, with group fallback. Five-position recent windows are unavailable. Predictive lift has not been backtested.

### Dec 9: Sourced matchup depth chart

Added Depth chart below research details: current team/opponent selector,
PG/SG/SF/PF/C rows and ESPN-ordered starter/backups, all supplied depths
reachable in a horizontally scrollable table. Sticky position labels,
keyboard focus, current-player highlighting and click-to-research for
known roster players. Injury tags come from existing sourced reports
(OUT/Q/DOUBT/DTD); missing reports do not imply a healthy status.
Labels say ESPN listed depth and show check time, not confirmed starters.
New useDepth resource refreshes when stale/visible and every 15 minutes;
team changes reset horizontal scroll. Source endpoint is companion
Private-research change; no inferred player order or placeholder numbers.
Build and 15 frontend tests pass. Backend: 15 Kova API and 13 existing depth
tests/build pass. Real public ESPN CLE/MIA responses used to verify five
rows/order, team switching, highlighting, phone sideways scroll and opening
Mitchell at 390/1440, no overflow/page errors. Screenshots inspected.
Publish both PRs, then verify the live source endpoint and website.

### Dec 9: Fast Trends, evidence-based notes and the promised Research chart

Owner reported slow/choppy sort animations and generic write-ups, then
reiterated the Research chart arrangement previously described but not
implemented. Trends now uses plain keyed articles without layout springs
or staggered entrance delays. Per-card backdrop blur explicitly disabled
in both browser properties; layered glass colors remain. Offscreen cards
use block-only intrinsic sizing/content visibility, avoiding width caching
across phone resize. Derived scores/ranks/notes cache by player+league data
and resource status. Memoized cards and stable navigation callbacks avoid
rerendering every SVG/card on sorts or unrelated player arrivals.
Notes use actual combo defense totals, current-season non-preseason form,
and teammate-out splits with at least five games and explicit counts.
Single H2H games and thin splits don't become insights; no generated data,
LLM calls or score/model changes. Tests cover sample limits/missing values.
Research now places filters above a hit-rate-left/window-right summary,
with average/median below, compact value badges, bigger desktop logos,
aligned dates, clear line label and tall upcoming outline. Phone summary
wraps; no extra page height in chart bars. Bar transitions are 180ms without
per-game stagger and honor reduced motion.
Build and 15 tests pass. Real-data Chrome checked L5 summary against bars,
L10 changes, sort/filter selection, notes, no per-card animations/blur,
390/1440 overflow/errors and screenshots. Final 4x CPU sort-to-paint samples
were 62–163ms (browser test, not a universal device FPS claim). A prior
check encountered transient API 502; final test preserved actual retry
behavior and passed. Publish via PR and verify Cloudflare deployment.

### Dec 9: Match supplied green/amber/red data colors and four heatmap bands

Owner supplied exact reference swatches. Shared result colors now use
#34D399 green, #FBBF24 amber and #F87171 red. Heatmap uses four display
bands: 1–5 tough red, 6–10 strong muted red, 11–15 average amber, 16–30
soft green. Court green fills use #16A34A/#22C55E as in reference; removed
orange/cyan five-band palette. Opaque zone fills prevent overlay mixing.
Display verdict cutoffs follow these bands; underlying ranks/model/score
unchanged. Black/burgundy glass retained. Build and 12 tests pass; real-data
Chrome at 390/1440 verifies tokens/four bands/single court and no overflow
or errors. Phone screenshot inspected. Publish via PR and verify live.

### Dec 9: Compact player identity/metrics row and coherent search focus

Owner flagged oversized empty player header and nested rounded focus line
inside search. Desktop header now groups identity, metrics and portrait in
one compact grid row; averages/hit count no longer stretch to opposite
ends. Long names wrap within their column. Phone layout retained.
Search focus ring belongs to the enclosing field; input retains a visible
parent focus state without nested outline/border. Suggestions have a more
opaque frosted background for readable results over underlying cards.
Build/12 tests pass. Real-data Chrome at 1081/1440/1920/390 checks header
height, no identity/metric overlap (Egor and Giannis), search focus and
selection/Escape, no overflow/page errors. Screenshots inspected. No data
or backend changes. Publish through PR and verify Cloudflare deployment.

### Dec 9: Equal-height shot/starter panels with an internal results scroll

Owner asked starters card to reach the shot chart's bottom and show the
rest without expansion. Desktop paired row now takes its height from the
court; size-contained starters card fills that height and scrolls its list.
All qualifying rows render; Show all/Show fewer removed. Sticky column
headings, keyboard-focusable labeled region, thin scrollbar, position
change resets to top. Other layouts cap list at 480px for touch scrolling.
Build/12 tests pass. Real-data Chrome at 1440/1920 verified equal tops and
bottoms, >6 rows, internal overflow and reaching bottom, no expand button,
position reset; 390px list scroll and no overflow/errors also pass.
Screenshot inspected. No data/backend changes. Publish via PR and verify.

### Dec 9: Center wide workspace, remove duplicated charts, unify filters

Owner flagged left-pinned wide desktop and duplicate shot chart after
Shooting selection. Workspace now centers within the area after the rail
at large widths. A responsive hook mounts paired analysis only on desktop;
SideTabs mounts its court only below desktop. Desktop Shot chart action
jumps to the single court below the chart instead of rendering another.
Recent starters likewise mount only in the appropriate layout.
Chart-row filter icon and phone shortcut now open one shared grouped
filter sheet (desktop side dialog / phone bottom sheet). Removed redundant
desktop header filter button and its spacing hack. Rest/Result promoted
above the collapsed teammate/similarity section. Added real game-usage
range filtering and histogram; missing usage excluded when range active.
Additional filter count includes all range/similarity filters. Existing
opponent/season/venue dropdowns retain checks and have cleaner styling.
Chart height now responds to viewport changes (150 phone / 208 desktop).
Build and 12 frontend tests pass. Real-data Chrome checks center geometry
at 1440/1920/2560, one mounted court/jump across breakpoints, unified filter
open/presets/reset, Season/Home dropdown selections, chart heights at
390/320/1080, no overflow/errors. Inspected wide and filter screenshots.
No backend or scoring changes. Publish via PR and verify Cloudflare live.

### Dec 9: Black/burgundy glass and compact research workspace

Owner approved reference-style structure with black glass and minimal
subdued red instead of purple/blue. Updated shared palette and surfaces.
Desktop gets left navigation rail at 1180px+, a tighter player/chart card,
paired shot chart/recent starters below it, and line movement plus compact
score and matchup tools on the right. Score factors expand on demand;
full line graph and alternate lines remain in Lines tab/line dropdown.
Mobile keeps original inline shortcuts, full score and compact card.
Desktop chart height reduced to 208px, phone stays 150px. Data/score and
scan fixes unchanged. No invented depth-chart/tracking sections.
Build and 11 tests pass. Real-data Chrome at 320/375/390/720/1440 checked
all pages, Save/Share, filters, shot chart and score expansion, panel order,
nav rail and no overflow/page errors. Inspected final phone/desktop shots.
No backend changes. Publish through PR and verify Cloudflare deployment.

### Dec 9: Restore pronounced frost and richer chart colors

Owner explicitly rejected the muted colors and removal of glass. Shared
palette now has deep-blue ambient backdrop, translucent blue surfaces,
28px blurred/saturated main cards and 20px Trends cards, frosted search,
header, controls and 36px sheets. Background remains calm with no stripes
or literal texture. Teal/red charts and amber are richer; bar labels follow
result color. Shot court colors are opaque per zone: transparent nested
rectangles had mixed into muddy pastel colors. Rank meanings/data unchanged.
Compact layout, inline shortcuts and score/scan fixes retained. Updated
standing look preference above so future helpers don't flatten it again.
Build/11 tests pass. Real-data Chrome checks four pages, Save/Share,
filters/shot chart and 320/375/390/720/1440 widths; inspected phone previews.
No backend changes. Publish via PR and verify Cloudflare live.

### Dec 9: Score sort honors available scores while others load

Live scan fix confirmed Harden/Mitchell return as coverage grows (29 to
85/168, 106 eligible props), instead of restarting. Found a second UI issue:
Score sorting silently fell back to hit-rate order until every player
score finished loading. Now ranks available scores immediately; pending
scores stay beneath them and move into place as data arrives. No changes
to score calculation. Final live backend scan reached 169/169 complete.
Fresh trend namespace v4 avoids a v3 response cached before Render's
rebuild; unknown completeness also refreshes rather than waiting five
minutes. Real-data Chrome verified Harden 94 and Mitchell 92 in both
Research and Trends at 390/1440px, no overflow/errors. Build and all 11
frontend tests pass.

### Dec 9: Missing high-score trends traced to incomplete server scans

Live feed checked only 18 of 168 board players and returned no Harden or
Donovan Mitchell rows, while Research still graded their matchup. Backend
companion keeps pending full-game history jobs running across requests,
uses no period/dunk enrichment for Trends, refreshes incomplete scans after
15 seconds and returns all qualifying props without a 60-row hit-rate cap.
Frontend uses a new trend cache/query key, shows honest partial coverage and
refreshes incomplete results every 30 seconds while visible. Edge freshness
for Trends reduced to 15 seconds. Score/model unchanged; Matchup sort is
still separate from Score. Backend regression tests cover pending-job
continuation, short partial-cache TTL, deduplication and >60 qualifiers.
Build and 11 frontend tests pass. Backend tests and live verification are
recorded in the companion data-server PR; verify both deployments.

### Dec 9: Cohesive mobile app finish across the workspace

Owner rejected the generic visual finish and requested a premium mobile
app feel. Added app-finish.css as the shared final surface/control system:
quieter graphite background without diagonal stripes, layered dark panels,
cool muted selection tint, consistent corners and system typography,
slimmer in-page navigation, refined search, readable chart grid/line labels,
calmer teal/coral result colors and compact player card/photo retained.
Refined Trends cards/notes, defense/H2H tiles, Moneylines value labels,
Saved cards and an intentional empty Saved state with Browse trends.
Filter categories now lead; opponent/season/venue expand below with a
Filtered indicator when active. Filter hit rates use result-sensitive
color rather than always green. Shot chart retains existing rank meaning
but uses calmer colors and readable court lines/labels. Share preview
centered. No research dock overlays content. Data/model behavior unchanged.
The new final style layer also removes repeated card blur to keep mobile
rendering lighter; header/dialog blur remains. No raster textures, glows,
new fonts, fabricated data or backend changes.
Build and all 11 tests pass. Real-data Chrome checked all four pages,
Saved empty/populated and save toggle, sharing, Defense/Shot shortcuts,
filter presets/reset, expanded venue control, Escape, and research/filter
overflow at 320/375/390/720/1440px. Inspected phone, desktop, shot chart,
filter and sharing screenshots. One direct Render check briefly returned
502; final full check passed through the normal Cloudflare data endpoint.
Publish through PR with standing owner approval; verify Cloudflare live.

### Dec 9: Distribution filters inspired by the new research references

Added grouped Stats/Defense/Game controls with real game distributions,
dual sliders, selected-range removal chips, average of the selected prop,
hit rate against its current line, and matching game counts. Minutes,
FG attempts, absolute final margin, pregame position-defense ranks and
pregame pace ranks work together with existing filters. Defense presets
use Kova's direction: 1–10 soft, 11–20 middle, 21–30 tough; pace 1 fastest.
Missing historical ranks/attempts never enter an active range filter.
All-range defaults preserve existing behavior. Rank coverage is shown.
Same sheet works at phone and desktop (right side on desktop), with
Reset/Done and native Escape/focus handling. Compact player card and
inline shortcuts retained. No fabricated tracking/odds filters or backend
changes. Potential assists and historical betting totals remain unsupported.
Build and 11 tests pass; real-data Chrome at 320/390/1440 checked presets,
sliders, reset, removal controls, Escape, overflow and page errors.
Phone/desktop screenshots inspected. Owner's standing auto-live approval
applies; publish through a PR and verify Cloudflare deployment.

### Dec 8: Compact mobile research and inline shortcuts

Owner wants the player/photo card retained, a shorter chart and no dock
covering research. Phone layout now has inline Defense (selected-stat
rank), Shot chart and Filters shortcuts, with Back to games in the detail
section. Chart bars use 150px height; hero spacing and window cards are
smaller. Status, Save/Share and minutes follow the chart on phones.
A native filter sheet combines opponent/season/venue, minutes, teammates,
similarity/rest/result and margin using desktop's existing filter state.
Reset clears all and Show games returns to the card. Defense details
precede the score on phones; desktop keeps its sidebar and controls.
Build and ten frontend tests pass. Chrome with real data at 320/375/390/
720px and 1440px checked inline shortcuts, defense/shot jumps, selections,
counts/reset, Escape, resize cleanup, reduced motion, sidebar and no
horizontal overflow or page errors. Inspected 390px screenshot. No backend
changes. This updates PR #13; verify merge/deployment before claiming live.

### Dec 8: Saved props, real mini charts, minutes, status and sharing

Owner approved all proposed research tools. Added Saved navigation and
device-local bookmarks of player/stat/line/matchup (up to 50). Saved cards
compare the current standard line only for the same matchup. Storage errors
are visible; old matchups are labeled. Trends adds game filtering, actual
last-ten bars with a line marker, last-five minutes and injury-report status
when listed. Research adds minutes context, Save and a PNG research-card
preview with download/native file sharing when supported. Source data goes
through api.js; confirmed starting lineups are not supplied by this feed.
Status time says data fetched, rather than claiming ESPN published then.
Selection highlights use neutral checks; data results/defense keep semantic
green/red/amber. Corrected Trends defense wording to position totals per game.
Verified build, storage/cache/rank tests, Chrome at 390px and 1440px with
real API responses: game filter, save/reload/open/remove, minutes, share
preview and PNG download, four tabs/sidebar and no overflow/page errors.
Reviewed screenshots and exported card. No data-server changes.

### Dec 8: Refresh rank data and add meaningful summary colors

Verified live coverage: all 30 teams have pace and G/F/C points-defense
ranks. Old in-browser/edge responses could still predate rank fields.
Versioned saved data to v2 and API query schema to rank-v2. League refreshes
when visible after freshness expires and every five minutes while visible.
Summary now follows owner's third reference with points/rebounds/assists/
threes plus selected combo, real W/L scores, compact uppercase section
labels, green selected stats and rank colors (1–10 soft green, 11–20 amber,
21–30 tough red). Defense tiles include steals and rank ordinals. Build,
cache/rank tests and 390px/1440px browser checks pass before auto-publish.

### Dec 8: Compact Trends cards

Owner said cards were too large/empty. Reduced card padding, row gaps,
photo size and explanation padding; removed minimum heights while keeping
all information and tap targets. Build and 390px/1440px checks precede
automatic publication.

### Dec 8: Clear filter checks, five-rank matching and combined matchup panel

Games-like-tonight chips show empty boxes when off and green checks/outlines
when selected, with aria-pressed preserved. Similarity now compares opponent
pace/selected-stat defense within five rank places using historical pregame
rankings. This is our interpretation of owner's "top 5" request; StatLab's
exact algorithm was not verifiable. Server companion versions rank caches.
Combined H2H panel shows three recent meetings, selected combo stat, last
four other starters at the position, last-10 averages including FGA/FTA,
and position defense allowance/rank tiles. Missing values stay empty.
Defense combo ranks are calculated from summed per-position allowances.
Build, six frontend tests, ten server feature tests and 390px/1440px
browser checks pass. Standing auto-publish applies.

### Dec 8: Make the glass visibly translucent

Owner said the panels still did not look like glass. Reduced graphite panel
opacity, added a fixed monochrome folded backdrop and increased surface blur
so its shading is visible through cards while scrolling. No bright edge
lines or colored glows. Preserved data/filter behavior. Build and
390px/1440px browser checks precede automatic publication.

### Dec 8: Historical pace/defense matching and H2H polish

Games like tonight includes Similar pace (within 3 possessions/48 minutes)
and Similar selected-stat defense (within 10% allowance to selected position).
Data uses season-to-date box scores strictly before each historical date,
five-game minimum, dated box-score positions, and overtime normalization.
Missing history is excluded, including older seasons not available in the
current server payload. Match tonight enables available similarity filters.
Chip counts combine existing filters; unavailable targets disable the chips.
H2H selected cells fit the numbers, header highlighting removed, glass
shadows and row fills softened. Tests cover boundary/missing data and
server leakage/overtime/position-label cases. Both builds and 390px/1440px
layout checks pass. Server companion PR must deploy before real matching.

### Dec 8: Softer graphite glass and compact game filters

Owner liked the reference's compact filter groups and head-to-head sections.
Refined glass transparency/shadows, rounded inset controls and selected H2H
cells. Games like tonight now includes rest and win/loss chips with actual
matching counts, sharing existing filters and teammate selections. Click an
active chip again to clear it. Existing sidebar retained. Build and browser
checks at phone/desktop required before automatic PR merge.

### Dec 8: Prop explanations and search below navigation

Owner explicitly requested short explanations inside Trends cards, overriding
the older no-explanatory-footnotes rule for this feature. Added factual
defense allowance/rank where the selected stat exists and last-five versus
season averages with sample counts. Combo stats use game-log comparisons.
Search moved from the top header into the page below the main navigation.
Desktop sidebar remains. Build and 390px/1440px browser checks required
before publishing through a PR under the standing auto-publish instruction.

### Dec 8: Standing publishing instruction

Owner: "always push it live". After required build/tests and phone checks,
open the review PR and merge finished changes to main automatically.
This overrides the earlier owner-merges-only instruction. Verify the
deployment when possible and disclose any remaining deployment failures.

### Dec 8: Restore the desktop matchup sidebar

Owner requested Matchup/Shooting/Lines/Injuries back beside the chart.
At 1081px and wider, Research has a 376px sticky right column with the
matchup cards stacked inside it. Narrower screens keep the single-column
flow. Rounded glass styling stays. Build and 390px/1440px browser checks
cover layout and tab switching. Submitted as a separate review PR.

### Dec 8: Players to watch today

Research shows today's team points and assists leaders on entry and below an open player's research. Tap a card to open that player. Rankings use team totals in the server's stored current-season box scores. The server change must reach Render for leader cards to populate.

### Dec 8: Rounded glass cards and player-focused Research

- Owner provided three reference screenshots and authorized the complete
  direction: distinct rounded Trends cards (two columns desktop, one phone),
  a larger player cutout/name/average in one centered Research panel, and
  compact supporting data below. Keep Kova's graphite identity and tools;
  the reference's green branding, glows and explanatory footnotes were not
  adopted. Expanded the same pending design PR instead of publishing.
- `src/glass-workspace.css` layers the new layout over base styles. Main
  navigation is above the page with all names visible. Trends cards keep
  score, line, L5, last-10 record and actual hit/miss marks; Research keeps
  every filter, line tier, chart interaction and matchup tab. Supporting
  matchup cards use two columns desktop and one on phones. Moneylines and
  watch cards share the rounded treatment. No server or model changes.
- Checks: npm run build, existing cache tests, Chrome with real public API
  data at 390px/1440px, all three pages, search/account, navigation, filters,
  stat/window/line controls and Shooting. No sideways scroll or page errors.
  Screenshots inspected. Main remains unchanged until owner merges the PR.

### Dec 8: Flat redesign rejected and reverted before publishing

Owner rejected the broader page redesign: "worse and blocky". Reverted
all uncommitted page/navigation styling and layout changes. Preserve the
previous glass design; cleaner must not mean flat, squared-off or stripped
of depth. No redesign was pushed or deployed. The earlier logo/header PR
remains separate and unmerged. Restored build passes.

### Dec 8: Angular K logo and simpler header (review separately)

- New monochrome geometric K mark and larger lowercase wordmark; matching
  favicon. Header uses quieter league/account controls, 44px touch targets
  and visible keyboard focus. Search stays in the header on every page,
  including phones (second row), replacing the Research-only phone search.
- Kept graphite colors and all research/data behavior. No new dependencies.
- Checked npm run build; Chrome at 390px and 1366px with real public API
  responses: search suggestions, Escape, account palette menu, NBA/NFL
  switching, no sideways scroll or page errors. Screenshots inspected.
- This is a separate pull request for owner review; the prior permission
  to publish the speed improvement does not publish this design.

### Dec 8: Remember recent data when reopening Kova

- `src/data/api.js` now saves up to 24 successful public API answers on
  the device. Reloads reuse copies within the existing freshness windows
  (5 minutes for league, Trends and players; 15 for starters), while
  requesting a fresh copy in the background. Expired, future-dated or
  damaged copies are ignored; disabled/full storage does not block loads.
  Concurrent refreshes of the same answer are prevented. No hosting keys.
- Live public API timings before the change: league ~8 seconds, Trends
  ~28 seconds. This change helps repeat visits/reloads; first visits and
  uncached players can still wait on Render. Server precomputation remains
  a separate possible improvement in Private-research.
- Checked: npm ci and npm run build; four cache tests via
  `node --test tests/data-cache.test.cjs`; Chrome with real public league
  (531 players) and Trends (43 rows) responses. Cached Trends rendered in
  ~740ms with network artificially delayed 4 seconds; 390px and 1366px
  had no sideways scroll or page errors. No server changes.
- Owner's current rule overrides old push instructions: changes go through
  a pull request; owner reviews and merges main to deploy.

### Dec 8: Graphite look (default)

Owner: "I hate the color make it premium like grey black white glass like
a MacBook OS". New palette `graphite`, now the default (styles.css `:root`):
near-black base (#0a0a0b), a soft grey glow at the top instead of the
colored band, neutral see-through panels, white text and a white accent
(selected chips are a soft white fill with a faint edge; buttons like Done
are white with dark text), white logo tile with a black K (logo colors are
`--logo` / `--logo-ink`; the old palettes keep the orange one). The favicon
and the phone's theme color are graphite too. Ocean, Dusk and Ember stay
in the account panel's Colors. The saved choice moved to the
`kova_palette_v2` key so everyone (ocean was the old default) starts on
graphite. Data colors (green over / red under, score tones, shot chart)
are unchanged.

### Dec 8: Kova score rates only the matchup; plain shot-chart colors

Owner (Queta, points vs ATL, scored 100): "doesn't make sense no crazy pace
no crazy shot chart at all ... the only thing that's good is his defense
matchup". The old score was 50 + (projection shift / 12%) x 50, and the
shift included usage, so +0.9 usage plus +0.6 defense hit the cap.
- Now (src/lib/model.js `scoreOf`): each matchup piece reads -1..+1 on its
  own scale: defense vs position rank (counts half), pace ±4% possessions
  vs the league (a quarter), shot chart ±6% on his make rate (a quarter,
  times the scoring share of the stat). Weighted average, 50 + 50 x that.
  Usage still moves the projection and the over chance, not the score.
  100 needs every piece at its softest. Same example: 72 Good matchup.
  Tonight's Trends spread 19-84.
- Shot chart colors (owner: "SpongeBob Patrick star colors", then "red
  should be red green should be green yellow is yellow ... be normal"):
  #1-6 #22c55e, #7-12 #4caf50, #13-18 #eab308, #19-24 #f97316, #25-30
  #ef4444, solid; rank numbers on the court are dark for contrast.
- Then (owner, with a competitor's shot chart: "1-6 is red but ours would
  be green they do 1 tough - 30 weak"): the shot chart alone now shows the
  data's own zone rank, #1 = toughest (allows the lowest FG%, red) to #30 =
  weakest (green): #1-6 red, #7-12 orange, #13-18 yellow, #19-24 and #25-30
  greens. Every other defense rank (defense vs position, Trends "Soft D
  #N") still reads #1 = allows the most, per the v13 rule; ask the owner
  before flipping those too.

### Dec 8: speed on phones (slow loads, Trends stuck, "Couldn't load")

Measured against the live data server (Dec 8 ~15:40 UTC, warm): /version
0.6 s; league 0.54 s first, 0.2 s after (98 KB, 21 KB gzipped); trends
0.19 s; player 0.17-0.2 s (a never-asked player 1.4-1.7 s); starters
0.2-0.5 s. The data server keeps trends about 16 minutes, and the request
that lands after it expires rebuilds it while it waits: 21-23 s (seen
15:41:55). That, Render spin-ups after a restart or deploy, and no time
limit in the app are why phones sat on skeletons or got "Couldn't load".

Kova side (this repo):
- Worker (src/worker.js): answers live in Cloudflare's cache (Cache API,
  per resource: league/trends fresh 60 s, player 120 s, starters 300 s).
  Fresh: served from the edge (~5-10 ms). Stale up to 1 hour: served at
  once and refreshed in the background. Older / missing: asks Render with a
  28 s limit; if Render fails, any copy up to 24 h is served. Header
  `X-Kova-Cache: fresh | stale | miss | old` shows which.
- App (src/data/api.js): each request gives up after 12 s and is tried once
  more (25 s) before the "Try again" card, which now says it's usually back
  in a few seconds. Skeletons add "Still loading, almost there…" after 6 s.
- Trends loads together with tonight's games (App prefetch); rows show as
  soon as they arrive, in hit-rate order with a pulsing score slot, and
  re-sort by score once, when every player's score is in (no reshuffle per
  player).
- Research: the main card paints first; the cards under it and the side
  column (Matchup/Shooting/Lines/Injuries, and so the starters request)
  render a moment later (components/ui/Later.jsx).
- Local check (wrangler dev + Playwright, iPhone 13 and 1366 px): Trends
  rows 0.45-0.95 s, a player's main card 0.1-0.25 s and the side column
  0.2-0.3 s after a tap, no sideways scroll, no console errors.
- Not done: precomputing on the data server's own schedule into KV (needs
  santos4yu/private-research; this session wasn't allowed to attach it),
  and the push to main (blocked here; the work is on branch
  claude/speed-edge-cache).
### Dec 8: Trends filter and a cleaner list

Owner (phone screenshot of Trends): "make this look better and add like a
filter button to filter for stats or to filter by best shot chart or
defense to position".
- A Filter button beside the sort opens a panel (sheet on a phone):
  Stat (only stats on tonight's list), Defense vs position (Top 10 / Top 5
  soft = #1-10 / #1-5 allows the most, data rank 21+ / 26+), Shot chart
  (Above average / Soft spots: his makes weighted by tonight's opponent's
  zone rank, 15.5+ / 19+, the same reading as the Shooting tab; points,
  3-pointers and combos with points only; `shotRank` in
  research/ShotChart.jsx) and Hit rate, last 10 (70/80/90%+). Every choice
  shows how many props it leaves; active filters show as removable chips
  under the head; "No props fit" has Clear filters.
- Rows: column labels (Score, L5, L10) now show on phones too, "N straight"
  only for runs of 3+ (else N/10) and never wraps, and a green "Soft D #N"
  / "Good shots" tag after the stat.
- Dec 8 data: tonight's four teams (ATL, BOS, MEM, SAS) all defend the
  listed players' shot zones well, so Soft spots matched 0 and Above
  average 1. Real, not a bug.
- The 0-100 score sat at 100 for most rows; fixed the same day (next note).

### Dec 8: no zooming on phones

Owner: "remove zooming in and out for mobile ... so it feels like an actual
app". The viewport tag has `maximum-scale=1, user-scalable=no`; iPhone
Safari ignores that, so src/main.jsx also stops its pinch gestures
(gesturestart/change/end and two-finger touchmove), and `touch-action:
pan-x pan-y` on html turns off double-tap zoom. Scrolling still works.

### Dec 8: Kova built (first in private-research/kova, then moved here)

The owner wants a new, simpler site, "nothing to that old website", named
Kova: a clean glass "OS" look with smooth animations, "NOT AI slop",
reusing the current site's components and, for data, "just use what we
already have built but put it into this new model". The concept they showed
(a competitor's research page: search a player, stat chips, average, check
a line, last-N bars, splits, games like tonight, head to head, what the
opponent allows) is only a reference for what to show; Kova has its own look.

- `kova/` is its own Vite + React + Tailwind v4 + motion app (own
  package.json; `npm ci && npm run build` inside kova/). Nothing in the old
  site imports it, and the root build doesn't include it.
- Look: dark glass panels over a soft wallpaper, Geist, orange accent, green
  over / red under. Still no glows, gradient text, neon badges, white pill
  switches or white edge lines.
- Carried over from the current site: ExpandableTabs (the dock at the
  bottom), the player search (cmdk, recent searches, Ctrl/⌘ K), CountUp,
  the tab bar's spring (src/lib/motion.js), the defense-by-position shape
  and its "Nth fewest / most" wording (rank 1 allows the fewest).
- Pages: Research (player, stat chips, average + "6 of 10" over the line,
  All/Home/Away/vs team, L5/L10/L20/Season, line − / +, animated bars,
  splits, games like tonight, opponent vs position, head to head, last 10),
  Trends (hit rate / streak / matchup) and Moneylines.
- Data: `kova/src/data/sample.js` holds placeholder numbers in the existing
  data shapes, and `data/api.js` is the one place the pages read from. Next:
  copy in the existing data code it needs (player search, NBA game logs,
  league context, NFL finder, props board, moneylines) with a small server,
  and host Kova free on Render instead of the old site.
- v2 (owner: black was "boring ... super ai slop ... not glass at all";
  liked how colorful a competitor's glass looks, and wanted its defense
  matchup): a colored band behind the top (fixed, so panels slide over it)
  and soft color fields, tinted see-through panels, three palettes picked
  with `?theme=ocean|dusk|ember` (remembered on the device; ocean is the
  default until the owner picks). Our own colors, not a competitor's.
  Research now has window cards (L5/L10/L15/Season/H2H hit rate + average),
  average + median, a chart with combo parts, an over/under wash, a line tag
  and tonight's game as a dashed slot, and a right column on computers with
  Defense vs position (Season/L10/L5 ranks, Soft/Average/Tough, position
  switch), Offense vs defense (rank for rank, the bar split by strength) and
  Injuries. On narrower screens it is one column with the defense card
  right under the chart (CSS order, `display: contents`; `.research` must
  keep `align-items: stretch` there or the page grows wider than a phone).
- The wallpaper is a fixed layer at z-index 0 inside `.app` (isolated) with
  the page above it, so the body can keep its background. Palettes are
  `data-palette` on <html> (not data-theme, which hosts like claude.ai set),
  picked in the account button's panel and remembered on the device.
- v3 (owner, with a competitor's filter menus and shot chart as reference:
  "we need to add these things"): the Research filter row is Opponent,
  Season (regular / preseason / postseason) and Home / away lists, each with
  game counts and a "Tonight" tag, plus a More filters panel (minutes
  played range, days of rest with tonight's marked, how the game ended:
  wins, losses, won/lost by 10+, within 5). Filters live in
  research/Filters.jsx (`passes`); "Games like tonight" keeps teammates out
  and Match tonight (venue, rest, who's out). Lists and panels open through
  components/ui/Popover.jsx on <body> (under the button on a computer, a
  sheet over a dim layer on a phone), since a glass card can't host fixed
  or blurred children. The right column is Matchup / Shooting / Injuries
  tabs. Shooting is a shot chart: the player's share of made shots in the
  six zones the box-score store tracks (rim, paint, midrange, both corner
  threes, above the break) on a court colored by the opponent's zone
  defense rank (league context `zoneDefense`, 1 = toughest), with Points,
  3-pointers and 2-pointers reads tagged Soft spot / Even / Tough spot
  (no under picks). `.controls` on a phone must stay `flex-wrap: nowrap`:
  a wrapping column lets the filter row widen the card past the screen.
- v4 (owner: "add team logos transparent and player cards transparent not
  in a circle frame ... shrink the drop downs just make them scrollable ...
  remove little side color stripes on things"): TeamLogo and PlayerPhoto
  (components/ui) use the same ESPN files as the current site
  (a.espncdn.com teamlogos/<league>/500/<slug>.png and headshots/<league>/
  players/full/<espnId>.png; slugs in data/teams.js), the photo as a cutout
  on a card tinted with the team color, no circle; when an image can't load,
  a colored letters tag or a silhouette stands in. This workspace and the
  claude.ai preview can't load outside images, so only a real host shows
  them; the project's saved environment ("Private-research") can't be
  switched to from a running session. Lists are capped at about six rows and
  scroll; the picked defense row is tinted instead of striped. More filters'
  game ending is now Win or loss / Wins / Losses plus a final-margin range
  (0–40+ points), after the owner's competitor screenshot.
- v5 (owner: show what each stat was in a combo, "and include potentials
  for rebounds and assists"): bars split into their parts with the number
  and name inside (two lines when tall, one line when short); rebounds split
  OREB / DREB (box scores have both); for Rebounds and Assists a shaded bar
  behind each game shows rebound chances / potential assists with a key
  under the chart (chances, actual, % converted). Per-game potentials need
  one addition when the data is wired: the relay keeps stats.nba.com's
  tracking table for each game day (leaguedashptstats with that date) per
  player; today backend/sports/wnba/tracking.py keeps season and last-10
  averages only.
- v6 (owner: "make trends closer and bigger when its small sample"): bar
  width and spacing follow the game count (research/Chart.jsx `sizeFor`):
  up to 6 games get wide, close bars with bigger labels; 7–10, 11–15 and
  more get thinner bars and smaller gaps. v7 (owner: the heights shouldn't
  change, "the trends just adjust", as on the old site): the chart is one
  fixed height (bar area 256px, the team row 52px) for every window; bars
  scale under the tallest one.
- v8 (owner: "fix the way this looks" on the shot chart, with two
  competitors' charts as reference; "for trends with a potential dont make
  the ending of the stat round make it squared"): the court has taller
  corners, a wider arc and a rim mark; each zone's label is a dark pill with
  the share and a rank chip in the zone's color; a zone list under the court
  (share bar, %, rank tag) sorted by share. With a chances bar behind it the
  solid bar has a flat top and its number is green or red at that edge.
- v9 (owner: PrizePicks lines in the gap left of the line, "with the icons
  of regular line with the little pp logo icon and then the demons and
  goblins", plus PrizePicks line movement for the player and stat): chips
  with the app icon (standard), goblin and demon (kova/src/assets/
  prizepicks.js, 64px data URIs made from the current site's public/
  icons). The nearest goblin and demon show; "+N" opens the rest; tapping
  one sets the line, and the standard chip shows its move since it opened.
  The Line control drops its "Line" word inside that row to fit. A Lines
  tab (Matchup / Shooting / Lines / Injuries) shows the standard line's
  moves: now / opened / change, a step chart from posting to now, the
  moves listed, and tonight's goblins and demons. Real data: the board from
  prizepicks_export_core (odds_type standard / goblin / demon) and moves
  from line_moves.player_moves (standard lines only; goblin and demon moves
  aren't tracked today). The default line for a stat is the PrizePicks
  standard line. The side column is 376px so the row fits.
- v10: the shot chart court redrawn to usual shot-chart proportions (owner:
  "why is the 3 point line so long"): a "U"-shaped arc about 60% of the
  width with straight sides to the baseline, corner boxes, a narrower paint,
  a small restricted area (viewBox 500 x 400). The PrizePicks chips became
  one dropdown (owner: "i want a drop down not just put the lines there"):
  the button shows the line in use with its icon (and the standard line's
  move); the list has every goblin, the standard line and every demon with
  how often he cleared each in the games on screen. Dropdown chevrons
  rotate alone (`.fbtn-chev`) so other icons in a button stay put.
- v11: the Kova grade (owner: a model that grades the prop "by using pace,
  shot chart and defense to position and usage"), kova/src/lib/model.js.
  It starts from his form (0.2 x last 5 + 0.45 x last 10 + 0.35 x season)
  and adds, in the stat's own units: pace (both teams' pace against the
  league's, x0.9), defense vs position (season rank, softest/toughest about
  ±7%, part by part for combos), shot chart for points and threes (his
  zone mix and make rates with each zone moved by the opponent's FG%
  allowed against the league's, at half weight because defense vs position
  already reads that defense) and usage (last 5 and season blended against
  season, +0.8 usage per teammate out; points follow usage most, rebounds
  least). The total stays within ±12% of his form, every factor scaled
  alike. Over chance = normal curve with his game-to-game spread. v12
  (owner: "i want it to grade from 0-100") and v14 (owner: "why does the
  score change with the line it shouldnt ... its still the same matchup"):
  the 0-100 score rates the matchup only and never moves with the line:
  [replaced later Dec 8, see the newest Log note] 50 + (tonight's total shift from his form / 12%) x 50, clamped (no edge
  = 50, the +12% cap = 100). Bands: 80+ Great matchup, 62 Good matchup, 42
  Neutral, below Tough matchup. The over chance (line-dependent) is shown
  beside it; no "take the under" wording anywhere. Data it needs exists: usage per game
  (context.usage_rate), team pace (league context opportunity `poss`),
  zoneDefense + leagueZones, Defense vs position. Shown as a card under the
  main Research card (ring, projected / line / over chance, each factor
  with a note and a bar) and as a letter on Trends rows; Trends sorts by
  grade first, and its Soft D tag now comes from defense vs position too.
- Fixed: `.page` had lost its `position: relative; z-index: 1` (a rule was
  split by a comment), so text placed directly on the page, like the
  Trends title, painted under the wallpaper.
- v12 game card (owner: click a bar for that day's stats and who was out
  for both teams, no contested / deferred, not too big, closes when clicked
  off): research/GameCard.jsx, 300px, beside the bar on a computer
  (Popover `placement="side"`), a sheet on a phone; Esc, a tap elsewhere or
  the same bar closes it. Date, matchup, score with W/L, the picked stat vs
  tonight's line (and chances for rebounds / assists), MIN PTS REB AST 3PM
  STL BLK TO FG, both teams' players out, rest and final margin. Needs per
  game: team score, fgm/fga, and the opponent's players out (box scores
  give the roster minus who played).
- v13 (owner: "flip defensive numbers so easiest is #1 ... like 'allows the
  most'"): every defense rank on Kova's screens reads #1 = allows the most
  (lib/utils `easyRank` = 31 - rank); the data keeps the existing code's
  order (1 = allows the fewest), so the math (strength tags, bars, the
  model) is unchanged. Shot-chart colors follow the shown rank (#1–6 green
  … #25–30 red). Pace ranks stay "Nth fastest"; offense ranks stay #1 =
  scores the most.
- v14 starters vs the opponent (owner, after a competitor's "Other
  Centers vs ATL": "their regular line ... only Starters so not bench
  players unless they started that game"): research/StartersVs.jsx in the
  Matchup tab. Every starter at the picked position (G/F/C switch, the
  player's own by default; the player himself left out) who faced tonight's
  opponent, newest first: when, home/away, minutes, his result in the
  picked stat against his standard PrizePicks line that night (bar with a
  line mark), "went over N of M" and the average difference vs the line
  (and in %). Rows with no saved line say "No line saved". Real data:
  context.position_log (the team's games by position) kept to rows with the
  box score's starter flag, joined with line_archive.lines_on(day)
  ["player|stat"] (standard lines only; nothing saved while the site is
  down, e.g. since Nov 19). Sample lineups are placeholders.
- Preview link (Dec 8): the owner asked to deploy it somewhere; a private
  claude.ai artifact holds a one-file build (VITE_PREVIEW=1 adds a "Preview
  · sample numbers" line; CSS and JS inlined) at
  https://claude.ai/artifact/EFT3npHmzwQmLuE56gV8dV. The real host comes
  once Kova is on GitHub (public repo or a new private one: the owner hasn't
  said) and has its data server.
- This workspace can't reach ESPN (the proxy refuses it), so real numbers
  can't be checked here yet.
- Render keys: the owner pulled Vercel's settings into `.env.render` on
  their PC; 21 came out "[SENSITIVE]". Not needed anymore: ANTHROPIC_API_KEY,
  WEB_PORT and the four Discord ones. They stopped at step 3 (the KV keys).
  A code comment in v2/board/admin_auth.py shows the old admin PIN in this
  public repo; the owner was told to pick a new PIN.

