import {lockSeal,detonate} from './strike-bloom.mjs'
import {current,gather,contactLight} from './spirit-flow.mjs'
import {targetMarker,paintTarget} from './target-marker-v35.mjs'
import {pressureWave,mineral,inkCloud} from './pressure.mjs'
import {previewFlight} from './skill-flight.mjs'
import {drawDragons} from './long-stage.mjs'
import {paintStrokes} from "./blade-art.mjs"
import {castLane,castAdvance,widths} from './combat.mjs'
export function rangeFX(c,v,m,colors,points){
 function stroke(arr,col,width,fill=false){
  c.beginPath();let i=0
  for(const pt of arr){
   const [x,y,s,d]=v.project(...pt)
   if(d<.16)return
   if(i++)c.lineTo(x,y);else c.moveTo(x,y)
  }
  if(fill){c.fillStyle=col;c.fill()}else{c.lineWidth=width;c.strokeStyle=col;c.stroke()}
 }
 c.save();c.lineCap='round';c.lineJoin='round'
 for(const a of m.pair){
  const tint=colors[a.id],cast=a.state==='skill'&&!a.done,aim=a.state==='charge'?(a.aim??a.chargeAim):a.aim
  gather(c,v,a,points?.[a.id],m.clock)
  paintTarget(c,targetMarker(v,m,a,points?.[a.id]))
  if(!cast&&aim==null)continue
  const theta=cast?Math.atan2(a.uz,a.ux):aim,ux=Math.cos(theta),uz=Math.sin(theta)
  const coord=(t,r)=>[a.x+ux*t-uz*r,a.z+uz*t+ux*r,.045]
  const k=a.x*ux+a.z*uz,{first,last}=castLane(a),advance=castAdvance(a)
  const len=Math.min(last,Math.sqrt(Math.max(0,k*k+m.radius*m.radius-a.x*a.x-a.z*a.z))-k)
  const h=cast?(a.lane??widths[a.weapon]):widths[a.weapon],co=a.id&&!m.duo?'#ff4c26':tint
  // Long incoming lanes often end behind the camera. Clip in arena space
  // before projection, so neither a whole warning nor a visible edge is lost.
  lockSeal(c,v,m,a,ux,uz,advance,len,h)
  let from=.12,to=len
  if(len<=from)continue
  for(const side of [-h,h]){
   const near=v.project(...coord(.12,side))[3],far=v.project(...coord(len,side))[3]
   if(near<.32&&far<.32){to=0;break}
   if(near<.32||far<.32){
    const cut=.12+(len-.12)*(.32-near)/(far-near)
    if(near<.32)from=Math.max(from,cut)
    else to=Math.min(to,cut)
   }
  }
  if(to<=from)continue
  if(cast&&a.form==='f'&&a.weapon===4){
   // Three independent launches, not a giant connected hazard triangle.
   // Bound each rotated rail by the arena rim, and clip against the camera
   // near plane at each cross section. Beyond the split the paper floor
   // between two branches remains completely unpainted.
   for(const angle of [0,-.32,.32]){
    const cs=Math.cos(angle),sn=Math.sin(angle),vx=ux*cs-uz*sn,vz=uz*cs+ux*sn
    // All branches leave the same point at the end of the step.
    const ox=a.x+ux*advance,oz=a.z+uz*advance
    const k=ox*vx+oz*vz,extent=Math.min(last-advance,-k+Math.sqrt(Math.max(0,k*k+m.radius*m.radius-ox*ox-oz*oz)))
    const ray=(t,r)=>[ox+vx*t-vz*r,oz+vz*t+vx*r,.045]
    for(let n=0;n<9;n++){
     const s=.12+(extent-.12)*n/9,e=.12+(extent-.12)*(n+1)/9
     if(!(e>s))continue
     const w=h*(n===0?.78:1),L=ray(s,-w),R=ray(s,w),L1=ray(e,-h),R1=ray(e,h)
     if([L,R,L1,R1].some(P=>v.project(...P)[3]<.34))continue
     c.globalAlpha=1;stroke([L,R,R1,L1],co+'12',0,true)
     if(n===1||n===4||n===7){stroke([L,L1],co+'6c',1);stroke([R,R1],co+'6c',1)}
    }
   }
   continue
  }
  // Sample the same centreline and half-width as the fixed-step simulation.
  // Low, translucent paper-ink on the floor keeps windup readable, not a neon rectangle.
  const track=[],left=[],right=[],innerL=[],innerR=[]
  const N=v.low?9:19
  for(let j=0;j<=N;j++){
   const t=from+(to-from)*j/N,{offset,width,gap}=previewFlight(a.weapon,a.form,t-advance,a.chain,h)
   track.push(coord(t,offset));left.push(coord(t,offset-width));right.push(coord(t,offset+width))
   innerL.push(coord(t,offset-gap));innerR.push(coord(t,offset+gap))
  }
  c.globalAlpha=.32
  if(a.weapon===5&&(!a.form||a.form==='r')){stroke([...left,...innerL.slice().reverse()],co+'1f',1,true);stroke([...innerR,...right.slice().reverse()],co+'18',1,true)}
  else stroke([...left,...right.slice().reverse()],co+'1f',1,true)
  c.globalAlpha=1
  if(a.id)c.setLineDash?.([9,5])
  for(const side of [left,right]){
   // Short ink dashes at origin and far extent, not two coloured rails across the room.
   const a=Math.max(1,Math.round(N*.18)),b=Math.max(a+1,Math.round(N*.79))
   stroke(side.slice(0,a+1),a===1?'#adab9465':'#cabfa96d',1.05)
   stroke(side.slice(b),a===1?'#c3b9a754':'#cabfa958',1.1)
   if(!cast&&aim!=null)stroke(side.slice(a,b+1),co+'35',.80)
  }
  if(a.id)c.setLineDash?.([])
  if(a.weapon===5&&(!a.form||a.form==='r'))for(const edge of [innerL,innerR])stroke(edge.slice(1,-1),co+'38',1)
  if(first<last-.012&&first>from&&first<=to)stroke([coord(first,-h),coord(first,h)],co+'42',1)
  if(to===len)stroke([left.at(-1),right.at(-1)],'#c1b6a760',1.05)
  // A second, shorter draw on the weapon signals the delayed returning cut.
  if(a.chain&&points?.[a.id]){
   const [grip,tip]=points[a.id].blade,s=v.project(a.x,a.z,1)[2]
   const q=Math.min(1,a.t/a.hit),x=grip[0]+(tip[0]-grip[0])*(.18+.82*q),y=grip[1]+(tip[1]-grip[1])*(.18+.82*q)
   halo(c,[x,y,s,1],tint,.16+.1*q,.94)
   halo(c,[x,y,s,1],'#ffffff',.09+.07*q,.19)
  }
  // One moving notch shows the travel cadence; no row of flat chevrons.
  const t=from+(to-from)*(v.reduce?.56:((v.time??m.clock)*.72)%1)
  const pr=previewFlight(a.weapon,a.form,t-advance,a.chain,h)
  if(!cast&&t-.25>=from&&!pr.gap)stroke([coord(t-.23,pr.offset-h*.27),coord(t,pr.offset),coord(t-.23,pr.offset+h*.27)],'#fff5da80',1.35)
 }
 paintStrokes(c,v,m)
 if(!v.dragonPainted)drawDragons(c,v,m,colors)
 for(const w of m.waves){
  if(w.form!=='g')flight(c,v,w,m.clock,m.pair[w.id])
  current(c,v,w,m.clock)
 }
 for(const e of m.shows)if(e.style!=='cast'&&e.style!=='heel'){detonate(c,v,e,m.clock-e.born);contactLight(c,v,e,m.clock-e.born);burst(c,v,e,m.clock-e.born)}
 c.restore()
}
function halo(c,[x,y,s,d],color,r,a){
 if(d<.45||s<0||s>1800)return
 c.save();c.translate(x,y);c.scale(r*s,r*s*a)
 const g=c.createRadialGradient(0,0,0,0,0,1)
 g.addColorStop(0,color+'eb');g.addColorStop(.28,color+'89');g.addColorStop(1,color+'00')
 c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
}
const {sin,cos,PI,abs,pow,max,min}=Math
// A vertical arc can project to a line when its height cancels its depth.
// Face the carved front to the lens, with its nose pointing along the
// projected travel vector. Dimensions stay in units of the wave half-width.
function crest(c,center,pos,mid,width,i,second,opacity,phase,detail,gap=0){
 // Probe close to the centre so the near plane cannot cut off the whole
 // stroke. Remove perspective shrinkage when computing the local tangent.
 const [x,y,s,depth]=center,[u,v,,z]=pos(0,mid,-width*.1)
 const factor=10*z/depth,dx=(x-u)*factor,dy=(y-v)*factor
 const r=s*width,d=Math.hypot(dx,dy)
 c.save()
 c.translate(x-dx*.62,y-dy*.62)
 c.rotate(d>.001?Math.atan2(-dx,dy):0)
 // Foreshorten the trailing fins over the shoulder without letting the
 // negative space collapse at a grazing angle.
 c.scale(r,r*(.825+.175*min(1,d/r)))
 c.globalAlpha=opacity
 const [dark,hue,,hot]=mineral[i]
 function finish(color){
  c.closePath();c.fillStyle=color;c.fill()
 }
  // Split the drawn crescent into two horns only while the simulated safe slot opens.
  // Preserve volumetric fore/aft curvature: a pair of flat bars disappears from overhead.
  if(gap>.035){
   const safe=Math.min(.90,gap/width);c.beginPath()
   // Taper the two exposed ends instead of cutting a rectangle through
   // the moon. The inner edge never enters the safe interval.
   for(const sign of [-1,1]){
    c.moveTo(sign*1.55,-2);c.lineTo(sign*(safe+.34),-2)
    c.quadraticCurveTo(sign*(safe+.17),.03,sign*safe,.58)
    c.lineTo(sign*safe,2);c.lineTo(sign*1.55,2);c.closePath()
   }
   c.clip()
  }
  // The two horns meet only at the outer rim. Leave a full cut-out, even
  // on the smallest preset, so the background shows through the moon.
  function crescent(y0,y1,color){
   c.beginPath();c.moveTo(-.87,-.74)
   c.bezierCurveTo(-1.24,.01,-.75,y0,0,y0)
   c.bezierCurveTo(.75,y0,1.24,.01,.87,-.74)
   c.bezierCurveTo(.77,y1,.42,y1+.23,0,y1+.23)
   c.bezierCurveTo(-.42,y1+.23,-.77,y1,-.87,-.74)
   finish(color)
  }
  const tempered=c.createLinearGradient(-.83,-.46,.83,.74)
  tempered.addColorStop(0,'#f1dcff');tempered.addColorStop(.21,hue);tempered.addColorStop(.42,'#bb78ff');tempered.addColorStop(.69,dark);tempered.addColorStop(.82,'#e1b7ff');tempered.addColorStop(1,'#7546bc')
  crescent(.79,-.22,tempered)
  const glaze=c.createLinearGradient(-.62,-.3,.62,.59)
  glaze.addColorStop(0,'#552b9a');glaze.addColorStop(.32,'#cf9cff');glaze.addColorStop(.67,'#9a47e1');glaze.addColorStop(.90,'#ffe2ff');glaze.addColorStop(1,hot)
  crescent(.6,.006,glaze)
  if(gap>.035){
   // As the real safe slot opens, the two separated horns peel backwards
   // on opposite inclinations. Each keeps its own pale nose and dim ink
   // tail; the clip above guarantees no light is painted in the opening.
   const split=Math.min(1,(gap-.035)/.26)
   for(const hand of [-1,1]){
    c.save();c.scale(hand,1);c.globalAlpha=opacity*split*.93
    const edge=Math.min(.90,gap/width),nose=.78-.66*edge*edge
    const edgeGlow=c.createRadialGradient(edge+.055,nose-.08,0,edge+.055,nose-.08,.47)
    edgeGlow.addColorStop(0,'#fffaff');edgeGlow.addColorStop(.18,'#f5cfff');edgeGlow.addColorStop(.52,'#a639ff91');edgeGlow.addColorStop(1,'#4312ba00')
    c.fillStyle=edgeGlow;c.fillRect(edge,nose-.55,.55,1)
    c.beginPath();c.moveTo(edge+.18,-.23);c.quadraticCurveTo(edge+.032,.47,edge,nose)
    c.quadraticCurveTo(edge+.15,.52,edge+.18,-.23);finish('#fff0ff')
    const glaze=c.createLinearGradient(.52,-1.09,.96,.61)
    glaze.addColorStop(0,'#5120ae28');glaze.addColorStop(.40,'#863edc');glaze.addColorStop(.80,'#d1aaff');glaze.addColorStop(1,'#f5e1cd')
    const a=hand<0?.08:-.04
    c.beginPath();c.moveTo(.44,-.96+a);c.bezierCurveTo(1.04,-.72+a,1.17,.15, .76,.56)
    c.quadraticCurveTo(.93,.14,.83,-.19);c.quadraticCurveTo(.77,-.63,.44,-.96+a)
    finish(glaze)
    c.beginPath();c.moveTo(.97,-.16);c.quadraticCurveTo(1.02,.23,.76,.56);c.quadraticCurveTo(.95,.18,.97,-.16);finish('#f2d8cb')
    c.restore()
   }
  }
  // Both silk tails taper away from the actual opening. Everything in
  // this local frame stays behind the same two-part clip as the steel.
  c.save();c.globalCompositeOperation='lighter'
  const rim=c.createLinearGradient(0,-1.68,0,.91)
  rim.addColorStop(0,'#5809da00');rim.addColorStop(.57,'#9d25ff98');rim.addColorStop(.94,'#ebceff');rim.addColorStop(1,'#fcf6ff')
  for(const hand of [-1,1]){
   c.save();c.scale(hand,1)
   for(let j=0;j<(detail?3:1);j++){
    const edge=.89-j*.115,tip=.67+.20*sin(phase+j+hand),end=-1.56-.22*cos(phase+j)
    c.globalAlpha=.67-.15*j;c.beginPath()
    c.moveTo(.13,.76);c.bezierCurveTo(.96,.76,edge+.38,-.33,tip,end)
    c.bezierCurveTo(edge+.27,-.29,.86,.55,.13,.76)
    finish(rim)
   }
   c.restore()
  }
  c.restore()
  if(detail)for(let j=0;j<3;j++){c.save();c.globalAlpha=.41-j*.10;c.scale(j%2?-1:1,1);c.beginPath();c.moveTo(-.4,.47+.04*j);c.quadraticCurveTo(.58,.65-j*.018,.89,-.37+.11*j);c.quadraticCurveTo(.52,.72-j*.04,-.4,.47+.04*j);finish(j%2?dark:hot);c.restore()}
  if(detail)for(const sign of [-1,1]){
   c.save();c.scale(sign,1)
   c.beginPath();c.moveTo(.19,.87);c.quadraticCurveTo(.9,.72,.99,.04)
   c.quadraticCurveTo(.98,.72,.19,.87);finish('#dfcdd3');c.restore()
  }
 c.restore()
}

