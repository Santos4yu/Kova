const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const context = vm.createContext({ valueOf: (g, key) => g[key] ?? 0, Date, Number, String });
vm.runInContext(fs.readFileSync(require('node:path').join(__dirname, '../src/lib/trend-context.js'), 'utf8')
  .replace(/^import .*;\r?\n/gm, '').replace(/export (const|function)/g, '$1')
  + '\nglobalThis.api={teammateOut,minutesTrend,restLabel,savedResult,easternDate};', context);
const { api } = context;
const game = (pts, extra = {}) => ({ pts, min: 30, type: 'reg', current: true, without: [], ...extra });

test('teammate out uses the games he missed, against tonight\'s line', () => {
  const games = [game(25, { without: ['Star'] }), game(22, { without: ['Star'] }), game(15, { without: ['Star'] }), game(10), game(10)];
  const found = api.teammateOut(games, ['Star'], 'pts', 20);
  assert.equal(found.games, 3);
  assert.equal(found.hits, 2);
  assert.equal(api.teammateOut(games, ['Nobody'], 'pts', 20), null);
  assert.equal(api.teammateOut(games.slice(0, 2), ['Star'], 'pts', 20), null, 'two games is too thin');
});

test('minutes only flag a real rise', () => {
  const flat = Array.from({ length: 12 }, () => game(10));
  assert.equal(api.minutesTrend(flat), null);
  const rising = [...Array.from({ length: 5 }, () => game(10, { min: 36 })), ...Array.from({ length: 7 }, () => game(10, { min: 26 }))];
  const found = api.minutesTrend(rising);
  assert.equal(Math.round(found.l5), 36);
  assert.equal(api.minutesTrend(rising.reverse()), null, 'falling minutes are never shown');
});

test('rest labels and saved results', () => {
  assert.equal(api.restLabel(0), 'Back-to-back');
  assert.equal(api.restLabel(4), '3+ days rest');
  assert.equal(api.restLabel(null), null);
  // 8:30 PM Eastern on Dec 3 is 01:30 UTC on Dec 4.
  assert.equal(api.easternDate('2026-12-04T01:30:00+00:00'), '2026-12-03');
  const entry = { startsAt: '2026-12-04T01:30:00+00:00', stat: 'pts', line: 20.5 };
  assert.equal(api.savedResult(entry, [{ date: '2026-12-03', pts: 24 }]).status, 'hit');
  assert.equal(api.savedResult(entry, [{ date: '2026-12-03', pts: 18 }]).status, 'miss');
  assert.equal(api.savedResult(entry, [{ date: '2026-12-02', pts: 30 }]).status, 'pending');
  assert.equal(api.savedResult({ ...entry, startsAt: '2999-01-01T00:00:00Z' }, []), null);
});
