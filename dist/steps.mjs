// Track real travel after collision resolution. Each half-cycle switches the planted foot.
export const strideLength=i=>.624-.144*Math.abs(Math.sin(i*Math.PI/4))
// The half-stride grows with speed, so the sprint has a longer flight phase.
export const runStride=speed=>2.27+.56*Math.max(0,Math.min(1,(speed-4.95)/2.7))
export const heading=(a,op)=>Math.atan2(op.z-a.z,op.x-a.x)
export function advanceFeet(a,op,dt,x,z){
 const dx=a.x-x,dz=a.z-z,d=Math.hypot(dx,dz)
 const free=a.state==='idle'||a.state==='guard'
 if(!free){a.run=0;a.walk=0;a.vx=a.vz=0;return false}
 // Measure self-propelled motion on the actual floor, not just the held
 // keys. Wall pressure and combat recoil must not start a sprint cycle.
 const forward=dt>0&&dx*a.vx+dz*a.vz>0
 const speed=forward?Math.min(Math.hypot(a.vx,a.vz),d/dt):0
 a.stepX=forward?dx/dt:0;a.stepZ=forward?dz/dt:0
 a.run=Math.min(1,Math.max(0,(speed-1.98)/2.9))
 if(d<dt*.045||!forward){
  a.walk=Math.max(0,a.walk-dt*7.8)
  return false
 }
 const yaw=heading(a,op),c=Math.cos(yaw),s=Math.sin(yaw)
 const f=dx*c+dz*s,side=dz*c-dx*s
 const angle=Math.atan2(side,f)*4/Math.PI
 let dir=(Math.round(angle)+8)%8
 const diff=Math.abs(((angle-a.gait+12)%8)-4)
 if(a.walk<.1||diff>.62){
  if(a.walk<.1||diff>2.7){
   a.step=(f*.756-side*.284>=0?.53:.03)
   a.walk=Math.min(a.walk,.22)
  }
  a.gait=dir
 }
 a.walk=Math.min(1,a.walk+dt*17)
 const phase=a.step
 a.step=(phase+d/(strideLength(a.gait)*(1-a.run)+runStride(speed)*a.run))%1
 return a.walk>.72&&Math.floor(phase*2)!==Math.floor(a.step*2)
}
