import assert from 'node:assert/strict'
import fs from 'node:fs'
import {Match} from './dist/combat.mjs'
import {bladeAt,sweptBody,evades} from './dist/blade-contact.mjs'
import {KI} from './dist/charge-law.mjs'
const weaps=JSON.parse(fs.readFileSync('dist/wardrobe.json')).katana
const dt=1/120,go=(m,n,input={})=>{while(n-->0)m.step(dt,input)}
const arena=(dist=1.68)=>{const m=new Match(weaps).open(2,true);for(const a of m.pair){a.x=(a.id?.5:-.5)*dist;a.z=0;a.weapon=0}return m}
let N=0
for(let id of [0,1]){
 for(const mode of ['hit','miss','guard','parry','wrong','late','evade','bind','cross']){
  const m=arena(mode==='bind'?3.2:mode==='cross'?1.45:mode==='miss'?4:1.68),a=m.pair[id],b=m.pair[1-id]
  m.input('cut',{},id)
  if(mode==='bind'||mode==='cross')m.input('cut',{},1-id)
  if(['guard','parry','wrong','late'].includes(mode)){
   m.input('guard',{},1-id);go(m,mode==='late'?1:6,id?{guard:true}:{two:{guard:true}})
   if(mode!=='guard')m.flick(mode!=='wrong',1-id)
  }
  if(mode==='evade'){go(m,6);m.input('q',{},1-id)}
  go(m,65,['guard','parry','wrong','late'].includes(mode)?id?{guard:true}:{two:{guard:true}}:{})
  if(mode==='hit'){
   assert.equal(m.winner,id);const e=m.events.find(e=>e.kind==='finish');assert(Number.isFinite(e.contact.h));assert.equal(m.events.filter(e=>e.kind==='finish').length,1)
  }
  if(mode==='miss'){assert.equal(m.winner,null);assert(!m.events.some(e=>e.kind==='finish'));assert.equal(a.ki,0)}
  if(mode==='guard'||mode==='wrong'){assert.equal(m.winner,null);assert.equal(b.ki,KI.guard)}
  if(mode==='parry'){assert(m.events.some(e=>e.kind==='parry'));assert.equal(b.ki,KI.parry)}
  if(mode==='evade'){assert.equal(m.winner,null);assert.equal(b.ki,KI.evade)}
  if(mode==='bind'){assert(m.bind);assert.equal(a.ki,KI.clash);assert.equal(b.ki,KI.clash);assert(m.events.some(e=>e.contact?.part==='edge'))}
  if(mode==='cross'){assert.equal(m.winner,null);assert(!m.bind);assert(m.events.some(e=>e.kind==='cross'))}
  N++
 }
}
// A tall target above the ground, a ground defender and a lateral target should
// not share the same rectangular collision. Mirror each case by rotating both swords.
for(const ang of [0,Math.PI/2,Math.PI,3*Math.PI/2]){
 const a={state:'cut',chain:0,form:'',t:.14,hit:.14,duration:.32,ux:Math.cos(ang),uz:Math.sin(ang),x:0,z:0}
 const b={state:'idle',t:0,x:1.36*a.ux,z:1.36*a.uz}
 assert(sweptBody(a,b,dt));b.x-=a.uz*.86;b.z+=a.ux*.86;assert.equal(sweptBody(a,b,dt),null)
 const [s,e]=bladeAt(a,.14);assert(Math.hypot(...s.map((v,i)=>v-e[i]))>.62)
 N+=2
}
for(const [state,first,last] of [['flip',.045,.215],['slip',.025,.175]]){
 assert(!evades({state,t:first-.005}));assert(evades({state,t:first+.005}));assert(!evades({state,t:last+.005}));N+=3
}
console.log(N+' contact, direction, repeat reward, parry and dodge cases')
