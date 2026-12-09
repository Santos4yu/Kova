const { test } = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');

function setup(entries = {}, blocked = false) {
  const storage = { ...entries };
  Object.defineProperties(storage, {
    getItem: { value: k => { if (blocked) throw Error('disabled'); return storage[k] ?? null; } },
    setItem: { value: (k, v) => { if (blocked) throw Error('disabled'); storage[k] = v; } },
    removeItem: { value: k => { delete storage[k]; } },
  });
  let requests = 0;
  let finish;
  const context = vm.createContext({ localStorage: storage, setTimeout: (fn, ms) => setTimeout(fn,ms).unref(), clearTimeout, AbortController,
    fetch: () => { requests++; return new Promise(resolve => { finish = resolve; }); } });
  const source = fs.readFileSync(require('node:path').join(__dirname, '../src/data/api.js'), 'utf8')
    .split('// ------------------------------------------------------------ reading it')[0]
    .replace(/^import .*;\r?\n/gm, '')
    .replace(/import\.meta\.env\.VITE_DATA_URL/g, 'undefined')
    .replace(/export /g, '');
  vm.runInContext(source + '\nglobalThis.api = {load, saved, remember, peek, store};', context);
  return { ...context.api, storage, requests: () => requests,
    complete: async data => { finish({ok:true,json:async()=>data}); await new Promise(r=>setImmediate(r)); } };
}
const prefix = 'kova_data_v2:/api/kova:';
test('recent data renders while one refresh is in flight, then updates', async () => {
  const cached = {rows:[]};
  const a = setup({[prefix+'trends']:JSON.stringify({data:cached,at:Date.now()})});
  a.load('trends','resource=trends','trends');
  assert.deepEqual(JSON.parse(JSON.stringify(a.peek('trends'))),cached);
  a.load('trends','resource=trends','trends');
  assert.equal(a.requests(),1);
  await a.complete({rows:[], refreshed:true});
  assert.equal(a.peek('trends').refreshed,true);
  assert.equal(JSON.parse(a.storage[prefix+'trends']).data.refreshed,true);
});
test('expired, future-dated and damaged copies do not render', () => {
  for (const raw of ['broken',JSON.stringify({data:{},at:Date.now()-16*60e3}),JSON.stringify({data:{},at:Date.now()+60e3})]) {
    const a = setup({[prefix+'league']:raw});
    a.load('league','resource=league','league');
    assert.equal(a.peek('league'),undefined);
    assert.equal(a.requests(),1);
  }
});
test('disabled storage does not stop a network load', async () => {
  const a = setup({},true);
  a.load('league','resource=league','league');
  await a.complete({players:[]});
  assert.equal(a.store.get('league').status,'ready');
});
test('older cached league schemas are ignored', () => {
  const a = setup({'kova_data_v1:/api/kova:league': JSON.stringify({data:{players:[]},at:Date.now()})});
  a.load('league','resource=league','league');
  assert.equal(a.peek('league'),undefined);
  assert.equal(a.requests(),1);
});
test('only 24 answers are retained, without touching other preferences', () => {
  const a = setup({kova_palette_v2:'graphite'});
  for (let i=0;i<30;i++) a.remember('player:'+i,{games:[]});
  assert.equal(Object.keys(a.storage).filter(k=>k.startsWith(prefix)).length,24);
  assert.equal(a.storage.kova_palette_v2,'graphite');
});
