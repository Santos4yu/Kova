const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const context=vm.createContext({statByKey:key=>({short:key.toUpperCase()}),valueOf:(g,key)=>g[key]??0});
vm.runInContext(fs.readFileSync(require('node:path').join(__dirname,'../src/lib/trend-notes.js'),'utf8').replace(/^import .*;\r?\n/gm,'').replace('export function','function')+'\nglobalThis.notes=trendNotes;',context);
const player={pos:'G',opp:'MIA',out:['Teammate']};
const game=(pts,without=[])=>({pts,min:30,type:'reg',current:true,opp:'BOS',without});
test('notes use real absence splits with counts and correct position totals',()=>{
 const games=[...Array.from({length:6},()=>game(20,['Teammate'])),...Array.from({length:6},()=>game(10))];
 const text=context.notes({player,stat:'pts',games,defense:{rank:2,value:70,teams:30}});
 assert.match(text,/2nd-most PTS to guards/);
 assert.match(text,/6 games without him/);
 assert.match(text,/20.0 PTS versus 15.0/);
 assert(!text.includes('per guard'));
});
test('thin splits and single head-to-head games do not become insights',()=>{
 const games=[{...game(40,['Teammate']),opp:'MIA'},...Array.from({length:5},()=>game(10))];
 const text=context.notes({player,stat:'pts',games});
 assert(!text.includes('Teammate is out'));
 assert(!text.includes('vs MIA'));
 assert.match(text,/season 15.0/);
});
test('missing history never invents averages; preseason is excluded',()=>{
 assert.equal(context.notes({player,stat:'pts',games:[]}), '');
 const text=context.notes({player,stat:'pts',games:[...Array.from({length:5},()=>game(10)),{...game(1000),type:'pre'}],defense:{rank:30,value:50,teams:30}});
 assert.match(text,/Tough matchup/);
 assert.match(text,/fewest/);
 assert.match(text,/season 10.0/);
});
