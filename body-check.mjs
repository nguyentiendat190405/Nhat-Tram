import {productionFighter} from './qa-fighter.mjs'
// Exercise the shipped skeleton and all skinned sole vertices, independently
// of the simplified contact hull used at render time.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {Match} from './dist/combat.mjs'
import * as T from './dist/rig.mjs'
import {makeActor} from './dist/actors.mjs'
globalThis.self=globalThis
globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}})
const gl=await new T.GLTFLoader().parseAsync(new Uint8Array(fs.readFileSync(productionFighter)).buffer,'')
const weapons=JSON.parse(fs.readFileSync('dist/wardrobe.json')).katana
const scene=new T.Scene(),actor=makeActor(gl,scene,0,'#ffffff'),model=scene.children[0]
const shoes=[],point=new T.Vector3()
model.traverse(o=>{if(o.isMesh&&/Tabi|Sandals/.test(o.name))shoes.push(o)})
assert(shoes.length>=2)
const knees=['Left','Right'].map(n=>model.getObjectByName('mixamorig'+n+'Leg'))
function sole(){
 let y=Infinity
 for(const m of shoes)for(let i=0;i<m.geometry.attributes.position.count;i++){
  y=Math.min(y,m.getVertexPosition(i,point).applyMatrix4(m.matrixWorld).y)
 }
 return y
}
const gap=(p,q)=>p.distanceTo(q)
const planar=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z)
const displacement=(p,q,metric=gap)=>Math.max(...p.map((v,i)=>metric(v,q[i])))
function scan(fps,index,count,keys,checkGround=true){
 const m=new Match(weapons).open(index,true),a=m.pair[0],rows=[]
 let prev
 for(let i=-6;i<count;i++){
  const key=i<0?{}:keys(i,m)
  for(let j=0;j<120/fps;j++)m.step(1/120,key)
  const {feet,blade}=actor(a,m,1/fps,p=>p)
  const row={i,t:a.t,state:a.state,yaw:model.rotation.y,feet,tip:blade[1],step:a.step,
   knees:knees.map(k=>k.getWorldPosition(new T.Vector3())),x:a.x,z:a.z}
  if(checkGround)row.ground=sole()
  if(i>=0){
   const angle=row.yaw-prev.yaw
   row.turn=Math.abs(Math.atan2(Math.sin(angle),Math.cos(angle)))*180/Math.PI
   row.foot=displacement(feet,prev.feet)
   row.blade=gap(row.tip,prev.tip)
   row.knee=displacement(row.knees,prev.knees)
   row.travel=planar(row,prev)
   rows.push(row)
  }
  prev=row
 }
 return rows
}
const peak=(rows,k)=>Math.max(...rows.map(r=>r[k]))
const low=rows=>Math.min(...rows.map(r=>r.ground))
const results=[]
for(const fps of [30,60,120]){
 const stat={fps,turn:0,seamFoot:0,seamTip:0,landing:0,release:0,braking:0,brace:0,lock:0,knee:0}
 for(const [x,z,n] of [[-1,0,0],[1,0,0],[0,1,0],[-1,0,7],[1,0,9]]){
  const rows=scan(fps,2,n+Math.ceil(fps*.65),(i,m)=>{
   if(i===n)m.input('q',{x,z})
   return i<n?{x,z}:{}
  })
  const air=rows.filter(r=>r.state==='flip'),touch=air.filter(r=>r.t>.41)
  assert(touch.length>=2)
  for(const row of touch)stat.landing=Math.max(stat.landing,displacement(row.feet,touch[0].feet,planar))
  if(!n&&!z&&x<0){
   const seam=[air[0],rows[air.at(-1).i+1]]
   stat.turn=peak(rows,'turn')
   stat.seamFoot=peak(seam,'foot')
   stat.seamTip=peak(seam,'blade')
  }
  stat[n?(x<0?'S7':'W9'):z?'side':x<0?'back':'front']=low(rows)
 }
 for(const [x,z] of [[1,0],[0,1],[-1,0]]){
  const rows=scan(fps,2,Math.floor(fps*.78),()=>({x,z,run:true}))
  stat.run=Math.min(stat.run??Infinity,low(rows))
  for(const r of rows.slice(Math.ceil(fps*.18))){
   stat.knee=Math.max(stat.knee,r.knee)
   const prev=rows[r.i-1]
   for(let f=0;f<2;f++)if([r,prev].every(p=>(p.step+f*.5)%1<.267)){
    stat.lock=Math.max(stat.lock,planar(r.feet[f],prev.feet[f]))
   }
  }
 }
 for(let index=0;index<5;index++){
  const release=3.5*fps
  const rows=scan(fps,index,Math.ceil(3.7*fps),i=>i<release?{x:-1,run:true}:{},false)
  const blocked=rows.find(r=>r.i>fps&&r.travel<1e-6)
  assert(blocked)
  // The airborne ankle must return to guard. Independently verify that
  // the opposite (bracing) ankle stays fixed at peak braking speed.
  const brake=rows.slice(blocked.i+1,release)
  const max=brake.reduce((a,b)=>a.foot>b.foot?a:b)
  stat.braking=Math.max(stat.braking,max.foot)
  const hold=Math.min(...max.feet.map((f,j)=>planar(f,rows[max.i-1].feet[j])))
  stat.brace=Math.max(stat.brace,hold)
  stat.release=Math.max(stat.release,peak(rows.slice(release),'foot'))
 }
 results.push(stat)
}
console.table(results.map(r=>Object.fromEntries(Object.entries(r).map(([k,v])=>[k,+v.toFixed(5)]))))
for(const row of results){
 const {fps,turn,seamFoot,seamTip,back,front,side,S7,W9,run,landing,release,braking,lock,knee}=row
 assert(turn<.1&&seamFoot<.05&&seamTip<.18,'backward flip orientation')
 assert(Math.min(back,front,side,S7,W9,run)>-.001,'skinned sole below floor')
 assert(landing<.005&&lock<.002,'foot sliding')
 assert(release<.002&&row.brace<.002&&braking*fps<10,'boundary stop')
 assert(knee*fps<20,'running knee discontinuity')
}
