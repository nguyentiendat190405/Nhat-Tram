// Per-blade light, streamers and airborne debris. Sampled in world metres;
// the only front is the simulation's moving edge. The slash is opaque at
// its cutting side, dyed and translucent on the trailing face.
import {lcg} from './eteru/src/core/rng.js'
import {palette,ids} from './blade-art.mjs'
import {wakeOf,wakeAt} from './flight-record.mjs'
const {sin,cos,PI,min,max,hypot}=Math
const unit=x=>min(1,max(0,x))
const configs=[
 // spin, rise, drift, spread, density
 [2,.075,.045,.12,8], [4,.18,.21,.38,13], [2,.23,-.24,.28,12], [7,.29,.05,.43,16],
 [4,.32,.39,.31,19], [4,.22,.17,.43,17], [8,.26,.61,.42,24], [5,.27,.27,.53,25]
]
const sparks=ids.map(id=>{
 const rand=lcg(id*19)
 return Array.from({length:26},()=>[rand(),rand(),rand(),rand()])
})
const valid=p=>p&&p[3]>.5&&p[2]>0&&p[2]<1550&&Number.isFinite(p[0]+p[1])
function glow(c,p,r,color,opacity,aspect=1,angle=0){
 if(!valid(p)||r<.6||opacity<=.005)return
 c.save();c.translate(p[0],p[1]);c.rotate(angle);c.scale(r,r*aspect)
 const g=c.createRadialGradient(0,0,0,0,0,1)
 g.addColorStop(0,color);g.addColorStop(.22,color+'b2');g.addColorStop(.52,color+'44');g.addColorStop(1,color+'00')
 c.fillStyle=g;c.globalAlpha=unit(opacity);c.fillRect(-1,-1,2,2);c.restore()
}
// Use the normal in projection so even an end-on shot has a bright core.
// No canvas shadowBlur or per-particle filters on the critical path.
function silk(c,n,at,thickness,palette,alpha){
 const pts=[]
 for(let i=0;i<=n;i++){
  const p=at(i/n)
  if(!valid(p))break
  pts.push(p)
 }
 const end=pts.length-1
 if(end<2)return
 for(let i=0;i<=end;i++){
  const p=pts[i],b=pts[min(end,i+1)],a=pts[max(0,i-1)]
  const dx=b[0]-a[0],dy=b[1]-a[1],t=i/n
  const r=(.09+.92*sin(PI*(t**.69))**.84)*(1-t)*thickness*min(280,p[2])/max(.01,hypot(dx,dy))
  p[4]=-dy*r;p[5]=dx*r
 }
 for(let j=0;j<4;j++){
  const r=[1.4,1,.45,.135][j]
  c.globalCompositeOperation=j===2?'lighter':'source-over'
  c.fillStyle=palette[[0,1,1,2][j]]
  c.globalAlpha=unit(alpha*[.39,.72,.6,.98][j])
  c.beginPath()
  for(let i=0;i<=end;i++){let p=pts[i];c.lineTo(p[0]+r*p[4],p[1]+r*p[5])}
  for(let i=end;i>=0;i--){let p=pts[i];c.lineTo(p[0]-r*p[4],p[1]-r*p[5])}
  c.closePath();c.fill()
 }
}
function debris(c,p,angle,s,color,alpha,shape){
 if(!valid(p)||s<.25)return
 c.save();c.translate(p[0],p[1]);c.rotate(angle);c.scale(s,s)
 c.globalCompositeOperation='lighter';c.globalAlpha=unit(alpha);c.fillStyle=color;c.beginPath();c.moveTo(-1.6,0)
 if(shape===1||shape===3||shape===4){
  c.quadraticCurveTo(.45,-.96,1.05,.04);c.quadraticCurveTo(.12,.57,-1.6,0)
 }else{c.lineTo(.35,-.17);c.lineTo(1,0);c.lineTo(.24,.19)}
 c.fill();c.restore()
}
export function current(c,v,w,time){
 const i=w.weapon,hist=wakeOf(w),F=w.form==='f',G=w.form==='g',split=i===5&&!F&&!G
 const dragon=!F&&(i===7||i===6&&G),fan=F&&i===4
 if(split)return // The moon paints its own clipped trails, including the two clear inner edges.
 const age=max(0,time-w.born),hand=w.chain?-1:1
 if(!Number.isFinite(age))return
 const [spin,rise,lift,width,density]=configs[i],dye=palette[i]
 const base=dragon||G?.99+.12*w.width+.10*sin((G?6.2:4.75)*time+i+(w.chain||0)*1.7):.91
 const p=v.project(w.x,w.z,base)
 if(!valid(p))return
 const q=v.project(w.x-.3*w.ux,w.z-.3*w.uz,base)
 const ang=Math.atan2(p[1]-q[1],p[0]-q[0])
 const s=min(v.h*.25,p[2]),size=fan?.56:dragon?1.34:F?.83:1.10
 const phase=(v.reduce?0:time*6)+i*1.51+hand*.17
 c.save()
 const a=unit((p[3]-.5)/.65)
 if(hist?.n>1&&!v.reduce){
  const reach=unit(hist.n/15),L=min(w.width,1.4)*size
  const at=(t,l,y)=>wakeAt(hist,t,l,base+y,v)
  const strands=dragon?2:fan?1:v.low?1:G?3:2
  for(let j=0;j<strands;j++){
   const turn=(j===0?1:-1)*hand,theta=phase+j*2.39
   silk(c,v.low?12:23,t=>{
    const r=sin(t*PI*.92)*reach,f=theta-t*spin,roll=turn*r*L
    let l=roll*(width*cos(f)+.13),y=r*(turn*rise*sin(f)+lift*t)
    if(i===0)y*=.54
    if(i===1)l+=r*.28*turn
    if(i===2)y+=r*.29*turn
    if(i===3){y=.42*r*sin(f);l=r*.47*cos(f)}
    if(i===4){l=r*.32*turn*size;y=turn*.49*r*t*size+.12*r*sin(f)}
    if(i===5){l=.46*r*cos(f);y=.4*r*sin(f)}
    if(i===6){l*=.72;y=dragon?.31*r*sin(f)-.16*r:-r*(.42+.26*sin(f))}
    if(i===7){l=.43*r*cos(f);y=.36*r*sin(f)+.11*r}
    return at(t,l,y)
   },(j?.048:.093)*size*reach*(dragon?.49:1),dye,a*(dragon?.47:.90))
  }
  const total=fan?7:v.low?Math.ceil(density*.55):density
  for(let j=0;j<total;j++){
   const [k,b,d,g]=sparks[i][j],t=(k+age*(1.61+.7*b))%1,r=reach*Math.sqrt(t)
   const o=(b-.5)*1.68*r*min(.86,w.width)*size
   const y=r*((d-.5)*.87*size+lift*t+(i===6?.22*sin(5*t):.09*cos(6*t+g)))
   const pt=at(t,o,y),sizeK=.009+.035*g
   debris(c,pt,ang+(d-.5)*.79+(i===1||i===3?t*3:0),min(7,s*sizeK)*size*(1-.49*t),g<.61?dye[1]:dye[2],a*sin(PI*t)**.59,i)
  }
 }
 c.globalCompositeOperation='lighter'
 const core=v.reduce?.22:.57
 glow(c,p,size*s*.60,dye[1],a*core,dragon?.66:.48,ang)
 glow(c,p,size*s*.25,dye[2],a*(dragon?.24:core),.19,ang)
 c.restore()
}
export function gather(c,v,a,points,time){
 if(!points?.blade||a.done||a.state!=='skill'||a.hit<=0)return
 const [start,end]=points.blade,u=unit(a.t/a.hit)
 const p=v.project(a.x,a.z,1)
 if(!valid(p)||!Number.isFinite(start[0]+start[1]+end[0]+end[1]))return
 const s=min(v.h*.21,p[2]),dx=end[0]-start[0],dy=end[1]-start[1],dye=palette[a.weapon]
 const tip=[start[0]+dx*(.43+.57*u),start[1]+dy*(.43+.57*u),s,p[3]]
 const rot=Math.atan2(dy,dx)
 c.save();c.globalCompositeOperation='lighter'
 const hot=(v.reduce?.44:1)*u**1.5
 glow(c,tip,s*(.12+.37*u),dye[1],hot*.74,.60,rot)
 glow(c,tip,s*(.15+.16*u),dye[2],hot*.96,.12,rot)
 if(!v.reduce){
  const n=v.low?4:a.form==='f'?6:10
  for(let j=0;j<n;j++){
   const [k,b,d]=sparks[a.weapon][j],t=(k+time*2.23)%1
   const angle=b*2*PI+.92*t,rad=s*(.32+d*.36)*(1-t)**1.52
   const seed=[tip[0]+cos(angle)*rad,tip[1]+sin(angle)*rad*.88,s,p[3]]
   debris(c,seed,angle,s*(.017+.028*d),j%3?dye[1]:dye[2],sin(t*PI)*u,a.weapon)
  }
 }
 c.restore()
}
// Lit floor reflection and directional snap limited to an actual contact.
export function contactLight(c,v,e,age){
 if(!['clash','hit','deflect','pierce','block','shatter','break'].includes(e.style)||age<0||age>.23||v.reduce)return
 const src=e.contact||e,p=v.project(src.x,src.z,src.h??.99)
 if(!valid(p))return
 const q=v.project(src.x+(e.ux??1)*.36,src.z+(e.uz??0)*.36,src.h??.99)
 const tilt=Math.atan2(q[1]-p[1],q[0]-p[0]),s=min(v.h*.23,p[2]),f=1-age/.23
 const dye=palette[e.weapon]||palette[0],color=e.style==='block'?'#ffb755':e.style==='deflect'?'#98efff':dye[1]
 c.save();c.globalCompositeOperation='lighter'
 glow(c,p,s*(.48+.45*(1-f)),color,f*f*.82,.61,tilt)
 glow(c,p,s*1.11,dye[2],f**4*.95,.049,tilt-.59)
 const floor=v.project(src.x,src.z,.035)
 glow(c,floor,s*.91,color,.39*f*f,.18,0)
 c.restore()
}
