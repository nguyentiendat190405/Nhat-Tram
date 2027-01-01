// V28: real on-press, game ticks and release, not preloaded animation fixtures.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {Match} from './dist/combat.mjs'
import {KI} from './dist/charge-law.mjs'
const data=JSON.parse(fs.readFileSync('dist/wardrobe.json')).katana
const tick=(m,n,input={})=>{for(let i=0;i<n;i++)m.step(1/120,input)}
const arena=(weapon,id)=>{const m=new Match(data,weapon,1,()=>.38).open(3,true);m.pair[id].weapon=weapon;return m}
let checks=0
for(let weapon=0;weapon<8;weapon++)for(const id of [0,1]){
 const aim=id?Math.PI:0
 for(const initial of [0,50,100]){
  const m=arena(weapon,id),a=m.pair[id];a.ki=initial
  m.input('r',{aim},id);assert.equal(a.state,'charge');tick(m,Math.ceil(Math.max(KI.telegraph,(100-initial)/100*KI.seconds)*120)+1)
  assert.equal(m.waves.length,0);assert.equal(a.cd[2],0);assert.equal(m.release('r',{aim},id),true);assert.equal(a.ki,0)
  assert.equal(a.cd[2],data[weapon].cooldown);assert.equal(m.events.filter(e=>e.kind==='release').length,1)
  assert.equal(m.release('r',{aim},id),false);m.input('r',{},id);assert.equal(a.state,'skill')
  tick(m,380);assert.equal(m.winner,id);checks++
 }
 for(const action of ['early','tooFast','guard','dodge','blur','kick','projectile','notQueued','noFarm','bind','reset']){
  let m=arena(weapon,id),a=m.pair[id],b=m.pair[1-id]
  const guardInput=id?{two:{guard:true}}:{guard:true}
  if(action==='early'||action==='tooFast'){
   a.ki=action==='early'?0:100;m.input('r',{aim},id);tick(m,20)
   assert.equal(m.release('r',{},id),false);assert.equal(a.state,'idle');assert.equal(a.cd[2],0);assert(a.ki>0)
  }else if(action==='guard'||action==='dodge'||action==='blur'){
   m.input('r',{aim},id);tick(m,72);const k=a.ki
   if(action==='blur')m.cancelCharge(id)
   else m.input(action==='dodge'?'q':'guard',{},id)
   assert.equal(a.ki,k);assert.equal(m.release('r',{},id),false);assert.equal(a.cd[2],0)
   assert.equal(a.state,action==='dodge'?'slip':action==='guard'?'guard':'idle')
  }else if(action==='kick'||action==='projectile'){
   a.x=id?.75:-.75;b.x=-a.x;m.input('r',{aim},id);tick(m,78)
   if(action==='kick'){m.input('e',{},1-id);tick(m,32);assert.equal(a.state,'stun')}
   else{m.waves.push({weapon:0,id:1-id,x:a.x+(id?-.345:.345),z:0,ux:id?1:-1,uz:0,speed:10,width:.5,left:2});tick(m,1);assert.equal(m.winner,1-id)}
   assert.equal(m.release('r',{},id),false);assert.equal(a.cd[2],0)
   assert.equal(m.events.filter(e=>e.kind==='chargeCancel'&&e.id===id).length,1)
   const now=m.clock;assert(a.ki<=now*100/KI.seconds-KI.interrupt+.5)
  }else if(action==='notQueued'){
   m.input('cut',{},id);m.input('r',{},id);tick(m,80);assert.equal(a.state,'idle');assert.equal(a.ki,0)
  }else if(action==='noFarm'){
   m.input('guard',{},id);tick(m,184,guardInput);assert.equal(a.ki,0)
   m.input('q',{},id);tick(m,190);assert.equal(a.ki,0)
  }else if(action==='bind'){
   m.lock();m.input('r',{aim},id);assert.equal(a.state,'bind');assert.equal(m.release('r',{},id),false)
  }else{
   m.input('r',{},id);tick(m,267);m=arena(weapon,id);assert.equal(m.pair[id].ki,0)
  }
  checks++
 }
}
console.log(checks+' complete charge sequences: 8 swords × 2 seats × 14 cases')