function flight(c,v,w,time,owner){
 const i=w.weapon,F=w.form==='f'
 if(i===7&&!F)return // long-stage is the single owner of the actual articulated dragon
 pressureWave(c,v,w,time)
 if(i===5&&!F){
  const pos=(u,h,d)=>v.project(w.x+w.ux*d-w.uz*u,w.z+w.uz*d+w.ux*u,h)
  const center=pos(0,.91,0)
  if(center[3]>.59&&center[2]<1500)crest(c,center,pos,.91,w.width,i,!!w.chain,1,v.reduce?0:time*5.2,!v.low&&!v.reduce,w.gap)
 }
 if((w.id||w.returned)&&i!==5){
  c.save();c.strokeStyle=w.returned?'#bcdfd2':'#e7aa78';c.globalAlpha=.72;c.lineWidth=1.5
  for(const k of [-1,1]){const p=v.project(w.x-w.uz*w.width*.94*k,w.z+w.ux*w.width*.94*k,.83),q=v.project(w.x-w.uz*w.width*k,w.z+w.ux*w.width*k,.91);if(p[3]<.5||q[3]<.5)continue;c.beginPath();c.moveTo(p[0],p[1]);c.lineTo(q[0],q[1]);c.stroke()}c.restore()
 }
}
// Outcomes use a bounded set of directional material fragments. No screen flash or static icon.
function burst(c,v,e,age){
 const kind=e.style,life=({block:.41,clash:.42,deflect:.40,hit:.30,shatter:.46,break:.35,pierce:.43})[kind]
 // An evade is empty air. The player's slip/afterimage already tells that story.
 if(!life||age<0||age>=life)return
 const src=e.contact||e,h=src.h??.97,ux=e.ux??1,uz=e.uz??0,base=v.project(src.x,src.z,h)
 if(base[3]<.54||base[2]<0||base[2]>1500)return
 const ray=v.project(src.x+ux*.4,src.z+uz*.4,h)
 const attack=Math.atan2(ray[1]-base[1],ray[0]-base[0]),q=age/life,A=1-q
 const clamp=x=>max(0,min(1,x))
 const steel=kind==='block'||kind==='break',reverse=kind==='deflect',through=kind==='pierce'||kind==='hit'
 const chips=kind==='shatter'?17:kind==='clash'?22:through?12:11,n=v.reduce?5:v.low?8:chips
 const row=steel?4:reverse?2:e.weapon??0,C=mineral[row]
 const alpha=min(1,A*2),radius=min(v.h*.34,max(18,base[2]))*(kind==='clash'?1.22:through?1.20:1)
 const seed=(e.id??0)*1.77+(e.weapon??0)*.61+(e.chain||0)*.9
 c.save();c.translate(base[0],base[1]);c.rotate(attack);c.scale(radius,radius)
 // Small high-speed compression: jagged steel light at the instant of contact, gone by frame 4.
 const snap=max(0,1-age/(v.reduce?.045:kind==='clash'?.115:.085))
 if(kind==='clash'){
  // A pinched, shearing core. The pressure tears at unequal angles; never draw a symmetrical
  // ring/bracket/cloud at the two hands of a remote clash.
  const expand=1-(1-q)**2.1,fade=clamp(1-age/.235),shine=clamp(1-age/.14)
  c.save();c.rotate(-.93+seed*.036)
  for(let j=0;j<(v.reduce?3:7);j++){
   const r=sin(j*7.13+seed),sign=j%3===1?-1:1,ox=sign*expand*(.31+.14*r),oy=(j-3)*(.019+.055*expand)
   const L=(.13+.33*expand)*(.81+.24*r),ww=(.045+.053*(1-q))*(1+.16*r)
   c.beginPath();c.moveTo(ox-L,oy+ww*.2);c.quadraticCurveTo(ox-.08,oy-ww*1.09,ox+L,oy-ww*.51);c.lineTo(ox+L*.57,oy+ww*.13);c.lineTo(ox-.09,oy+ww*.65);c.closePath()
   c.fillStyle=j%3===1?C[1]:j%3===2?'#767f79':C[2];c.globalAlpha=alpha*(.58+.18*r);c.fill()
   if(j===3||j===5){c.beginPath();c.moveTo(ox-L*.8,oy);c.lineTo(ox+.14*L,oy-ww*.49);c.lineTo(ox+L*.87,oy-ww*.38);c.closePath();c.fillStyle='#fff3d1';c.globalAlpha=fade*.91;c.fill()}
  }
  if(shine){const g=c.createRadialGradient(0,0,0,0,0,.27);g.addColorStop(0,'#fff6d8f8');g.addColorStop(.18,'#f7dc90dc');g.addColorStop(.45,'#e0bb89a8');g.addColorStop(1,'#c7c7ad00');c.scale(1.6,.62);c.fillStyle=g;c.globalAlpha=shine;c.fillRect(-.27,-.27,.54,.54)}
  c.restore()
 }
 if(kind==='shatter'&&e.weapon===6){
  const t=clamp(age/.28),cadence=1-(1-t)**2,weight=1-t
  for(const side of [-1,1]){
   const x=.11+cadence*.63,y=side*(.025+cadence*.27),w=.047*weight
   c.beginPath();c.moveTo(.02+.22*cadence,side*.025);c.quadraticCurveTo(x*.68,y*.61-w,x,y)
   c.lineTo(x-.12*weight,y+w);c.quadraticCurveTo(x*.54,y*.72+w,.02+.22*cadence,side*.025)
   c.fillStyle=side<0?'#deaa6e':'#70575a';c.globalAlpha=.81*weight;c.fill()
  }
 }
 if(snap){
  c.beginPath();const m=through?10:14
  for(let j=0;j<m;j++){
   const theta=j/m*PI*2+.21,sz=j%2?.034:.10+.085*(.5+.5*sin(j*4.7+seed))
   const rx=sz*(through?2.01:reverse?1.51:1.03)*(.71+.29*snap)
   c[j?'lineTo':'moveTo'](cos(theta)*rx,sin(theta)*sz)
  }
  c.closePath();c.globalAlpha=snap;c.fillStyle='#fff1ce';c.fill()
 }
 // Eject fragments normal to the *actual incoming vector*. Their leading corners are bright;
 // the back is a contacting dark face. Opposed waves break into shreds instead of ring decals.
 const batches=new Map(),addShard=(color,alpha,points)=>{
  const tag=color+'/'+alpha,b=batches.get(tag);if(b)b.push(points);else batches.set(tag,[points])
 }
 for(let j=0;j<n;j++){
  const hsh=.5+.5*sin((j+1+seed)*28.31),f=.5+.5*sin((j+7+seed)*7.93)
  let theta=through?(j%5===1?PI:0)+(f-.5)*.73:kind==='clash'?(j%3===0?-1.1:j%3===1?2.3:.08)+(f-.5)*1.09:reverse?PI+(f-.5)*1.2:kind==='shatter'?j*.89+seed:(f-.5)*2.25-.31
  const sx=cos(theta),sy=sin(theta),vel=(.83+1.83*hsh)*(through?1.55:1),drop=q*q*(steel?.51:.31)
  const progress=1-(1-q)**1.76,tip=.015+progress*vel*.68,thick=(.010+.025*f)*(1-.52*q)*(through?.89:1)
  const tail=max(0,tip-((through?.44:.25)+.22*hsh)*A-.008),ridge=tip-(tip-tail)*.30
  const xx=sx*tip,yy=sy*tip+drop,backX=sx*tail,backY=sy*tail+drop*.87
  addShard(j%5===2?C[0]:C[1],.83,[backX,backY,sx*ridge-sy*thick,sy*ridge+drop+sx*thick,xx,yy,sx*ridge+sy*thick*.77,sy*ridge+drop-sx*thick*.77])
  addShard(steel&&j%3?'#ffd59b':C[j%4===0?2:3],1,[backX,backY,xx,yy,sx*ridge-sy*thick*.64,sy*ridge+drop+sx*thick*.64])
 }
 for(const [tag,set] of [...batches.entries()].sort((a,b)=>parseFloat(a[0].split('/')[1])-parseFloat(b[0].split('/')[1]))){
  const [col,power]=tag.split('/');c.fillStyle=col;c.globalAlpha=alpha*Number(power);c.beginPath()
  for(const points of set){c.moveTo(points[0],points[1]);for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);c.closePath()}c.fill()
 }
 c.restore()
 // Dense material rolls aside from the pinch after the glint, lighter material lingers.
 for(let j=0;j<(v.reduce?1:v.low?3:kind==='clash'?7:4);j++){
  if(kind==='clash'){
   const hn=sin(3.4+j*19.9+seed),dr=.045+(1-(1-q)**2)*(.19+.49*(.5+.5*hn)),theta=j*2.39+seed+.43
   const dir=cos(theta)*dr,right=sin(theta)*dr,pt=v.project(src.x+ux*dir-uz*right,src.z+uz*dir+ux*right,h+.05+sin(theta+1)*dr*.56)
   if(pt[3]>.54){const r=min(56,pt[2]*(.114+.25*q)*(.96+.32*hn));inkCloud(c,pt[0],pt[1],r*1.73,r*.71,attack+theta*.39,.88*A*min(1,.5+q*3),j%2?7:0,j+3)}
   continue
  }
  const spin=sin(j*16.1+seed),turn=reverse?-1:1,adv=turn*(.05+(.3+.24*spin)*q),lat=(j%2?1:-1)*q*(kind==='clash'?.57:.33)
  const p=v.project(src.x+ux*adv-uz*lat,src.z+uz*adv+ux*lat,h+.18*q+.16*spin*q)
  if(p[3]<.53)continue
  const r=min(62,p[2]*(.11+.32*q));inkCloud(c,p[0],p[1],r*(through?1.55:1.1),r*(steel?.53:.76),attack+spin*.56,.57*A*min(1,.32+q*4),row,j+2)
 }
}
