import {productionFighter} from './qa-fighter.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import * as T from './dist/rig.mjs'
import {makeActor} from './dist/actors.mjs'
import {Match} from './dist/combat.mjs'
globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}})
const b=fs.readFileSync(productionFighter)
const gl=await new T.GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')
const weapons=JSON.parse(fs.readFileSync('dist/wardrobe.json')).katana
let peakGrip=0,peakSlip=0,low=10,n=0
for(const fps of [30,60,120])for(const seat of [0,1]){
 const m=new Match(weapons).open(1,true),a=m.pair[seat],s=new T.Scene(),actor=makeActor(gl,s,0,'#eeeedd'),model=s.children[0],sword=model.getObjectByName('Katana')
 const pads=['LeftHandMiddle1','RightHandMiddle1'].map(name=>model.getObjectByName('mixamorig'+name))
 const grips=()=>pads.map(b=>sword.worldToLocal(b.getWorldPosition(new T.Vector3())))
 let ref=null,fixed=null,V=new T.Vector3()
 const g=model.getObjectByName('Hakama').geometry
 for(let j=0;j<g.attributes.position.count;j++){
  assert(Math.abs([0,1,2,3].reduce((t,k)=>t+g.attributes.skinWeight.getComponent(j,k),0)-1)<1e-5)
 }
 for(const state of ['guard','charge']){
  for(let frame=0;frame<fps*2.4;frame++){
   const t=frame/fps;Object.assign(a,{state,t,ki:Math.min(100,t*100/2.2),walk:0,run:0,gait:0,stepX:0,stepZ:0,duration:Infinity,ux:a.id?-1:1,uz:0})
   m.clock=t;const out=actor(a,m,1/fps,p=>p)
   if(state==='guard')ref=grips()
   if(state==='charge'&&t>.32){
    const hands=grips();peakGrip=Math.max(peakGrip,...hands.map((v,i)=>v.distanceTo(ref[i])))
    fixed??=out.feetWorld;peakSlip=Math.max(peakSlip,...out.feetWorld.map(([x,z],j)=>Math.hypot(x-fixed[j][0],z-fixed[j][1])))
    for(const side of ['Left','Right'])low=Math.min(low,model.getObjectByName('mixamorig'+side+'ToeBase').getWorldPosition(V).y)
    n++
   }
  }
 }
}
console.log('actual skinned rig, stationary R charge after the initial blend:',{n,peakGripM:peakGrip,peakPlanarSlipM:peakSlip,lowestToeBaseM:low})
assert(peakGrip<.020,'knuckle drift from authored guard grip exceeds 2 cm')
assert(peakSlip<.050&&low>=-.001,'charge foot slides or toes penetrate the floor')
