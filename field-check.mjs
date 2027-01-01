import * as T from './dist/rig.mjs'
import {radii,Match} from './dist/combat.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const node=()=>({style:{},addEventListener(k,fn){if(k==='load')queueMicrotask(()=>fn.call(this))},removeEventListener(){},getContext(){return new Proxy({},{get:(o,k)=>k==='createLinearGradient'||k==='createRadialGradient'?()=>({addColorStop(){}}):()=>{}})}})
globalThis.document={createElementNS:node,createElement:node}
const weapons=JSON.parse(fs.readFileSync('dist/wardrobe.json')).katana
for(let i=0;i<5;i++){
 const scene=new T.Scene(),m=new Match(weapons).open(i)
 const field=await T.createField(scene,i,radii[i])
 const camera=new T.PerspectiveCamera(50,1,.05,220)
 for(let j=0;j<60;j++){camera.position.set(6*Math.cos(j),2,6*Math.sin(j));field(m,j*.016,camera,j>24,false)}
 scene.updateMatrixWorld(true)
 const reflector=scene.children.find(o=>o.isReflector)
 assert(reflector.material.uniforms.boards.value)
 assert(reflector.material.fragmentShader.includes('vec3 wood'))
 assert(!reflector.material.fragmentShader.includes('vec4 base = texture2DProj'))
 let count=0
 for(const x of scene.children){
  if(x.instanceMatrix){assert(x.instanceMatrix.array.every(Number.isFinite));count+=x.count}
  assert(x.matrixWorld.elements.every(Number.isFinite))
 }
 console.log(i,count,'instances')
 assert(count>570)
}
