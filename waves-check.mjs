import {readyCast} from './ready-cast-fixture.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {Match,widths} from './dist/combat.mjs'
import {score,ids,setup} from './dist/blade-art.mjs'
import {bladeCatalog} from './dist/eteru/src/effects/collections/bladeCatalog.js'
import * as T from './dist/rig.mjs'
const weapons=JSON.parse(fs.readFileSync('dist/wardrobe.json')).katana
const make=(i=7,j=6)=>{
 const m=new Match(weapons,i).open(0,true)
 m.pair[1].weapon=j
 return m
}
const dt=1/120,go=(m,t,input={})=>{for(let i=0;i<Math.round(t*120);i++)m.step(dt,input)}
const has=(m,style)=>m.events.some(e=>e.style===style)
function shot(m,id,weapon,x,z=0){
 const w={id,weapon,x,z,ux:id?-1:1,uz:0,speed:14,width:widths[weapon],left:15}
 m.waves.push(w);return w
}
for(let i=0;i<8;i++)for(let j=0;j<8;j++){
 const m=make(i,j),a=shot(m,0,i,-2),b=shot(m,1,j,2)
 m.travel(.195)
 if((i===7)!==(j===7)){
  assert(has(m,'pierce'));assert.equal(m.waves.length,1)
  const w=i===7?a:b
  assert.equal(m.waves[0],w);assert(Math.abs(w.left-(15-.195*14))<1e-6)
  go(m,.9)
  assert.equal(m.winner,w.id)
  assert(Math.abs(m.pair[1-w.id].x)>5.7)
 }else{
  assert(has(m,'clash'));assert.equal(m.waves.length,0);go(m,.6);assert.equal(m.winner,null)
 }
}
for(const [i,j] of [[7,6],[6,7],[7,7],[3,3],[0,0]]){
 const m=make(i,j)
 readyCast(m,{},0);readyCast(m,{},1);go(m,2.7)
 if(i!==j){assert(has(m,'pierce'));assert.equal(m.winner,i===7?0:1)}
 else{assert(has(m,'clash'));assert.equal(m.winner,null)}
 assert.equal(m.events.filter(e=>e.kind==='finish').length,+(i!==j))
}
for(let k=0;k<8;k++){
 const m=make(0,k)
 shot(m,1,k,-.4);m.input('e');go(m,.7);assert(has(m,'break'));assert.equal(m.winner,null)
 const late=make(0,k);shot(late,1,k,-3.6);late.input('e');go(late,.6);assert.equal(late.winner,1)
 const def=make();shot(def,1,k,-2.7);def.input('guard');def.flick(true);go(def,1,{guard:true})
 assert.equal(has(def,'deflect'),k!==7);assert.equal(def.winner,k===7?null:0)
 const side=make();shot(side,0,k,-1,2);shot(side,1,k,1,-2);go(side,.25);assert.equal(side.waves.length,2)
}
const close=make(6,7)
close.pair[0].x=-.68;close.pair[1].x=.68
readyCast(close);go(close,.2);readyCast(close,{},1);go(close,.91)
assert.equal(close.winner,1);assert(has(close,'pierce'));assert.equal(close.events.filter(e=>e.kind==='finish').length,1)
const melee=make(0,7)
melee.pair[0].x=-.8;melee.pair[1].x=.8
readyCast(melee,{},1);melee.input('e');go(melee,.9)
assert(has(melee,'break'));assert.equal(melee.waves.length,0);assert.equal(melee.winner,null)
const catalog=bladeCatalog()
const scene=new T.Scene(),draw=setup(T,scene,{compile(){}},new T.PerspectiveCamera())
for(let i=0;i<ids.length;i++){
 const fx=score(i)
 assert(fx.lines.i.length&&fx.sprites.i.length)
 for(const shape of [fx.lines,fx.sprites])for(const arr of Object.values(shape))assert(arr.every(Number.isFinite))
 const style=i===9?'pierce':i===8?'heel':'cast'
 draw({clock:.08,shows:[{style,weapon:i,born:0,x:0,z:0,ux:1,uz:0}]},{})
 assert.equal(scene.children[0].visible,style!=='heel',style==='heel'?'bare kicks use the real-foot dust/contact pass, not a blade spell':'missing GPU cast or pierce')
 console.log(weapons[i]?.name||style,catalog.find(e=>e.id===ids[i]).short)
}
console.log('64 interference pairs, actual casts, close combat, E timing, counters, misses, 9 GPU blade forms and bare-foot dust route passed')
