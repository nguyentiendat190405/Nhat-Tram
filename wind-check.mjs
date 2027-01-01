import assert from 'node:assert/strict'
import {movingInk} from './dist/wind-ink.mjs'
import {palette,setup,paintStrokes} from './dist/blade-art.mjs'
import * as T from './dist/rig.mjs'

// Verify projected geometry, including at an oblique angle, independently of AA.
let depth=0,shift=0,paint=[]
const c=new Proxy({
 save(){depth++},restore(){depth--},
 fill(){paint.push(this.fillStyle)},
 createRadialGradient(){return {addColorStop(i,col){assert.match(col,/^#[a-f0-9]{6}([a-f0-9]{2})?$/)}}}
},{get(o,k){return o[k]??((...args)=>{
 for(const a of args)if(typeof a==='number')assert(Number.isFinite(a),String(k))
})}})
const v={w:840,h:480,project:(x,z,y)=>[shift+x*90-z*30+218,371-y*120+z*44,120,5+z]}
const scene=new T.Scene(),draw=setup(T,scene,{compile(){}},new T.PerspectiveCamera())
for(let weapon=0;weapon<8;weapon++){
 const pigment=palette[weapon],ink=[...pigment,'#ffffff']
 const m={clock:.08,shows:[{style:'heel',weapon,x:1,z:1,ux:1,uz:0,born:0}]}
 draw(m,{})
 assert(!scene.children[0].visible,'a physical kick must not emit the blade-score GPU spell')
 paint=[]
 paintStrokes(c,v,m)
 assert.deepEqual(paint,[],'Canvas must not draw an extra magical circle/slash under a kick')
 for(const state of ['idle','rush','flip','slip','skill','kick','recoil']){
  const a={weapon,state,hit:.206,duration:.505,step:.29,run:1,walk:1,x:0,z:1,ux:1,uz:0,stepX:7,stepZ:0,dx:2,dz:1,whoosh:true,swept:1.31,slide:{x:-1,z:1}}
  const render=(h,t,low=false,reduce=false)=>{
   a.t=t
   const feetWorld=[[0,1,.09],[t*6,.82,t*6]]
   const spot={feetWorld,feet:feetWorld.map(p=>v.project(...p)),base:[200,370],head:[205,189],blade:[[227,271],[380,244]]}
   paint=[]
   movingInk(c,c,v,a,spot,h,120,low,reduce,ink)
   assert.equal(depth,0)
   return paint
  }
  const h={clock:1}
  render(h,.09);h.clock+=.07
  const mark=render(h,.16)
  if(state==='kick'){
   assert(!mark.includes(ink[1]),'bare kick cannot spawn a weapon-coloured blade')
   // A body hit still has its separate world-space contact gate in pressure-contacts-check.
  }else assert(mark.includes(ink[1]),state)
  // Repainting in hit-stop must not alter the stroke or deposit extra steps.
  assert.deepEqual(render(h,.16),mark)
  if(state!=='kick')assert.equal(render({clock:1},.16,true,true).length,0)
  if(state==='idle'){
   for(let j=0;j<30;j++){
    a.step=(a.step+.5)%1
    render(h,.16+j*.01,true)
    assert(h.marks.length<=5)
   }
   a.stepX=0;shift+=10;h.clock+=.5
   assert.equal(render(h,.7).length,0)
  }
 }
}
console.log('8 blade palettes, no phantom GPU/CPU heel score, sprint/stop, dash, flip, slip, recoil, charge, kick and hit-stop passed')
