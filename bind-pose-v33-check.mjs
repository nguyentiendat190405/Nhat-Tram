import assert from 'node:assert/strict';import fs from 'node:fs'
import * as T from './dist/rig.mjs'
import {productionFighter} from './qa-fighter.mjs';import {makeActor} from './dist/actors.mjs';import {Match} from './dist/combat.mjs'
globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}})
const gl=await new T.GLTFLoader().parseAsync(new Uint8Array(fs.readFileSync(productionFighter)).buffer,'')
const w=JSON.parse(fs.readFileSync('wardrobe.json')).katana
let kneeGap=Infinity,soleGap=Infinity,minToe=10,minClothGap=Infinity,cases=0,frames=0
for(const fps of [30,60,120])for(const heading of [0,.7,1.5,2.9])for(const pressure of [-1,0,1]){
 const s=new T.Scene(),m=new Match(w,2).open(2,true),draw=[0,1].map(i=>makeActor(gl,s,i,'#fff')),v=new T.Vector3
 for(const a of m.pair){
  a.x=(a.id?1:-1)*1.38*Math.cos(heading);a.z=(a.id?1:-1)*1.38*Math.sin(heading);a.aim=heading+a.id*Math.PI
 }
 const points=()=>s.children.map(o=>['RightLeg','LeftLeg','RightToeBase','LeftToeBase','RightFoot','LeftFoot'].map(n=>o.getObjectByName('mixamorig'+n).getWorldPosition(v.clone())))
 for(let i=0;i<12;i++)m.pair.forEach((a,j)=>draw[j](a,m,1/fps,p=>p));m.lock();cases++
 while(m.bind){
  m.step(1/fps,{held:pressure===1,two:{held:pressure===-1}})
  if(!m.bind)break
  m.pair.forEach((a,j)=>draw[j](a,m,1/fps,p=>p))
  const p=points()
  minToe=Math.min(minToe,...p.flatMap(x=>x.slice(2,4).map(v=>v.y)))
  if(m.bind.t<.24)continue
  // Two thick, separately loaded knees/boots must keep distinct lanes.
  kneeGap=Math.min(kneeGap,...p[0].slice(0,2).flatMap(a=>p[1].slice(0,2).map(b=>a.distanceTo(b))))
  soleGap=Math.min(soleGap,...p[0].slice(4,6).flatMap(a=>p[1].slice(4,6).map(b=>a.distanceTo(b))))
  frames++
 }
}
console.log({cases,frames,kneeGap,soleGap,minToe})
assert(kneeGap>.48&&soleGap>.40,'opponents'+' hakama/knee lanes crowd each other')
assert(minToe>-.001,'toe penetration')
