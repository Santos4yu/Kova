const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
function setup(initial = '[]') {
  const values = { kova_saved_props_v1: initial };
  let blocked = false;
  const context = vm.createContext({
    window: { addEventListener() {} },
    localStorage: { getItem: key => values[key] ?? null, setItem: (key, value) => { if (blocked) throw Error('storage off'); values[key] = value; } },
  });
  const source = fs.readFileSync(path.join(__dirname, '../src/lib/saved-props.js'), 'utf8').replace(/^import .*;\r?\n/gm, '').replace(/export /g, '');
  vm.runInContext(source + '\nglobalThis.api = { toggleSaved, removeSaved, get: () => saved };', context);
  return { ...context.api, block: () => { blocked = true; }, serialized: () => values.kova_saved_props_v1 };
}
const player = { id: 'test-player', name: 'Test player', team: 'AAA', startsAt: '2026-12-10T01:00:00Z' };
test('saved line survives reload and stays associated with its matchup', () => {
  const state = setup();
  assert.equal(state.toggleSaved(player, 'pts', 20.5), true);
  const reloaded = setup(state.serialized());
  assert.equal(reloaded.get()[0].line, 20.5);
  reloaded.toggleSaved({ ...player, startsAt: '2026-12-12T01:00:00Z' }, 'pts', 22.5);
  assert.equal(reloaded.get().length, 2);
  reloaded.removeSaved(reloaded.get()[0].key);
  assert.equal(reloaded.get()[0].startsAt, player.startsAt);
});
test('storage failures do not pretend a prop was saved', () => {
  const state = setup();
  state.block();
  assert.equal(state.toggleSaved(player, 'pts', 20.5), false);
  assert.equal(state.get().length, 0);
});
test('damaged entries and invalid line values are rejected', () => {
  assert.equal(setup('broken').get().length, 0);
  assert.equal(setup('[{"id":"test","line":10}]').get().length, 0);
  assert.equal(setup().toggleSaved(player, 'pts', Infinity), false);
});
