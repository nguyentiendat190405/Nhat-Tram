import {openingCamera} from './ritual-choreo.mjs'
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(n,hi))
export const angle=(a,b)=>Math.atan2(b.z-a.z,b.x-a.x)
export const delta=t=>Math.atan2(Math.sin(t),Math.cos(t))
export function motion(keys,yaw,stick,second=false,lateral=keys){
 const [up,left,down,right]=second?['arrowup','arrowleft','arrowdown','arrowright']:['w','a','s','d']
 const f=+keys.has(up)-keys.has(down)+stick.y,r=+lateral.has(right)-lateral.has(left)+stick.x
 const c=Math.cos(yaw),s=Math.sin(yaw)
 return {x:c*f+s*r,z:s*f-c*r,guard:keys.has(second?'guard2':'guard'),held:keys.has(second?'cut2':'cut'),run:keys.has(second?'enter':'shift')||stick.run}
}
const BODY_TOP=1.84
// Peak eye displacement in metres. One compression and one return per
// contact, independent of screen resolution, steering yaw and gameplay aim.
const kicks={guard:.048,parry:.064,clash:.057,deflect:.057,kick:.071,finish:.079,pierce:.083,shatter:.073,block:.040,break:.065,denied:.048}
export class Orbit{
 contact(kind,power=1,event){
  if(!kicks[kind]||this.reduce)return
  const size=Math.min(.089,kicks[kind]*clamp(power,.55,1.35))
  // Guard + parry can describe the same frame. Never sum two impulses.
  if(!this.bumpAge&&this.impulse>=size)return
  this.impulse=size
  this.bumpAge=0
  this.bumpKind=kind
  this.hitX=event?.ux
  this.hitZ=event?.uz
 }
 constructor(duo=false){this.duo=duo;this.lock=!duo;this.yaw=duo?Math.PI/2:0;this.lift=0;this.zoom=1;this.preset=0;this.wide=0;this.high=0;this.impulse=0;this.bumpAge=1;this.breath=0;this.reduce=false}
 setPreset(value,instant=false){
  this.preset=Number.isInteger(value)&&value>=0&&value<3?value:0
  if(instant){this.wide=+(this.preset===1);this.high=+(this.preset===2)}
 }
 frame(m,dt,w,h){
  if(this.framed&&this.framed!==m){this.impulse=0;this.bumpAge=1;this.breath=0;this.crossTilt=null}
  this.framed=m
  const [a,b]=m.pair,x=b.x-a.x,z=b.z-a.z,d=Math.hypot(x,z)
  // On a passing cut the two actors swap places. Hold the established
  // axis through contact, then turn slightly toward broadside as they part.
  // Blending via the shoulder camera here used to reverse the pan twice.
  const passing=this.lock&&!this.duo&&m.pass
  const progress=passing&&!this.reduce?clamp(((m.end||0)-.09)/.38,0,1):0
  const pan=progress*progress*(3-2*progress)
  if(this.lock&&!passing){
   const off=delta(angle(a,b)-this.yaw)
   this.yaw+=off*(1-Math.exp(-dt*(d<2.5?13:8)))
  }
  const blend=1-Math.exp(-dt*12)
  const approach=(from,to)=>Math.abs(to-from)<.001?to:from+(to-from)*blend
  const wide=this.wide=approach(this.wide,+(this.preset===1))
  const high=this.high=approach(this.high,+(this.preset===2))
  let fov=((this.duo?49:w/h<.8?57:46)+wide*6+high*4)*Math.PI/180
  let px=h/(2*Math.tan(fov*.5))
  const dir=this.yaw,s=Math.sin(dir),c=Math.cos(dir)
  // A shoulder offset separates opposing silhouettes even when the player is stationary.
  const tight=clamp((5-d)/4,0,1),lat=clamp(w/h*.95,.52,1)*(1.4+1.0*tight)*(1+.34*wide-.76*high)
  const arm=(4.04+.32*tight+wide*2.18+high*.8+(w/h<.75?.75:0))*this.zoom
  let cx=a.x-arm*c+lat*s,cz=a.z-arm*s-lat*c,cy=2.14+tight*.94+this.lift+wide*1.84+high*(this.lock?Math.max(7,1.48*d):8)
  let tx=a.x+c*(3.1-tight*2),tz=a.z+s*(3.1-tight*2),ty=.51+.41*tight
  if(this.duo){
   const exchange=clamp((7-d)/4,0,1)*(1-wide)*(1-high)*clamp((w/h-.83)/.5,0,1)
   const extent=(1+.135*wide+.18*high)*Math.max(6-exchange*1.26,(Math.abs(x*s-z*c)+3.8)*px/w+.55*Math.abs(x*c+z*s),d*1.05,1.42*Math.abs(x*c+z*s)+1.86)
   tx=(a.x+b.x)*.5;tz=(a.z+b.z)*.5
   // In local play hold the elevation through a pass. The bearing of
   // two nearly coincident bodies can flip in a single simulation tick.
   if(!m.pass||this.crossTilt==null)this.crossTilt=Math.abs(x*c+z*s)/Math.max(.1,d)
   const tilt=(1-wide-high)*(.31-.135*exchange+(.47-.13*exchange)*this.crossTilt)+.70*wide+1.05*high
   cx=tx-c*extent*Math.cos(tilt);cz=tz-s*extent*Math.cos(tilt);cy=ty+extent*Math.sin(tilt)
   const len=Math.hypot(cx,cz)
   if(len>m.radius+3.8){
    const dot=(tx*c+tz*s),room=dot+Math.sqrt(Math.max(0,dot*dot+(m.radius+3.8)**2-tx*tx-tz*tz))
    cx=tx-c*room;cz=tz-s*room;cy=ty+Math.sqrt(Math.max(0,extent*extent-room*room))
   }
  }
  const len=Math.hypot(cx,cz)
  if(!this.duo&&len>m.radius+4.65){
   // Slide on the sightline: a radial clamp displaced the opponent on
   // portrait screens when backing into the wall at an oblique angle.
   const dx=cx-a.x,dz=cz-a.z,r=m.radius+4.65
   const dot=a.x*dx+a.z*dz,l2=dx*dx+dz*dz
   const t=clamp((Math.sqrt(Math.max(0,dot*dot+l2*(r*r-a.x*a.x-a.z*a.z)))-dot)/l2,0,1)
   cx=a.x+dx*t;cz=a.z+dz*t
  }
  if(!this.duo){
   const u=tx-cx,v=tz-cz,l=Math.hypot(u,v)
   const dp=((a.x-cx)*u+(a.z-cz)*v)/l
   const feet=Math.atan2(cy,Math.max(1.5,dp))
   const opponentDepth=((b.x-cx)*u+(b.z-cz)*v)/l
   const top=Math.atan2(cy-1.97,Math.max(.5,opponentDepth))
   // Keep both fighters in view during the rise from shoulder level.
   if(this.lock&&high>0&&opponentDepth>dp){
    fov=Math.max(fov,(feet-top)/.79)
    px=h/(2*Math.tan(fov*.5))
   }
   let want=feet-Math.atan((.268-.05*wide+.053*high)*h/px)
   if(this.lock&&high>0&&opponentDepth>dp)want=Math.min(want,top+.405*fov)
   const look=1+high*2.8
   tx=cx+u*look;tz=cz+v*look;ty=cy-l*look*Math.tan(want)
  }
  // Landscapes use a three-quarter duel master, not two silhouettes directly
  // behind each other. Dolly on the established axis, never cross the line.
  // Portrait uses a shallower three-quarter view: enough shoulder depth when
  // opponents retreat, but neither silhouette disappears behind the other on contact.
  const scenic=m.radius&&this.lock&&!this.duo&&!this.showcase
  const landscape=clamp((w/h-.70)/.64,0,1)
  // The full-width landscape diagonal starves the opponent of pixels on a
  // phone. At long range, use a shallower two-shot and trade empty margins
  // for focal length. Only the locked, default fight lens is affected.
  const ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t)}
  const portraitLong=scenic&&!Number.isFinite(m.openingTime)?ease((.91-w/h)/.28)*ease((d-4.7)/3.7)*ease((m.clock??1)/.60)*(1-wide)*(1-high)*(1-pan):0
  const portraitMaster=.81-.29*clamp((d-3)/5,0,1)
  const baseQ=portraitMaster+(1-portraitMaster)*landscape
  const threeQ=scenic?baseQ+(1-baseQ)*(.75*wide+.88*high+.65*pan*(1-wide-high)):0
  if(threeQ>.001){
   const mx=(a.x+b.x)*.5, mz=(a.z+b.z)*.5
   // Preserve avatar-relative steering; the camera sits off its left shoulder.
   if(this.axisScene!==m||this.axis==null){this.axis=dir;this.axisScene=m}
   const duelLine=angle(a,b)
   const err=.5*Math.atan2(Math.sin(2*(duelLine-this.axis)),Math.cos(2*(duelLine-this.axis)))
   if(!passing&&d>.72)this.axis+=err*(1-Math.exp(-Math.min(dt,.1)*(5.2+Math.min(3,d))))
   const theta=this.axis+.69-.28*portraitLong+.34*landscape+high*(.16+.23*landscape)+wide*(.065+.17*landscape)+pan*(.12+.14*landscape)*(1-high)
   const ec=Math.cos(theta), es=Math.sin(theta), along=Math.abs(x*ec+z*es)
   const across=Math.abs(x*es-z*ec)
   const extent=(Math.max(4.13,((across+1.08+.57*landscape)*px/w)*(1.05+.07*landscape)+.52*along)+wide*1.72+high*2.03)*this.zoom
   const elevation=.135+.085*clamp((d-2.8)/8,0,1)+wide*.245+high*.79
   const targetY=.90-.05*wide-.16*high
   const scale=Math.cos(elevation)*extent
   const dx=mx-ec*scale-cx,dz=mz-es*scale-cz,rr=m.radius+4.59
   let q=threeQ
   if(Math.hypot(cx+dx*q,cz+dz*q)>rr){
    const dd=dx*dx+dz*dz, dot=cx*dx+cz*dz
    q=dd>1e-8?clamp((-dot+Math.sqrt(Math.max(0,dot*dot+dd*(rr*rr-cx*cx-cz*cz))))/dd,0,q):0
   }
   cx+=dx*q;cz+=dz*q
   cy+=((targetY+Math.sin(elevation)*extent)-cy)*q
   // Perspective biases the nearer silhouette toward the edge. Recenter a
   // fraction of a metre on that side, preserving the established duel line.
   const shift=.35*portraitLong*Math.sign(((-x)*es+z*ec)*(x*ec+z*es))
   tx+=(mx+es*shift-tx)*q;tz+=(mz-ec*shift-tz)*q;ty+=(targetY-ty)*q
  }
  // Close and ceremonial photographs are unchanged, as are fixed wide/high
  // presets. Between 5–9 metres the old duel master kept too much empty
  // floor simply because its radius was proportional to the full distance.
  // Fit the two vertical silhouettes against the actual horizontal frustum.
  // Prefer near eye-level long shots: a distant fighter should not be a dot.
  const ramp=(x)=>{x=clamp(x,0,1);return x*x*(3-2*x)}
  const afterStart=Number.isFinite(m.openingTime)?0:Number.isFinite(m.clock)?ramp(m.clock/.55):1
  const longShot=afterStart*ramp((d-4.1)/4.1)*ramp((w/h-.9)/.42)*(1-wide)*(1-high)*(1-pan)
  if(longShot>.001&&(this.lock||this.duo)&&!this.showcase&&m.radius){
   const mx=(a.x+b.x)*.5,mz=(a.z+b.z)*.5
   // PvP retains its established steering axis. PvE can ease toward broadside
   // to equalise the apparent size of both fighters as distance increases.
   const axis=this.duo?dir:(this.axis??angle(a,b))+(1.30+.11*ramp((d-6)/5))
   const ec=Math.cos(axis),es=Math.sin(axis)
   const forward=[(a.x-mx)*ec+(a.z-mz)*es,(b.x-mx)*ec+(b.z-mz)*es]
   const side=[(a.x-mx)*es-(a.z-mz)*ec,(b.x-mx)*es-(b.z-mz)*ec]
   const elev=.065+.045*ramp((Math.abs(forward[0])-1.8)/3.5)
   const pitchCos=Math.cos(elev),pitchSin=Math.sin(elev),targetY=1.00
   let focus=Math.max(5.40,(Math.abs(side[1]-side[0])+.92)*px/(w*.91)+.32,
    Math.abs(forward[1]-forward[0])*.51+3.08)
   let shift=0
   for(let i=0;i<3;i++){
    // Keep similar edge margins for both fighters without introducing
    // clipping at the nearer figure's sash/weapon side.
    const bias=side[0]>0?1:-1
    shift=clamp(bias*(forward[1]-forward[0])*Math.abs(side[1]-side[0])*.25*pitchCos/focus,-1.28,1.28)
    for(let j=0;j<2;j++){
     const req=px*(Math.abs(side[j]-shift)+.305)/(w*.447)-forward[j]*pitchCos+(BODY_TOP-targetY)*pitchSin
     focus=Math.max(focus,req)
    }
   }
   focus*=this.zoom
   const gx=mx+es*shift,gz=mz-ec*shift
   const nx=gx-ec*focus*pitchCos,nz=gz-es*focus*pitchCos,ny=targetY+focus*pitchSin
   // The camera itself stays within the bounded arena even at the outer rim.
   // When it cannot fit at this angle, the established safe camera wins.
   const room=m.radius+(this.duo?3.75:4.59)
   let q=longShot;const dx=nx-cx,dz=nz-cz
   if(Math.hypot(cx+dx*q,cz+dz*q)>room){
    const l2=dx*dx+dz*dz,dot=cx*dx+cz*dz
    q=l2<1e-9?0:clamp((-dot+Math.sqrt(Math.max(0,dot*dot+l2*(room*room-cx*cx-cz*cz))))/l2,0,q)
   }
   cx+=(nx-cx)*q;cz+=(nz-cz)*q;cy+=(ny-cy)*q
   tx+=(gx-tx)*q;tz+=(gz-tz)*q;ty+=(targetY-ty)*q
  }
  // At readiness, breathe in by at most four percent. No FOV jump on
  // release, no forced camera rotation on a charge, honor reduced-motion.
  const intent=!this.reduce&&!this.showcase&&(this.lock||this.duo)&&!pan&&(a.state==='charge'||b.state==='charge')?1:0
  this.breath+=(intent-this.breath)*(1-Math.exp(-Math.min(dt,.12)*(intent?8:5.5)))
  if(this.breath>.001&&!this.reduce){
   const k=.04*this.breath
   cx+=(tx-cx)*k;cz+=(tz-cz)*k;cy+=(ty-cy)*k
  }
  if(!this.reduce&&!this.showcase){
   // Tighten through the instant of decision and let the frame settle
   // with the falling fighter. The frustum fit below always has final say.
   if(m.winner!=null&&(this.lock||this.duo)){
    const t=m.end||0,fall=ramp((t-.15)/.35)
    const scale=(1-.65*wide-.85*high)*(.76+.24*landscape)
    px*=1+scale*(.085*ramp(t/.082)-.049*fall)
    ty-=.089*fall*scale
   }
   if(this.impulse){
    const heavy=this.bumpKind==='finish'||this.bumpKind==='shatter'||this.bumpKind==='kick'
    const duration=heavy?.19:.139
    this.bumpAge+=Math.min(dt,.12)
    const t=this.bumpAge/duration
    if(t<1){
     // Project the incoming force on the existing horizontal screen axis.
     // Parrying sends the blow back. A head-on hit has no lateral jolt.
     const horiz=Math.hypot(tx-cx,tz-cz)||1
     const xRight=(tz-cz)/horiz,zRight=-(tx-cx)/horiz
     const direction=Number.isFinite(this.hitX+this.hitZ)?clamp(this.hitX*xRight+this.hitZ*zRight,-1,1):1
     const press=ramp(t/.16)*(1-ramp((t-.18)/.53))
     const rebound=.17*ramp((t-.43)/.31)*(1-ramp((t-.74)/.26))
     const load=this.impulse*(press-rebound)
     const side=load*direction*(this.bumpKind==='parry'?-.65:.57)
     const lift=load*(this.bumpKind==='shatter'?-.57:.32)
     cx+=side*xRight;tx+=side*xRight;cz+=side*zRight;tz+=side*zRight;cy+=lift;ty+=lift
     if(m.winner==null&&(this.lock||this.duo))px*=1+.34*this.impulse*press
    }else this.impulse=0
   }
  }else this.impulse=0
  if(this.showcase){
   tx=(a.x+b.x)/2;tz=(a.z+b.z)/2;ty=1.06
   const radius=Math.max(6.5,(d+4)*px/w)
   cx=tx-radius*.32;cz=tz-radius*.95;cy=2.63
  }
  const ceremonial=openingCamera(m,w,h,cx,cy,cz,tx,ty,tz,px)
  if(ceremonial){({cx,cy,cz,tx,ty,tz,px}=ceremonial);fov=2*Math.atan(h/(2*px))}
  const theta=Math.atan2(tz-cz,tx-cx),pitch=Math.atan2(cy-ty,Math.hypot(tz-cz,tx-cx))
  const co=Math.cos(theta),si=Math.sin(theta),up=Math.sin(pitch),f=Math.cos(pitch)
  // Reserve space for the name plates and the controls. Fit both ends
  // of the body, even on the outer rim and while the camera changes preset.
  // Widen immediately if required and ease back, without steering user aim.
  if(this.lock||this.duo||ceremonial){
   px*=1+.30*portraitLong
   let limit=px
   const margin=m.practice?(w/h<.8?.30:.285):w/h<.8?.282:.333
   for(const p of ceremonial?.pair||m.pair){
    // A portrait at long range cannot fit the near actor's back foot and
    // sword wind-up with the standing-body margin alone. Reserve this extra
    // reach only while that broad swing is live; it is zero in the opening.
    const swingPad=(!ceremonial&&w/h<.83&&d>4.5&&['cut','skill','rush','lift','kick'].includes(p.state))?.78*ramp((d-4.5)/1.5):0
    const X=p.x-cx,Z=p.z-cz,side=Math.abs(X*si-Z*co)+.31+swingPad,dist=X*co+Z*si
    for(let part=0;part<2;part++){
     const height=part?BODY_TOP:0
     const y=height-cy,dep=Math.max(.12,dist*f-y*up),vertical=y*f+dist*up
     limit=Math.min(limit,w*.482*dep/side,h*(vertical>0?.376:margin)*dep/Math.max(.001,Math.abs(vertical)))
    }
   }
   const fit=Math.max(.28,limit/px)
   if(m!==this.lastScene||this.lastW!==w||this.lastH!==h)this.fit=fit
   this.fit=Math.min(fit,this.fit+(fit-this.fit)*(1-Math.exp(-dt*9)))
   this.lastScene=m;this.lastW=w;this.lastH=h
   px*=this.fit
   fov=2*Math.atan(h/(2*px))
  }
  function project(x,z,y=0,out=[]){
   const X=x-cx,Z=z-cz,Y=y-cy,r=X*si-Z*co,l=X*co+Z*si,dep=l*f-Y*up
   const k=px/Math.max(.08,dep)
   out[0]=w*.5+r*k;out[1]=h*.5-(Y*f+l*up)*k;out[2]=k;out[3]=dep;return out
  }
  this.groundYaw=Math.atan2(tz-cz,tx-cx)
  return {w,h,cx,cy,cz,tx,ty,tz,project,fov:fov*180/Math.PI,scale:project(a.x,a.z,.78)[2],projectGround:(x,z)=>project(x,z).slice(0,2)}
 }
}
