import * as T from './dist/rig.mjs'
import {dragonPath} from './dist/long-stage.mjs'
import {forgeDragon} from './dist/dragon-rig.mjs'
import assert from 'node:assert/strict'
const d=forgeDragon(T,3,false,'bach'),dir=new T.Vector3(),next=new T.Vector3(),prev=new T.Vector3(),angles=[]
for(let i=0;i<180;i++){
 const w={x:0,z:0,ux:1,uz:0,id:0,weapon:7,born:0,width:.9,chain:i%2,hit:.56,t:(i%31+1)/31*.56}
 const {x,z,height,scale,facingX,facingZ,tilt,phase,bend}=dragonPath({clock:i/18},w,i%3===0)
 d.update(i/18,new T.Vector3(z,height,x),dir.set(facingZ,tilt,facingX),.65,scale,(s,p)=>{const [b,r,y]=bend(s);return p.set(r,y,b)})
 for(let j=1;j<d.spine.length;j++){
  next.subVectors(d.spine[j].p,d.spine[j-1].p)
  assert(Math.abs(next.length()-12.6/(d.spine.length-1))<.001)
  if(j>1)angles.push(next.angleTo(prev)*180/Math.PI)
  prev.copy(next)
 }
}
angles.sort((a,b)=>a-b)
console.log('Angle between consecutive segments in degrees', {count:angles.length,max:angles.at(-1),p99:angles[Math.floor(angles.length*.99)],folds:angles.filter(a=>a>90).length})
assert(angles.at(-1)<45,'Local reversal in the articulated vertebrae')
