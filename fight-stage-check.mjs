// The WebGL field/THREE objects and shadow texture wiring, without pretending
// that a headless material test is a frame captured on a physical GPU.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import * as T from './dist/rig.mjs'
import {refineArena,contactShadows,distantHighlight,backdropGrade} from './dist/fight-stage-art.mjs'
import {Orbit} from './dist/view.mjs'
import {radii,Match} from './dist/combat.mjs'
let draws=0
const ctx=new Proxy({},{get:(o,k)=>k==='createLinearGradient'||k==='createRadialGradient'?()=>({addColorStop(){}}):k==='drawImage'?()=>{draws++}:()=>{}})
function elem(){return {style:{},width:1,height:1,addEventListener(k,fn){if(k==='load')queueMicrotask(()=>fn.call(this))},removeEventListener(){},getContext(){return ctx}}}
globalThis.document={createElement:elem,createElementNS:elem}
const weapons=JSON.parse(fs.readFileSync('dist/wardrobe.json')).katana
let checked=0
for(let i=0;i<5;i++){
 const sc=new T.Scene(),m=new Match(weapons).open(i),cam=new T.PerspectiveCamera(45,1,.06,220),field=await T.createField(sc,i,radii[i])
 sc.add(new T.HemisphereLight());for(let j=0;j<3;j++)sc.add(new T.DirectionalLight())
 const count=sc.children.length,stamp=refineArena(T,sc,i);assert.equal(sc.children.length,count)
 assert.equal(typeof stamp,'function')
 const decals=sc.children.filter(o=>o.material?.map?.image?.width===144&&o.renderOrder===1)
 assert.equal(decals.length,2);assert.notEqual(decals[0].material.map.source,decals[1].material.map.source)
 cam.position.set(0,2,4);cam.lookAt(0,1,0);cam.updateMatrixWorld()
 const p=m.pair.map(a=>({feetWorld:[[a.x-.15,a.z,.14],[a.x+.13,a.z+.04,.14]],headWorld:[a.x,a.z,1.5],bladeWorld:[[a.x+.15,a.z,.85],[a.x+.9,a.z,1.5]]}))
 field(m,.06,cam,false,false);stamp(m,p);const versions=decals.map(d=>d.material.map.version);stamp(m,p)
 assert.deepEqual(decals.map(d=>d.material.map.version),versions)
 p[0].headWorld[2]-=.3;p[1].bladeWorld[1][1]+=.1;stamp(m,p)
 assert(decals.every((d,i)=>d.material.map.version>versions[i]))
 const lights=sc.children.filter(x=>x.isDirectionalLight);assert.deepEqual(lights.map(l=>l.intensity),[1.95,1.14,.49])
 const floor=sc.children.find(o=>o.isReflector);assert(floor.material.uniforms.boards.value.image.width===2048)
 assert(!floor.material.fragmentShader.includes('vec3(.97,.61,.29)*.55'))
 checked++
}
console.log(checked,'stage rigs with independent pose-driven projective shadows, unchanged texture on freeze; shader/material state only')

