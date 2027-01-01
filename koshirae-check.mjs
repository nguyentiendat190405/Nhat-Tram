import {productionFighter} from './qa-fighter.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import * as T from './dist/rig.mjs'
import {makeActor} from './dist/actors.mjs'
import {Match} from './dist/combat.mjs'
globalThis.self=globalThis
globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}})
const gl=await new T.GLTFLoader().parseAsync(new Uint8Array(fs.readFileSync(productionFighter)).buffer,'')
const weapons=JSON.parse(fs.readFileSync('dist/wardrobe.json')).katana
const scene=new T.Scene(),adapters=[0,1].map(i=>makeActor(gl,scene,i,'#ffffff'))
const [one,two]=scene.children
const item=(id,root=one)=>root.getObjectByName('Forged_'+id)
const lacquer=(root=one)=>item('saya',root).material.color.getHex()
const parts=['steel','guard','base','wrap','collar','ring','saya','silk','trim','art0']
const all=[],unique=new Set(),inlays=new Set()
one.traverse(o=>{if(o.userData.fitting)all.push(o)})
assert.equal(all.length,parts.length)
for(const name of parts){
 const o=item(name)
 assert(o&&o.isMesh)
 assert(o.material!==item(name,two).material)
 assert.equal(o.geometry,item(name,two).geometry)
}
const sword=one.getObjectByName('Katana')
assert(sword.children.every(o=>o.name.startsWith('Edge_')||o.userData.fitting),'old mesh left on sword')
const steel=item('steel'),p=steel.geometry.attributes.position
let tip=new T.Vector3()
for(let i=0;i<p.count;i++)if(p.getY(i)>tip.y)tip.fromBufferAttribute(p,i)
const original=lacquer(two)
let floor=Infinity
for(let i=0;i<weapons.length;i++){
 const m=new Match(weapons,i).open(2,true),a=m.pair[0]
 a.weapon=i
 for(let n=0;n<92;n++){
  if(n===24)m.input('q',{x:-1})
  const move=n<18?{guard:true}:n>65?{x:1,run:true}:{}
  m.step(1/120,move);m.step(1/120,move)
  adapters[0](a,m,1/60,v=>v.toArray())
  const probe=tip.clone().applyMatrix4(steel.matrixWorld)
  assert(probe.distanceTo(one.getObjectByName('Edge_End').getWorldPosition(new T.Vector3()))<.002,'visual tip off marker')
  const cap=new T.Vector3(0,.798,-.051).applyMatrix4(item('saya').matrixWorld)
  floor=Math.min(floor,cap.y)
 }
 assert.equal(original,lacquer(two))
 unique.add(lacquer());inlays.add(item('art0').geometry)
 assert(all.every(o=>o.userData.finish===i))
}
assert.equal(unique.size,weapons.length)
assert.equal(inlays.size,weapons.length)
assert(floor>=0,'sheath passes through ground')
console.log('Katana rig:',unique.size,'finishes, sheath clearance',floor.toFixed(3),'m')
