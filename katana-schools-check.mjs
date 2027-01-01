// Live Match -> input/charge -> swept projectiles -> counter/outcome.
// Never grant Ki in the end-to-end matrix: release must pass the actual clock.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Match, widths} from './dist/combat.mjs'
import {arts} from './dist/school.mjs'
import {previewFlight,schools} from './dist/skill-flight.mjs'

const weapons=JSON.parse(readFileSync(new URL('./dist/wardrobe.json',import.meta.url))).katana
const dt=1/120
const idle=(m,t,inp={})=>{for(let n=0;n<Math.ceil(t/dt);n++)m.step(dt,inp)}
const fixture=(k,id=0,d=8.8,map=0)=>{
 const m=new Match(weapons,k,0,()=>.4).open(map,true)
 m.pair[id].weapon=k
 for(const p of m.pair){p.x=(p.id?1:-1)*d/2;p.z=0}
 return m
}
function fire(m,k,key,id,dir=1){
 const aim=id?dir===1?Math.PI:0:dir===1?0:Math.PI
 m.input(key,{aim},id)
 if(key==='r'){
  assert.equal(m.pair[id].state,'charge','R is hold-to-charge')
  idle(m,2.3)
  assert.equal(m.winner,null)
  assert.equal(m.release('r',{aim},id),true,'release after real held duration')
 }else assert.equal(m.pair[id].form,key)
}
let windows=0
for(let map=0;map<5;map++)for(let k=0;k<8;k++)for(const key of ['f','g','r']){
 const d=k===0&&key==='f'?3.4:8.8
 for(let id=0;id<2;id++)for(const dir of [1,-1]){
  const m=fixture(k,id,d,map)
  fire(m,k,key,id,dir)
  idle(m,3)
  assert.equal(m.winner,dir===1?id:null,`${map} / ${schools[k]['fgr'.indexOf(key)]} / seat ${id} / aim ${dir}`)
  const hit=m.events.filter(e=>e.kind==='finish')
  assert.equal(hit.length,dir===1?1:0,'one hit, one round result')
  windows++
 }
}
// Real crouched thrust: changing the UI text or colour cannot pass this.
for(const id of [0,1]){
 const m=fixture(0,id,8.8)
 fire(m,0,'f',id);idle(m,1)
 assert.equal(m.winner,null,'short Xuyên Tâm must miss at full-arena opening distance')
}
// The half-return of Hồi Trúc is a real projectile. Move a previously clear
// target into the return lane; on block there must be no second return.
for(const id of [0,1]){
 const m=fixture(1,id,9),a=m.pair[id],b=m.pair[1-id],sign=id?-1:1
 b.z=3;fire(m,1,'r',id)
 let returned=null
 for(let n=0;n<300&&!returned;n++){
  m.step(dt);returned=m.waves.find(w=>w.backstroke)
 }
 assert(returned&&returned.ux*sign<-.99)
 b.x=returned.x-sign*1.5;b.z=returned.z
 idle(m,.5)
 assert.equal(m.winner,id,'real backward hit')
 const guard=fixture(1,id,8)
 fire(guard,1,'r',id)
 idle(guard,3,id?{guard:true}:{two:{guard:true}})
 assert.equal(guard.winner,null);assert(guard.events.some(e=>e.style==='block'))
 assert.equal(guard.waves.length,0)
}
// Two open arms instead of a fake cutout. At 4.5m the centre is safe but
// the horn remains lethal. At range 9m the previously hollow centre closes.
for(const id of [0,1])for(const [d,offset,hit] of [[4.8,0,false],[4.8,.61,true],[9,0,true]]){
 const m=fixture(5,id,d),b=m.pair[1-id]
 b.z=offset
 fire(m,5,'r',id)
 idle(m,2)
 assert.equal(m.winner,hit?id:null,'Khuyết Nguyệt true safe slit')
}
// Limited homing: the defender's new location can bend G5, never by more
// than the cap and not after passing it. Ordinary Ngân Long remains straight.
for(const [k,tracks] of [[5,true],[0,false]])for(const id of [0,1]){
 const m=fixture(k,id,12),b=m.pair[1-id]
 fire(m,k,'g',id);let w
 while(!(w=m.waves[0]))m.step(dt)
 b.z=5
 for(let i=0;i<52;i++)m.step(dt)
 assert.equal(Math.abs(w.uz)>.015,tracks);assert(Math.abs(w.uz)<=Math.sin(.201))
}
// Opposite cuts of Song Liên turn to different sides, but both are lateral
// escapes, not magic off-screen hitboxes. Check the actual nose against the
// published path, in simulation coordinates and without a renderer.
for(const id of [0,1]){
 const m=fixture(3,id,12),a=m.pair[id],sign=id?-1:1
 m.pair[1-id].z=4;fire(m,3,'f',id)
 const curves=[[],[]];let checked=0
 for(let n=0;n<160;n++){
  m.step(dt)
  for(const w of m.waves){
   const d=w.flight.span-w.left
   const y=previewFlight(3,'f',d,w.chain,w.flight.width).offset
   assert(Math.abs(w.z-sign*y)<1e-7,'visual preview and collision chord agree')
   curves[w.chain].push(w.z*sign);checked++
  }
 }
 assert(checked>32&&Math.max(...curves[0])>.75&&Math.min(...curves[1])<-.75)
}
// Guarding air does not unlock the UR counter. Only an actual contact,
// on the correct fighter during the last .65s, shortens the first beat.
for(const id of [0,1])for(const variant of ['air','timed','expired']){
 const m=fixture(7,id,1.68),a=m.pair[id]
 const defend=id?{two:{guard:true}}:{guard:true}
 m.input('guard',{},id)
 if(variant!=='air'){
  m.input('cut',{},1-id)
  for(let i=0;i<100&&!Number.isFinite(a.lastCatch);i++)m.step(dt,defend)
  assert(Number.isFinite(a.lastCatch),'actual blade met active guard')
 }
 if(variant==='expired')idle(m,.72,defend)
 else idle(m,.09,defend)
 m.input('f',{},id)
 for(let i=0;i<35&&a.state!=='skill';i++)m.step(dt)
 assert.equal(a.form,'f');assert.equal(a.hit,arts[7].f.hit-(variant==='timed'?.08:0),'causal riposte timing')
}
assert.equal(new Set(schools.flat()).size,24)
for(const s of arts){assert(s.f.cd>=3&&s.f.cd<=5);assert(s.g.cd>=5&&s.g.cd<=8)}
console.log('V30:',windows,'Match runs (5 arenas × 8 blades × 3 keys × 2 seats × 2 aims); real hold/release, short thrust, return, true crescent gap, tracking cap, mirrored double arcs and single KO passed.')
