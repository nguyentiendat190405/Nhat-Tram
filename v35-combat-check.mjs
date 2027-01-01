// Matched, player-accessible input paths. Catch regressions in both seats, and
// deliberately prove that timing a punish still works in this one-hit duel.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {Match} from './dist/combat.mjs'
import {guardLoad} from './dist/contact-response.mjs'
const w=JSON.parse(fs.readFileSync(new URL('./dist/wardrobe.json',import.meta.url))).katana,dt=1/120
const mk=(d,id)=>{const m=new Match(w,0,2,()=>.3).open(1,true);m.pair[id].x=-d/2;m.pair[1-id].x=d/2;return m}
let checks=0
for(const id of [0,1]){
 const held=id?{guard:true}:{two:{guard:true}}
 for(const ms of [0,100,185,310,450,850]){
  const m=mk(1.65,id);m.input('guard',{},1-id);m.input('e',{},id)
  for(let i=0;i<190;i++){if(i===Math.round(ms/1000/dt))m.input('cut',{},id);m.step(dt,held)}
  const confirmed=m.events.some(e=>e.kind==='kick'&&e.id===id);assert(confirmed)
  assert.equal(m.winner,ms===310||ms===450?id:null,'real contact, still need timely separate J '+ms);checks++
 }
 {const m=mk(4.5,id);m.input('g',{aim:0},1-id);for(let i=0;i<58;i++)m.step(dt)
  // Opponent locked the wrong direction and is in recovery when real dash arrives.
  m.input('dash',{},id);for(let i=0;i<140;i++)m.step(dt)
  assert.equal(m.winner,id);assert.equal(m.lastFinish.form,'rush');assert.equal(m.lastFinish.defenderState,'skill');assert.equal(m.lastFinish.origin,'rush');checks++}
 for(const practice of [false,true]){
  const m=mk(5,id),b=m.pair[id];m.practice=practice;m.demo=practice?3:0
  for(let n=0;n<5;n++)assert.equal(guardLoad(m,b,19),false)
  assert.equal(b.poise,5);assert(guardLoad(m,b,19));assert.equal(b.poise,32);checks++
 }
 for(const [form,cost] of [['f',15],['g',23],['',21]]){
  const m=mk(6,1-id),b=m.pair[id];Object.assign(b,{state:'guard'})
  const x=id===0?1:-1
  for(let k=0;k<2;k++){
   m.waves.push({id:1-id,ux:x,uz:0,x:b.x-.4*x,z:b.z,width:.72,left:4,speed:13,weapon:7,form,chain:k,born:m.clock})
   for(let t=0;t<24;t++)m.step(dt,id?{two:{guard:true}}:{guard:true})
  }
  assert.equal(b.poise,100-2*cost);assert.equal(m.winner,null);checks++
 }
}
// Scan both the published longitudinal Q threshold and a transverse grid
// (the old implementation also had an almost 2 m side switch at a 2 mm offset).
let peak=0
for(const id of [0,1])for(const xx of [1.7,2.2,2.72,3,3.74])for(const direction of [-1,1]){
 let last
 for(let i=-125;i<=125;i++){
  const m=mk(xx,id),a=m.pair[id],b=m.pair[1-id]
  a.x=a.z=0;b.x=xx*direction;b.z=i*.01
  m.input('q',{x:direction},id)
  for(let j=0;j<62;j++)m.step(dt)
  assert(Math.hypot(a.x-b.x,a.z-b.z)>1.019)
  if(last)peak=Math.max(peak,Math.hypot(a.x-last.x,a.z-last.z))
  last={x:a.x,z:a.z}
 }
}
assert(peak<.115,'lateral 1cm increments must not swap shoulders: '+peak)
console.log({cases:checks,rolls:5020,worstLateralNeighbour:peak})
