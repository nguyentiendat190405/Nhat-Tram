import {readyCast} from './ready-cast-fixture.mjs'
// V15 playtest report: recreate the two seats, training, range and 2s opening.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {Match,castLane,widths} from './dist/combat.mjs'
const weapons=JSON.parse(fs.readFileSync('dist/wardrobe.json')).katana
const dt=1/120
function fixture(k,d=8.8){
 const m=new Match(weapons,k).open(0,true)
 for(const p of m.pair){p.weapon=k;p.x=p.id?d/2:-d/2}
 return m
}
const has=(m,style)=>m.events.find(e=>e.style===style)
let edges=0,mirrored=0
for(let k=0;k<8;k++){
 const {first,last}=castLane(fixture(k).pair[0])
 const double=weapons[k].hits.length===2
 assert.equal(last>first,double)
 for(const id of [0,1]){
  for(const target of new Set([first,last]))for(const epsilon of [-.05,.05]){
   const d=target+epsilon,m=fixture(k,d),a=m.pair[id],start=a.x
   readyCast(m,{},id)
   for(let t=0;t<395&&m.winner===null;t++){
    if(a.state==='skill'&&!a.done){
     const lane=castLane(a)
     assert.ok(Math.abs(lane.last+(a.x-start)*(id?-1:1)-last)<1e-6)
    }
    m.step(dt)
   }
   assert.equal(m.winner,d>last?null:id)
   if(d<last)assert.equal(has(m,'hit').chain,+(d>first))
   edges++
  }
  for(const dz of [-.05,.05]){
   const m=fixture(k)
   m.pair[1-id].z=widths[k]+dz
   readyCast(m,{aim:id?Math.PI:0},id)
   for(let t=0;t<310;t++)m.step(dt)
   assert.equal(m.winner,dz>0?null:id)
   edges++
  }
 }
 // Releasing after six ticks leaves a 79 ms input buffer. Compare tap,
 // hold, on-time and expired parries on each side.
 for(const offset of [8,15,31])for(const mode of ['tap','hold','flick']){
  const seats=[0,1].map(id=>{
   const m=fixture(k,1.4),a=m.pair[id]
   readyCast(m,{},id)
   let elapsed=-1
   for(let t=0;t<135;t++){
    if(elapsed<0&&a.t>=a.hit-offset*dt-1e-8){
     m.input('guard',{},1-id)
     if(mode==='flick')m.flick(true,1-id)
     elapsed=0
    }
    const guard=elapsed>=0&&(mode!=='tap'||elapsed<6)
    m.step(dt,id?{guard}:{two:{guard}})
    if(elapsed>=0)elapsed++
    if(m.winner!==null||m.events.some(e=>e.kind==='strike'))break
   }
   if(offset===8&&mode==='tap')assert.equal(m.winner,null)
   return [m.winner===id,a.state,m.pair[1-id].state,has(m,'shatter')?.style]
  })
  assert.deepEqual(...seats)
  mirrored++
 }
}
for(const k of [3,7]){
 for(const response of ['none','guard','evade']){
  const m=fixture(k);m.practice=true;m.duo=false;m.cpu=false;m.demo=2
  const [p,b]=m.pair
  readyCast(m,{},b.id)
  let kicked=false
  if(response==='evade')m.input('q',{z:1})
  for(let t=0;t<300;t++){
   if(!kicked&&response!=='evade'&&m.waves.some(w=>Math.hypot(w.x-p.x,w.z-p.z)<=w.speed*.2+1.32)){
    kicked=true;m.input('e')
   }
   m.step(dt,{guard:kicked&&response==='guard'})
  }
  if(response!=='evade')assert.equal(has(m,'break')?.chain,0)
  if(response==='guard')assert.equal(has(m,'block')?.chain,1)
  if(response==='none')assert.equal(has(m,'hit')?.chain,1)
  assert.equal(m.winner,response==='none'?1:null)
 }
}
for(const k of [6,7]){
 const m=fixture(k)
 readyCast(m)
 for(let t=0;t<166;t++){
  if(k===7&&m.waves.some(w=>m.pair[1].x-w.x<1.7))m.flick(true,1)
  m.step(dt,{two:{guard:true}})
 }
 if(k===7)assert.equal(has(m,'block')?.denied,true)
 else assert(has(m,'shatter'))
}
console.log({edges,mirrored,practice:'E only, E + guard, lateral dodge on both double casts',signals:'shatter and denied'})
function mulberry32(a){
 return ()=>{
  let t=a+=0x6d2b79f5
  t=Math.imul(t^t>>>15,t|1)
  t^=t+Math.imul(t^t>>>7,t|61)
  return ((t^t>>>14)>>>0)/4294967296
 }
}
const stats={human:0,bot:0,open:0,oldCounters:0,dodge:0,guardBoth:0,pierced:0}
for(let i=1;i<=1000;i++){
 const m=new Match(weapons,7,2,mulberry32(i)).open(0)
 // V15 and V16 used the first draw for think time, second for a
 // counter attempt. Select exactly the report's original 651 seeds.
 const rng=mulberry32(i);rng()
 const oldCounter=rng()<.66
 readyCast(m)
 let dodge=false
 for(let t=0;t<240&&m.winner===null;t++){
  m.step(dt)
  if(m.pair[1].state==='flip')dodge=true
 }
 stats[['human','bot','open'][m.winner??2]]++
 if(has(m,'pierce'))stats.pierced++
 if(oldCounter){
  stats.oldCounters++
  if(dodge)stats.dodge++
  else if(m.events.filter(e=>e.style==='block').length===2)stats.guardBoth++
  assert.notEqual(m.winner,0)
 }
}
assert.equal(stats.oldCounters,651)
assert.equal(stats.guardBoth+stats.dodge,651)
assert(stats.guardBoth>0&&stats.dodge>0)
assert.equal(stats.pierced,0)
console.log(stats)
