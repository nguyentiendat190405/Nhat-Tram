// Follow the shipping skin from a relaxed or close guard through the whole
// combination, including the blend frames on either side of a live cut.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import * as T from './dist/rig.mjs'
import {Match} from './dist/combat.mjs'
import {bladeAt} from './dist/blade-contact.mjs'
import {makeActor} from './dist/actors.mjs'
import {productionFighter} from './qa-fighter.mjs'
globalThis.self=globalThis
globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}})
const rig=await new T.GLTFLoader().parseAsync(new Uint8Array(read(productionFighter)).buffer,'')
const weapons=JSON.parse(read('dist/wardrobe.json')).katana
const vector=()=>new T.Vector3()
let air=0,grip=0,error=0,samples=0,contact=0,low=10
for(const fps of [30,60,120])for(const id of [0,1])for(const distance of [1.39,6]){
 const scene=new T.Scene(),m=new Match(weapons).open(1,true),a=m.pair[id],b=m.pair[1-id]
 const draw=makeActor(rig,scene,id,weapons[0].color),model=scene.children[0]
 const world=name=>model.getObjectByName(name).getWorldPosition(vector())
 const point=name=>world('mixamorig'+name)
 const direction=id?-1:1,dt=1/fps
 Object.assign(a,{x:0,z:0,aim:id*Math.PI,ux:direction,uz:0})
 b.x=distance*direction;b.z=0
 const sample=()=>{
  m.clock+=dt
  const {bladeWorld}=draw(a,m,dt,p=>p)
  const h=world('Socket_Katana'),tip=world('Edge_End'),dir=tip.clone().sub(h).normalize()
  let support=10
  for(const side of ['Right','Left']){
   const off=point(side+'HandMiddle1').sub(h)
   grip=Math.max(grip,off.addScaledVector(dir,-off.dot(dir)).length())
   const shoe=Math.min(point(side+'ToeBase').y-.033,point(side+'Foot').y-.100)
   support=Math.min(support,shoe)
  }
  air=Math.max(air,support);low=Math.min(low,tip.y)
  if(a.state==='cut'&&a.t>=a.hit-.025&&a.t<=a.hit+.039){
   const calculated=bladeAt(a,a.t)
   for(const i of [0,1])error=Math.max(error,vector().fromArray(calculated[i]).distanceTo(vector().fromArray(bladeWorld[i])))
   contact++
  }
  samples++
 }
 for(let k=0;k<fps*.4;k++){a.t=1.2+k*dt;sample()}
 for(const chain of [0,1,2]){
  const hit=[.138,.115,.162][chain],duration=hit+.224,travel=distance>2?(chain?.28:.52):0
  Object.assign(a,{state:'cut',chain,hit,duration,travel,form:''})
  const start=a.x
  for(let k=0;k*dt<=(chain===2?duration:hit+.055);k++){
   a.t=k*dt
   const u=Math.min(1,Math.max(0,(a.t/hit-.46)/.54))
   a.x=start+direction*travel*u*u*(3-2*u)
   sample()
  }
 }
 a.state='idle'
 for(let k=0;k<fps*.4;k++){a.t=k*dt;sample()}
}
console.log({samples,contact,grip,air,error,low})
assert(grip<.05,'two-handed grip broke during preparation or recovery')
assert(air<.03,'support foot lifted before the other foot landed')
assert(error<.045&&contact>75,'swept edge and the hand-held edge disagree')
assert(low>.04,'sword struck the floor during a grounded cut')

// Let the simulation itself trigger the finish. Neither a new animation clip
// nor the ticking scene clock may move a locked hand during hit stop.
for(const id of [0,1]){
 const m=new Match(weapons).open(1,true),scene=new T.Scene()
 const draw=m.pair.map(p=>makeActor(rig,scene,p.id,weapons[0].color))
 m.pair.forEach(p=>{p.x=(p.id-.5)*1.65;p.z=0})
 const tick=()=>{
  m.step(1/120)
  return draw.map((d,i)=>d(m.pair[i],m,1/120,p=>p))
 }
 for(let j=0;j<24;j++)tick()
 m.input('cut',{},id)
 let held,stopped=0,last
 for(let j=0;j<120;j++){
  last=tick()
  if(m.winner===id&&m.pair.every(p=>p.hitStop>0)){
   held??=last
   for(const i of [0,1]){
    assert(last[i].head.distanceTo(held[i].head)<1e-5)
    assert(last[i].blade[1].distanceTo(held[i].blade[1])<1e-5)
   }
   stopped++
  }
 }
 const victim=last[1-id]
 assert(stopped>=5&&victim.head.y<.74&&victim.blade[1].y>.035)
}

// Pose communicates measure, guard fatigue and the brief parry action with
// no HUD. Sample one clock tick so breathing cannot satisfy the assertions.
for(const id of [0,1]){
 const m=new Match(weapons).open(1,true),scene=new T.Scene(),a=m.pair[id],b=m.pair[1-id]
 const draw=makeActor(rig,scene,id,weapons[0].color)
 const get=name=>scene.children[0].getObjectByName(name).getWorldPosition(vector())
 const pose=()=>{
  for(let j=0;j<30;j++)draw(a,m,1/60,p=>p)
  return {hips:get('mixamorigHips'),tip:get('Edge_End'),hands:get('Socket_Katana')}
 }
 const side=id?-1:1
 Object.assign(a,{x:0,z:0,aim:id*Math.PI,ux:side,uz:0,t:2})
 b.x=6*side;b.z=0
 const long=pose()
 b.x=1.9*side
 const close=pose()
 assert(close.hips.y<long.hips.y-.045&&close.tip.y>long.tip.y+.32)
 a.state='guard'
 const full=pose()
 a.poise=5
 const weak=pose()
 assert(weak.hips.y<full.hips.y-.065&&weak.hands.y<full.hands.y-.07)
 a.parry=.065
 const flick=pose()
 assert((flick.hands.z-weak.hands.z)*side>.06)
}
