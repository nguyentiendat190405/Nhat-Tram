import assert from 'node:assert/strict'
import fs from 'node:fs'
import {readyCast} from './ready-cast-fixture.mjs'
import {Match} from './dist/combat.mjs'
import {arts} from './dist/school.mjs'
import * as T from './dist/rig.mjs'
import {dragonStage} from './dist/long-stage.mjs'
const weapons=JSON.parse(fs.readFileSync('dist/wardrobe.json')).katana
const make=i=>new Match(weapons,i).open(2,true)
const go=(m,t,input={})=>{for(let n=0;n<Math.round(120*t);n++)m.step(1/120,input)}
const has=(m,style)=>m.events.some(e=>e.style===style)
const scene=new T.Scene(),display=dragonStage(scene)
for(const key of ['f','g']){
 assert.equal(new Set(arts.map(a=>a[key].name)).size,8)
 for(let i=0;i<8;i++){
  const m=make(i),a=m.pair[0],tech=arts[i][key]
  // Xuyên Tâm is a short thrust, not another full-arena projectile.
  if(key==='f'&&i===0)m.pair[1].x=-.45
  m.input(key)
  assert.equal(a.form,key)
  assert.equal(a[key+'c'],tech.cd)
  assert.equal(a.cd[2],0)
  go(m,tech.hit-.06)
  if(key==='g'){
   display(m,{})
   assert.equal(scene.children.filter(o=>o.visible).length,1)
  }
  go(m,.09)
  assert.equal(m.waves.length,tech.fan?3:1,'launch '+i+key)
  if(tech.fan)assert.equal(new Set(m.waves.map(w=>w.uz)).size,3)
  for(const w of m.waves){
   assert.equal(w.form,key)
   assert.equal(w.weapon,i)
   assert.equal(w.flight.speed,tech.speed,'base speed')
   assert.equal(w.flight.width,tech.width,'base width')
   assert(w.speed>0&&w.width>0)
  }
  if(key==='g'){
   display(m,{})
   const head=scene.children.find(o=>o.visible)
   assert.equal(head.position.z,m.waves[0].x)
   assert.equal(head.position.x,m.waves[0].z)
   assert(Number.isFinite(head.position.y))
  }
  go(m,1.7)
  assert.equal(m.winner,0,'open opponent '+i+key)
  assert.equal(m.events.filter(e=>e.kind==='finish').length,1)
  assert.equal(m.events.filter(e=>e.kind==='strike').length,tech.second?2:1)
  const side=make(i)
  side.input(key,{aim:Math.PI/2})
  go(side,1.4)
  assert.equal(side.winner,null)
  side.input(key)
  assert.equal(side.pair[0].state,'idle')
  readyCast(side);assert(side.pair[0].cd[2]>0)
  const guard=make(i)
  guard.input(key);guard.input('guard',{},1);go(guard,2,{two:{guard:true}})
  assert.equal(guard.winner,null,'guard '+i+key)
  if(key==='g')assert(guard.pair[1].x>5.9,'push '+i)
 }
}
for(let i=0;i<8;i++){
 const m=make(7)
 m.pair[1].weapon=i
 m.input('g');m.input('g',{},1);go(m,2.1)
 assert.equal(m.winner,i===7?null:0)
 if(i===1){
  // At standard separation the bowed Trúc Long passes outside Bạch Long;
  // a narrower gap makes their swept lanes overlap and UR actually pierces.
  assert(!has(m,'pierce'),'separate curves must not clash')
  const close=make(7);close.pair[1].weapon=1;close.pair[0].x=-3;close.pair[1].x=3
  close.input('g');close.input('g',{},1);go(close,2)
  assert(has(close,'pierce')&&close.winner===0)
 }else assert(has(m,i===7?'clash':'pierce'))
 const kick=make(i)
 kick.input('g')
 // Time the parry from the projectile that actually left the hand. Several
 // techniques change speed after launch, so initial speed is not the ETA.
 let pressed=false
 for(let tick=0;tick<320&&kick.winner===null;tick++){
  const w=kick.waves[0],b=kick.pair[1]
  if(!pressed&&w){
   const ahead=(b.x-w.x)*w.ux+(b.z-w.z)*w.uz
   if(ahead>=0&&(ahead-1.48)/w.speed<=.215){kick.input('e',{},1);pressed=true}
  }
  kick.step(1/120)
 }
 assert(pressed,'incoming projectile observed')
 assert(has(kick,'break'),'kick '+i)
 assert.equal(kick.winner,null)
}
display(make(0),{})
assert(!scene.children.some(o=>o.visible))
console.log('OK 16 techniques, collision, fan, guard, kick, UR+, actual dragon roots, cooldown, R')
