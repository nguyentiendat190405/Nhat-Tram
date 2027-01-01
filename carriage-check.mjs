import {productionFighter} from './qa-fighter.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import * as T from './dist/rig.mjs'
import {makeActor} from './dist/actors.mjs'
import {Match} from './dist/combat.mjs'
import {effect} from './dist/foley.mjs'
globalThis.self=globalThis
globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}})
const gl=await new T.GLTFLoader().parseAsync(new Uint8Array(fs.readFileSync(productionFighter)).buffer,'')
const weapons=JSON.parse(fs.readFileSync('dist/wardrobe.json')).katana
const scene=new T.Scene(),actor=makeActor(gl,scene,0,'#dafafe')
let count=0,low=5,maxStep=0
for(const sign of [-1,1])for(const fps of [30,60,120])for(const run of [true,false]){
 const m=new Match(weapons).open(2,true),a=m.pair[0]
 let last
 for(let frame=0;frame<fps*2;frame++){
  const t=frame/fps
  for(let i=0;i<120/fps;i++)m.step(1/120,t<.18?{}:t<1.13?{z:sign,run}:t<1.65?{guard:true}:{})
  const pt=actor(a,m,1/fps,p=>p.toArray())
  const [h,k]=pt.bladeWorld
  const length=Math.hypot(...h.map((v,i)=>v-k[i]))
  assert(length>.74&&length<.8)
  if(t>.4&&t<1.1){
   assert((k[1]-h[1])*sign<-.69,'blade must trail behind')
   assert(h[2]>.5&&h[2]<.92,'hip height')
   if(last)maxStep=Math.max(maxStep,Math.hypot(...k.map((x,i)=>x-last[i])))
   last=k;count++
  }
  if(t>1.4)low=Math.min(low,...pt.feet.map(v=>v[1]))
 }
}
assert(low>.085&&maxStep<.42)
const sounds=['guard','clash','deflect','shatter','denied','pierce'].map(k=>effect(k))
for(const [i,s] of sounds.entries()){
 assert(s.every(x=>Number.isFinite(x)&&Math.abs(x)<1))
 for(const other of sounds.slice(0,i))assert(s.some((x,j)=>j<other.length&&Math.abs(x-other[j])>.1))
}
console.log({count,low,maxStep,sounds:sounds.length})
