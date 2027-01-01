// Test the actual software scene compositor without needing a GPU, using
// instrumented Canvas 2D surfaces. This checks draw targets, not appearance.
import assert from 'node:assert/strict'
import {fallback} from './dist/horizon.mjs'
import {displayURL} from './dist/arena-art.mjs'
let requests=[],surfaces=[]
function make(){
 const cv={width:300,height:150,hidden:true,style:{},calls:[]}
 const fn=new Proxy({canvas:cv,createLinearGradient(){return {addColorStop(){}}},createRadialGradient(){return {addColorStop(){}}},
 createImageData(w,h){return {width:w,height:h,data:new Uint8ClampedArray(w*h*4)}},getImageData(x,y,w,h){return this.createImageData(w,h)},
 drawImage(source,...args){cv.calls.push([source,...args])}}, {get:(o,k)=>k in o?o[k]:()=>{}})
 cv.getContext=()=>fn;surfaces.push(cv);return cv
}
globalThis.document={createElement:make}
globalThis.Image=class{set src(value){this.url=value;requests.push(value)} async decode(){this.width=2398;this.height=1344}}
globalThis.innerWidth=1920;globalThis.innerHeight=1080;globalThis.devicePixelRatio=1
for(let i=0;i<5;i++){
 requests=[];surfaces=[]
 const native=make(),actorCanvas=make(),ctx=actorCanvas.getContext()
 const draw=await fallback(i,native)
 assert.deepEqual(requests.filter(s=>s.startsWith('print-')),[displayURL(i)])
 const v={w:1088,h:612,cx:0,cy:2,cz:-6,tx:0,ty:1.3,tz:0,low:true,compact:true,fov:46,
 project(x,z,y=0){const d=z+30;return [544+x*14,340-y*14+(z*.2),14,d]}}
 // A pristine Canvas defaults to 300×150. The floor buffer must be allocated
 // even when its dimensions already match the first frame (small iframe).
 draw(ctx,{...v,w:300,h:150},{radius:14})
 draw(ctx,v,{radius:14})
 assert.equal(native.hidden,false)
 assert.deepEqual([native.width,native.height],[1920,1080])
 assert.equal(actorCanvas.calls.length,0,'Never stamp a low-res photograph onto the actor buffer')
 // Compact mode must retain every foreground pixel at 1088 x 612.
 const floor=surfaces.find(s=>s!==native&&s.width===1088&&s.height===612)
 assert(floor,'Compact CPU floor lost detail')
 assert(surfaces.some(s=>s.calls.some(([source])=>source.url===displayURL(i))),'Reflection and plate are derived from selected HD photograph')
 assert(native.calls.some(([source])=>source===floor),'Independent low-resolution floor is composed onto native scene')
 assert(native.calls.some(([source])=>source!==floor&&source.width===2398),'HD sky plate stays in the native scene canvas')
 const changed=native.calls.length;assert(changed>0)
 draw(ctx,v,{radius:14});assert.equal(native.calls.length,changed,'Stationary camera does not redraw scenery')
 v.low=false;v.compact=false;v.w=1350;v.h=760
 draw(ctx,v,{radius:14})
 assert.deepEqual([native.width,native.height],[1920,1080])
 assert.deepEqual([floor.width,floor.height],[1350,760])
 for(const [compact,low,budget] of [[true,true,700000],[false,true,1036800],[false,false,1800000]]){
  draw(ctx,{...v,w:1920,h:1080,compact,low},{radius:14})
  assert(Math.abs(floor.width*floor.height-budget)<1800,'floor resolution or work budget regressed')
 }
}
console.log('PASS: all 5 software maps; selected texture only, native 1080p scene, independent 700k/1037k/1800k-pixel floor, reflection texture and stationary cache.')
