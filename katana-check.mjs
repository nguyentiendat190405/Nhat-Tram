import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {forge} from './dist/katana-detail.mjs'
const require=createRequire(import.meta.url)
try{require.resolve('@napi-rs/canvas')}catch{
 console.log('Skip coating pixels without @napi-rs/canvas')
 process.exit(0)
}
const {createCanvas}=require('@napi-rs/canvas')
const c=createCanvas(260,230),ctx=c.getContext('2d')
let samples=0
for(const state of ['idle','cut','skill','rush','flip'])for(const reduce of [true,false]){
 for(const angle of [-1.55,-.35,.71,2.9]){
  const v={reduce,low:reduce,w:c.width,h:c.height}
  const frames=new Set()
  for(let weapon=0;weapon<8;weapon++){
   const point=t=>[122+97*t*Math.cos(angle),109+97*t*Math.sin(angle)]
   const spot={blade:[point(0),point(1)],bladeMid:point(.5)}
   ctx.clearRect(0,0,c.width,c.height)
   const render=time=>forge(ctx,v,{clock:time},{state,weapon},spot,128)
   render(.12)
   const pixels=c.toBuffer('image/png').toString('base64')
   frames.add(pixels)
   if(reduce){
    ctx.clearRect(0,0,c.width,c.height)
    render(1.01)
    assert.equal(c.toBuffer('image/png').toString('base64'),pixels)
   }
   assert.equal(ctx.globalAlpha,1)
   samples++
  }
  assert.equal(frames.size,8)
 }
}
console.log('Distinct blade finishes, reduced-motion stability:',samples)
