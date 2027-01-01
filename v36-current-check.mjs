import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {Match,castAdvance} from './dist/combat.mjs'
import {wakeAt,wakeOf} from './dist/flight-record.mjs'
import {rangeFX} from './dist/range.mjs'
import {fixture} from './battle-fixture.mjs'
const weapons=JSON.parse(readFileSync('dist/wardrobe.json')).katana
const step=1/120,world={project:(x,z,h)=>[x,z,h]}
const v={w:760,h:320,reduce:false,low:false,dragonPainted:true,project:(x,z,y=0,o=[])=>{
 assert(Number.isFinite(x+z+y),'nonfinite projection')
 o[0]=380+x*27;o[1]=157+z*26-y*28;o[2]=30;o[3]=10;return o
}}
let cv
try{cv=createRequire(import.meta.url)('@napi-rs/canvas')}catch{}
const c=cv?.createCanvas(v.w,v.h).getContext('2d')
let frames=0,samples=0,casts=0,turns=0
for(let k=0;k<8;k++)for(const id of [0,1])for(const key of ['f','g','r']){
 const m=new Match(weapons,k,0,()=>.5).open(2,true)
 const a=m.pair[id],aim=id?Math.PI:0
 a.weapon=k;a.x=id?3:-3;m.pair[1-id].z=8
 a.form='g';a.chain=1;m.input(key,{aim},id)
 if(key==='r'){
  assert.equal(a.form,'');assert.equal(a.chain,0)
  for(let i=0;i<276;i++)m.step(step)
  assert(m.release('r',{aim},id))
 }
 const releaseX=a.x+castAdvance(a)*a.ux
 let found=false,previous
 for(let j=0;j<306;j++){
  m.step(step)
  for(const w of m.waves){
   const h=wakeOf(w);assert(h&&h.n<=40&&h.n>0)
   const [x,z]=wakeAt(h,0,0,0,world)
   assert(Math.hypot(x-w.x,z-w.z)<.00001)
   if(!found){
    assert(Math.abs(x-releaseX)<.25,[k,key,releaseX,x]);found=true
   }
   if(w.backstroke&&h!==previous){assert.equal(h.n,1);turns++}
   previous=h;samples++
  }
  if(c&&j%9===0&&(m.waves.length||!a.done&&a.state==='skill')){
   c.clearRect(0,0,v.w,v.h);v.low=j%3===0&&j%18===0;v.reduce=j%27===0
   rangeFX(c,v,m,['#c87824','#71cee7']);frames++
  }
 }
 assert(found,[k,id,key]);casts++
}
assert.equal(turns,2)
const {api,all,location}=await fixture('?thu=7&san=0',{},100)
for(const key of ['f','g','r','g','f']){
 all['art'+key.toUpperCase()].click()
 all.cast.click()
 const a=api.game.pair[0]
 assert.equal(key==='r'?a.state:a.form,key==='r'?'charge':key)
 assert(Math.abs(api.game.pair[1].x-a.x-8.8)<1e-5)
 assert.equal(new URLSearchParams(location.search).get('art')||'r',key)
}
all.realCooldown.click()
all.cast.click()
const p=api.game.pair[0]
p.ki=47;all.artR.click();all.cast.click();assert.equal(p.ki,47);assert.equal(p.form,'f')
console.log({casts,samples,frames,turns})
