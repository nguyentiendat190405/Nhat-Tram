// Both render paths follow the collision volume, including a parried return.
import * as T from './rig.mjs'
import {mountVapour,paintVapour,rigMistProject} from './dragon-vapour.mjs'
import {forgeKhi,drawKhi,khiWeather} from './khi-strokes.mjs'
import {drawScaleDragon} from './dragon-skin-plate.mjs'
import {drawPearlCPU} from './pearl-cpu.mjs'
import {mineral} from './pressure.mjs'
import {forgeDragon} from './dragon-rig.mjs'
import {fitPearlView} from './pearl-composition.mjs'
const heads=typeof Image==='undefined'?null:new Image()
if(heads){
 const url=new URL('./long-heads.png',import.meta.url)
 heads.src=url.protocol==='file:'?url.pathname:url.href
}
const pearlHeads=typeof Image==='undefined'?null:new Image()
if(pearlHeads){const u=new URL('./pearl-heads.webp',import.meta.url);pearlHeads.src=u.protocol==='file:'?u.pathname:u.href}
const {sin,cos,min,max,PI}=Math
const blood=i=>i===3||i===4||i===6
export const isDragonWave=w=>w.form==='g'||w.weapon===7&&(!w.form||w.form==='r')
const isVapour=w=>w.weapon<6&&w.form==='g'
function each(m,cb){
 for(const a of m.pair)if(a.state==='skill'&&isDragonWave(a)&&!a.done)cb(a,true)
 for(const w of m.waves??[])if(isDragonWave(w))cb(w,false)
}
export function dragonPath(m,w,charging){
 const ultimate=w.weapon===7&&w.form!=='g'
 const {ux,uz}=w,t=m.clock,phase=(ultimate?4.75:6.2)*t+w.weapon+(w.chain||0)*1.7
 const charge=charging?min(1,w.t/w.hit):1
 const emerge=charging?charge*charge*(3-2*charge):1,age=charging?0:max(0,t-(w.born??0))
 const pull=charging?sin(charge*PI):0
 const offset=-.87*pull,lead=charging?.72*pull:0
 const x=w.x+lead*ux-offset*uz,z=w.z+lead*uz+offset*ux
 const height=(w.width??w.lane??1)*.12+(.99+.10*sin(phase))+.46*pull
 const scale=(ultimate?.387:w.weapon===7?.304:.30)*Math.min(1.25,.78+.24*(w.width??w.lane??1))*(charging?.02+.98*charge:1)
 const sign=w.id?-1:1
 const turn=(charging?pull*.98+.28*charge:.28*Math.exp(-age*7))*sign
 const facingX=ux*cos(turn)-uz*sin(turn),facingZ=uz*cos(turn)+ux*sin(turn)
 function bend(s){
  const rise=min(1,s*.36)
  const wrap=pull*Math.min(1,s/3)
  // Delayed wave at each vertebra, with a broad trunk and a second, looser tail curl.
  const tip=min(1,max(0,(s-6.3)/6.3)),beat=phase*(ultimate?.82:.64)-(ultimate?.48:.61)*s-(ultimate?1.05*tip*tip:0),load=(ultimate?.57:.31)*(1-Math.exp(-age*6)),dive=charging?0:load*Math.exp(-(((s-2.2-age*2.1)/2.7)**2))
  // A wave of lift travels to the tail; the nose and contact remain exactly at the projectile.
  const snap=(ultimate?.63:.31)*tip*Math.sin(phase*.73-1.02*s)
  if(ultimate){
   // An S-curve, released neck first. Keep the direction monotonic along
   // the spine; secondary roll and flexible tassels are handled by the rig.
   const flow=phase*.78-s*.71, reach=s*(.78-.16*pull)
   const roll=Math.sin(flow)*(.92+.39*tip)
   return [-reach,sign*rise*(roll-.72*wrap+.17*snap),
    rise*(.60+.77*Math.cos(flow-.3)+.23*dive+.33*tip*Math.sin(flow*1.36)+.74*wrap)]
  }
  const reach=s
   return [reach*(-.88+(ultimate?.17:.52)*wrap)*(ultimate?(charging?.81+.13*charge:.94+.06*(1-Math.exp(-age*5))):1)+.25*rise*sin(beat),rise*sign*((.97+(ultimate?1.18:.47)*tip)*sin(beat)+.27*tip*sin(beat*1.62)+.49*snap-wrap*1.28),
   rise*((.69+(ultimate?.24*tip:0))*cos(beat*.96)+.52+.42*tip*sin(beat+1.4)+.49*wrap+dive+snap)]
 }
 return {x,z,ux,uz,height,scale,age,phase,bend,emerge,facingX,facingZ,tilt:.14*cos(phase)-pull*.19}
}
export function dragonStage(scene,renderer,camera){
 const cache=new Map(),pos=new T.Vector3(),forward=new T.Vector3()
 function get(kind,index){
  const key=kind+':'+index
  if(!cache.has(key)){
   const d=kind==='wisp'?forgeKhi():forgeDragon(T,2,false,kind)
   if(kind!=='wisp')d.mist=mountVapour(d)
   scene.add(d.group);d.group.visible=false;cache.set(key,d)
  }
  return cache.get(key)
 }
 return (m,v)=>{
  v.dragon3D=true
  const used={wisp:0,vu:0,phong:0,bach:0}
  for(const d of cache.values())d.group.visible=false
  each(m,(w,charging)=>{
   const kind=isVapour(w)?'wisp':w.weapon===7&&w.form!=='g'?'bach':blood(w.weapon)?'vu':'phong',d=get(kind,used[kind]++)
   const {x,z,ux,uz,height,scale,age,phase,bend,tilt,facingX,facingZ,emerge}=dragonPath(m,w,charging)
   d.group.visible=true
   if(kind==='wisp'){d.update(w,m.clock,x,z,height,Math.max(.05,emerge)*Math.min(1.3,.72+.29*(w.width??w.lane??1)),emerge,camera);return}
   d.material.uniforms.soul.value.set(w.weapon===7?"#5cffe8":"#ff732c")
   d.material.uniforms.flash.value=(w.weapon===7&&w.form!=='g'?.36:.12)+.28*(charging?emerge:Math.exp(-5*age))
   d.update(m.clock,pos.set(z,height,x),forward.set(facingZ,tilt,facingX),.63+.20*sin(phase),scale,
    (s,p)=>{const [back,side,y]=bend(s);return p.set(uz*back+ux*side,y,ux*back-uz*side)})
   const displayScale=kind==='bach'?fitPearlView(d,v,scale):scale
   d.mist(m.clock,displayScale,v.low,v.reduce,kind==='vu'?'#ff7137':'#82eae2')
  })
 }
}

