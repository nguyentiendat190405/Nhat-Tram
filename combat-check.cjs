const fs = require('node:fs');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const code = 'function startState'+fs.readFileSync('app.js','utf8').split('function startState')[1].split('let retryMatch')[0];
const cat=fs.readFileSync('app.js','utf8').split('const catalog = ')[1].split('const skins')[0];
let seed=56;
const rng=Object.create(Math);
rng.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const sim={
  world:6.6,ground:.818,innerWidth:1100,innerHeight:670,
  clamp:(x,a,b)=>Math.min(b,Math.max(x,a)),Math:rng,
  sx:x=>x,sy:y=>y,whoosh(){},layer:{innerHTML:""},tone(){},steel(){},burst(){},
  finish(a,o){sim.game.over=true;sim.game.winner=a.dir}
};
vm.createContext(sim);vm.runInContext('const catalog = '+cat+'\n'+code,sim);
function reset(i=0,gap=1.56,level=-1){
 sim.game={duo:level<0,ai:1.48,over:false,clock:0,level,trial:false};
 sim.actors=[1,-1].map(dir=>({dir,x:-gap/2*dir,i:dir===1||level<0?i:0,st:"rest",local:level<0,cool:0,t:0}));
}
function steps(n,dt=.01){for(let i=0;i<n;i++)sim.simulate(dt)}
for(const side of [0,1]){
 const other=1-side;
 reset();sim.control('cut',side);steps(47);assert.equal(sim.game.winner,sim.actors[side].dir);
 reset();sim.control('cut',side);sim.control('cut',other);steps(46);assert.equal(sim.actors[side].st,'stun');assert.equal(sim.actors[other].st,'stun');
 reset();sim.control('cut',side);steps(27);sim.control('guard',other);steps(18);assert.equal(sim.actors[other].st,'bind');
 sim.control('guard',side);assert.equal(sim.actors[side].st,'bind');sim.control('guard',other);assert.equal(sim.actors[side].st,'stun');
 sim.control('cut',other);steps(42);assert.equal(sim.game.winner,sim.actors[other].dir);
 reset(0,1.8);sim.control('cut',side);steps(42);sim.control('back',other);steps(1);assert.equal(sim.game.over,false);
 reset(3);sim.control('skill',side);steps(32);sim.control('guard',other);steps(46);sim.control('guard',other);steps(16);assert.equal(sim.actors[other].st,'bind');assert.equal(sim.game.over,false);
 reset();sim.control('cut',side);
 for(let k=0;k<3;k++){
   steps(28);if(k<2)sim.control('cut',side);sim.control('guard',other);steps(15);
   if(k===2)assert.equal(sim.actors[other].st,'bind');
   else {assert.equal(sim.actors[other].st,'rest');steps(3);}
 }
 for(const hz of [20,30,60,120]){
   reset(2,2.74);sim.control('skill',side);steps(hz*.65,1/hz);assert.equal(sim.game.winner,sim.actors[side].dir);
 }
}
reset(0,2.74,1);sim.game.trial=true;steps(3000);assert.equal(sim.game.over,false);assert.equal(sim.actors[1].x,1.37);
console.log('OK control, counter, symmetry, chain, frame-rate, trial');
for(let level=0;level<3;level++)for(let policy=0;policy<4;policy++){
 const wins=[0,0,0];
 for(let run=0;run<100;run++){
  reset(0,2.74,level);
  for(let k=0;k<1200&&!sim.game.over;k++){
   if(policy===0&&sim.actors[1].st==='cut'&&sim.actors[1].t>.13)sim.control('cut',0);
   if(policy===1&&k%14===0)sim.control('cut',0);
   if(policy===2&&k===180)sim.control('cut',0);
   sim.simulate(1/120);
  }
  wins[sim.game.over?1+sim.game.winner:1]++;
 }
 console.log('lv',level,'policy',policy,'loss,draw,win',wins);
}
