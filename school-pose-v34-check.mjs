// Sample a real rig along a live cast. A flight still uses its published lane, not
// additional free melee range, and grounded cuts use the original sampled track.
import {readFileSync as read} from 'node:fs';import assert from 'node:assert/strict'
import {Match} from './dist/combat.mjs';import {makeActor} from './dist/actors.mjs';import * as T from './dist/rig.mjs';import {productionFighter} from './qa-fighter.mjs';import {beat} from './dist/choreo-v33.mjs'
globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}})
const gl=await new T.GLTFLoader().parseAsync(new Uint8Array(read(productionFighter)).buffer,''),w=JSON.parse(read('dist/wardrobe.json')).katana
const round=o=>Object.fromEntries(Object.entries(o).map(([k,n])=>[k,+n.toFixed(4)]))
let metrics={bladeFloor:99,toeFloor:99,trueSocketLength:0,tipOnBeat:99,maxKnuckle:0,maxWrist:0,maxLeadStep:0,minFront:99, maxAir:0, recoveryAir:0, frontRecover:0, rearRecover:0,recoveryPlanar:0,supportPlanar:0}
let worst={},snapshots={},hits=0,frames=0
const vec=()=>new T.Vector3()
for(let id of [0,1])for(const key of ['f','g','r'])for(let weapon=0;weapon<8;weapon++){
 const s=new T.Scene(),m=new Match(w,weapon).open(2,true),a=m.pair[id],b=m.pair[1-id],draw=makeActor(gl,s,id,w[weapon].color),model=s.children[0],p=n=>model.getObjectByName(n).getWorldPosition(vec())
 a.weapon=weapon;a.x=id?5:-5;b.x=-a.x;a.z=b.z=0
 for(let k=0;k<16;k++){m.step(1/120,{});draw(a,m,1/120,x=>x)}
 if(key==='r'){
  m.input('r',{},id);for(let k=0;k<270;k++)m.step(1/120,{})
  assert(m.release('r',{},id))
 }else m.input(key,{},id)
 assert.equal(a.state,'skill')
 let last,rest=0,repos=null;const strikes=new Set(),frame=new Map()
 for(let i=0;i<260;i++){
  m.step(1/120,{});const spot=draw(a,m,1/120,x=>x)
  if(a.state!=='skill'){if(++rest>12)break;continue}
  const t=beat(a),tip=p('Edge_End'),shaft=p('Socket_Katana'),direction=tip.clone().sub(shaft).normalize(),ax=vec().set(a.uz,0,a.ux)
  const head=p('mixamorigHead'),hip=p('mixamorigHips')
  const orn=key==='g'&&weapon===7&&t>.001&&t<.53
  const dx=tip.clone().sub(shaft).dot(ax)
  const test=(k,v,lo=false)=>{if(lo?v<metrics[k]:v>metrics[k]){metrics[k]=v;worst[k]=[weapon,key,id,a.chain,+t.toFixed(3)]}}
  const shoe=(side)=>Math.min(p('mixamorig'+side+'ToeBase').y-.037,p('mixamorig'+side+'Foot').y-.097);
  test('maxAir',Math.min(shoe('Left'),shoe('Right')));if(t>.89){test('recoveryAir',Math.min(shoe('Left'),shoe('Right')));test('frontRecover',shoe('Right'));test('rearRecover',shoe('Left'))}
  test('bladeFloor',tip.y,true);test('trueSocketLength',Math.abs(.77-(spot.bladeWorld[0].reduce((acc,v,k)=>acc+(v-spot.bladeWorld[1][k])**2,0))**.5))
  for(const side of ['Left','Right']){
   const toe=p('mixamorig'+side+'ToeBase'),wri=p('mixamorig'+side+'Hand'),knu=p('mixamorig'+side+'HandMiddle1'),el=p('mixamorig'+side+'ForeArm')
   test('toeFloor',toe.y,true)
   if(a.t>.081&&!(orn&&side==='Left')){
    const off=knu.clone().sub(shaft),angle=wri.clone().sub(el).angleTo(knu.clone().sub(wri))*180/Math.PI
    test('maxKnuckle',off.addScaledVector(direction,-off.dot(direction)).length());if(angle>metrics.maxWrist)worst.wristSide=side;test('maxWrist',angle)
   }
  }
  if(t>.89){
   const footXZ=spot.feetWorld.map(([x,z])=>[x,z]);
   if(!repos||repos.chain!==a.chain)repos={chain:a.chain,footXZ};
   const drift=footXZ.map((n,j)=>Math.hypot(n[0]-repos.footXZ[j][0],n[1]-repos.footXZ[j][1]));
   test('recoveryPlanar',Math.max(...drift));test('supportPlanar',Math.min(...drift))
  }
  if(last&&m.clock>last.time){const A=vec().fromArray(spot.feetWorld[1]),B=vec().fromArray(last.feet);test('maxLeadStep',A.sub(B).length())}
  last={time:m.clock,feet:spot.feetWorld[1]}
  if(a.done&&!strikes.has(a.chain)){
   hits++;strikes.add(a.chain);test('tipOnBeat',dx,true);test('minFront',direction.dot(ax),true)
  }
  if(id===0&&!a.chain)for(const sample of [.28,.42,.56,.75]){
   if(t>=sample&&!frame.has(sample))frame.set(sample,[tip.y,+((tip.x-shaft.x)*a.ux).toFixed(4),hip.y,head.z-a.x,shaft.y,dx])
  }
  frames++
 }
 if(!id)snapshots[weapon+key]=Object.fromEntries(frame)
}
console.log('live 120Hz F/G/R rows',frames,'strike events',hits,'metrics:',round(metrics),'worst',worst)
for(let k=0;k<8;k++)console.log(k,w[k].name,Object.keys(snapshots[k+'f']).map(t=>snapshots[k+'f'][t].slice(0,3).map(x=>x.toFixed(2)).join('/')).join(' '))
assert.equal(hits,56);assert(metrics.bladeFloor>.015&&metrics.toeFloor>=-.002)
assert(metrics.minFront>.82,'tip and cast heading must coincide at the real release')
assert(metrics.trueSocketLength<.03,'no fake scaling');assert(metrics.maxKnuckle<.045&&metrics.maxWrist<75,'grip slip or excessively folded wrist')
assert(metrics.maxAir<.075&&metrics.rearRecover<.02&&metrics.frontRecover<.02,'float during grounded recovery')
const H=(k,t)=>snapshots[k+'f'][t][0]
assert(H(0,.75)<1.05&&H(2,.75)>2.05&&H(6,.75)<.40,'thrust, rising and downward follow-through must not share one silhouette')
assert(H(6,.28)>1.90&&H(2,.28)<.52,'windups cannot be a recolor of one vertical guard')
