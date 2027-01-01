// Exercise the same pure draw and attack functions with deterministic rolls.
const fs = require("node:fs");
const vm = require("node:vm");
const assert = require("node:assert/strict");
const source = fs.readFileSync("app.js","utf8");
const slice = (a,b) => source.slice(source.indexOf(a),source.indexOf(b));
let sample = 0;
const sandbox = {
  crypto:{getRandomValues(x){ x[0]=Math.floor(4294967296*(sample+0.5)/1000);return x }},
  tone(){}, localStorage:{getItem(){return null}}
};
const logic = slice("const catalog","let view") + slice("function drawOne","function pull") +
  slice("function startState","function control") + "\nthis.state=state;this.catalog=catalog";
vm.runInNewContext(logic,sandbox);
const {catalog,state,drawOne,attack}=sandbox;
const histogram = Array(8).fill(0);
for(sample=0;sample<1000;sample++){
  state.pity=0;
  histogram[drawOne().i]++;
}
assert.deepEqual(histogram,[399,260,160,100,50,20,10,1]);
for(let i=0;i<8;i++){
  const a={dir:1,i};
  attack(a,true);
  assert.equal(a.cool,catalog[i].cd);
  assert.equal(a.at,catalog[i].time);
  assert.equal(a.multi,[3,7].includes(i));
}
sample=2;
state.pity=493;
state.tickets=20;
const batch=Array.from({length:10},drawOne);
assert.equal(batch[6].i,7);
assert.equal(state.pity,3);
sample=999;
assert.ok(Array.from({length:10},drawOne).every(r=>r.i===7));
assert.equal(state.pity,0);
assert.equal(state.tickets,0);
assert.equal(state.history.length,100);
console.log("OK",histogram);


require("./combat-check.cjs");
const progressMock={storage:{},writes:0,save(){progressMock.writes++},hud(){},stopModal(){}};
progressMock.localStorage={getItem(){return null}};
vm.createContext(progressMock);
vm.runInContext(slice("const catalog","let view")+slice("const trials=","function wind(")+"\nthis.stats=state;this.anchors=trials;",progressMock);
const ps=progressMock.stats;
assert.equal(ps.tickets,50);
progressMock.claim();progressMock.claim();assert.equal(ps.tickets,60);
for(let i=0;i<5;i++){
 assert.equal(progressMock.chapterReward(i),[15,20,25,30,50][i]);
 assert.equal(progressMock.chapterReward(i),0);
 assert.equal(ps.cleared,i+1);
}
assert.equal(ps.tickets,200);
assert.equal(progressMock.normalizeProgress({equipped:12,skin:99,pity:10000}).pity,499);
for(let n=0;n<3;n++)assert.equal(progressMock.grantVictory(n),10+n*5);
console.log("OK unlocks, daily, rewards and saves");
