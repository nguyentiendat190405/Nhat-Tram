// Tests the exact shipping skeleton, including tailored cloth, not the archive GLB.
import fs from 'node:fs';import assert from 'node:assert/strict'
import * as T from './dist/rig.mjs';import {makeActor} from './dist/actors.mjs';import {Match} from './dist/combat.mjs'
globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}})
const modelName='dist/yen-v33.glb',gl=await new T.GLTFLoader().parseAsync(new Uint8Array(fs.readFileSync(modelName)).buffer,'')
const weapons=JSON.parse(fs.readFileSync('wardrobe.json')).katana,radToDeg=180/Math.PI
const range=arr=>Math.max(...arr)-Math.min(...arr),dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
let samples=0,hiDrop=1,lowFloor=Infinity,hemAngle=0
let wrists={Left:0,Right:0},worst=[],knuck=0
const checks=[]
for(const fps of [30,60,120])for(const id of [0,1]){
 const m=new Match(weapons,2).open(2,true),a=m.pair[id],b=m.pair[1-id],sg=id?-1:1
 const s=new T.Scene(),actor=makeActor(gl,s,id,'#fff'),model=s.children[0],P=n=>model.getObjectByName(n).getWorldPosition(new T.Vector3()),at=()=>actor(a,m,1/fps,p=>p)
 a.x=a.z=b.z=0;b.x=sg*1.39 // Bodies close enough to rule out help from the simulation lunge.
 Object.assign(a,{aim:id*Math.PI,ux:sg,uz:0,walk:0,run:0,gait:0,vertical:true,stagger:0,stepX:0,stepZ:0,step:0,ki:100})
 for(let k=0;k<fps;k++){a.t=k/fps;m.clock+=1/fps;at()}
 const hem=model.getObjectByName('HakamaHemRight');assert(hem,'independent cloth joint')
 const mesh=model.getObjectByName('Hakama');assert(mesh.skeleton.bones.includes(hem),'hem actually referenced by visible skin')
 for(let chain=0;chain<3;chain++){
  Object.assign(a,{state:'cut',chain,form:'',hit:.15,duration:.34,travel:0,done:false,reaction:null})
  const rows=[];for(let k=0;k<=Math.round(fps*a.duration);k++){
   a.t=k/fps;m.clock+=1/fps;const sceneShot=at(),neck=P('mixamorigNeck'),hip=P('mixamorigHips')
   const feet=sceneShot.feetWorld.map(([z,x,y])=>({x,y,z})),tip=P('Edge_End'),o=P('Socket_Katana')
   const knee=P('mixamorigRightLeg')
   if(k/fps>.083)for(const side of ['Left','Right']){
    const p=P('mixamorig'+side+'Hand'),f=P('mixamorig'+side+'HandMiddle1'),arm=P('mixamorig'+side+'ForeArm')
    const angle=p.clone().sub(arm).angleTo(f.clone().sub(p))*radToDeg
    if(angle>wrists[side]){wrists[side]=angle;worst.push([side,chain,Math.round(a.t*1000),Math.round(angle)])}
    const axis=tip.clone().sub(o).normalize(),off=f.sub(o)
    knuck=Math.max(knuck,off.addScaledVector(axis,-off.dot(axis)).length())
   }
   rows.push({t:a.t,x:sg*hip.z,h:hip.y,body:sg*neck.z,knee:sg*knee.z,feet,tip:tip.y,yaw:Math.atan2(sg*(tip.x-o.x),sg*(tip.z-o.z))})
   for(const side of ['Right','Left'])lowFloor=Math.min(lowFloor,P('mixamorig'+side+'ToeBase').y)
   hemAngle=Math.max(hemAngle,Math.hypot(hem.rotation.x,hem.rotation.y,hem.rotation.z)*radToDeg)
   samples++
  }
  const shift=range(rows.map(r=>r.x)),frontStep=Math.max(...rows.map(r=>dist(r.feet[1],rows[0].feet[1])))
  const knee=range(rows.map(r=>r.knee)),drop=range(rows.map(r=>r.h)),tip=range(rows.map(r=>r.tip)),frontLift=range(rows.map(r=>r.feet[1].y))
  hiDrop=Math.min(hiDrop,Math.min(...rows.map(r=>r.tip)))
  checks.push({fps,id,chain,shift,knee,frontStep,drop,tip,frontLift})
 }
}
for(const r of checks)console.log(r.fps,r.id,r.chain,...['shift','knee','frontStep','drop','tip','frontLift'].map(x=>r[x].toFixed(3)))
assert(checks.every(r=>r.shift>.22&&r.knee>.095&&r.drop>.075),'lower body/hip has not shifted enough without world translation')
assert(checks.filter(r=>r.chain===0).every(r=>r.frontStep>.13&&r.frontLift>.055),'first cut lacks independent lead footfall')
assert(checks.filter(r=>r.chain===2).every(r=>r.tip>1.50),'downstroke did not travel from overhead to below belt')
assert(hiDrop>0&&lowFloor>=-.001&&hemAngle>2&&hemAngle<26,'floor penetration or rigid/unstable cloth')
console.log({samples,wrists,knuck,worst:worst.slice(-4),model:modelName,lowestBlade:hiDrop,lowestToe:lowFloor,hemAngle})
