import assert from 'node:assert/strict'
import {swordEffects} from './dist/sword-fx.mjs'

// Record just the painted fills and coordinates, independently of browser AA.
const fx=swordEffects()
let paint,depth=0,shift=0
const c=new Proxy({
 globalAlpha:1,save(){depth++},restore(){depth--},
 createLinearGradient(){return {colors:[],addColorStop(_,s){this.colors.push(s)}}},createRadialGradient(){return {addColorStop(){}}},
 fill(){paint.push(typeof this.fillStyle==='string'?this.fillStyle:this.fillStyle.colors[0])}
},{get(o,k){return o[k]??((...args)=>{
 for(const a of args)if(typeof a==='number')assert(Number.isFinite(a),String(k))
})}})
const v={scale:100,project:(x,z,y)=>[shift+x*100,180-y*100,100,4+z],freeze:0}
const a={id:0,dir:1,radius:12,x:0,z:0,weapon:0,state:'cut',hit:.116,t:.05,chain:0}
function frame(x,dt=1/60,low=false,reduce=false){
 paint=[]
 const bladeWorld=[[0,0,1],[x,.3,1.2+.2*Math.sin(x*3)]]
 const blade=bladeWorld.map(s=>v.project(...s).slice(0,2))
 fx.draw(c,c,v,[a],[{blade,bladeWorld}],dt,0,reduce,low)
 assert.equal(depth,0)
 return paint
}
// A camera sweep must never produce a trail when the blade is stationary.
for(let i=0;i<10;i++){shift+=60;assert.equal(frame(.55).length,0)}
const results=new Set()
for(let k=0;k<8;k++){
 a.weapon=k
 for(const low of [false,true])for(const reduce of [false,true]){
  fx.clear()
  a.state='cut';a.chain=0;a.t=.05
  assert.equal(frame(.2).length,0)
  assert(frame(.44,1/60,low,reduce).length>0)
  const stroke=frame(.84,1/60,low,reduce)
  assert(stroke.length>0);results.add(stroke[0].slice(0,7))
  v.freeze=.05
  assert.deepEqual(frame(.84,.15,low,reduce),stroke)
  v.freeze=0
  a.chain=1
  assert.equal(frame(.47).length,0,'new cut should not bridge the old tip')
  assert.equal(frame(3.6).length,0,'teleport')
  a.state='idle';assert.equal(frame(.43,.18).length,0)
  a.state='skill';a.hit=.52;a.done=false;a.chain=0
  for(let j=0;j<=35;j++){
   a.t=j/60;a.done=a.t>=a.hit
   a.x=.7*a.t;frame(.52+a.t,.016,low,reduce)
  }
  a.hit=.116
 }
}
assert.equal(results.size,8)
console.log('OK: 8 steel palettes, camera invariance, freeze, chain split, reset, reduced FX and windups')
