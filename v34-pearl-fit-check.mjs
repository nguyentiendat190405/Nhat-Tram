import assert from 'node:assert/strict'
import {forgeDragon} from './dist/dragon-rig.mjs'
import {fitPearlView} from './dist/pearl-composition.mjs'
import * as T from './dist/rig.mjs'
import {Orbit} from './dist/view.mjs'
import {Match} from './dist/combat.mjs'
import {dragonPath,isDragonWave} from './dist/long-stage.mjs'
import {readFileSync} from 'node:fs'
const w=JSON.parse(readFileSync('dist/wardrobe.json')).katana,W=960,H=540
const d=forgeDragon(T,2,false,'bach'),p=new T.Vector3(),q=new T.Vector3(),u=new T.Vector3(),cam=new Orbit(true)
function bounds(v){
 d.group.updateMatrixWorld(true)
 let top=Infinity,left=Infinity,right=-Infinity
 for(const plume of d.plumes){
  const obj=plume.children[0],pos=obj.geometry.attributes.position
  for(let i=0;i<pos.count;i++){p.fromBufferAttribute(pos,i).applyMatrix4(obj.matrixWorld);const a=v.project(p.z,p.x,p.y);if(a[3]>.55){top=Math.min(top,a[1]);left=Math.min(left,a[0]);right=Math.max(right,a[0])}}
 }
 return {top,left,right}
}
const m=new Match(w,7,1,()=>.5).open(3,true),[a,b]=m.pair
a.x=-1.75;b.x=1.75
m.input('r',{aim:0});for(let i=0;i<278;i++)m.step(1/120);assert(m.release('r',{aim:0}))
let hits=0,unclipped=0,sides=0,sideSolved=0
for(let i=0;i<185;i++){
 m.step(1/120,{two:{guard:true}})
 if(i%3)continue
 const v=cam.frame(m,1/40,W,H)
 for(const w of m.waves)if(isDragonWave(w)){
  const {x,z,height,scale,facingX,facingZ,tilt,phase,bend}=dragonPath(m,w,false)
  d.update(m.clock,q.set(z,height,x),u.set(facingZ,tilt,facingX),.63+.2*Math.sin(phase),scale,(s,p)=>{const [b,r,y]=bend(s);return p.set(w.uz*b+w.ux*r,y,w.ux*b-w.uz*r)})
  // Deliberate close 2x-height camera composition, modeling a low-angle crop.
  // It still has a fixed perspective centre, just as the cinematic duel view does.
  for(const lift of [0,.13,.22]){
  d.group.scale.setScalar(scale)
  const old=v.project.bind(v),V={...v,project:(x,z,h,o=[])=>{old(x,z,h,o);o[1]=H*(.5-lift)+(o[1]-H*.5)*1.80;o[0]=W*.5+(o[0]-W*.5)*1.50;o[2]*=1.8;return o}}
  const before=bounds(V),root=d.group.position.clone(),points=d.spine.map(s=>s.p.clone()),fitted=fitPearlView(d,V,scale),after=bounds(V)
  assert(d.group.position.equals(root),'physical head anchor changed')
  assert(d.spine.every((s,j)=>s.p.equals(points[j])),'source rig motion deformed')
  assert(fitted<=scale&&fitted>=.60*scale)
  if(before.top<0&&V.project(x,z,height)[1]>H*.17){
   hits++;assert(after.top>before.top,'crop was made worse');
   if(fitted>.601*scale){assert(after.top>=0,'tail still leaves upper edge after feasible fit');unclipped++}
  }
  const anchor=V.project(x,z,height)
  if((before.left<0||before.right>W)&&anchor[0]>.23*W&&anchor[0]<.77*W&&anchor[1]>H*.17){
   sides++;assert((before.left>=0||after.left>=before.left-1)&&(before.right<=W||after.right<=before.right+1),'side crop worsened');
   if(fitted>.601*scale){assert(after.left>=0&&after.right<=W,'central side crop still feasible but not solved');sideSolved++}
  }
  }
 }
}
assert(hits>0,'did not exercise a top crop');assert(unclipped>0,'no feasible crop solved')
assert(sides>0&&sideSolved>0,'missing feasible side case');console.log('Verified',hits,'upper and',sides,'side crops; solved',unclipped,sideSolved,'feasible with pinned head and exact vertebrae')
