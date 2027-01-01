// Real 120 Hz inputs. The scripted policies below measure tempo and one repeat
// exploit, not an estimate of human win rates.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {Match} from './dist/combat.mjs'
import {fixture} from './battle-fixture.mjs'
const defs=JSON.parse(fs.readFileSync('dist/wardrobe.json')).katana
const dt=1/120
const step=(m,n)=>{while(n-->0)m.step(dt)}
const seeded=seed=>()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
const hardware=[['KeyK','KeyJ'],['KeyI','KeyU']]
for(const [id,[guard,cut]] of hardware.entries()){
 for(const method of ['swipe','keyboard'])for(const d of [1.25,1.68,2.2]){
  const {api,touch,element,down,up}=await fixture('?doi=1')
  api.run()
  const m=api.game,a=m.pair[id],b=m.pair[1-id]
  a.x=d*(id-.5);b.x=-a.x
  m.input('cut',{},1-id)
  step(m,3)
  if(method==='swipe'){
   // Coalesced touch, with no pointermove event between press and release.
   const target=element('g',id?'guard2':'guard')
   touch('pointerdown',11,target,20,90);touch('pointerup',11,target,20,45)
  }else{
   down(guard,0);up(guard);down(guard,100);up(guard)
  }
  while(m.clock<.22&&a.state!=='lift')m.step(dt,api.input())
  assert.equal(a.state,'lift',method+' parry at '+d)
  const at=m.clock
  down(cut);up(cut)
  while(m.winner===null&&m.clock-at<.36)m.step(dt,api.input())
  assert.equal(m.winner,id)
  assert.equal(m.events.filter(e=>e.kind==='finish').length,1)
 }
 for(const latest of ['cut','q']){
  const m=new Match(defs).open(0,true),a=m.pair[id]
  m.input('cut',{},id);step(m,10)
  m.input(latest==='cut'?'q':'cut',{},id);m.input(latest,{},id)
  step(m,16)
  assert.equal(a.state,latest==='cut'?'cut':'slip')
  assert.equal(a.chain,latest==='cut'?1:0)
  assert(!a.queue)
 }
 const m=new Match(defs).open(0,true),a=m.pair[id]
 m.input('cut',{},id);step(m,37)
 m.input('cut',{},id);step(m,6)
 assert.equal(a.state,'cut','a late press starts a fresh cut')
 assert.equal(a.chain,0)
 assert(a.t<.06)
}
// Only the real defender gets the full rush recovery buffer. A regular
// block leaves the original attacker time to guard; a parry takes initiative.
for(const id of [0,1])for(const kind of ['block','parry','shatter']){
 const m=new Match(defs).open(0,true),defender=m.pair[id],rusher=m.pair[1-id]
 if(kind==='shatter')defender.poise=20
 m.input('dash',{},rusher.id)
 for(let i=0;i<70&&!m.cinema;i++){
  if(i===34&&kind==='parry')m.flick(true,id)
  m.step(dt,id?{two:{guard:true}}:{guard:true})
 }
 assert(m.cinema?.block)
 const ev=m.events.find(e=>e.kind!=='strike'&&e.impact===kind)
 assert.equal(ev.origin,'rush')
 assert.equal(ev.sourceId,rusher.id)
 assert.equal(ev.targetId,id)
 m.input('cut',{},id)
 m.input('cut',{},rusher.id)
 assert.equal(defender.state,kind==='shatter'?'stun':'recoil')
 assert.equal(defender.queue.key,'cut')
 step(m,4)
 assert.equal(defender.t,0,'a buffered cut cannot bypass hit stop')
 for(let i=0;i<75;i++)m.step(dt,{guard:true,two:{guard:true}})
 assert(!m.events.some(e=>e.state==='cut'&&e.id===rusher.id))
 if(kind==='shatter'){
  assert.equal(m.winner,null)
  assert(!m.events.some(e=>e.state==='cut'))
 }else if(kind==='block'){
  assert.equal(m.winner,null)
  assert(m.events.some(e=>e.kind==='guard'&&e.origin==='melee'&&e.id===id))
 }else{
  assert.equal(m.winner,id)
  assert.equal(m.lastFinish.defenderState,'recoil')
 }
}
// Preserve V35's actual rush read, including the option to miss the tell.
for(const [r,kind] of [[.09,'side'],[.35,'brace'],[.70,'brace'],[.88,'miss']]){
 const m=new Match(defs,0,2,()=>r).open(0)
 m.input('dash')
 step(m,12)
 assert.equal(m.pair[0].rushRead,null,'no instant rush read')
 for(let i=0;i<110;i++)m.step(dt,{guard:true})
 assert.equal(m.pair[0].rushRead.kind,kind)
 if(kind==='side')assert(m.events.some(e=>e.kind==='evade'))
 if(kind==='miss')assert.equal(m.winner,0)
 if(kind==='brace')assert.equal(m.winner,r===.35?1:null)
}
const results=[]
for(let level=0;level<3;level++){
 const openings=new Set()
 let contacts=0,repeatWins=0
 for(let j=1;j<=100;j++)for(const rush of [false,true]){
  const m=new Match(defs,0,level,seeded(j*2654435761)).open(0)
  let opening=null
  for(let i=0;i<1440&&m.winner===null;i++){
   if(rush&&i%132===0)m.input('dash')
   m.step(dt)
   const b=m.pair[1]
   if(!opening&&['rush','cut','kick','skill','charge'].includes(b.state))opening=b.form||b.state
  }
  if(rush)repeatWins+=+(m.winner===0)
  else{
   assert.equal(m.winner,1)
   assert(m.clock>(level===0?1.50:1.25),'all openings must give time to respond')
   openings.add(opening)
   contacts+=m.clock
  }
 }
 assert(openings.has('rush')&&openings.has('charge'))
 assert(contacts/100<4)
 assert(repeatWins>0&&repeatWins<100)
 results.push({level,meanIdleKO:contacts/100,repeatWins,openings:[...openings]})
}
assert(results[0].repeatWins>results[1].repeatWins&&results[1].repeatWins>results[2].repeatWins)
console.log('Two-seat riposte, coalesced swipe, latest-action buffer and 600 seeded duels passed',results)
