import {productionFighter} from './qa-fighter.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {Match} from './dist/combat.mjs'
import {openingActor} from './dist/ritual-choreo.mjs'
import {Orbit} from './dist/view.mjs'
import {makeActor} from './dist/actors.mjs'
import * as T from './dist/rig.mjs'
globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}})
const gl=await new T.GLTFLoader().parseAsync(new Uint8Array(fs.readFileSync(productionFighter)).buffer,''),w=JSON.parse(fs.readFileSync('dist/wardrobe.json')).katana
let n=0,maxJump=0,mindep=Infinity
for(const duo of [false,true])for(const arena of [0,1,2,3,4])for(const mode of [0,1,2])for(const [W,H] of [[360,800],[844,390],[1360,647]])for(const reduce of [false,true]){
 const m=new Match(w).open(arena,duo),view=new Orbit(duo);view.setPreset(mode,true)
 let prev=null,eyeHi,eyeLo
 for(let f=0;f<=320;f++){
  const t=f/60;m.openingTime=t<5.1?t:null;m.openingReduced=reduce
  const cam=view.frame(m,1/60,W,H),camTilt=Math.atan2(cam.cy-cam.ty,Math.hypot(cam.tx-cam.cx,cam.tz-cam.cz))
  if(!f)eyeHi=camTilt;if(f===140)eyeLo=camTilt
  const points=[]
  for(const a of m.pair){
   const p=openingActor(m,a),h=[0,1.84]
   assert.ok(Math.hypot(p.x,p.z)<m.radius-.5)
   for(const yy of h){
    const [X,Y,k,dep]=cam.project(p.x,p.z,yy);mindep=Math.min(mindep,dep)
    assert.ok(k>0&&dep>.1&&X>0&&X<W&&Y>0&&Y<H,`body clipped ${f} ${W} ${H} ${mode} ${JSON.stringify([X,Y,k,dep])}`)
    points.push([X/W,Y/H])
   }
   n++
  }
  if(prev&&!(reduce&&f===189)){
   const jump=Math.max(...points.map((v,i)=>Math.hypot(v[0]-prev[i][0],v[1]-prev[i][1])))
   maxJump=Math.max(jump,maxJump);assert.ok(jump<.045,`cut ${jump} ${[duo,mode,W,H,f]}`)
  }
  prev=points
 }
 assert.ok(reduce||eyeHi>Math.PI*.33&&eyeLo<Math.PI/6)
}
const scene=new T.Scene(),m=new Match(w).open(0,false),actors=m.pair.map(i=>makeActor(gl,scene,1+i.id,'#ffffff')),rows=[]
for(let k=0;k<=192;k++){
 m.openingTime=k/60
 const row=actors.map((draw,i)=>{
  const s=draw(m.pair[i],m,1/60,v=>v.clone()),model=scene.children[i],hips=model.getObjectByName('mixamorigHips').getWorldPosition(new T.Vector3())
  return {foot:s.feetWorld,tip:s.bladeWorld[1],hip:hips,head:s.head,relHead:s.head.clone().sub(hips),base:s.base,hand:model.getObjectByName('mixamorigLeftHand').getWorldPosition(new T.Vector3())}
 })
 rows.push(row)
}
for(let i=0;i<2;i++){
 const before=rows[118][i],bow=rows[148][i],after=rows[189][i],advance=i?-1:1
 assert.ok((bow.relHead.z-before.relHead.z)*advance>.20,'silhouette leans forward')
 assert.ok(bow.relHead.y<before.relHead.y-.09,'head lowered')
 assert.ok(bow.tip[2]>.07,'blade clear of floor')
 assert.ok((rows[110][i].base.z-rows[0][i].base.z)*advance>1.55,'balanced walk-in')
 assert.ok(rows.every(row=>row[i].tip[2]>.02),'no sword clipping')
 assert.ok(rows.slice(116,186).every(row=>row[i].foot.every((p,j)=>Math.hypot(p[0]-before.foot[j][0],p[1]-before.foot[j][1])<.025)),'feet planted while bowing')
 assert.ok(Math.abs(after.base.z-m.pair[i].x)<1e-8,'no unlock snap')
 console.log('bow',i,{neckForward:((bow.relHead.z-before.relHead.z)*advance).toFixed(2),neckDrop:(before.relHead.y-bow.relHead.y).toFixed(2),tipClearance:bow.tip[2].toFixed(2)})
}
console.log('opening rig/lens PASS',{n,largestMotionPerFrame:maxJump.toFixed(4),minDepth:mindep.toFixed(3)})