// Crossing duelists exchange left/right on the screen. Do not spin the
// viewer through the space to put the player back on the original side.
const m={pair:[{x:-1.7,z:0},{x:1.7,z:0}],radius:16},cam=new Orbit(false)
const v0=cam.frame(m,1/60,1440,810)
let end=v0,peakTurn=0,last=Math.atan2(v0.cz,v0.cx)
for(let n=0;n<150;n++){
 const q=Math.min(1,n/57),[a,b]=m.pair;a.x=-1.7+3.4*q;b.x=-a.x
 end=cam.frame(m,1/60,1440,810)
 const angle=Math.atan2(end.cz,end.cx);peakTurn=Math.max(peakTurn,Math.abs(Math.atan2(Math.sin(angle-last),Math.cos(angle-last))));last=angle
}
const [p1,p2]=m.pair,dx=end.project(p1.x,p1.z,1)[0]-end.project(p2.x,p2.z,1)[0]
assert(dx>0,'fighters should be free to trade sides on screen')
assert(Math.hypot(end.cx-v0.cx,end.cz-v0.cz)<.05,'camera must not turn through a half-circle')
assert(peakTurn<.02)
console.log('Stable duel axis through a full crossing:',(peakTurn*180/Math.PI).toFixed(2),'degrees/frame')
const portrait={pair:[{x:-1.5,z:0},{x:1.5,z:0}],radius:15}
const pv=new Orbit().frame(portrait,1/60,390,844)
const [pl,pr]=portrait.pair.map(p=>pv.project(p.x,p.z,.9)[0])
assert((pr-pl)/390>.45,'portrait should keep both torsos readable, not stacked along the view axis')
console.log('390x844 torso separation at 3m:',((pr-pl)/390*100).toFixed(1)+'%')
const wideViews=[]
for(const i of [1,2]){
 const c=new Orbit();c.setPreset(i,true);const view=c.frame(portrait,1/60,1440,810)
 const [l,r]=portrait.pair.map(p=>view.project(p.x,p.z,.9)[0]/1440)
 const pitch=Math.atan2(view.cy-view.ty,Math.hypot(view.cx-view.tx,view.cz-view.tz))*180/Math.PI
 assert(r-l>.25,'do not stack both heads on one line in the wide and high presets')
 wideViews.push(+pitch.toFixed(1))
}
assert(wideViews[0]>16&&wideViews[0]<35&&wideViews[1]>47)
console.log('Distinct combat masters: wide/high pitch',wideViews,'degrees')

for(const i of [0,1,4])assert.equal(distantHighlight(i,.5,.72,255,255,255),1,'other map grading remains unchanged')
for(const i of [2,3]){
 const u=.496,v=i===2?.67:.718;let prev=0
 for(let y=0;y<=255;y++){
  const k=distantHighlight(i,u,v,y,y,y),a=y*k
  assert(a>=prev-1e-9,'continuous monotonic shoulder; no clipped posterization')
  if(y<91)assert.equal(k,1,'dark area must not be crushed')
  prev=a
 }
 assert(prev<190&&prev>118)
}
assert(backdropGrade({openingTime:2.49,clock:2})===0,'owner opening excluded, independently of game clock')
assert.equal(backdropGrade({openingTime:null,clock:0}),0)
assert(backdropGrade({openingTime:null,clock:.25})===.5&&backdropGrade({openingTime:null,clock:.51})===1)
console.log('Far-plate selective monotone highlight compression; original prints and opening unchanged; 0.5s handoff only during gameplay.')
// Default 8.8m master. Long shot waits for actual combat to start; no
// pose, input, preset or ceremony is altered. Guarded firing remains visible.
for(const duo of [false,true]){
 const m={pair:[{x:-4.4,z:0,state:'idle'},{x:4.4,z:0,state:'idle'}],radius:15,clock:0}
 const shot=new Orbit(duo),pre=shot.frame(m,1/60,960,540)
 m.clock=.8;const now=shot.frame(m,1/60,960,540)
 const hs=v=>m.pair.map(p=>v.project(p.x,p.z)[1]-v.project(p.x,p.z,1.84)[1])
 const old=Math.min(...hs(pre)),best=Math.min(...hs(now))
 assert(best>old*1.23,'the distant duel should gain useful, not cosmetic, figure size')
 const v=now,pitch=Math.atan2(v.cy-v.ty,Math.hypot(v.cx-v.tx,v.cz-v.tz))*180/Math.PI
 assert(pitch>0&&pitch<8,'default long shot is an eye-level master, not another overhead')
 for(const p of m.pair){const x=v.project(p.x,p.z,.9)[0]/960;assert(x>.075&&x<.925)}
 // Close to the target is not affected by the new distance gain.
 m.pair[0].x=-1.5;m.pair[1].x=1.5
 const c=new Orbit(duo);m.clock=0;const first=c.frame(m,1/60,960,540);m.clock=1
 const again=c.frame(m,1/60,960,540)
 assert.deepEqual(hs(first),hs(again))
 console.log(duo?'duo':'PvE','8.8-m min height',old.toFixed(1),'→',best.toFixed(1),'px; unchanged 3m master')
}
