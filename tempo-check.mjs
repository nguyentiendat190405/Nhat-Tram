import assert from 'node:assert/strict'
import fs from 'node:fs'
import {Match} from './dist/combat.mjs'
const weapons=JSON.parse(fs.readFileSync('dist/wardrobe.json')).katana
const dt=1/120
function duel(d){
 const m=new Match(weapons).open(0,true)
 for(const p of m.pair)p.x=p.id?d/2:-d/2
 return m
}
function ticks(m,n,input){while(n-->0)m.step(dt,input)}
for(const id of [0,1]){
 // 11 m of travel plus a 1.29 m sword. Test the final segment and its edge.
 for(const d of [12.16,12.20,12.28,12.29,12.291,12.3]){
  const m=duel(d)
  m.input('dash',{},id)
  ticks(m,100)
  assert.equal(m.winner,d<=12.29?id:null)
  assert.equal(m.events.filter(e=>e.kind==='finish').length,d<=12.29?1:0)
 }
 for(const held of [true,false]){
  const m=duel(5),a=m.pair[id]
  const guard=id?{two:{guard:true}}:{guard:true}
  if(!held)m.step(dt,guard)
  m.waves.push({weapon:0,id:1-id,x:a.x+.35*a.dir,z:0,ux:-a.dir,uz:0,speed:12,width:.62,left:9})
  m.step(dt,held?guard:{})
  assert.equal(m.winner,held?null:1-id)
 }
 for(const remaining of [.05,.10]){
  const m=duel(5),a=m.pair[id]
  a.dashCD=remaining
  m.input('dash',{},id)
  ticks(m,15)
  assert.equal(a.state,remaining<=.09?'rush':'idle')
 }
 {
  const m=duel(5),a=m.pair[id]
  a.dashCD=1
  m.input('cut',{},id);ticks(m,12)
  m.input('q',{},id);m.input('dash',{},id)
  ticks(m,14)
  assert.equal(a.state,'slip','cooling dash must not erase buffered dodge')
 }
 {
  const m=duel(5),a=m.pair[id]
  m.input('cut',{},id);ticks(m,14)
  m.input('guard',{},id);ticks(m,9)
  assert.equal(a.state,'guard','a guard tap at contact covers the cancel window')
  ticks(m,8)
  assert.equal(a.state,'idle')
 }
}
// Mirror staggered attacks as well as simultaneous commands. The seats must
// agree on the outcome AND the final positions, to a thousandth of a metre.
let seed=5071
const random=()=>(seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296
const moves=['q','dash','r','e','cut']
const count=process.argv.includes('--stress')?5000:100
for(let n=0;n<count;n++){
 const k=random()*8|0,l=random()*8|0,d=1.02+random()**2*5
 const first=moves[random()*5|0],second=moves[random()*5|0],offset=random()*78|0
 function run(id){
  const m=duel(d),a=m.pair[id],b=m.pair[1-id]
  a.weapon=k;b.weapon=l
  m.input(first,{},id)
  for(let t=0;t<150;t++){
   if(t===offset)m.input(second,{},1-id)
   m.step(dt)
   if(m.winner!==null||m.bind)break
  }
  const x=p=>Math.round(p.x*(id?-1:1)*1000)
  return [m.winner===null?null:m.winner===id,a.state,b.state,x(a),x(b)]
 }
 assert.deepEqual(run(0),run(1),[k,l,d,first,second,offset].join('/'))
}
console.log('Passed 24 rush, guard and input cases and '+count+' offset seat swaps')
