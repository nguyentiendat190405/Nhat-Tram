// Real GLB, original stage coordinates and real production listeners; no
// billboard, fake witness bones, percentages or image-diff surrogates.
import {readFileSync as read} from 'node:fs'
import assert from 'node:assert/strict'
import {productionFighter} from './qa-fighter.mjs'
import * as T from './dist/rig.mjs'
import {makeActor} from './dist/actors.mjs'
import {Match} from './dist/combat.mjs'
import {edgeTracks} from './dist/edge-track-v27.mjs'
globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}})
const gl=await new T.GLTFLoader().parseAsync(new Uint8Array(read(productionFighter)).buffer,'')
const weapons=JSON.parse(read('dist/wardrobe.json')).katana
const pt=()=>new T.Vector3(),up=new T.Vector3(0,1,0),dt=1/120
function actor(id=0,yaw=0,x=0,z=0){
 const m=new Match(weapons).open(2,true),a=m.pair[id],b=m.pair[1-id],s=new T.Scene(),draw=makeActor(gl,s,id,weapons[0].color),o=s.children[0]
 Object.assign(a,{aim:yaw,ux:Math.cos(yaw),uz:Math.sin(yaw),x,z,stepX:0,stepZ:0,walk:0,run:0})
 b.x=x+4*a.ux;b.z=z+4*a.uz
 const tick=t=>{a.t=t;m.clock=t;return draw(a,m,dt,p=>p)}
 const p=n=>o.getObjectByName(n).getWorldPosition(pt())
 for(let i=0;i<161;i++)tick(i*dt)
 return {m,a,s,p,o,tick,j:n=>p('mixamorig'+n)}
}
const wrist=(j,k)=>{const h=j(k+'Hand');return j(k+'HandMiddle1').sub(h).angleTo(h.clone().sub(j(k+'ForeArm')))*180/Math.PI}
const guard=(vertical,poise)=>{
 const {a,j,p,tick}=actor();Object.assign(a,{state:'guard',poise,vertical})
 for(let i=0;i<80;i++)tick(i*dt)
 return {hip:j('Hips').y,hilt:p('Socket_Katana').y,collar:j('RightArm').y,wrist:[wrist(j,'Right'),wrist(j,'Left')]}
}
for(const g of [true,false]){
 const strong=guard(g,100),onset=guard(g,20),weak=guard(g,1)
 assert.deepEqual(strong,onset)
 assert(strong.hip-weak.hip>.075&&strong.hilt-weak.hilt>.085&&strong.collar-weak.collar>.08,'stamina is not a physical guard')
 console.log('guard',g?'vertical':'horizontal',strong,weak)
}
{
 const {a,j,p,tick}=actor();a.state='guard'
 let peak=0,gap=0
 for(let i=0;i<280;i++){
  a.vertical=i%60<30;tick(i*dt)
  if(i>30){
   peak=Math.max(peak,wrist(j,'Left'),wrist(j,'Right'))
   const t=p('Socket_Katana'),axis=p('Edge_End').sub(t).normalize(),f=j('LeftHandMiddle1').sub(t)
   gap=Math.max(gap,f.addScaledVector(axis,-f.dot(axis)).length())
  }
 }
 console.log('guard transition max wrist degrees / knuckle offset metres',peak,gap)
 assert(peak<70&&gap<.041)
}
for(const chain of ['0','1','2']){
 const e=edgeTracks[chain],mx=Math.max(...e.slice(1,13).map((r,i)=>Math.hypot(...r.slice(3).map((v,j)=>v-e[i][j+3]))))
 assert(mx<.50,'startup tip discontinuity '+chain+' '+mx)
}
const inspect=(o)=>{
 let sole=Infinity,sheath=Infinity,hakama=Infinity;const v=pt()
 o.traverse(p=>{if(!p.isMesh||!p.visible||!p.parent.visible||!p.geometry?.attributes.position)return
  if(!/Ashi_|Tabi|saya|Hakama/i.test(p.name))return
  let lo=Infinity;for(let i=0;i<p.geometry.attributes.position.count;i++){p.getVertexPosition(i,v).applyMatrix4(p.matrixWorld);lo=Math.min(lo,v.y)}
  if(/Ashi_|Tabi/i.test(p.name))sole=Math.min(sole,lo)
  else if(/Saya/i.test(p.name))sheath=Math.min(sheath,lo)
  else hakama=Math.min(hakama,lo)
 })
 return {sole,sheath,hakama}
}
function defeat(id,yaw,x,z){
 const {a,j,p,o,tick}=actor(id,yaw,x,z),data=[]
 a.state='fall'
 const dir=(id?1:-1)*.29+yaw
 a.reaction={role:'receive',kind:'finish',ux:Math.cos(dir),uz:Math.sin(dir),power:1.55,duration:.32,t:0}
 for(let i=0;i<=108;i++){
  a.reaction.t=Math.min(.32,i*dt);tick(i*dt)
  if(i%4)continue
  const loc=q=>q.sub(new T.Vector3(z,0,x)).applyAxisAngle(up,-yaw)
  const points=['Hips','LeftLeg','RightLeg','LeftFoot','RightFoot','Head'].map(n=>loc(j(n)))
  points.push(loc(p('Edge_End')),loc(p('Saya')))
  const bound=inspect(o)
  assert(bound.sole>=-.002&&bound.sheath>.08&&bound.hakama>=-.002,JSON.stringify({id,yaw,t:i*dt,...bound}))
  data.push({points,bound})
 }
 // No upward salute after a hit. From a held neutral guard the edge must
 // remain where it was and descend with the actual incoming grip.
 const top=data[0].points[6].y
 assert(Math.max(...data.map(r=>r.points[6].y))<top+.035,'defeated actor raises an attacking sword')
 const tail=data.at(-1);assert(tail.points[1].y<.17&&tail.points[2].y>.32&&tail.points[0].y<.55&&tail.points[6].y<.6,'not a grounded defeat')
 return data
}
for(let id=0;id<2;id++){
 const centre=defeat(id,0,0,0)
 for(const [yaw,x,z] of [[1.13,-3.4,2.2],[-2.49,2.7,-3.9]]){
  const around=defeat(id,yaw,x,z)
  // Upper and lower body must translate and rotate identically even during
  // the frozen finish cue, not just behave at the author's original origin.
  const error=Math.max(...around.map((r,i)=>Math.max(...r.points.map((p,j)=>p.distanceTo(centre[i].points[j])))))
  assert(error<.003,'world transform leaked into fall pose '+error)
 }
 console.log('fall id',id,'absolute rendered minimum m',Math.min(...centre.map(r=>Math.min(...Object.values(r.bound)))),'final knee/hip/saya',centre.at(-1).points.map(p=>+p.y.toFixed(3)))
}

// Separate matching center-of-mass trajectories from the shoulder/tuck
// silhouette: on an actual clear-over route the lead shoulder must sit above
// the checked roll at the same compressed frame; no foot or hip teleport.
function rollLand(vaultMix){
 const {a,j,tick}=actor();Object.assign(a,{state:'flip',t:0,duration:.41,vault:vaultMix>.5,vaultMix,dx:2,dz:0})
 for(let i=0;i<=21;i++)tick(i*dt)
 return [j('Hips'),j('RightArm'),j('LeftArm'),j('RightFoot')]
}
const [near,middle,far]=[0,.5,1].map(rollLand)
assert(near[0].distanceTo(far[0])<.001&&near[3].distanceTo(far[3])<.001,'shoulder staging moved roll trajectory')
assert(near[1].y+.02<middle[1].y&&middle[1].y+.02<far[1].y,'checked / crossing roll silhouette indistinguishable')
console.log('Q checked / half / vault lead shoulder m',[near,middle,far].map(r=>r[1].y.toFixed(3)))
