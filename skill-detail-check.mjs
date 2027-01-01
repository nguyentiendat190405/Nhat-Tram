// Pixel regressions for the local cast and the independently travelling blade.
// Run beside range-art-check.mjs with @napi-rs/canvas available.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
import {readyCast} from './ready-cast-fixture.mjs'
import {Match,widths} from './dist/combat.mjs'
import {Orbit} from './dist/view.mjs'
import {paintStrokes} from './dist/blade-art.mjs'
import {rangeFX} from './dist/range.mjs'
const require=createRequire(import.meta.url)
try{require.resolve('@napi-rs/canvas')}catch{
 console.log('Skipped skill pixel tests. Install @napi-rs/canvas to run them.')
 process.exit(0)
}
const {createCanvas}=require('@napi-rs/canvas')
const weapons=JSON.parse(readFileSync('dist/wardrobe.json')).katana
const W=720,H=408,c=createCanvas(W,H).getContext('2d')
function view(m,angle,low,reduce){
 const orbit=new Orbit(angle===1)
 orbit.setPreset(angle===2?2:0,true)
 return {...orbit.frame(m,1/120,W,H),time:m.clock,low,reduce}
}
function castArea(m,cast,low,reduce){
 const v=view(m,0,low,reduce)
 let count=0
 for(let j=0;j<25;j++){
  c.clearRect(0,0,W,H)
  paintStrokes(c,v,{clock:cast.born+j/60,shows:[cast]})
  const px=c.getImageData(0,0,W,H).data
  for(let i=3;i<px.length;i+=4)if(px[i]>64)count++
 }
 return count
}
function waveShape(m,wave,angle,reduce){
 const v=view(m,angle,angle===2,reduce)
 c.clearRect(0,0,W,H)
 rangeFX(c,v,{clock:m.clock,pair:[],duo:true,waves:[Object.freeze({...wave})],shows:[]},[])
 const [x,y]=v.project(wave.x,wave.z,.9)
 const size=240,px=c.getImageData(Math.round(x)-120,Math.round(y)-120,size,size).data
 const mask=new Uint8Array(size*size)
 let area=0,lit=0,left=size,top=size,right=0,bottom=0
 for(let i=0;i<mask.length;i++)if(px[i*4+3]>170){
  const x=i%size,y=Math.floor(i/size)
  left=Math.min(left,x);right=Math.max(right,x)
  top=Math.min(top,y);bottom=Math.max(bottom,y)
  mask[i]=1;area++
  if(.21*px[i*4]+.72*px[i*4+1]+.07*px[i*4+2]>150)lit++
 }
 assert(area>0)
 if(wave.weapon===5&&angle===2){
  // Sample in the exact projected transverse/travel axes, not screen X/Y. A camera looking
  // sideways legitimately sees two horns one above the other; no weak/rotated alpha threshold.
  const A=v.project(wave.x,wave.z,.91),B=v.project(wave.x-wave.ux*wave.width*.1,wave.z-wave.uz*wave.width*.1,.91)
  const t=Math.atan2(-(A[0]-B[0]),A[1]-B[1]),co=Math.cos(t),si=Math.sin(t)
  const project=(x,y)=>[x*co+y*si,-x*si+y*co],undo=(u,h)=>[u*co-h*si,u*si+h*co]
  let L=Infinity,R=-Infinity,T=Infinity,D=-Infinity
  for(let i=0;i<mask.length;i++)if(mask[i]){const [u,y]=project(i%size,Math.floor(i/size));L=Math.min(L,u);R=Math.max(R,u);T=Math.min(T,y);D=Math.max(D,y)}
  assert(D-T>.6*(R-L),'high-angle moon became a flat line')
  const at=(arr,u)=>{const [x,y]=undo(L+(R-L)*u,T+.70*(D-T));return arr[Math.round(y)*size+Math.round(x)]},
    clear=arr=>!!at(arr,.08)&&!!at(arr,.92)&&!at(arr,.5)
  assert(clear(mask),'moon horns or cutout lost')
  assert(!clear(new Uint8Array(mask.length).fill(1)),'filled moon gap must fail')
  const amputated=Uint8Array.from(mask);for(let k=0;k<mask.length;k++)if(project(k%size,k/size|0)[0]<(L+R)/2)amputated[k]=0
  assert(!clear(amputated),'a missing horn must fail')
 }
 return {area,lit,mask}
}
const fire=[]
for(const [weapon,k] of weapons.entries())for(let chain=0;chain<k.hits.length;chain++){
 const m=new Match(weapons,weapon).open(0,true)
 m.practice=true;readyCast(m)
 let wave,cast
 for(let j=0;j<230;j++){
  m.step(1/120)
  cast??=m.shows.find(e=>e.style==='cast'&&e.chain===chain)
  wave=m.waves.find(w=>w.chain===chain&&w.x>-.35)
  if(wave)break
 }
 assert(cast&&wave,k.name)
 assert.equal(wave.flight.width,widths[weapon],'base hit volume');assert(wave.width>0)
 const areas=[]
 for(const low of [false,true]){
  const full=castArea(m,cast,low,false),reduced=castArea(m,cast,low,true)
  assert(reduced>0&&reduced<.75*full,k.name+' cast reduction')
  areas.push([full,reduced])
 }
 const counts=[]
 for(const angle of [0,1,2]){
  const shape=waveShape(m,wave,angle,angle===2)
  counts.push(shape.area)
  if(weapon===6)fire[angle]=shape
  if(weapon===7)assert(shape.lit>fire[angle].lit,'dragon highlight lost')
  if(chain){
   // Compare silhouettes at identical positions, ignoring colour and timing.
   const first=waveShape(m,{...wave,chain:0},angle,angle===2)
   const delta=shape.mask.reduce((sum,v,j)=>sum+(v!==first.mask[j]),0)
   assert(delta>.12*shape.area,k.name+' return stroke indistinguishable')
  }
  const alternate=waveShape(m,wave,angle,angle!==2)
  assert(alternate.area>.7*shape.area&&alternate.area<1.4*shape.area,k.name+' wave lost')
 }
 console.log(k.rank,chain+1,'cast [full, reduced] at normal and low',areas,'wave pixels',counts)
}
