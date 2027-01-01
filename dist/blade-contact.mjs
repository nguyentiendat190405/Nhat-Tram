// V27: a deterministic 3-D swept blade, sampled from the actual fighter rig.
// Coordinates in metres: world x,z,height. GPU and CPU renderers share this simulation.
import {edgeTracks} from './edge-track-v27.mjs'
const clamp=(v,l=0,r=1)=>Math.max(l,Math.min(r,v))
const lerp=(a,b,t)=>a+(b-a)*t
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const sub=(a,b)=>a.map((x,i)=>x-b[i])
const mix=(a,b,t)=>a.map((x,i)=>lerp(x,b[i],t))
export const EVADE={flip:[.045,.215],slip:[.025,.175]}
export const evades=b=>!!EVADE[b.state]&&b.t>=EVADE[b.state][0]&&b.t<EVADE[b.state][1]
export const CUT={startup:.138,active:.064,recover:.185,chainBuffer:.15}
export function bladeAt(a,time,x=a.x,z=a.z){
 const frames=edgeTracks[a.form]||edgeTracks[String(a.chain)]||edgeTracks['0']
 const f=clamp(time<=a.hit?18*time/a.hit:18+22.8*(time-a.hit)/Math.max(.001,a.duration-a.hit),0,40.99999)
 const row=mix(frames[Math.floor(f)],frames[Math.ceil(f)],f%1)
 const p=i=>[x+a.ux*row[i]-a.uz*row[i+1],z+a.uz*row[i]+a.ux*row[i+1],row[i+2]]
 return [p(0),p(3)]
}
// Robust closest points between 2 finite segments, including degenerate capsules.
function closest([a,b],[c,d]){
 const u=sub(b,a),v=sub(d,c),w=sub(a,c)
 const A=dot(u,u),E=dot(v,v),F=dot(v,w);let s,t
 if(A<1e-12&&E<1e-12){s=t=0}
 else if(A<1e-12){s=0;t=clamp(F/E)}
 else{
  const C=dot(u,w)
  if(E<1e-12){s=clamp(-C/A);t=0}
  else{
   const B=dot(u,v),den=A*E-B*B
   s=den>1e-12?clamp((B*F-C*E)/den):0
   t=(B*s+F)/E
   if(t<0){t=0;s=clamp(-C/A)}
   if(t>1){t=1;s=clamp((B-C)/A)}
  }
 }
 const p=mix(a,b,s),q=mix(c,d,t),diff=sub(p,q)
 return {d2:dot(diff,diff),pos:mix(p,q,.5),p,q}
}
const hurt=[['leg',.24,.74,.235],['body',.75,1.34,.30],['head',1.43,1.61,.175]]
function travel(a,phase){return [lerp(a.tickX??a.x,a.x,phase),lerp(a.tickZ??a.z,a.z,phase)]}
function atTick(a,prev,now,phase){
 const [x,z]=travel(a,phase);return bladeAt(a,lerp(prev,now,phase),x,z)
}
const report=(p,part)=>({x:p[0],z:p[1],h:p[2],part})
// Maximum per-tick travel is split into ≤2cm spans, not one ray at contact time.
// Current engine 1v1: one resolved contact per attack segment and victim.
export function sweptBody(a,b,dt){
 if(a.done||a.state!=='cut')return null
 const lo=a.hit-.025,hi=a.hit+.039
 const t0=a.t-dt;if(a.t<lo||t0>hi)return null
 const sa=clamp((Math.max(lo,t0)-t0)/dt),sb=clamp((Math.min(hi,a.t)-t0)/dt)
 const prev=atTick(a,t0,a.t,sa),cur=atTick(a,t0,a.t,sb)
 const length=Math.max(...prev.map((p,i)=>Math.hypot(...sub(cur[i],p))))+Math.hypot(b.x-(b.tickX??b.x),b.z-(b.tickZ??b.z))
 const steps=clamp(Math.ceil(length/.02),1,32)
 const touch=u=>{
  const edge=atTick(a,t0,a.t,u),[x,z]=travel(b,u)
  const up=b.state==='flip'?.38*Math.sin(Math.PI*clamp((b.t-dt+dt*u)/b.duration)):0
  for(const [part,low,high,rad] of hurt){
   const c=closest(edge,[[x,z,low+up],[x,z,high+up]])
   if(c.d2>(rad+.027)**2)continue
   // Weighted point at the surfaces of the asymmetric blade/body capsules.
   // The midpoint of the centre-lines sinks sparks inside the defender.
   return {...report(mix(c.p,c.q,.027/(rad+.027)),part),phase:u}
  }
  return null
 }
 for(let n=0;n<=steps;n++){
  const u=lerp(sa,sb,n/steps);let hit=touch(u)
  if(!hit)continue
  if(n){let low=lerp(sa,sb,(n-1)/steps),high=u
   for(let k=0;k<5;k++){const mid=(low+high)/2,h=touch(mid);if(h){high=mid;hit=h}else low=mid}}
  return hit
 }
 return null
}
export function edgeBind(a,b,dt){
 if(a.state!=='cut'||b.state!=='cut'||a.done||b.done)return null
 if(Math.abs(a.t-a.hit)>.042||Math.abs(b.t-b.hit)>.042)return null
 for(let i=0;i<=6;i++){
  const u=i/6,c=closest(atTick(a,a.t-dt,a.t,u),atTick(b,b.t-dt,b.t,u))
  if(c.d2<=.075**2)return report(c.pos,'edge')
 }
 return null
}

// Boot witness for the active tick. Geometry is sampled from the visible
// animation and rotated with the locked attack direction, just like the blade.
export function bootContact(a,b,dt=1/120){
 const frames=edgeTracks['@boot'],t0=a.t-dt
 for(let n=0;n<=5;n++){
  const u=n/5,t=t0+dt*u,[x,z]=travel(a,u),[bx,bz]=travel(b,u)
  const f=clamp(t<=a.hit?28.2*t/a.hit:28.2+34.2*(t-a.hit)/Math.max(.001,a.duration-a.hit),0,62.9999)
  const v=mix(frames[Math.floor(f)],frames[Math.ceil(f)],f%1)
  const local=i=>[x+a.ux*v[i]-a.uz*v[i+1],z+a.uz*v[i]+a.ux*v[i+1],v[i+2]]
  const boot=[local(0),local(3)]
  for(const [part,lo,hi,rad] of hurt){
   const c=closest(boot,[[bx,bz,lo],[bx,bz,hi]])
   if(c.d2<=(rad+.075)**2)return {...report(mix(c.p,c.q,.075/(rad+.075)),part),phase:u}
  }
 }
 return null
}
