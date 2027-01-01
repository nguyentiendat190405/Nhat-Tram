import {readyCast} from './ready-cast-fixture.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {Match} from './dist/combat.mjs'
import {gap} from './dist/rush.mjs'

const weapons=JSON.parse(fs.readFileSync('dist/wardrobe.json')).katana
function match(d=1.6,w=0){
 const m=new Match(weapons,w).open(0,true)
 for(const a of m.pair){a.weapon=w;a.x=a.id?d/2:-d/2}
 return m
}
function ticks(m,n,input={}){while(n-->0)m.step(1/120,input)}
const checks=[]
function test(name,check){checks.push([name,check])}
for(const id of [0,1]){
 test('P'+(id+1)+' short guard and parry',()=>{
  const m=match()
  m.input('guard',{},id);m.flick(true,id)
  ticks(m,2)
  assert.equal(m.pair[id].state,'guard')
  assert(m.pair[id].parry>0)
  assert.equal(m.pair[1-id].parry,0)
 })
 test('P'+(id+1)+' cut cancel',()=>{
  const m=match(8)
  m.input('cut',{},id);ticks(m,9);m.input('q',{},id);ticks(m,16)
  assert.equal(m.pair[id].state,'slip')
 })
 test('P'+(id+1)+' early queue during hitstop',()=>{
  const m=match(8)
  m.freeze=.05;m.input('e',{},id);ticks(m,5)
  assert.equal(m.pair[id].state,'idle')
  ticks(m,5)
  assert.equal(m.pair[id].state,'kick')
  m.input('cut',{},id);ticks(m,52)
  assert.equal(m.pair[id].state,'kick','freeze-buffered E executed, premature J on empty air is not a new cut')
  ticks(m,30); assert.equal(m.pair[id].state,'idle')
 })
 test('P'+(id+1)+' blocked inputs do not cancel a dash or parry',()=>{
  const m=match(8),a=m.pair[id]
  a.cd[0]=.4
  m.input('dash',{},id);m.input('q',{},id)
  assert.equal(a.state,'rush')
  m.input('guard',{},id);m.flick(true,id)
  assert(a.parry>0)
  m.input('q',{},id)
  assert(a.parry>0)
 })
 test('P'+(id+1)+' cannot bind with a backwards skill',()=>{
  const m=match()
  readyCast(m,{aim:id?0:Math.PI},id);ticks(m,16)
  m.input('cut',{},1-id);ticks(m,16)
  assert.equal(m.winner,1-id)
 })
 test('P'+(id+1)+' cannot intercept a rush with a backwards skill',()=>{
  const m=match(4)
  readyCast(m,{aim:id?0:Math.PI},id);ticks(m,7)
  m.input('dash',{},1-id);ticks(m,48)
  assert.equal(m.winner,1-id)
  assert.equal(m.waves.length,0)
 })
 test('P'+(id+1)+' wins a contested bind by pushing harder',()=>{
  const m=match(3.2) // blades intersect before bodies at this gap
  m.input('cut');m.input('cut',{},1);ticks(m,26)
  assert(m.bind)
  ticks(m,135,{held:!id,two:{held:!!id}})
  assert.equal(m.pair[id].state,'lift')
  assert.equal(m.pair[1-id].state,'stun')
 })
}
for(const held of [true,false]){
 test('equal effort in bind, held='+held,()=>{
  const m=match(3.2)
  m.input('cut');m.input('cut',{},1);ticks(m,211,{held,two:{held}})
  assert(!m.bind)
  assert.equal(m.winner,null)
  assert.equal(m.pair[0].state,m.pair[1].state)
  ticks(m,60)
  assert(gap(...m.pair)>2)
 })
}
test('simultaneous kicks rebound symmetrically',()=>{
 const m=match()
 m.input('e');m.input('e',{},1);ticks(m,31)
 assert.equal(m.pair[0].state,m.pair[1].state)
 assert.equal(m.winner,null)
 ticks(m,45)
 assert(gap(...m.pair)>2)
})
test('early guarding during skill recovery cancels followup',()=>{
 const m=match(8,7)
 readyCast(m); ticks(m,67)
 ticks(m,38,{guard:true})
 assert.equal(m.pair[0].state,'guard')
 assert.equal(m.events.filter(e=>e.kind==='strike').length,1)
})
test('one-hit finish clears existing projectiles',()=>{
 const m=match(4)
 readyCast(m,{aim:Math.PI});ticks(m,33)
 assert.equal(m.waves.length,1)
 m.input('dash',{},1);ticks(m,56)
 assert.equal(m.winner,1)
 assert.equal(m.waves.length,0)
})
test('Easy can still guard a close opening cut when its roll succeeds',()=>{
 for(const roll of [.32,.88]){
  const m=new Match(weapons,0,0,()=>roll).open(0)
  m.pair[0].x=-.78;m.pair[1].x=.78
  m.input('cut');ticks(m,25)
  assert.equal(m.winner,roll<.5?null:0)
  assert.equal(m.events.some(e=>e.kind==='guard'),roll<.5)
 }
})
test('two simultaneous rushes recoil equally',()=>{
 const m=match(7)
 m.input('dash');m.input('dash',{},1);ticks(m,90)
 assert.equal(m.winner,null)
 assert(Math.abs(m.pair[0].x+m.pair[1].x)<1e-6)
})
let fails=0
for(const [name,check] of checks){
 try{check()}catch(e){fails++;console.error(name,e.message.split('\n')[0])}
}
assert.equal(fails,0)
console.log(checks.length,'combat regression checks passed')

// Optional exhaustive seat-swap sweep. Check both winner and recovery at two seconds.
if(process.argv.includes('--stress')){
 const moves=['r','e','dash','cut']
 let runs=0
 for(let i=0;i<8;i++)for(let j=0;j<8;j++)for(const d of [1.3,1.8,2.5,3.1,6,9]){
  for(const first of moves)for(const second of moves){
   function outcome(id){
    const m=match(d,i)
    m.pair[1-id].weapon=j
    m.input(first,{},id);m.input(second,{},1-id)
    for(let t=0;t<240;t++){
     m.step(1/120)
     if(m.winner!==null)return m.winner===id?'first':'second'
    }
    return [m.pair[id].state,m.pair[1-id].state]
   }
   assert.deepEqual(outcome(0),outcome(1),[i,j,d,first,second].join(' '))
   runs++
  }
 }
 console.log(runs,'mirrored combat scenarios passed')
}
