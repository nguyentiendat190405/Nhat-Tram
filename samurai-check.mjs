import assert from 'node:assert/strict'
import fs from 'node:fs'
import * as T from './dist/rig.mjs'
import {makeActor} from './dist/actors.mjs'
import {Match} from './dist/combat.mjs'
globalThis.self=globalThis
globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}})
const gl=await new T.GLTFLoader().parseAsync(new Uint8Array(fs.readFileSync('dist/yen-v33.glb')).buffer,'')
const weapons=JSON.parse(fs.readFileSync('dist/wardrobe.json')).katana
const scene=new T.Scene(),actor=makeActor(gl,scene,0,'#dafafe')
// Check rendered anatomy on the skinned character, not a proxy hitbox.
const model=scene.children[0]
const pos=n=>model.getObjectByName(n.startsWith('_')?n.slice(1):'mixamorig'+n).getWorldPosition(new T.Vector3())
const wrist=side=>{
 const hand=pos(side+'Hand')
 return hand.clone().sub(pos(side+'ForeArm')).angleTo(pos(side+'HandMiddle1').sub(hand))*180/Math.PI
}
const peaks={Right:0,Left:0}
let samples=0
for(const side of [0,1])for(const state of ['ready','vertical','horizontal','run']){
 const dirs=state==='run'?8:1
 for(let i=0;i<dirs;i++){
  const m=new Match(weapons).open(2,true),a=m.pair[side],forward=side?-1:1
  const theta=i*Math.PI/4,x=Math.cos(theta),z=Math.sin(theta)
  a.vertical=state==='vertical'
  const keys=state==='run'?{x,z,run:true}:{guard:state!=='ready'}
  const input=side?{two:keys}:keys
  for(let frame=0;frame<44;frame++){
   m.step(1/120,input);m.step(1/120,input)
   const shot=actor(a,m,1/60,p=>p)
   if(frame<12)continue
   const socket=pos('_Socket_Katana'),line=pos('_Edge_End').sub(socket).normalize()
   assert(shot.feetWorld.every(([x,z,y],j)=>shot.feet[j].distanceTo(new T.Vector3(z,y,x))<1e-6))
   for(const side of ['Right','Left'])peaks[side]=Math.max(peaks[side],wrist(side))
   samples++
   if(state==='ready'){
    const pads=['LeftHandMiddle1','RightHandMiddle1'].map(k=>pos(k))
    const d=pads[0].distanceTo(pads[1]);assert(d>.095&&d<.245,'both hands visibly separated along the grip')
    for(const p of pads){const off=p.sub(socket);assert(off.addScaledVector(line,-off.dot(line)).length()<.065,'knuckle must close on the handle')}
    assert(line.z*forward>.78&&socket.y>pos('Hips').y+.08&&socket.y<pos('Neck').y,'ready point reads ahead, hands below collar')
   }else if(state==='run'){
    assert(line.x*z+line.z*x<-.78,'katana trails travel')
    assert(Math.abs(socket.y-pos('Hips').y)<.155,'run with hilt at belt')
   }else{
    const gap=pos('LeftHand').distanceTo(pos('RightHand'))
    assert(gap>.11&&gap<.235,'two distinct grips on hilt')
    assert(state==='vertical'?line.y>.77:Math.abs(line.x)>.9&&socket.y>pos('Head').y+.08,'parry axis')
   }
  }
 }
}
console.log({samples,peaks})
assert(peaks.Right<50&&peaks.Left<35,'wrist hyperextension')
