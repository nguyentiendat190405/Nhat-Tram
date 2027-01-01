import {productionFighter} from './qa-fighter.mjs'
import {makeActor} from './dist/actors.mjs'
import * as T from './dist/rig.mjs'
import {Match} from './dist/combat.mjs'
import fs from 'node:fs'
globalThis.self=globalThis
globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}})
const gl=await new T.GLTFLoader().parseAsync(new Uint8Array(fs.readFileSync(productionFighter)).buffer,'')
const weapons=JSON.parse(fs.readFileSync('wardrobe.json')).katana
let m=new Match(weapons);m.cpu=false
const actor=makeActor(gl,new T.Scene(),4,'#ffee88')
for (let key of ['cut','e','r','q','q','fall']){
 const a=m.pair[0]
 if(key==='fall')a.state=key
 else m.input(key,{x:key==='q'&&m.clock>8?-1:0})
 for(let n=0;n<130;n++){
  m.step(1/60)
  const s=actor(a,m,1/60,p=>p.toArray())
  if(Object.values(s).flat(2).some(v=>!Number.isFinite(v)||Math.abs(v)>7))throw Error('invalid rig')
  if(n===14||n===53)console.log(a.state,...s.blade[1].map(x=>x.toFixed(2)))
 }
}
const scene=new T.Scene()
const actors=[0,1].map(i=>makeActor(gl,scene,4+i,'#e1ffff'))
m=new Match(weapons);m.cpu=false;m.lock()
for(let i=0;i<80;i++){
 m.step(1/60,{held:true})
 const project=p=>[p.x,p.y,p.z]
 const pair=m.pair.map((a,j)=>actors[j](a,m,1/60,project))
 if(m.bind){
  const [left,right]=pair.map(a=>a.blade)
  if(left[0][2]>right[0][2]||left[1][2]<right[1][2])throw Error('Blade gap '+i)
 }
}
