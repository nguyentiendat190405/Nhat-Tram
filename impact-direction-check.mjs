// Check the rendered camera axis, not just the input yaw. Both can agree
// on aim even when the final shoulder blend reverses in the middle of a cut.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {Orbit,delta} from './dist/view.mjs'
import {Match} from './dist/combat.mjs'
import {impactKind} from './dist/duel-beats.mjs'
import {contactInk} from './dist/contact-ink.mjs'
import {rememberImpact,swordImpact} from './dist/stage.mjs'
const blades=JSON.parse(fs.readFileSync('dist/wardrobe.json')).katana
let frames=0,maxReverse=0
for(const width of [390,1440])for(const id of [0,1])for(const reduce of [false,true]){
 const m=new Match(blades).open(0,true),cam=new Orbit()
 cam.reduce=reduce
 m.input('dash',{},id)
 let prior,total=0
 for(let j=0;j<66;j++){
  if(j===3)m.input('dash',{},1-id)
  m.step(1/120);m.step(1/120)
  const v=cam.frame(m,1/60,width,844)
  if(!m.pass)continue
  const angle=Math.atan2(v.tz-v.cz,v.tx-v.cx)
  if(prior!=null)total+=Math.max(0,delta(prior-angle))
  prior=angle;frames++
 }
 assert(m.pass)
 maxReverse=Math.max(maxReverse,total)
 assert(total<.055,'passing camera reversed by '+total+' rad')
}
// The two-player view also needs to hold elevation for a head-on pass.
for(const width of [390,1440]){
 const m=new Match(blades).open(0,true),cam=new Orbit(true)
 for(const p of m.pair){p.z=p.x;p.x=0}
 m.input('dash',{},0)
 let last
 for(let j=0;j<60;j++){
  if(j===3)m.input('dash',{},1)
  m.step(1/120);m.step(1/120)
  const v=cam.frame(m,1/60,width,844)
  const pitch=Math.atan2(v.cy-v.ty,Math.hypot(v.tx-v.cx,v.tz-v.cz))
  if(m.pass)assert(Math.abs(pitch-last)<.045,'head-on pass snapped the elevation')
  last=pitch
 }
 assert(m.pass)
}
function recoil(kind,ux,reduce=false){
 const m={pair:[{x:-.8,z:0},{x:.8,z:0}],radius:12},cam=new Orbit(true)
 cam.reduce=reduce
 const next=()=>cam.frame(m,1/60,1366,768),start=next()
 for(let j=0;j<5;j++)cam.contact(kind,1.26,{ux,uz:0})
 const peak=next().cx-start.cx
 for(let j=0;j<18;j++)next()
 assert(Math.abs(next().cx-start.cx)<1e-6)
 return peak
}
assert(recoil('block',1)>0&&recoil('block',-1)<0)
assert(recoil('parry',1)<0&&recoil('parry',-1)>0)
assert.equal(recoil('finish',1,true),0)
const v={w:900,h:540,project:(x,z,h)=>[450+x*110,370-110*h,110,5+z]}
const p={x:-1.02,z:.6,h:1.43},a={id:0,x:-1.8,z:0,ux:1,uz:0,weapon:0}
const event={kind:'guard',impact:'parry',id:0,origin:'melee',ux:1,uz:0,contact:p}
const colors=['#edf6ef','#ead1a7']
const context=()=>{
 const translations=[]
 return new Proxy({translations,pigments:[],fills:0,depth:0,save(){this.depth++},restore(){this.depth--},
  fill(){this.fills++;this.pigments.push(this.fillStyle)},translate(x,y){translations.push([x,y])},
  createRadialGradient(){return {addColorStop(){}}}},
  {get:(o,key)=>o[key]??((...args)=>assert(args.every(x=>typeof x!=='number'||Number.isFinite(x))))})
}
function paint(events){
 const ink=contactInk(),c=context()
 for(const e of events)assert(ink.add(e,a))
 ink.draw(c,c,v,.016,false,false)
 assert.equal(c.depth,0)
 return c.fills
}
const single=paint([event])
assert(single>0)
assert.equal(paint([{...event,kind:'parry'},event]),single,'one physical parry')
assert(paint([{...event,kind:'shatter',impact:'shatter'}])>0,'no fallback burst on guard break')
assert.equal(paint([{...event,origin:'rush'}]),0,'rush has a single stage mark')
for(const origin of ['melee','rush','projectile']){
 const m={winner:0,end:.04,pair:[a,{x:3,z:0}],pass:origin==='rush',shows:[]}
 if(m.pass)m.cinema={id:0,x:2,z:0,t:.04,block:false}
 const e={...event,kind:'finish',impact:'finish',origin}
 assert.equal(paint([e]),0)
 rememberImpact(m,e)
 const c=context()
 swordImpact(c,v,m,colors,false)
 assert.equal(c.depth,0)
 if(origin==='projectile')assert.equal(c.fills,0,'ranged finish already painted')
 else assert.deepEqual(c.translations,[v.project(p.x,p.z,p.h).slice(0,2)],'anchored on actual contact')
}
// V35 retains a brief Long Ngâm counter reflection on its own guard.
for(const impact of ['parry','block']){
 const ink=contactInk(),c=context(),grip=[-1.44,-.12,1.21]
 ink.add({...event,impact},{...a,weapon:7},{bladeWorld:[grip]})
 ink.draw(c,c,v,.10,false,false)
 const [x,y]=v.project(...grip)
 assert.equal(c.translations.some(([u,w])=>x===u&&y===w),impact==='parry')
 c.translations.length=0
 ink.draw(c,c,v,.01,false,false)
 assert(!c.translations.some(([u,w])=>x===u&&y===w),'counter glint expired')
}
// A rush that exhausts poise must send only the shatter to the stage.
for(const id of [0,1]){
 const m=new Match(blades).open(0,true)
 m.pair[1-id].poise=8
 m.input('dash',{},id)
 for(let t=0;t<120&&!m.cinema;t++)m.step(1/120,{guard:id===1,two:{guard:id===0}})
 assert(m.cinema?.block)
 const hits=m.events.filter(e=>e.contact&&impactKind(e,m.events))
 assert.deepEqual(hits.map(e=>[e.impact,e.origin]),[['shatter','rush']])
 const c=context(),e=hits[0]
 assert.equal(paint(hits),0)
 rememberImpact(m,e)
 swordImpact(c,v,m,colors,false)
 assert(c.pigments.includes('#ff9c55'),'break fan replaces ordinary block')
 assert.equal(c.depth,0)
}
console.log(frames+' passing frames, max reverse '+(maxReverse*180/Math.PI).toFixed(2)+' degrees, directed recoil, contact centres and single effects OK')
