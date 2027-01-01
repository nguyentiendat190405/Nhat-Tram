import assert from 'node:assert/strict'
import {swordEffects} from './dist/sword-fx.mjs'
import {swordImpact} from './dist/stage.mjs'
import {rangeFX} from './dist/range.mjs'

let depth=0,fills=0,lines=0,full=0
const v={w:640,h:360,scale:100,project:(x,z,y)=>[320+x*100,280-100*y,100,4+z]}
const c=new Proxy({
 save(){depth++},restore(){depth--},globalAlpha:1,
 createRadialGradient:()=>c,createLinearGradient:()=>c,
 fill(){fills++},lineTo(x,y){assert(Number.isFinite(x+y));lines++},
 fillRect(x,y,w,h){if(!x&&!y&&w===v.w&&h===v.h)full++}
},{get:(o,k)=>o[k]??((...coords)=>{
 for(const n of coords)if(typeof n==='number')assert(Number.isFinite(n),String(k))
})})
const fx=swordEffects()
const a={id:0,x:0,z:0,hit:.116,chain:0,state:'cut'}
const clear=()=>{assert.equal(depth,0);fills=lines=full=0}
for(const reduced of [true,false])for(const hz of [10,15,20,30,60])for(let i=0;i<8;i++){
 a.weapon=i;fx.clear()
 function frame(t,x,z,dt=1/hz){
  clear();a.t=t
  const bladeWorld=[[0,0,1],[x,z,1.25]]
  fx.draw(c,c,v,[a],[{bladeWorld}],dt,0,reduced,true)
  return fills
 }
 const start=Math.max(.05,1/hz)
 assert.equal(frame(start,-.96,-.84),0)
 const end=start+1/hz
 const fraction=Math.min(1,20/hz)
 assert(frame(end,-.96+1.57*fraction,-.84+.92*fraction)>0,'fast swing at '+hz+' Hz, blade '+i)
 assert.equal(frame(end,.7,.1,.17),0,'never bridge a stalled frame')
 fx.clear()
 frame(.08,-.3,-.4)
 v.freeze=.1
 const contact=frame(.12,.44,.13)
 assert(contact>0,'capture final pose on first frozen frame')
 assert.equal(frame(.12,.44,.13),contact,'preserve hit-stop')
 v.freeze=0
 fx.clear()
 assert.equal(frame(.025,-1,-.83),0,'silent pre-release')
 if(hz===10)assert(frame(.125,.63,.08)>0,'capture input landing mid-frame')
}
// Carrying a drawn blade at speed must not paint a slash. Only the
// actual pivot of the katana produces one. Verify both projection paths.
for(const world of [true,false]){
 fx.clear()
 Object.assign(a,{state:'rush',wind:.047,done:false,t:.071})
 for(let j=0;j<7;j++){
  clear()
  a.x=j*.37;a.t+=1/60
  const pose=[[a.x+.15,0,1],[a.x+.79-(j===6?.65:0),.04,1.32]]
  const point={base:v.project(a.x,0,0),blade:pose.map(p=>v.project(...p))}
  if(world)point.bladeWorld=pose
  fx.draw(c,c,v,[a],[point],1/60,0,false,false)
  assert.equal(fills>0,j===6,'only a pivot should leave a blade trail in a rush')
 }
}
Object.assign(a,{state:'idle',x:0})
const colors=['#ff7766','#88bbff']
const m={pair:[a,{id:1,x:0,z:0}],winner:0,end:0,shows:[],waves:[],clock:0,duo:true}
function contact(reduced=false){
 clear();swordImpact(c,v,m,colors,reduced,[{blade:[[0,0],[45,31]]}])
 assert.equal(depth,0)
 return fills
}
const close=contact()
assert(close>0&&contact(true)<close)
assert.equal(full,0)
m.shows=[{style:'hit'}]
assert.equal(contact(),0,'ranged hit must never receive a second melee finish')
m.shows=[];m.pass=true
assert.equal(contact(),0)
m.cinema={id:0,t:0,block:true,x:0,z:0}
const burst=contact()
assert(burst>4&&lines>8,'first frame throws sparks')
assert(contact(true)<burst)
assert.equal(full,0)
m.cinema.z=-5
assert.equal(contact(),0,'behind the near plane')
m.cinema.z=0;m.cinema.block=false
assert(contact()>0)
m.cinema.t=.45
assert.equal(contact(),0,'finished cinematic')
for(const style of ['hit','clash','deflect','shatter','block']){
 clear()
 m.shows=[{id:0,style,born:0,x:0,z:0,ux:1,uz:0,weapon:3,other:7}]
 rangeFX(c,v,m,colors)
 assert(fills>0&&fills<=40,'batch the shard fan for '+style)
 assert.equal(depth,0)
}
console.log('80 sweep cases, first frozen frame, contact ownership, near clipping, reduced motion and shard budgets OK')
