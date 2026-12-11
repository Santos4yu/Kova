const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname, '../src/research/Filters.jsx'), 'utf8')
  .split('export function FilterBar')[0].replace(/^import .*;\r?\n/gm, '').replace(/export /g, '');
const context = vm.createContext({});
vm.runInContext(source + '\nglobalThis.filterApi = { passes, NO_FILTERS };', context);
const { passes, NO_FILTERS } = context.filterApi;
const target = { pace: 10, defense: 20, pos: 'G', stat: 'ast' };
const game = { min: 30, rest: 1, margin: 2, pregame: { paceRank: 15, defenseRanks: { G: { ast: 25 } } } };
test('similarity accepts boundaries and combines with existing filters', () => {
  const filters = { ...NO_FILTERS, similarPace: true, similarDefense: true };
  assert.equal(passes(game, filters, target), true);
  assert.equal(passes(game, { ...filters, result: 'loss' }, target), false);
  assert.equal(passes({ ...game, pregame: { ...game.pregame, paceRank: 16 } }, filters, target), false);
});
test('missing historical numbers never match', () => {
  assert.equal(passes({ ...game, pregame: undefined }, { ...NO_FILTERS, similarPace: true }, target), false);
  assert.equal(passes(game, { ...NO_FILTERS, similarDefense: true }, { ...target, defense: null }), false);
});
test('rank ranges include boundaries, reject missing data and preserve rank direction', () => {
  assert.equal(passes(game, { ...NO_FILTERS, defenseRange: [21,30] }, target), true);
  assert.equal(passes(game, { ...NO_FILTERS, defenseRange: [1,10] }, target), false);
  assert.equal(passes(game, { ...NO_FILTERS, paceRange: [1,15] }, target), true);
  assert.equal(passes({ ...game, pregame: undefined }, { ...NO_FILTERS, paceRange: [1,15] }, target), false);
  assert.equal(passes({ ...game, fga: 12 }, { ...NO_FILTERS, attempts: [12,20] }, target), true);
  assert.equal(passes(game, { ...NO_FILTERS, attempts: [12,20] }, target), false);
});
test('usage ranges require a real usage sample and include endpoints', () => {
 assert.equal(passes({...game,usage:25},{...NO_FILTERS,usage:[25,35]},target),true);
 assert.equal(passes(game,{...NO_FILTERS,usage:[25,35]},target),false);
});
