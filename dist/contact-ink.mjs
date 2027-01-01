// Hand-authored sword smoke and metal contact. All simulation-space points are [x,z,height].
// Drawn on transparent gameplay canvases. No blend-mode backgrounds, no opaque sprites.
import {inkCloud} from './pressure.mjs'
const {min,max,sin,cos,PI,exp}=Math,TAU=2*PI
const sat=x=>max(0,min(1,x)),f=x=>x-Math.floor(x),noise=x=>f(sin(3.122+x*19.723)*45917.788)
const xyz=a=>a?.length===3&&a.every(Number.isFinite)
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const minus=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
export function contactBetween(two,other){
 if(!two||!other||![...two,...other].every(xyz))return null
 const [p,p1]=two,[q,q1]=other,d=minus(p1,p),e=minus(q1,q),r=minus(p,q)
 const A=dot(d,d),B=dot(d,e),C=dot(e,e),D=dot(d,r),E=dot(e,r),den=A*C-B*B
 if(A<1e-7||C<1e-7)return null
 let u=den>1e-7?sat((B*E-C*D)/den):0
 let v=sat((B*u+E)/C);u=sat((B*v-D)/A);v=sat((B*u+E)/C)
 const a=p.map((n,j)=>n+u*d[j]),b=q.map((n,j)=>n+v*e[j])
 if(Math.hypot(...minus(a,b))>.28)return null
 return {x:(a[0]+b[0])*.5,z:(a[1]+b[1])*.5,h:(a[2]+b[2])*.5}
}
function puff(c,x,y,r,ratio,color,opacity){
 if(!Number.isFinite(r)||r<.48||opacity<.001)return
 c.save();c.globalAlpha=sat(opacity);c.translate(x,y);c.scale(r,max(.48,r*ratio))
 const g=c.createRadialGradient(0,0,0,0,0,1)
 g.addColorStop(0,color+'b0');g.addColorStop(.42,color+'63');g.addColorStop(.78,color+'17');g.addColorStop(1,color+'00')
 c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
}
export function drawCharge(c,back,v,a,point,p,reduce=false,low=false){
 if(!point?.blade||!v.project)return
 const [g,t]=point.blade,q=sat((Number.isFinite(a.ki)?a.ki:0)/100),elapsed=max(0,a.t||0)
 const [bx,by,S,dep]=v.project(a.x,a.z,.035)
 if(dep<.54||!Number.isFinite(S)||S>1550||!g.every(Number.isFinite)||!t.every(Number.isFinite))return
 const reveal=sat(elapsed/.16),fine=.3+.7*q
 // Low dust spirals collapse to the grounded feet, with increasing tangential speed.
 const n=reduce?3:low?7:13
 back.save()
 for(let i=0;i<n;i++){
  const h=noise(i+23),age=f(elapsed*(.48+.33*h+.3*q)+h)
  const spin=h*TAU+age*(1.43+1.82*q)
  const r=(.25+.83*(1-age)**1.5)*(.77+.28*h)
  const [X,Y,scale,D]=v.project(a.x+cos(spin)*r,a.z+sin(spin)*r,.036+.13*sin(age*PI)**2)
  if(D<.52)continue
  puff(back,X,Y,min(56,scale*(.085+.11*age)),.38+.13*h,i%4?p[2]:'#d0b89c',reveal*sqrtSin(age)*(.24+.22*q))
 }
 back.restore()
 // Breath winds from the grip to the actual edge. Hot band narrows as the charge fills.
 const dx=t[0]-g[0],dy=t[1]-g[1],L=Math.hypot(dx,dy)
 if(L<.025*S||L>1.97*S)return
 c.save();c.translate(g[0],g[1]);c.rotate(Math.atan2(dy,dx))
 // Ink gathers *toward* the tsuba in stages. A dark underside carries the
 // signal on the pale lake; its narrow enamel lip survives dark floors.
 // Surfaces stop short of the wielder's wrists and never fill the face.
 if(a.weapon===7){
  const edge=sat((q-.05)/.16),ready=sat((q-.70)/.29)
  if(edge>0){
   const radius=Math.min(.35*S,Math.max(8,L*.36))*(.64+.36*q)
   const origin=Math.min(.34*L,.20*S),amount=reduce?.4:elapsed*2.6
   const curve=(side,growth,phase)=>{
    const lift=(.78+.18*sin(amount+phase))*growth,extent=(.93+.20*q)*growth
    c.beginPath();c.moveTo(origin+radius*extent,side*radius*(.09-.18*growth))
    c.bezierCurveTo(origin+radius*.48,side*radius*lift*1.2,origin-radius*.18,side*radius*lift*.98,origin-radius*.28,side*radius*.04)
    c.bezierCurveTo(origin-radius*.03,side*radius*lift*.61,origin+radius*.53,side*radius*lift*.80,origin+radius*extent,side*radius*(.09-.18*growth))
    c.closePath();c.globalAlpha=reveal*edge*(.74+.20*q);c.fillStyle='#354c57';c.fill()
    c.beginPath();c.moveTo(origin-radius*.23,side*radius*.18);c.quadraticCurveTo(origin+radius*.20,side*radius*lift*1.51,origin+radius*.91*extent,side*radius*.09)
    c.quadraticCurveTo(origin+radius*.31,side*radius*lift*1.28,origin-radius*.23,side*radius*.18)
    c.globalAlpha=reveal*edge*(.75+.19*q);c.fillStyle='#e9dec0';c.fill()
   }
   curve(-1,.69+.31*q,.25)
   if(ready>0)curve(1,.19+.68*ready,1.8)
   if(q>.99){const R=Math.max(1.2,S*.025);c.beginPath();c.moveTo(origin-R*1.6,0);c.lineTo(origin,-R*.7);c.lineTo(origin+R*2.25,0);c.lineTo(origin,R*.73);c.closePath();c.globalAlpha=reveal;c.fillStyle='#fff4d9';c.fill()}
  }
 }
 const drift=reduce?.44:elapsed*(1.3+1.2*q)
 for(let i=0;i<(reduce?1:low?2:3);i++){
  const n=low?9:16,phase=drift+i*2.32
  const grad=c.createLinearGradient(0,0,L,0);grad.addColorStop(0,p[2]+'03');grad.addColorStop(.33,p[i===1?1:2]+'95');grad.addColorStop(.88,p[3]+'bd');grad.addColorStop(1,p[3]+'00')
  c.beginPath();for(let j=0;j<=n;j++){const u=j/n,amp=(.095-.065*q)*S*sin(PI*u)
   const y=amp*sin(phase-u*6.6)+.016*S*sin(PI*u)
   c[j?'lineTo':'moveTo'](u*L,y)
  }
  c.strokeStyle=grad;c.globalAlpha=reveal*(i===1?.57:.83);c.lineCap='round';c.lineWidth=max(.65,S*(i===1?.019:.009));c.stroke()
 }
 const run=(reduce?.75:f(drift*.9)),pearl=L*(.26+.7*run)
 puff(c,pearl,0,min(36,S*(.043+.045*q)),.37,p[2],reveal*(.36+.62*sqrtSin(run)))
 puff(c,L*.96,0,min(47,S*(.055+.075*q)),.78,p[3],reveal*fine*(.58+(q>=.999?.28:0)))
 c.restore()
}
const sqrtSin=t=>Math.sqrt(max(0,sin(PI*t)))
const validKinds=new Set(['finish','guard','block','parry','clash','bind','kick','cross','shatter'])
// A guard catches on the face of the blade. A parry glances off the
// opposite edge, and broken guard fragments drop below the hand.
function steel(c,x,y,s,dir,kind,fade,tint){
 const parry=kind==='parry',broken=kind==='shatter'
 c.save();c.translate(x,y);c.rotate(dir);c.scale(s,s)
 function facet(x0,y0,x1,y1,w,col){
  const k=w/Math.hypot(x1-x0,y1-y0),dx=(y1-y0)*k,dy=(x0-x1)*k
  c.fillStyle=col;c.beginPath();c.moveTo(x0+dx,y0+dy);c.lineTo(x1,y1);c.lineTo(x0-dx,y0-dy);c.closePath();c.fill()
 }
 c.globalAlpha=fade
 const length=parry?.49:broken?.36:.255,lean=parry?.59:broken?-.48:.18
 for(const side of [-1,1]){
  const v=side*length
  facet(0,0,v*lean,v,.046,'#3a2923')
  facet(0,0,v*lean,v,.029,tint)
  facet(0,0,-v*.76,v*lean*.76,.019,'#fff9e6')
 }
 facet(0,0,-length*.88,-.035,.042,'#fffbed')
 c.restore()
}
export function contactInk(){
 let impacts=[],salt=0
 function add(e,actor,a,b){
  if(!validKinds.has(e?.kind)||!actor)return false
  // The stage owns the lethal mark and rush collisions. Travelling
  // projectiles have their own contact surface in rangeFX.
  if(e.kind==='finish'||e.origin==='rush')return true
  const kind=e.impact??e.kind
  let p=e.contact
  if(!p||![p.x,p.z,p.h].every(Number.isFinite)){
   if(kind==='kick')return false
   p=contactBetween(a?.bladeWorld,b?.bladeWorld)
  }
  if(!p)return false
  const sig=kind+'/'+p.x.toFixed(2)+'/'+p.z.toFixed(2)+'/'+p.h.toFixed(2)
  if(impacts.some(i=>i.age===0&&i.sig===sig))return true
  const seed=(++salt%103)*19+(e.id??actor.id)*73
  const theta=Math.atan2(e.uz??actor.uz??0,e.ux??actor.ux??actor.dir??1)
  const parry=kind==='parry',broken=kind==='shatter',cross=['bind','cross','clash'].includes(kind)
  // The fan belongs to the contact. A block scrapes forward, a parry
  // sends steel back and a bind releases sparse flecks on either side.
  const bind=kind==='bind'
  const n=kind==='kick'?0:bind?7:parry?15:cross?18:broken?13:8
  const sparks=[]
  for(let i=0;i<n;i++){
   const h=noise(seed+i),side=parry?PI:cross?(i%2?1:-1)*PI/2:0
   const az=theta+side+(noise(seed+32+i)-.5)*(kind==='block'||kind==='guard'?1.15:1.75)
   const speed=.83+(parry?3.9:2.5)*noise(seed+75+i)
   const up=(broken?-.94:parry?.49:-.3)+(broken?1.6:2.3)*noise(seed+138+i)
   sparks.push({vx:cos(az)*speed,vz:sin(az)*speed,vy:up,life:.124+.19*h,r:(broken?.013:.006)+.006*h})
  }
  const guardPoint=parry&&actor.weapon===7&&xyz(a?.bladeWorld?.[0])?a.bladeWorld[0].slice():null
  const tint=bind?'#cdbba1':parry?'#ccf4ff':broken?'#ff9c55':cross?'#fff1c4':'#ffd193'
  impacts.push({...p,sig,atk:theta,kind,parry,sparks,guardPoint,age:0,seed,tint})
  if(impacts.length>12)impacts.shift()
  return true
 }
 function draw(c,back,v,dt,reduce,low){
  if(!impacts.length||!v.project)return
  for(const i of impacts){
   const age=i.age,life=.46,[x,y,s,d]=v.project(i.x,i.z,i.h)
   i.age+=Math.min(.12,max(0,dt))
   if(d<.53||s<0||s>1550)continue
   const taper=exp(-age*24),tint=i.tint,budget=reduce?2:low?6:18
   // Long Ngâm counter: single muted reflection off the actual tsuba,
   // never repeated on guard hold or attached to the opponent's chest.
   if(i.guardPoint&&age<.089){
    const p=v.project(...i.guardPoint),q=1-age/.089
    if(p[3]>.55){const r=min(17,p[2]*.061)
     puff(c,p[0],p[1],r*1.31,.66,'#bbd8cc',q*.89)
     c.save();c.translate(p[0],p[1]);c.rotate(-.62);c.beginPath()
     c.moveTo(-r*.88,0);c.lineTo(-r*.07,-.8);c.lineTo(r*.87,-.6);c.lineTo(.45,.88);c.closePath()
     c.globalAlpha=q*.86;c.fillStyle='#f5f1d7';c.fill();c.restore()}
   }
   if(!reduce&&i.kind!=='kick')puff(c,x,y,min(48,s*(i.parry?.15:.105)),.56,tint,taper*.93)
   const tip=v.project(i.x+cos(i.atk)*.41,i.z+sin(i.atk)*.41,i.h),dir=Math.atan2(tip[1]-y,tip[0]-x)
   // One directional pinch at the collision, then a compact fan and dislodged wash. Never an annulus.
   const shove=i.kind==='kick',t=sat(age/(shove?.24:.17))
   for(let j=0;j<(i.kind==='kick'?1:reduce?0:low?1:2);j++){
    const f=noise(i.seed+j+.82),stamp=age*(.66+f*1.03),lat=sin(2.4*j)*stamp*.62
    const P=v.project(i.x+cos(i.atk)*stamp-sin(i.atk)*lat,i.z+sin(i.atk)*stamp+cos(i.atk)*lat,i.h+stamp*.31+lat*.21)
    if(P[3]>.50){const rr=min(48,s*(i.kind==='kick'?.043+.065*t:.05+.14*t)*(1+.3*f));inkCloud(c,P[0],P[1],rr*(shove?1.73:1.18),rr*.66,dir+lat,(shove?.75:.39)*sat(1-age/.35),shove?0:4,j+1)}
   }
   const pop=1-sat(age/(reduce?.063:i.parry?.124:.094))
   if(pop>0){
    if(shove){
     c.save();c.translate(x,y);c.rotate(dir);c.scale(s,s);c.fillStyle='#f6ecda';c.globalAlpha=pop*.94
     c.beginPath();c.moveTo(-.075,0);c.lineTo(-.036,-.051);c.lineTo(.14,-.032);c.lineTo(.007,.05);c.closePath();c.fill();c.restore()
    }else if(reduce||!['bind','clash','cross'].includes(i.kind))steel(c,x,y,min(s,220),dir,i.kind,pop,tint)
   }
   if(!shove&&!reduce&&i.kind!=='shatter'){
    // A narrow polished-face slash, not a circular flash. A parry casts
    // one backwards silver sliver; a lock holds two dull pinched surfaces.
    const parry=i.kind==='parry',bind=i.kind==='bind',clash=i.kind==='clash'||i.kind==='cross',ttl=bind?.114:parry?.103:clash?.082:.061
    const t=sat(age/ttl)
    if(t<1){
     const edge=(rot,len,rise,col,alpha)=>{
      c.save();c.translate(x,y);c.rotate(rot);const unit=Math.min(s,150);c.scale(unit,unit)
      c.globalAlpha=alpha*(1-t)**.76;c.fillStyle=col;c.beginPath();c.moveTo(-len*.11,0)
      c.quadraticCurveTo(len*.31,-rise,len,-rise*.86);c.quadraticCurveTo(len*.45,.013,len*.10,.017);c.closePath();c.fill();c.restore()
     }
     const q=.52+.48*Math.sin(Math.PI*.5*t)
     if(parry){edge(dir+Math.PI-.43,.51*q,.045,'#f6ffff',.97);edge(dir+.91,.18*q,.012,'#c1dbdd',.63)}
     else if(bind||clash){edge(dir-1.06,(bind?.32:.46)*q,.018,'#e6d4a8',.81);edge(dir+2.23,(bind?.21:.38)*q,.023,'#faf0d3',.76)}
     else edge(dir-.37,.23*q,.013,'#eed1a7',.78)
    }
   }
   const smear=.017+.015*sat(age/.11)
   c.save()
   for(let j=0;j<min(i.sparks.length,budget);j++){
    const spark=i.sparks[j],age0=max(0,age-smear),end=age+.019
    if(end>spark.life)continue
    const point=t=>v.project(i.x+spark.vx*t,i.z+spark.vz*t,
     max(.025,i.h+spark.vy*t-5.6*t*t))
    const A=point(age0),B=point(end)
    if(A[3]<.53||B[3]<.53)continue
    const dx=B[0]-A[0],dy=B[1]-A[1],r=max(.66,B[2]*spark.r)/max(1,Math.hypot(dx,dy))
    c.globalAlpha=sat(1-end/spark.life)**.8;c.fillStyle=j%3?tint:'#fff8de'
    c.beginPath();c.moveTo(A[0],A[1]);c.lineTo(B[0]+dy*r,B[1]-dx*r)
    c.lineTo(B[0]-dy*r,B[1]+dx*r);c.closePath();c.fill()
   }
   c.restore()
   // Foot-height pressure only. High steel impacts must not create a floor explosion.
   if(i.h<.7&&i.kind!=='kick'){
    const n=reduce?2:low?4:7
    for(let j=0;j<n;j++){
     const angle=i.atk+2.2*(noise(i.seed+j)-.48),drift=age*(.56+1.9*noise(i.seed+j+71))
     const P=v.project(i.x+cos(angle)*drift,i.z+sin(angle)*drift,.025+.19*age)
     if(P[3]>.5){const R=min(58,P[2]*(.12+.49*age));inkCloud(back,P[0],P[1],R*1.43,R*.62,angle*.36,.79*sat(1-age/life)**1.3,4,j+i.seed)}
    }
   }
  }
  impacts=impacts.filter(i=>i.age<.46)
 }
 return {add,draw,clear(){impacts=[];salt=0}}
}
