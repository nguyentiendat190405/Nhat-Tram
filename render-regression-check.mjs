import {productionFighter} from './qa-fighter.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {Orbit,delta} from './dist/view.mjs'
import {Match} from './dist/combat.mjs'
import {readyCast} from './ready-cast-fixture.mjs'
import {makeActor} from './dist/actors.mjs'
import {software} from './dist/skin-cpu.mjs'
import {rangeFX} from './dist/range.mjs'
import * as T from './dist/rig.mjs'
const weapons=JSON.parse(fs.readFileSync('dist/wardrobe.json')).katana
const match=()=>new Match(weapons).open(0,true)
for(let weapon=0;weapon<8;weapon++){
 const m=match(),b=m.pair[1]
 m.duo=false;b.weapon=weapon;readyCast(m,{},1)
 const v=new Orbit().frame(m,1/60,1440,900)
 let warnings=0
 const ctx=new Proxy({fill(){if(this.fillStyle==='#ff4c261f')warnings++}},{get:(o,k)=>o[k]||(()=>{})})
 rangeFX(ctx,{...v,time:0},m,['#ffee88','#ffffff'])
 assert.equal(warnings,1,'incoming cast lane '+weapon)
}
let frames=0
for(const width of [340,390,1500])for(const zoom of [.75,1,1.25])for(const preset of [0,1,2])for(const id of [0,1]){
 const m=match(),cam=new Orbit(),h=844
 cam.zoom=zoom;cam.setPreset(preset,true)
 m.input('dash',{},id)
 for(let j=0;j<85;j++){
  if(j===3)m.input('dash',{},1-id)
  m.step(1/120);m.step(1/120)
  const before=cam.yaw,v=cam.frame(m,1/60,width,h)
  assert(Math.abs(delta(cam.yaw-before))<.12,'camera whip')
  const three=new T.PerspectiveCamera(v.fov,width/h,.06,220)
  three.position.set(v.cz,v.cy,v.cx);three.lookAt(v.tz,v.ty,v.tx);three.updateMatrixWorld()
  for(const a of m.pair)for(const height of [0,1.7]){
   const [x,y]=v.project(a.x,a.z,height)
   assert(x>0&&x<width&&y>0&&y<h,JSON.stringify({width,zoom,preset,id,j,x,y}))
   const p=new T.Vector3(a.z,height,a.x).project(three)
   assert(Math.abs((1+p.x)*width/2-x)<.001&&Math.abs((1-p.y)*h/2-y)<.001)
  }
  frames++
 }
 assert(m.pass)
}
globalThis.self=globalThis
globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}})
const gl=await new T.GLTFLoader().parseAsync(new Uint8Array(fs.readFileSync(productionFighter)).buffer,'')
const s=new T.Scene(),a=makeActor(gl,s,0,weapons[0].color),run=match(),restart=match()
for(let j=0;j<45;j++){
 run.step(1/120,{x:1,run:true});a(run.pair[0],run,1/120,p=>p.toArray())
}
restart.step(1/120)
const next=a(restart.pair[0],restart,1/60,p=>p.toArray())
for(const [,y,x] of next.feet)assert(y<.15&&Math.abs(x-restart.pair[0].x)<.5,'stale IK')
let pixels
const ctx={getImageData:(x,y,w,h)=>ctx.createImageData(w,h),createImageData:(w,h)=>({data:new Uint8ClampedArray(4*w*h)}),putImageData(pic){pixels=new Uint32Array(pic.data.buffer)},drawImage(){}}
globalThis.document={createElement:()=>({getContext:()=>ctx})}
const draw=software(s.children[0],0)
draw(ctx,new Orbit().frame(restart,1/60,1300,800),restart.pair[0],weapons[0].color)
assert(pixels.filter(Boolean).length>1000,'software skin disappeared')
console.log('OK: 8 cast warnings, '+frames+' crossing frames, GL alignment, rig restart, CPU skin')
