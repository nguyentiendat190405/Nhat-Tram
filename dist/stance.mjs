import {cycles,joints} from './footwork.mjs'
import {smooth} from './combat.mjs'
export {strideLength} from "./steps.mjs"
export const breath=(clock,id)=>clock/(id?3.48:3.17)+.16*id
export {heading} from "./steps.mjs"
export const support=(phase,i)=>((phase+.5*i)%1)<.5
const wrap=u=>u-Math.floor(u)
export function swordStance(model){
 const nodes=joints.map(n=>model.getObjectByName(n))
 const pony=Array.from({length:8},(_,i)=>model.getObjectByName('Pony0'+i))
 const qa=nodes[0].quaternion.clone(),qb=qa.clone(),qc=qa.clone()
 function sample(key,t){
  const seq=cycles[key],p=wrap(t)*seq.length,i=Math.floor(p)
  return [seq[i],seq[(i+1)%seq.length],p-i]
 }
 function rot(q,s,j){
  const [a,b,t]=s,k=j*4+1
  return q.fromArray(a,k).normalize().slerp(qc.fromArray(b,k).normalize(),t)
 }
 const height=([a,b,t])=>a[0]+(b[0]-a[0])*t
 return (id,clock,gait,phase,weight,guard=false,run=0)=>{
  const time=breath(clock,id),idle=sample(id?'watch':'rest',time),move=sample('go'+gait,phase)
  const w=smooth(weight)
  const pelvis=guard?nodes[0].quaternion.clone():null
  for(let i=0;i<nodes.length;i++){
   if(guard&&i!==0&&!(i>=14&&i<=21))continue
   nodes[i].quaternion.copy(rot(qa,idle,i).slerp(rot(qb,move,i),w))
  }
  if(guard)nodes[1].quaternion.premultiply(qa.copy(nodes[0].quaternion).invert().multiply(pelvis))
  const h=height(idle)+(height(move)-height(idle))*w
  nodes[0].position.y=h
  if(run&&!guard){
   const yaw=gait*Math.PI/4,cycle=phase*Math.PI*2,r=run*w
   nodes[1].rotation.x+=.28*r*Math.cos(yaw)
   nodes[1].rotation.z+=.2*r*Math.sin(yaw)
   nodes[4].rotation.x-=.17*r*Math.cos(yaw)
   nodes[0].position.y+=r*(.034-.036*Math.cos(2*cycle))
   for(let i=0;i<2;i++){
    const j=14+4*i,t=cycle+i*Math.PI,k=Math.cos(t)*r
    const lift=Math.max(0,-Math.sin(t))**2*r
    nodes[j].rotation.x+=.42*k*Math.cos(yaw)+.41*lift
    nodes[j].rotation.z+=.34*k*Math.sin(yaw)
    nodes[j+1].rotation.x-=.69*lift
    nodes[j+2].rotation.x+=.24*lift-.31*k*Math.cos(yaw)
   }
  }
  for(let i=0;i<pony.length;i++){
   if(!pony[i])continue
   const trail=phase*Math.PI*2-i*.49,rest=time*Math.PI*2-i*.53
   pony[i].rotation.x=.015*Math.sin(rest)+w*(.039*Math.sin(trail*2)+.036*Math.cos(gait*Math.PI/4))
   pony[i].rotation.y=.022*Math.cos(rest)+w*(.036*Math.cos(trail)-.033*Math.sin(gait*Math.PI/4))
  }
 }
}
