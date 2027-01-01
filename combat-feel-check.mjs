// Real fixed-step matches, plus isolated projectile fixtures exercising the exact
// public world collision path. Both seats, all eight schools, no RNG in assertions.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {Match} from './dist/combat.mjs'
import {KI} from './dist/charge-law.mjs'
const defs=JSON.parse(fs.readFileSync(new URL('./dist/wardrobe.json',import.meta.url))).katana,dt=1/120
const open=(w,map,id,d)=>{const m=new Match(defs,w,1,()=>.5).open(map,true);for(const a of m.pair){a.weapon=w;a.x=d*(a.id-.5)}return [m,m.pair[id],m.pair[1-id]]}
const hold=id=>id?{two:{guard:true}}:{guard:true},go=(m,n,i={})=>{while(n-->0)m.step(dt,i)}
function until(m,pred,i={},limit=250){for(let n=0;n<limit;n++){m.step(dt,i);const r=pred();if(r)return r}throw Error('event timed out')}
const event=(m,k)=>m.events.find(x=>x.kind===k),dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
function checkPoint(e,a,b,part){assert.equal(e.sourceId,a.id);assert.equal(e.targetId,b.id);assert.equal(e.contact.part,part);assert.ok([e.contact.x,e.contact.z,e.contact.h,e.ux,e.uz].every(Number.isFinite))}
const score={},ok=k=>score[k]=(score[k]||0)+1
for(let map=0;map<5;map++)for(let w=0;w<8;w++)for(let id=0;id<2;id++){
 {const [m,a,b]=open(w,map,id,1.65);m.input('e',{},id)
  const e=until(m,()=>event(m,'kick'));checkPoint(e,a,b,'body');assert.ok(dist(b,e.contact)<=.25)
  assert.equal(b.reaction.role,'receive');assert.equal(a.reaction.role,'deliver');assert.equal(b.reaction.t,0)
  assert(b.hitStop>a.hitStop&&a.hitStop>.025);assert.equal(m.freeze,0);const time=m.clock,root={...b},at=a.t
  go(m,3);assert.equal(a.t,at);assert.equal(dist(root,b),0);assert(m.clock-time>dt*2.9)
  go(m,25);assert(dist(root,b)>.52&&dist(root,b)<1.0);assert.equal(m.winner,null);ok('kickReaction')}
 {const [m,a,b]=open(w,map,id,1.6),h=hold(b.id);m.input('cut',{},a.id);m.input('guard',{},b.id);go(m,7,h);m.flick(true,b.id)
  const e=until(m,()=>event(m,'parry'),h);assert.ok(e.contact.h>0);assert.equal(e.sourceId,a.id);assert.equal(e.targetId,b.id)
  assert.equal(a.state,'stun');assert.equal(b.state,'lift');assert.equal(b.ki,KI.parry);const old={...a};go(m,29,h)
  assert.ok(dist(a,old)>.22);assert.equal(m.winner,null);ok('parryAndRecoil')}
 {const [m,a,b]=open(w,map,id,1.67);m.input('cut',{},id)
  const e=until(m,()=>event(m,'finish'));assert.equal(e.origin,'melee');assert(['body','head','leg'].includes(e.contact.part))
  assert.equal(b.reaction.kind,'finish');assert.equal(b.state,'fall');assert.equal(m.winner,id)
  m.input('cut',{},b.id);go(m,80);assert.equal(m.events.filter(x=>x.kind==='finish').length,1);ok('singleFinish')}
 {const [m,a,b]=open(w,map,id,1.67),h=hold(b.id);m.input('cut',{},id)
  m.input('cut',{},id);m.input('cut',{},id);go(m,8,h);assert.equal(a.next,false,'cannot preload three cuts')
  const e=until(m,()=>event(m,'guard'),h);assert.equal(e.impact,'block');m.input('cut',{},id);m.input('cut',{},id);go(m,93,h)
  assert.equal(a.chain,1,'one buffered press belongs to one swing only');ok('linkOnce')}
 {const [m,a,b]=open(w,map,id,6);a.x=b.x-a.dir*6;b.z=.63
  const ux=a.dir;m.waves.push({id,ux,uz:0,x:b.x-ux*.40,z:0,width:.8,left:5,speed:10,weapon:w,form:'f',chain:0,born:0})
  const h=hold(b.id);const e=until(m,()=>event(m,'burst'),h)
  checkPoint(e,a,b,'edge');assert.equal(e.origin,'projectile');assert.equal(m.shows.at(-1).contact.z,.63);assert.equal(e.contact.z,.63)
  assert.equal(a.hitStop||0,0,'remote caster must not freeze');assert(b.hitStop>0);assert.equal(m.freeze,0)
  const ax=a.x,bt=b.t;go(m,3,id?{guard:true,two:{x:1}}:{x:1,two:{guard:true}})
  assert(Math.abs(a.x-ax)>.01);assert.equal(b.t,bt);ok('rangedStopOnReceiverOnly')}
 {const [m,a,b]=open(w,map,id,1.64),h=hold(b.id);m.input('cut',{},id);m.input('guard',{},b.id)
  go(m,5,h);m.input('e',{},id);const deadline=a.queue.expire
  until(m,()=>event(m,'guard'),h);assert.equal(a.queue.key,'e');go(m,3,h);assert(a.queue.expire>deadline+.023)
  until(m,()=>a.state==='kick',h,20);assert(a.t<.012);ok('preImpactInputSurvivesRealFreeze')}
 {const [m,a,b]=open(w,map,id,11)
  for(const o of [a,b])m.waves.push({id:o.id,ux:o.dir,uz:0,x:-o.dir*.18,z:0,width:.48,left:3,speed:7,weapon:w,form:'f',chain:0,born:0})
  const e=until(m,()=>event(m,'burst'),{x:1,two:{z:1}});assert.equal(e.style,'clash');assert.equal(e.targetId,null)
  for(const o of m.pair)assert(!o.hitStop&&!o.reaction);assert.equal(m.freeze,0);assert.ok(Math.abs(e.contact.x)<.04);ok('midAirClashNoFighterStop')}
 {const [m,a,b]=open(w,map,id,6);m.input('g',{aim:id?Math.PI:0},id);const e=until(m,()=>event(m,'finish'))
  assert.equal(e.origin,'projectile');assert.equal(m.winner,id);assert.equal(a.hitStop||0,0);assert(b.hitStop>0)
  const burst=m.events.find(x=>x.style==='hit'&&x.kind==='burst');assert.deepEqual(e.contact,burst.contact);ok('oneRangedFinish')}
}
// AI is allowed to react to a visible art or a projectile, not read human inputs.
// Starting a 2.2s charge into a known shorter impact window forfeited rounds in V32.
for(const level of [0,1,2])for(const mode of ['incoming','clear']){
 const m=new Match(defs,2,level,()=>.55).open(1),[p,b]=m.pair;p.x=-3;b.x=3
 m.think=0;b.weapon=2;b.fc=b.gc=b.dashCD=2
 if(mode==='incoming')m.waves.push({id:0,ux:1,uz:0,x:-1.3,z:0,width:.65,left:7,speed:9,weapon:2,form:'f',chain:0,born:0})
 m.step(dt);assert.equal(b.state==='charge',mode==='clear');ok('AIReadsVisibleLane')
}
console.log('V33 combat feel – 5 maps × 8 weapons × 2 seats',score)
