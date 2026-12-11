const test = require("node:test");
const assert = require("node:assert/strict");

test("22 unique stats and PrizePicks scoring with missing data", async () => {
  const { NBA_STATS, fantasyScore } = await import("../src/data/stats.js");
  assert.equal(new Set(NBA_STATS.map(stat => stat.key)).size, 22);
  assert.equal(fantasyScore({pts:20,reb:2,ast:5,stl:1,blk:0,tov:2}), 30.9);
  assert.equal(fantasyScore({pts:20}), null);
});

test("period totals separate scorer and passer and exclude OT from first half", async () => {
  const { periodTotals, verifiedSplits } = await import("../src/data/periods.js");
  const basket = number => ({period:{number}, participants:[{athlete:{id:"1"}},{athlete:{id:"2"}}],
    scoringPlay:true, scoreValue:2, text:"A makes layup (B assists)"});
  const rows = periodTotals({header:{competitions:[{status:{type:{completed:true}}}]},
    plays:[basket(1),basket(2),basket(5),{period:{number:2},type:{text:"Defensive Rebound"},participants:[{athlete:{id:"1"}}]}]});
  assert.deepEqual(verifiedSplits({pts:6,reb:1,ast:0},rows[1]),{q1pts:2,q1reb:0,q1ast:0,h1pts:4,h1pra:5});
  assert.equal(verifiedSplits({ast:3},rows[2]).q1ast,1);
  assert.equal(verifiedSplits({pts:7,reb:1,ast:0},rows[1]).h1pra,undefined);
  assert.deepEqual(verifiedSplits({pts:0},undefined),{});
  assert.throws(()=>periodTotals({plays:[basket(1)]}));
});
