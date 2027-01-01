import assert from 'node:assert/strict'
import fs from 'node:fs'
import {Match} from './dist/combat.mjs'
import {renderer} from './dist/actors.mjs'
const images=new Set()
globalThis.Image=class {
 async decode(){assert.ok(fs.statSync('dist/'+this.src).size>10000);images.add(this.src)}
}
const draws=[],poses=[]
const ctx={clearRect(){},getImageData(){return {data:[]}},putImageData(){},drawImage(im){assert.ok(im);if(im.src)draws.push(im.src)},save(){},restore(){},translate(){},scale(){},rotate(){},transform(...m){poses.push(m)}}
const canvas={getContext:kind=>kind==='2d'?ctx:null}
globalThis.document={createElement:()=>canvas}
const draw=await renderer(canvas,[0,4],[])
const m=new Match(JSON.parse(fs.readFileSync('wardrobe.json')).katana)
const test=()=>{
 const pos=draw(m,.016,{w:1024,h:768,mid:0,scale:240,baseline:615,depth:0,tilt:.15})
 assert.ok(pos.flatMap(p=>Object.values(p)).flat(2).every(Number.isFinite))
}
test()
assert.deepEqual(draws,['steps4.webp','steps4.webp'])
m.pair[1].state='guard';test();assert.equal(draws.at(-1),'y10.webp')
m.pair[1].state='idle'
await draw.ready
for(let i=0;i<220;i++){m.clock=i*.02;test()}
for(const state of ['idle','guard'])for(let i=0;i<8;i++)for(let j=0;j<24;j++){
 Object.assign(m.pair[0],{state,walk:1,gait:i,step:j/24,vertical:i<4})
 test()
}
Object.assign(m.pair[0],{state:'stun',t:.10,duration:.30,walk:0,reaction:{role:'receive',kind:'kick',ux:1,uz:0,t:0,duration:.34}})
const noWarp=poses.length;test();assert.equal(poses.length,noWarp,'hold painted contact frame during stop')
m.pair[0].reaction.t=.082;test();assert(poses.length===noWarp+1&&Math.abs(poses.at(-1)[2])>.10&&poses.at(-1)[3]<.88,'atlas shows directional body recoil with shoe base planted')
assert.ok(draws.includes('steps5.webp'))
assert.equal(images.size,22)
console.log('OK, atlas references and coordinates')
