import {bodyTouch,feel,details,finishReceipt,guardLoad} from './contact-response.mjs'
import {evades} from './blade-contact.mjs'
import {gain,KI} from './charge-law.mjs'
// All attack paths use the same XZ plane as locomotion. Contact is solved
// before cinematic time scaling. The camera never chooses who wins.
export const RADIUS=9
export const gap=(p,b)=>Math.hypot(b.x-p.x,b.z-p.z)
export const unit=(x,z)=>{const n=Math.hypot(x,z)||1;return [x/n,z/n]}
export const axis=(a,b)=>unit(b.x-a.x,b.z-a.z)
export const range=[2.4,3.35,4.9,4.3,6,5.4,5.65,7.6]
// A swing may contest a hit only inside its actual forward lane.
export function aligned(a,b){
 const x=b.x-a.x,z=b.z-a.z
 return x*a.ux+z*a.uz>0&&Math.abs(x*a.uz-z*a.ux)<=(a.lane??.68)
}
const free=a=>a.state==='idle'||a.state==='guard'
export function clampFloor(a){
 const k=Math.max(1,Math.hypot(a.x,a.z)/(a.radius||RADIUS))
 a.x/=k;a.z/=k
}
// An occupied landing slides around the defender's shoulder rather than snapping
// two metres from the far side to the near side at the vault threshold.
const spacing=1.02
export function planRoll(a,b){
 a.vault=false;a.vaultMix=0
 const end={x:a.x+a.dx,z:a.z+a.dz,radius:a.radius}
 clampFloor(end)
 const [ux,uz]=unit(a.dx,a.dz),[ax,az]=axis(a,b),nx=-az,nz=ax,R=a.radius||RADIUS
 const L=gap(a,b),ox=end.x-b.x,oz=end.z-b.z
 const f=ox*ax+oz*az,h=ox*nx+oz*nz,rad=Math.hypot(f,h),hand=a.rollHand===-1?-1:1
 const hh=h*hand,entry=Math.max(0,Math.min(1,(f+spacing)/(.85*spacing)))
 const shoulder=1.55*entry*entry*(3-2*entry)
 if((a.dx*ax+a.dz*az)<=0||b.state==='rush')return
 // Coordinates are centred on the defender, with the takeoff side at angle
 // zero. Use one continuous signed angle, including the centre of the disk.
 // When lateral intent changes shoulder, the landing turns through the near
 // side instead of snapping across the occupied centre. A small wake behind
 // the body is necessary: a full disk cannot retract to its edge continuously.
 const affected=rad<spacing||(hh<0&&hh>-shoulder&&f>-spacing)
 if(affected){
  const r=Math.max(spacing,rad),k=Math.max(0,1-rad/spacing)
  const softened=Math.hypot(h,spacing*.81*k*(2-k))
  const alpha=Math.atan2(softened,-f)
  let side=1
  if(hh<0){
   const t=Math.min(1,-hh/Math.max(.0001,shoulder));side=1-2*t*t*(3-2*t)
  }
  // Near the far tip the small extra shoulder rounding avoids an infinite
  // tangent slope. All larger deflections stay inside the original roll budget.
  const budget=Math.hypot(a.dx,a.dz)+.06
  const maxAngle=Math.acos(Math.max(-1,Math.min(1,(L*L+r*r-budget*budget)/(2*Math.max(.0001,L)*r))))
  let phi=Math.max(-maxAngle,Math.min(maxAngle,alpha*side*hand))
  const point=t=>({x:b.x+r*(-ax*Math.cos(t)+nx*Math.sin(t)),z:b.z+r*(-az*Math.cos(t)+nz*Math.sin(t))})
  let pos=point(phi)
  if(Math.hypot(pos.x,pos.z)>R){
   // Advance from the takeoff side up to the ring, instead of selecting one
   // of two distant ring intersections using a floating-point sign.
   let hi=1,lo=0
   for(let n=0;n<25;n++){const t=(lo+hi)*.5,v=point(phi*t);if(Math.hypot(v.x,v.z)>R)hi=t;else lo=t}
   pos=point(phi*lo)
  }
  end.x=pos.x;end.z=pos.z
 }
 // When takeoff is against the ring, clipping the displacement just at the
 // last frame creates phantom motion and pushes a stationary target. Reserve it now.
 a.dx=end.x-a.x;a.dz=end.z-a.z
 const hx=(end.x-b.x)*ux+(end.z-b.z)*uz
 a.vaultMix=Math.max(0,Math.min(1,(hx/spacing+1)/2))
 a.vault=hx>0
}
// Restore body separation during descent, before a queued cut can start.
// A moving target may enter the planned landing after takeoff.
function solidity(p){
 if(p.state!=='flip')return 1
 if(p.vault||p.vaultMix>0){
  const t=p.t/p.duration
  return Math.max(0,1-(1-t*t*(3-2*t))*Math.hypot(p.dx,p.dz)/spacing)
 }
 const u=Math.min(1,Math.max(0,(p.t/p.duration-.42)/.42))
 return u*u*(3-2*u)
}
export function bounds(m){
 const [a,b]=m.pair
 clampFloor(a);clampFloor(b)
 const d=gap(a,b)
 if(d<spacing&&!m.pass&&a.state!=='rush'&&b.state!=='rush'){
  const limit=spacing*Math.min(solidity(a),solidity(b))
  if(d<limit){
   const [x,z]=d>.0001?axis(a,b):[a.dir,0]
   const share=(a.state==='flip')===(b.state==='flip')?.5:a.state==='flip'?1:0
   const k=limit-d
   a.x-=x*k*share;a.z-=z*k*share;b.x+=x*k*(1-share);b.z+=z*k*(1-share)
   clampFloor(a);clampFloor(b)
  }
 }
 for(const p of m.pair){
  const op=m.pair[1-p.id]
  if(Math.abs(p.x-op.x)>.04&&p.state!=='rush'&&!m.pass)p.dir=op.x>p.x?1:-1
 }
}
export function startRush(m,a,armed=false){
 const b=m.pair[1-a.id],d=gap(a,b)
 if(!free(a)||a.dashCD>0||d<1.85)return false
 const [ux,uz]=axis(a,b)
 const wind=a.id&&!m.duo?(b.state==='rush'?.049:[.36,.264,.201][m.level]):.047
 Object.assign(a,{state:'rush',swingId:(a.swingId||0)+1,rushRead:null,t:0,wind,ux,uz,armed,seenRush:false,duration:Infinity,reach:1.29,chain:0,done:false,follow:null,form:'rush',parry:0,
  vx:0,vz:0,walk:0,swept:0,travel:Math.min(11,d+1.62),dashCD:1.05,whoosh:false,heavy:false,next:false,third:false,
  startX:a.x,startZ:a.z,drawAt:armed?m.clock:Infinity,cutAt:armed?m.clock+wind:Infinity})
 m.event('air',a,1)
 return true
}
export function arm(m,a){
 if(a.armed)return
 a.armed=true;a.drawAt=m.clock;a.cutAt=Math.max(m.clock+.018,m.clock-a.t+a.wind)
}
function slide(a,dx,dz,t){
 a.slide={x:a.x,z:a.z,dx,dz,t,duration:t}
}
export function carry(a,dt){
 const s=a.slide
 if(!s)return
 s.t=Math.max(0,s.t-dt)
 const k=1-(s.t/s.duration)**2
 a.x=s.x+s.dx*k;a.z=s.z+s.dz*k
 clampFloor(a)
 if(!s.t)a.slide=null
}
// Neutral clash. Neither seat gets a free counter on an exact tie.
export function rebound(m){
 const [a,b]=m.pair,[x,z]=axis(a,b)
 for(const p of m.pair){
  const sign=p.id?1:-1
  Object.assign(p,{state:'recoil',t:0,duration:.24,walk:0,vx:0,vz:0,parry:0,pressure:0,
   done:true,form:'',queue:null,impulse:null,stagger:0,follow:null,next:false})
  slide(p,sign*x*.81,sign*z*.81,p.duration)
 }
 const pt=m._contact||{x:(a.x+b.x)/2,z:(a.z+b.z)/2,h:1.10,part:'edge'}
 m.event('guard',a,1.36,feel(m,a,b,'cross',pt,{power:1.36}))
 if(!m.radius)m.freeze=.045
}
function impact(m,a,b,block){
 const x=(a.x+b.x)*.5,z=(a.z+b.z)*.5
 const both=b.state==='rush',ux=a.ux,uz=a.uz
 const [nx,nz]=axis(a,b)
 m.cinema={x,z,ux,uz,block,id:a.id,t:0,both}
 a.queue=b.queue=null;m.counter=0;m.wait=0;m.think=.78
 const pt=bodyTouch(a,b,block?1.08:1.15,block?'edge':'body')
 m.event('strike',a,1,details(a,b,block?'block':'finish',pt))
 if(block){
  const kind=b.state==='guard'&&b.parry>0?'parry':both?'cross':'block'
  m.event('guard',a,1.6,feel(m,a,b,kind,pt,{power:1.6}))
  if(!m.duo)m.pair[1].dashCD=Math.max(2.05,m.pair[1].dashCD)
  const parry=b.state==='guard'&&b.parry>0
  if(m.radius&&(!m.practice||b.id===0&&m.demo!==1)){if(both){gain(a,KI.clash);gain(b,KI.clash)}else gain(b,parry?KI.parry:KI.guard)}
  const braced=m.radius&&!both&&b.state==='guard',broken=braced&&guardLoad(m,b,23,parry)
  // Capture the rush direction and origin before entering recoil.
  const shatter=broken&&feel(m,a,b,'shatter',pt,{power:1.3})
  if(braced&&!broken)b.reaction.rushGuard=true
  // Protected normal guard takes the load without resetting both players
  // to equal advantage kilometres apart. A clean deflection is a real punish.
  if(braced&&!broken&&!m.practice&&b.id&&!m.duo){
   b.rushOpportunity=m.clock+.74; m.think=.07; m.wait=0
  }
  for(const p of [a,b]){
   const k=p===a?-1:1
   const dist=braced?(p===a?(parry?.35:.45):(parry?.10:.35)):both?1.75:p===a?(parry?3.45:1.95):parry?.41:1.54
   const duration=braced?(p===a?(parry?.52:.34):(parry?.095:.195)):p===b&&parry?.154:.34
   Object.assign(p,{state:'recoil',duration,t:0,walk:0,form:'',done:true,pressure:0,stagger:0,parry:0,vx:0,vz:0})
   slide(p,nx*k*dist,nz*k*dist,p.duration)
  }
  if(broken){b.state='stun';b.t=0;b.duration=.40;b.slide=null;m.event('shatter',b,1.3,shatter)}
  if(!m.radius)m.freeze=.045;return
 }
 finishReceipt(m,a,b,pt)
 if(b.state==='charge')m.cancelCharge(b.id,'disrupt')
 if(m.waves)m.waves.length=0
 m.winner=a.id;m.pass=true;if(!m.radius)m.freeze=.04
 m.event('finish',a,1.55,feel(m,a,b,'finish',pt,{power:1.55}))
 const ahead=((m.radius||RADIUS)**2-b.x*b.x-b.z*b.z)
 const dot=b.x*ux+b.z*uz
 const room=Math.sqrt(Math.max(0,dot*dot+ahead))-dot
 const retreat=both?1.87:Math.max(.23,1.17-room)
 slide(a,b.x-a.x+ux*1.96-uz*.24,b.z-a.z+uz*1.96+ux*.24,.225)
 slide(b,-ux*retreat+uz*.12,-uz*retreat-ux*.12,.217)
 Object.assign(a,{done:true,landed:true,t:0,duration:.53,next:false})
 Object.assign(b,{ux:-ux,uz:-uz,state:'fall',t:0,duration:1.1,walk:0,done:true})
}
export function resolveRush(m,dt,live=[dt,dt]){
 const attacks=[],finished=[]
 for(const a of m.pair){
  const dt=live[a.id];if(!dt||a.state!=='rush')continue
  if(a.t>=a.wind){
   const k=Math.min(a.travel-a.swept,(a.id&&!m.duo?17.6:21.3)*Math.min(dt,a.t-a.wind))
   a.x+=a.ux*k;a.z+=a.uz*k;a.swept+=k
   if(!a.whoosh){a.whoosh=true;m.event('air',a,1)}
  }
  // The last centimetres are still live. Retire a completed rush only
  // after testing both swords, including contact at maximum extension.
  if(a.swept>=a.travel-.001||a.t>a.wind+.78)finished.push(a)
 }
 for(const a of m.pair){
  if(!live[a.id]||a.state!=='rush'||!a.armed||a.t<a.wind||m.clock<a.cutAt)continue
  const b=m.pair[1-a.id]
  const dx=b.x-a.x,dz=b.z-a.z,along=dx*a.ux+dz*a.uz
  if(along<-.06||along>a.reach+1e-9||Math.abs(dx*a.uz-dz*a.ux)>.69)continue
  if(m.radius?evades(b):((b.state==='flip'&&b.t>.015&&b.t<.41)||(b.state==='slip'&&b.t>.01&&b.t<.26))){
   if(m.radius)gain(b,KI.evade)
   a.armed=false;m.event('evade',b);continue
  }
  attacks.push(a)
 }
 if(!attacks.length){
  for(const a of finished)Object.assign(a,{state:'idle',walk:0,t:0,duration:Infinity,form:'',done:false})
  return
 }
 attacks.sort((a,b)=>a.cutAt-b.cutAt)
 const a=attacks[0],b=m.pair[1-a.id]
 const tie=attacks.length===2&&Math.abs(a.cutAt-b.cutAt)<.012
 const clash=['cut','skill'].includes(b.state)&&!b.done&&Math.abs(b.hit-b.t)<.034&&aligned(b,a)
 impact(m,a,b,(m.practice&&(b.id===1||m.demo===1))||b.state==='guard'||tie||clash)
}
