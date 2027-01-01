import {Match} from './dist/combat.mjs'
import {swordEffects,drawLegacyRare} from './dist/sword-fx.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const w=JSON.parse(fs.readFileSync('dist/wardrobe.json')).katana
const atlas=fs.readFileSync('dist/soul.webp')
assert.equal(atlas.indexOf('ALPH')>0,true,'Need an alpha channel on the transparent effects canvas')
globalThis.Image=class{naturalWidth=1536}
let depth=0,draws=0
const g=new Proxy({globalAlpha:1,save(){depth++},restore(){depth--},createRadialGradient(){return {addColorStop(){}}},createLinearGradient(){return {addColorStop(){}}}},{
 get:(obj,key)=>obj[key]??((...args)=>{
  if(key==='drawImage')draws++
  assert.ok(args.every(x=>typeof x!=='number'||Number.isFinite(x)),key)
 })
})
function run(i,actions){
 const m=new Match(w,i),fx=swordEffects(),log=[]
 m.cpu=false;m.practice=true
 m.pair[0].x=-.818;m.pair[1].x=.818;m.pair[1].state='guard'
 for(const [key,move] of actions)m.input(key,move)
 draws=0
 for(let j=0;j<240;j++){
  m.step(1/120)
  for(const e of m.events.splice(0)){
   log.push({...e,at:(j+1)/120})
   if(e.kind==='strike')fx.strike(e,m.pair[e.id])
  }
  if(j%2===0)fx.draw(g,g,{scale:300,projectGround:(x,z)=>[x*300,z*300]},m.pair,m.pair.map(a=>({base:[a.x*300,0],blade:[[0,0],[0,1]]})),1/60,m.clock,false,i%2)
  assert.equal(depth,0);assert.equal(m.winner,null)
 }
 return log
}
for(const [i,k] of w.entries()){
 const log=run(i,[['r']])
 assert.equal(log.filter(e=>e.kind==='strike').length,k.hits.length,k.name)
 assert.equal(log.filter(e=>e.kind==='guard').length,k.hits.length,k.name)
 if(i>=3)assert.ok(draws>0,k.name)
 console.log(k.name,k.hits.length,'hits OK')
}
const combo=run(0,[['cut'],['cut'],['cut']]).filter(e=>e.kind==='strike')
assert.deepEqual(combo.map(e=>e.chain),[0,1,2]);assert.ok(combo[2].at<.8)
console.log('Three guarded strikes',combo.map(e=>e.at))
for(const [key,move,form] of [['q',{x:1},'flip'],['q',{},'slip'],['e',{},'kick']]){
 const log=run(4,[[key,move],['cut']])
 assert.ok(log.some(e=>e.kind==='strike'&&e.state==='cut'&&e.form===form),form)
}

// Exercise legacy same-device combat with both directions, low/reduced-motion,
 // phase edge cases, all four rare blades, and assert balanced canvas state.
 for(let i=4;i<=7;i++)for(const dir of [-1,1])for(const reduce of [false,true])for(const low of [false,true])for(const progress of [0,.25,.6,.95,.96,1.05,1.23,1.4,1.5]){
  assert.equal(drawLegacyRare(g,{weapon:i,dir,x:440,y:450,scale:244,progress,reduce,low}),true);assert.equal(depth,0)
 }
 assert.equal(drawLegacyRare(g,{weapon:3,dir:1,x:440,y:450,scale:244,progress:1.1}),false)
 console.log('Legacy rare effect phase/direction tests OK')
