import {productionFighter} from './qa-fighter.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import * as T from './dist/rig.mjs'
import {makeActor} from './dist/actors.mjs'
import {Match} from './dist/combat.mjs'
globalThis.self=globalThis
globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}})
const gl=await new T.GLTFLoader().parseAsync(new Uint8Array(fs.readFileSync(productionFighter)).buffer,'')
const weapons=JSON.parse(fs.readFileSync('dist/wardrobe.json')).katana
const scene=new T.Scene(),actor=makeActor(gl,scene,0,'#dafafe')
const root=scene.children[0],point=id=>root.getObjectByName(id).getWorldPosition(new T.Vector3())
// Run an actual skin at 60 fps against the 120 Hz simulation. The same actor
// instance spans all rounds, just like resuming or restarting a match.
const checks=[
 ['flip',1.02,(n,m)=>{if(n===25)m.input('q',{x:-1})}],
 ['rush',.85,(n,m)=>{if(n===25)m.input('dash')}],
 ['reverse',.48,(n,m,a)=>{a.aim=n>=20&&n<60?Math.PI:0}],
 ['draw',.80,n=>({guard:n>10,z:-1})],
 ['guard',.40,(n,m,a)=>{a.vertical=Math.floor(n/15)%2===0;return {guard:true}}],
 ['retreat',.55,n=>({x:-1,z:.7*Math.sin(n/10)})],
 ['combo',1.02,(n,m)=>{if([25,27,29].includes(n))m.input('cut')}],
 ['wall',.55,(n,m,a)=>{if(!n){a.x=0;a.z=m.radius}return {z:1,run:true}}]
]
for(const [name,limit,controls] of checks){
 const m=new Match(weapons).open(2,true),a=m.pair[0]
 let prev,peak=0
 for(let n=0;n<100;n++){
  const move=controls(n,m,a)||{}
  m.step(1/120,move);m.step(1/120,move)
  actor(a,m,1/60,p=>p.toArray())
  const tip=point('Edge_End')
  if(prev)peak=Math.max(peak,tip.distanceTo(prev))
  prev=tip
  if(name==='retreat')assert(tip.y>.45,'blade enters floor during rear pivot')
  if(name==='guard'){
   const hilt=point('Socket_Katana'),line=tip.clone().sub(hilt).normalize()
   const gap=point('mixamorigLeftHandMiddle1').sub(hilt)
   assert(gap.addScaledVector(line,-line.dot(gap)).length()<.055,'rear hand slips off hilt')
  }
  for(const side of ['Left','Right'])assert(point('mixamorig'+side+'ToeBase').y>=-.001,name+' toe below floor')
 }
 if(name==='wall')assert(a.run===0&&a.walk===0,'sprinting against the wall')
 assert(peak>0&&peak<limit,name+' tip travelled '+peak+' m/frame')
 console.log(name,peak.toFixed(3),'m/frame')
}
