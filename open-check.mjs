import {readyCast} from './ready-cast-fixture.mjs'
import {Match,radii} from './dist/combat.mjs'
import {Orbit,motion,angle} from './dist/view.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const weapons=JSON.parse(fs.readFileSync('dist/wardrobe.json')).katana
const dt=1/120
const step=(m,n,input={})=>{for(let j=0;j<n;j++)m.step(dt,input)}
const fixture=(i,k=0)=>new Match(weapons,k).open(i,true)
let runs=0,views=0,bad=0
for(let i=0;i<5;i++){
 for(let dir=0;dir<16;dir++){
  const m=fixture(i),y=dir*Math.PI/8,[a,b]=m.pair
  a.x=0;b.z=7;b.x=7
  step(m,630,{x:Math.cos(y),z:Math.sin(y),run:true})
  assert(Math.hypot(a.x,a.z)<=m.radius+.0001)
  if(dir!==2)assert(Math.hypot(a.x,a.z)>m.radius-.2)
  for(const cam of [new Orbit(),new Orbit(true)]){if(!cam.duo)cam.yaw=angle(a,b)
  for(let preset=0;preset<3;preset++){cam.setPreset(preset,true)
  for(const [w,h] of [[1440,900],[390,844],[844,390]]){
   const v=cam.frame(m,dt,w,h)
   for(const p of [a,b]){
    const [x,foot]=v.project(p.x,p.z)
    const [,head]=v.project(p.x,p.z,1.8)
    if(!(x>=0&&x<=w&&head>0&&foot<h))bad++
    views++
   }
  }
  }
  }
  runs++
 }
 for(let k=0;k<8;k++){
  const hit=fixture(i,k);readyCast(hit,{aim:0});step(hit,325);assert.equal(hit.winner,0)
  const miss=fixture(i,k);readyCast(miss,{aim:Math.PI});step(miss,380);assert.equal(miss.winner,null)
  for(const z of [-1,1]){
   const dodge=fixture(i,k)
   readyCast(dodge,{aim:0});step(dodge,Math.ceil(120*weapons[k].hits[0])+4)
   assert.ok(dodge.waves.length,'projectile')
   dodge.input('q',{x:0,z},1);step(dodge,300)
   assert.equal(dodge.winner,null)
  }
 }
 const m=fixture(i);step(m,92,{z:1});step(m,330,{x:1})
 assert(m.pair[0].x>m.pair[1].x,'can pass opponent')
 const duel=fixture(i)
 readyCast(duel,{aim:Math.PI},1);step(duel,270);assert.equal(duel.winner,1)
 for(let n=0;n<3;n++){
  const bot=new Match(weapons,0,n,()=>.37).open(i)
  step(bot,1050);assert.equal(bot.winner,1)
 }
}
console.log({runs,views,bad})
assert.equal(bad,0)
