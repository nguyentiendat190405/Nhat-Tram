// Regression for real contact cues, legible physical fan gaps, accessibility,
// and one dull guard warning that cannot silence a true parry.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {makeFoleyGate,clip} from './dist/foley.mjs'
import {drawLegacyRare} from './dist/sword-fx.mjs'
import {rangeFX} from './dist/range.mjs'
import {rigMistProject} from './dist/dragon-vapour.mjs'
import {readFileSync} from 'node:fs'
import {Match} from './dist/combat.mjs'
const allow=makeFoleyGate();assert(allow('guard',1));assert(allow('parry',1.001));assert(!allow('guardLow',1.002));assert(!allow('parry',1.004));assert(allow('guardLow',1.13));assert(!allow('guardLow',1.14))
const clipRms=x=>Math.sqrt(x.reduce((r,a)=>r+a*a,0)/x.length)
assert(clipRms(clip('guardLow',.8))<.7*clipRms(clip('parry')))
const rig={group:{position:{x:2,y:3,z:5}},spine:[{p:{x:-3,y:.5,z:1},z:{x:0,y:0,z:1},y:{x:0,y:-1,z:0}},{p:{x:2,y:4,z:-6},z:{x:0,y:1,z:0},y:{x:1,y:0,z:0}}]}
const noop={project:(...n)=>n}
assert.deepEqual(rigMistProject(rig,noop,.5)(0,0,0),[5.5,.5,3.25]);assert.deepEqual(rigMistProject(rig,noop,.5)(12.6,.5,-.5),[2,2.75,5.25])
const req=createRequire(import.meta.url);let cv;try{cv=req('@napi-rs/canvas')}catch{console.log('Audio + exact fitted mist checks passed; native pixels NOT tested');process.exit(0)}
const W=520,H=300,c=cv.createCanvas(W,H).getContext('2d'),v={w:W,h:H,project:(x,z,y=0)=>[50+x*43,150+z*39-y*17,42,7],reduce:false,low:false,dragonPainted:true}
function area(){const px=c.getImageData(0,0,W,H).data;let total=0;for(let i=3;i<px.length;i+=4)total+=+(px[i]>3);return total}
for(const k of [4,5,6,7])for(const q of [.1,.3,.65,1.03,1.25]){
 c.clearRect(0,0,W,H);assert(drawLegacyRare(c,{weapon:k,x:130,y:110,scale:90,progress:q,reduce:true}));assert(area()>8&&area()<800,'local reduced-motion cue: '+k+'/'+q)
}
const weapons=JSON.parse(readFileSync('dist/wardrobe.json')).katana
for(let map=0;map<5;map++){
 const m=new Match(weapons,4,1,()=>.5).open(map,true),a=m.pair[0];a.x=a.z=0;m.input('f',{aim:0})
 c.clearRect(0,0,W,H);rangeFX(c,v,m,['#dd9955','#4488cc'])
 const power=(t,r)=>{const [x,y]=v.project(t,r,.045);return c.getImageData(Math.round(x),Math.round(y),1,1).data[3]}
 for(const t of [5,6.2,7.1]){
  assert(power(t,0)>0&&power(t,t*Math.tan(.32))>0&&power(t,-t*Math.tan(.32))>0,'3 distinct lanes')
  assert(power(t,t*Math.tan(.16))===0&&power(t,-t*Math.tan(.16))===0,'literal empty escape lanes')
 }
}
// True reverse leg must not reuse the outbound art.
const shape=backstroke=>{c.clearRect(0,0,W,H);const w={id:0,weapon:1,ux:1,uz:0,x:4,z:0,width:.98,born:0,backstroke};rangeFX(c,v,{clock:.35,duo:true,pair:[],shows:[],waves:[w]},[]);return Buffer.from(c.getImageData(0,0,W,H).data)}
const A=shape(false),B=shape(true);assert(!A.equals(B))
console.log('V35 VFX: 5 arenas × 3 distances × 3 marked fan branches / 2 clear escape lanes, 20 reduced cues, true return silhouette, fitted rig mist and foley overlap pass.')
// The deployed classic route is a bundle, not the .mjs module: confirm its
// cut marker actually calls the cue in reduce mode before the usual skip.
const source=readFileSync('app.js','utf8'),bundle=readFileSync('dist/app.js','utf8')
assert(/drawLegacyRare\(f,[^\n]+blade:\[a.base,a.tip\]/.test(source)&&!/u > 1\.36 \|\| reduce/.test(source))
// esbuild may rename every local when one import changes. Resolve the cue
// by its stroke and the actual early return by the blade anchor, then run
// the deployed cue against the native implementation pixel for pixel.
const extracted=bundle.match(/function [\w$]+\([^()]{1,180}\)\{[^{}]*?lineWidth\s*=\s*Math.max\(0?\.85,\s*Math.min\(2\.8,[^{}]*?\}/)?.[0]
assert(extracted,'deployed classic quiet cue absent')
const bundledMark=bundle.match(/if\(([^;{}]{1,100}&&[\w$]+\([\w$]+,\{weapon:[^{}]+reduce:([\w$]+),[^{}]+blade:\[([\w$]+)\.base,\3\.tip\]\}\)\|\|\2)\)return;/)
assert(bundledMark,'production early return hides cue')
const painted=(fn)=>{c.clearRect(0,0,W,H);fn();return Buffer.from(c.getImageData(0,0,W,H).data)}
const args={x:11,y:20,scale:91,progress:.65,reduce:true,weapon:7,dir:-1,blade:[[330,100],[250,30]]}
const native=painted(()=>drawLegacyRare(c,args)),bundled=Function('return ('+extracted+')')()
const mirror=painted(()=>bundled(c,['','','#26f4e9',''],-1,args.x,args.y,args.scale,args.progress,args.blade))
assert(native.equals(mirror));assert(c.getImageData(317,89,1,1).data[3]>15)
// The new pearl signal has a genuinely readable dark side on a pale lake.
// Count matte pigment close to the actual hilt, not the total size of a glow.
const {drawCharge}=await import('./dist/contact-ink.mjs')
const palette=['#2c424a','#708d94','#bbd3cf','#f7f0d9'],blade=[[230,140],[267,96]]
const signal=(q)=>{
 c.clearRect(0,0,W,H);c.fillStyle='#b8c6c9';c.fillRect(0,0,W,H)
 const actor={id:0,weapon:7,x:0,z:0,t:q*2.2,ki:q*100};drawCharge(c,c,v,actor,{blade},palette)
 const im=c.getImageData(212,110,51,49).data
 let dark=0;for(let i=0;i<im.length;i+=4){if(im[i]<142&&im[i+1]<154&&im[i+2]<161)dark++}
 return dark
}
const sig=[0,.52,1].map(signal);assert(sig[0]===0&&sig[1]>=9&&sig[2]>sig[1]+5,'charge build at the hand: '+sig);console.log('local matte hilt pixels at start/mid/full:',sig)