export function drawDragons(c,v,m,colors){
 each(m,(w,charging)=>{
  const path=dragonPath(m,w,charging)
  const {x,z,ux,uz,height,scale,phase,bend,emerge,facingX,facingZ}=path
  if(emerge<.06)return
  if(isVapour(w)){
   khiWeather(c,v,w,m.clock,x,z,height,Math.max(.05,emerge)*Math.min(1.3,.72+.29*(w.width??w.lane??1)),emerge)
   if(!v.dragon3D)drawKhi(c,v,w,m.clock,x,z,height,Math.max(.05,emerge)*Math.min(1.3,.72+.29*(w.width??w.lane??1)),emerge)
   return
  }
  const hue=w.weapon===7?"#5cffe8":w.weapon===6?"#ff862d":mineral[w.weapon][2],vu=blood(w.weapon)
  const head=v.project(x,z,height),unit=head[2]*scale
  if(head[3]<.55||unit>640)return
  const project=(s,u=0,h=0)=>{
   const [b,r,y]=bend(s)
   return v.project(x+scale*(ux*b-uz*(r+u)),z+scale*(uz*b+ux*(r+u)),height+(y+h)*scale)
  }
  const ur=w.weapon===7&&w.form!=='g'
  c.save()
  c.globalAlpha=emerge
  function glow([X,Y,k,d],r,ratio){
   if(d<.6)return
   c.save();c.translate(X,Y);c.scale(k*r,k*r*ratio)
   const g=c.createRadialGradient(0,0,0,0,0,1)
   g.addColorStop(0,hue+'cc');g.addColorStop(.41,hue+'65');g.addColorStop(1,hue+'00')
   c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
  }
  // A moving atmospheric layer is part of the creature, not the attack
  // volume. Never draw it at an unfitted scale before the CPU mesh.
  function light(trace,sz){
   c.save();c.globalAlpha=emerge*.51;glow(v.project(x,z,.03),sz*2.35,.20)
   c.globalCompositeOperation='lighter';c.globalAlpha=.073*emerge;glow(head,1.49*sz,.77)
   for(let i=3;i<33;i+=6){c.globalAlpha=.040*emerge;glow(trace(i*.35),sz*1.38,.80)}
   c.restore()
  }
  if(!v.dragon3D&&ur&&drawPearlCPU(c,v,path,m.clock,(rig,sz,front)=>{
   const trace=rigMistProject(rig,v,sz)
   if(!front)light(trace,sz)
   paintVapour(c,v,trace,m.clock,sz,front,'#c2dbe3')
  })){c.restore();return}
  // WebGL draws its own fitted mesh and mist; no unregistered canvas halo
  // around a different, idealised spline.
  if(!v.dragon3D||!ur)light(project,scale)
  if(!v.dragon3D){
   // Software path uses the two skulls projected from the actual rig, at
   // nine azimuths each. Ordered armour strokes follow the live spine.
   paintVapour(c,v,project,m.clock,scale,false,vu?'#bc8772':'#c2dbe3')
   const curve=(s)=>{const [back,lateral,y]=bend(s);return [x+scale*(ux*back-uz*lateral),z+scale*(uz*back+ux*lateral),height+scale*y]}
   drawScaleDragon(c,v,curve,scale,m.clock,phase,ur?0:vu?2:1,emerge)
   const plate=ur&&pearlHeads&&(pearlHeads.naturalWidth||pearlHeads.width)?pearlHeads:heads
   if(plate&&(plate.naturalWidth||plate.width)&&Number.isFinite(v.cx)&&Number.isFinite(v.cz)){
    const dx=v.cx-x,dz=v.cz-z,d=max(.001,Math.hypot(dx,dz))
    const index=Math.round(Math.acos(min(1,max(-1,(dx*facingX+dz*facingZ)/d)))*8/PI)
    const cell=(plate.naturalWidth||plate.width)/9,pearled=plate===pearlHeads,
     jaw=pearled?(cos(phase-.5)>.10?1:0):+vu,extent=pearled?4.98:6.09
    c.save();c.globalAlpha=min(1,emerge*1.6);c.translate(head[0],head[1]);c.scale(dx*facingZ-dz*facingX<0?-1:1,1)
    c.drawImage(plate,cell*index,cell*jaw,cell,cell,-extent*.5*unit,-extent*.5*unit,extent*unit,extent*unit);c.restore()
   }
   paintVapour(c,v,project,m.clock,scale,true,vu?'#bc8772':'#c2dbe3')
  }
  c.restore()
 })
}
