import {readFileSync as read} from 'node:fs'
import assert from 'node:assert/strict'
import {productionFighter} from './qa-fighter.mjs'
import {frames,GLTFLoader} from './dist/rig.mjs'
import steps from './dist/step-atlas.mjs'
import {atlasDyes,applyCostumePalette} from './dist/costume-palette.mjs'
import {basename} from 'node:path'
const file=basename(productionFighter.pathname)
for(const f of ['duel.js','dist/duel.js']){
 const source=read(f,'utf8')
 assert(source.includes(file)&&!source.includes("loadAsync('yen.glb')")&&!source.includes('loadAsync("yen.glb")'))
}
assert.deepEqual(frames,JSON.parse(read('frames.json')))
globalThis.self=globalThis
globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}})
const gl=await new GLTFLoader().parseAsync(new Uint8Array(read(productionFighter)).buffer,'')
assert.deepEqual(gl.animations.map(a=>a.name),['Vermilion','Jade'])
for(let i=0;i<6;i++){
 applyCostumePalette(gl.scene,i)
 const colors={}
 gl.scene.traverse(o=>{if(o.isMesh)colors[o.material.name]='#'+o.material.color.getHexString()})
 assert.deepEqual([colors['Y33 Aizome'],colors['Y33 Shu']],atlasDyes(i))
}
let total=0
for(const [name,page] of Object.entries({...frames,...steps})){
 const data=read('dist/'+name+'.webp')
 assert.equal(data.toString('ascii',12,16),'VP8L')
 const bits=data.readUInt32LE(21),width=(bits&16383)+1,height=((bits>>>14)&16383)+1
 for(const [idx,rec] of page.entries()){
  const [x,y,w,h]=rec
  assert(w<=648&&h<=648&&w>0&&h>0&&x>=0&&y>=0&&x+w<=width&&y+h<=height)
  if(name.startsWith('y')){
   const frame=Number(name[2])*48+idx
   const accent={72:3.01,103:4.3,128:5.32,160:6.655,186:7.755,264:10.98,289:12.042}
   assert(Math.abs(rec[15]-(accent[frame]??frame/24))<1e-6)
  }
  total++
 }
}
assert.equal(total,1040)
console.log(file,total,'frames, 6 coordinated dye sets and 2 matching clips')

// Run the viewer's actual page-selection code with controlled image latency.
const source=read('duel.js','utf8')
const block=source.slice(source.indexOf(' const cache=new Map()'),source.indexOf(' draw.available=available'))
const AsyncFunction=Object.getPrototypeOf(async function(){}).constructor
const openCache=new AsyncFunction('Image','pages','spans','idx','t',block+';return {available,select:i=>idx=i}')
const loads=[]
class Sheet{
 decode(){return new Promise(resolve=>loads.push(resolve))}
}
const pages={}
const pending=openCache(Sheet,pages,[[null,0,14],[null,3.38,5.21]],0,0)
async function flush(){loads.splice(0).forEach(resolve=>resolve());await new Promise(resolve=>setImmediate(resolve))}
await flush()
const viewer=await pending
await flush()
assert.deepEqual(Object.keys(pages).sort(),['y00','y01','y10','y11'])
assert.equal(viewer.available(4.21),false)
assert.equal(viewer.available(12.6),false)
await flush()
assert(viewer.available(12.6))
await flush()
assert.deepEqual(Object.keys(pages).sort(),['y00','y06','y10','y16'])
viewer.select(1)
assert(!viewer.available(3.38))
await flush()
assert(viewer.available(3.38))
await flush()
assert(viewer.available(4.5))
assert.deepEqual(Object.keys(pages).sort(),['y01','y02','y11','y12'])
console.log('Delayed page decoding and interrupted seek passed')
