import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {lockSeal,detonate} from './dist/strike-bloom.mjs'
let cv
try{cv=createRequire(import.meta.url)('@napi-rs/canvas')}catch{console.log('Skipped native effects pixels');process.exit(0)}
const w=510,h=300,c=cv.createCanvas(w,h).getContext('2d')
const v={w,h,locked:true,project:(x,z,y)=>[55+x*46,195+44*z-46*y,46,7]}
const a={id:0,x:0,z:0,weapon:7,t:.46,state:'charge',ki:100},b={x:4.1,z:0},m={pair:[a,b]}
const test=draw=>{
 c.clearRect(0,0,w,h);draw()
 return c.getImageData(0,0,w,h).data.filter((p,i)=>i%4===3&&p>20).length
}
const cue=()=>test(()=>lockSeal(c,v,m,a,1,0,0,9,.62))
assert(cue()>150)
v.locked=false;assert.equal(cue(),0);v.locked=true
b.z=2;assert.equal(cue(),0);b.z=0
a.weapon=5;assert.equal(cue(),0,'hole in the crescent')
a.weapon=4;a.state='skill';a.form='f';a.hit=.53
b.x=6;b.z=.98;assert.equal(cue(),0,'between branches')
b.z=6*Math.tan(.32);assert(cue()>150)
a.done=true;assert.equal(cue(),0)
const fx={weapon:7,other:6,id:0,born:1,ux:1,uz:0,contact:{x:4,z:0,h:1}}
const burst=(style,t=.083)=>test(()=>detonate(c,v,{...fx,style},t))
for(const style of ['block','hit','clash','pierce','deflect','break','shatter']){
 assert(burst(style)>550,style)
 assert.equal(burst(style,-.001),0);assert.equal(burst(style,.7),0)
}
assert(burst('hit')>burst('block'));assert.equal(burst('evade'),0)
v.reduce=true;assert.equal(burst('hit'),0)
console.log('Lock follows the actual lane. Seven contact effects, no evade, no extra flash on reduced motion.')
