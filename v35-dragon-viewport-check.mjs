// Every actual arena, both shots of Long Ngâm, three view presets,
// phone portrait and wide canvases. Evaluate the articulated displayed mesh,
// not a sample of a decorative idealized centreline or a new collision shape.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from './dist/rig.mjs'
import {forgeDragon} from './dist/dragon-rig.mjs'
import {fitPearlView} from './dist/pearl-composition.mjs'
import {rigMistProject} from './dist/dragon-vapour.mjs'
import {dragonPath,isDragonWave} from './dist/long-stage.mjs'
import {Orbit} from './dist/view.mjs'
import {Match} from './dist/combat.mjs'
const arms=JSON.parse(readFileSync('dist/wardrobe.json')).katana,d=forgeDragon(T,3,false,'bach'),pos=new T.Vector3(),dir=new T.Vector3(),P=new T.Vector3()
let count=0,full=0,cut=0,edgeEntries=0,checkedJoints=0;const bad=[]
for(let map=0;map<5;map++)for(let preset=0;preset<3;preset++)for(const [W,H] of [[768,432],[375,768]]){
 const m=new Match(arms,7,1,()=>.5).open(map,true),[a,b]=m.pair,cam=new Orbit(true);cam.setPreset(preset,true)
 a.x=-4.4;b.x=4.4;m.input('r',{aim:0});for(let i=0;i<278;i++)m.step(1/120);assert(m.release('r',{aim:0}))
 for(let tick=0;tick<184;tick++){
  m.step(1/120,{two:{guard:true}});const v=cam.frame(m,1/120,W,H);if(tick%8)continue
  for(const w of m.waves.filter(isDragonWave)){
   const we=dragonPath(m,w,false),{x,z,height,scale,facingX,facingZ,tilt,phase,bend}=we
   d.update(m.clock,pos.set(z,height,x),dir.set(facingZ,tilt,facingX),.63+.20*Math.sin(phase),scale,(s,p)=>{const [b,r,y]=bend(s);return p.set(w.uz*b+w.ux*r,y,w.ux*b-w.uz*r)})
   const fitted=fitPearlView(d,v,scale);assert(fitted<=scale+1e-9&&fitted>=.60*scale-1e-9)
   const trace=rigMistProject(d,v,fitted);d.group.updateMatrixWorld(true)
   for(const j of [0,17,d.spine.length-1]){
    const expected=d.spine[j].p.clone().multiplyScalar(fitted).add(d.group.position)
    const p=v.project(expected.z,expected.x,expected.y),q=trace(12.6*j/(d.spine.length-1))
    assert(Math.hypot(p[0]-q[0],p[1]-q[1])<1e-7);checkedJoints++
   }
   const anchor=v.project(x,z,height)
   if(anchor[0]<.24*W||anchor[0]>.76*W||anchor[1]<.17*H||anchor[1]>.82*H){edgeEntries++;continue}
   let L=Infinity,R=-Infinity,U=Infinity,B=-Infinity
   for(const plume of d.plumes){
    const obj=plume.children[0],at=obj.geometry.attributes.position
    for(let k=0;k<at.count;k++){P.fromBufferAttribute(at,k).applyMatrix4(obj.matrixWorld);const q=v.project(P.z,P.x,P.y);if(q[3]<.55)continue
     L=Math.min(L,q[0]);R=Math.max(R,q[0]);U=Math.min(U,q[1]);B=Math.max(B,q[1])}
   }
   const inside=L>=-.8&&R<=W+.8&&U>=-.8&&B<=H+.8
   if(inside)full++;else{cut++;if(bad.length<5)bad.push({map,preset,W,tick,fitted:fitted/scale,L,R,U,B})}
   assert(inside||fitted<=.601*scale,'Feasible central dragon still clipped '+JSON.stringify(bad.at(-1)))
   count++
  }
 }
}
assert(count>80&&checkedJoints>=count*3)
console.log(JSON.stringify({maps:5,presets:3,screenShapes:2,central:count,inside:full,atMinimum:cut,naturalEntryExit:edgeEntries,exactMistJoints:checkedJoints}))
