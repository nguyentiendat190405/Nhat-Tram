import {productionFighter} from './qa-fighter.mjs'
import {makeActor} from './dist/actors.mjs'
import * as T from './dist/rig.mjs'
import {Match} from './dist/combat.mjs'
import fs from 'node:fs'
globalThis.self=globalThis
globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}})
const gl=await new T.GLTFLoader().parseAsync(new Uint8Array(fs.readFileSync(productionFighter)).buffer,'')
const weapons=JSON.parse(fs.readFileSync('wardrobe.json')).katana
import {support} from './dist/stance.mjs'
import assert from 'node:assert/strict'
let top=0,lo=3,hi=0,skid=0,stops=0
for(let j=0;j<8;j++){
 const actor=makeActor(gl,new T.Scene(),0,'#eeeeee')
 const m=new Match(weapons);m.cpu=false
 const a=m.pair[0];let prev=null,prevSupport=null,oldGait=null
 for(let i=0;i<105;i++){
  const key=i<64?{x:Math.cos(j*Math.PI/4),z:Math.sin(j*Math.PI/4),guard:j===7}:{}
  m.step(1/120,key);m.step(1/120,key)
  const s=actor(a,m,1/60,p=>p.toArray())
  const index=[0,1].find(i=>a.run>.18?(a.step+i*.5)%1<.267:support(a.step,i))
  if(index!==undefined&&a.walk===1&&prev&&prevSupport===index&&oldGait===a.gait){
   const delta=Math.hypot(...s.feet[index].map((v,j)=>v-prev[j]))
   skid=Math.max(delta,skid)
  }
  lo=Math.min(lo,...s.feet.map(x=>x[1]))
  hi=Math.max(hi,...s.feet.map(x=>x[1]))
  top=Math.max(top,s.head[1])
  prev=a.walk===1&&index!==undefined?s.feet[index]:null;prevSupport=index;oldGait=a.gait
  if(i>83&&a.walk===0)stops++
 }
}
console.log({top,lo,hi,skid,stops})
assert.ok(lo>.07&&hi<.28&&stops>150&&skid<.002)
