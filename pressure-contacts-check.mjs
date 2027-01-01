// Pixel-level, same seed/view/time. Semantic and contrast checks complement (not replace)
// production paint, actual replay inputs, 3D hardware checks and manual judgement.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
const require=createRequire(import.meta.url);let cv
try{cv=require('@napi-rs/canvas')}catch{console.log('Skipped pressure pixel test: native Canvas unavailable.');process.exit(0)}
globalThis.Image=cv.Image
const {rangeFX}=await import('./dist/range.mjs'),{widths}=await import('./dist/combat.mjs')
const W=480,H=272,c=cv.createCanvas(W,H).getContext('2d'),v={w:W,h:H,cx:1.3,cz:5,low:false,reduce:false,project:(x,z,h=.0)=>[W*.5+59*(x*.94-z*.32),H*.5-62*(h-.94)+14*(x*.32+z*.94),62,5.4]}
const id=0,fx=(style,point)=>({style,id,weapon:7,other:3,born:0,x:0,z:8,ux:1,uz:0,contact:point})
const m=(time=.10)=>({clock:time,pair:[],waves:[],shows:[],duo:true})
const pixels=()=>c.getImageData(0,0,W,H).data
for(const style of ['hit','block','clash','deflect','break','shatter','pierce','evade']){
 c.clearRect(0,0,W,H);rangeFX(c,v,{...m(),shows:[fx(style,{x:0,z:0,h:1.18})]},[])
 const rgba=pixels(),P=v.project(0,0,1.18),Q=v.project(0,8,.97)
 let correct=0,ghost=0,dark=0
 for(let j=0;j<W*H;j++){if(rgba[j*4+3]<22)continue;const x=j%W,y=Math.floor(j/W)
 if(Math.hypot(x-P[0],y-P[1])<42)correct++
 if(Math.hypot(x-Q[0],y-Q[1])<30)ghost++
 if(rgba[j*4]+rgba[j*4+1]+rgba[j*4+2]<21)dark++}
 if(style==='evade')assert.equal(correct,0,'no hit decoration on an evade')
 else assert(correct>6,'real contact must paint at its body/edge/world point: '+style)
 assert.equal(ghost,0,'no old caster/body midpoint flash: '+style);assert(dark<W*H*.008)
}
let checks=0
for(let weapon=0;weapon<8;weapon++)for(const chain of [0,1]){
 const masks=[]
 for(const form of ['f','r']){
  c.clearRect(0,0,W,H)
  const wave={id,weapon,form,chain,x:0,z:0,ux:1,uz:0,width:widths[weapon],born:.04}
  rangeFX(c,v,{...m(.29),waves:[wave]},[])
  const px=pixels(),mask=new Uint8Array(W*H)
  for(let j=0;j<mask.length;j++)mask[j]=+(px[4*j+3]>89)
  assert(mask.some(a=>a),'nonempty '+weapon+' '+form);masks.push(mask)
 }
 let same=0,total=0;for(let j=0;j<W*H;j++){if(masks[0][j]||masks[1][j])total++;if(masks[0][j]&&masks[1][j])same++}
 assert(same/total<.89,'F and R must have distinct silhouettes, not different tints '+weapon)
 checks++
}
console.log('8 contact semantics on true world point (evade paint=0); '+checks+' independent F/R same-angle alpha-mask comparisons.')
const {movingInk}=await import('./dist/wind-ink.mjs'),{contactInk}=await import('./dist/contact-ink.mjs')
const footWorld=[[-1.13,-.22,.03],[.71,.09,1.18]],sole=v.project(...footWorld[0]),shoe=v.project(...footWorld[1]),center=v.project(.86,.13,1.16)
const footActor={id:0,weapon:7,state:'kick',x:-.83,z:0,ux:1,uz:0,t:.14,hit:.16},spot={feetWorld:footWorld,feet:[sole,shoe],base:v.project(footActor.x,0,0),head:v.project(footActor.x,0,1.7)}
const countNear=(img,P,radius)=>{let n=0;for(let j=0;j<W*H;j++)if(img[4*j+3]>14&&Math.hypot(j%W-P[0],(j/W|0)-P[1])<radius)n++;return n}
c.clearRect(0,0,W,H);movingInk(c,c,v,footActor,spot,{clock:1},62,false,false,['#05204e','#047fb5','#26f4e9','#ecffff'])
let data=pixels();assert(countNear(data,sole,25)>4,'dust must originate at actual supporting foot');assert.equal(countNear(data,shoe,26),0,'a kicking foot cannot emit an air slash')
const impact=contactInk();c.clearRect(0,0,W,H)
assert.equal(impact.add({kind:'miss'},footActor,spot,spot),false);impact.draw(c,c,v,.016,false,false)
assert.equal(countNear(pixels(),center,40),0,'missing a kick cannot make a contact')
const E={kind:'kick',impact:'kick',sourceId:0,targetId:1,contact:{x:.86,z:.13,h:1.16},ux:1,uz:0,id:0}
assert(impact.add(E,footActor,spot,spot));assert(impact.add(E,footActor,spot,spot))
impact.draw(c,c,v,.016,false,false);data=pixels();assert(countNear(data,center,18)>3);assert.equal(countNear(data,sole,24),0,'confirmed kick cannot add unrelated floor energy')
console.log('Bare kick: support-foot dust, no attack-foot ribbon, miss blank, real body-point mark only.')
