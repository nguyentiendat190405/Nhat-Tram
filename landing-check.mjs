import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {Match,radii} from './dist/combat.mjs'
import {gap} from './dist/rush.mjs'
const weapons=JSON.parse(readFileSync('dist/wardrobe.json')).katana
let count=0,peak=0,pull=0
for(const [index,radius] of radii.entries())for(const id of [0,1])for(const angle of [0,1.17,Math.PI,5.12]){
 for(const edge of [true,false])for(const d of [1.1,1.65,1.8,2.4,2.71,2.72,2.73,3.4,3.75,4.2]){
  const game=new Match(weapons).open(index,true),a=game.pair[id],b=game.pair[1-id]
  const x=Math.cos(angle),z=Math.sin(angle),r=edge?radius-.02:0
  a.x=(r-d)*x;a.z=(r-d)*z;b.x=r*x;b.z=r*z
  const start={...a},target={...b}
  game.input('q',{x,z},id)
  for(let n=0;n<70;n++){
   const before={...a}
   game.step(1/120)
   peak=Math.max(peak,gap(a,before));pull=Math.max(pull,gap(b,target))
   assert(Math.hypot(a.x,a.z)<=radius+1e-6)
  }
  assert(gap(a,b)>=1.0199)
  if(d>3.74||(!edge&&d<1.69))assert(Math.abs(gap(a,start)-2.72)<.0001,JSON.stringify({d,edge,x,z,dist:gap(a,start)}))
  count++
 }
}
assert(peak<.07);assert(pull<.0001)
console.log({count,peak,pull})
