import {readyCast} from './ready-cast-fixture.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {Match} from './dist/combat.mjs'
const weapons=JSON.parse(fs.readFileSync('dist/wardrobe.json')).katana
const dt=1/120
function setup(d,id){
 const m=new Match(weapons).open(0,true)
 for(const p of m.pair){p.x=p.id?d/2:-d/2;p.weapon=p.id===id?7:6}
 return m
}
function ticks(m,n,input){while(n-->0)m.step(dt,input)}
const finishes=m=>m.events.filter(e=>e.kind==='finish').length
let cases=0
for(const id of [0,1]){
 for(const gap of [3.42,3.45,3.50,3.55,3.57,3.60,3.65,3.68]){
  const m=setup(gap,id)
  readyCast(m,{},1-id);ticks(m,26);readyCast(m,{},id)
  ticks(m,170)
  assert(!m.bind)
  assert(m.events.some(e=>e.style==='pierce'&&e.id===id))
  assert.equal(m.winner,id)
  assert.equal(finishes(m),1)
  assert.equal(m.waves.length,0)
  cases++
 }
 {
  const m=setup(1.55,id)
  readyCast(m,{},id);m.input('e',{},1-id)
  for(const p of m.pair)p.t=p.hit-dt/2
  ticks(m,1)
  assert.equal(m.pair[id].state,'stun')
  assert(m.pair[id].impulse)
  assert.equal(m.events.filter(e=>e.style==='break').length,1)
  ticks(m,150)
  assert.equal(m.winner,null);assert.equal(m.waves.length,0)
  cases++
 }
 for(const mode of ['tie','defend','first','second']){
  const m=setup(6,id)
  for(const seat of [id,1-id]){
   const target=m.pair[1-seat],ux=seat?-1:1
   const ahead=mode==='first'?seat===0:mode==='second'?seat===1:false
   m.waves.push({id:seat,weapon:2,ux,uz:0,x:target.x-ux*(ahead?.36:.39),z:0,width:.64,speed:13,left:6})
  }
  ticks(m,8,{guard:mode==='defend'})
  assert.equal(m.winner,mode==='tie'?null:mode==='second'?1:0)
  if(mode==='tie')assert(m.pair.every(a=>a.state==='recoil'))
  assert.equal(finishes(m),mode==='tie'?0:1)
  assert.equal(m.waves.length,0)
  cases++
 }
 {
  const m=setup(3.2,id) // true blade vs blade crossing
  m.input('cut');m.input('cut',{},1)
  ticks(m,26)
  assert(m.bind)
  while(m.bind)m.step(dt,{held:id===0,two:{held:id===1}})
  assert.equal(m.pair[id].state,'lift')
  m.input('cut',{},id)
  ticks(m,122)
  assert.equal(m.winner,id);assert.equal(finishes(m),1)
  assert.equal(m.pair[1-id].state,'fall')
  cases++
 }
}
console.log(cases+' mirrored clash, UR+, kick, simultaneous projectile and bind follow-up cases passed')
