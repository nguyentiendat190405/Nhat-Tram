import assert from 'node:assert/strict'
import fs from 'node:fs'
import {Match} from './dist/combat.mjs'
const swords=JSON.parse(fs.readFileSync('wardrobe.json')).katana
function duel(n=0){
 const m=new Match(swords,n);m.cpu=false
 m.pair[0].x=-.78;m.pair[1].x=.78
 return m
}
function step(m,t,input={}){
 for(let i=0;i<Math.round(t*120);i++)m.step(1/120,input)
}
for(let n=0;n<8;n++){
 const m=duel(n);m.input('r');step(m,2)
 assert.equal(m.winner,0,'skill '+n);assert.equal(m.events.filter(e=>e.kind==='finish').length,1)
}
let m=duel()
m.input('cut');step(m,.14);assert.equal(m.winner,null);step(m,.02);assert.equal(m.winner,0)
m.input('cut');step(m,2);assert.equal(m.events.filter(e=>e.kind==='finish').length,1)
m=duel();m.act(m.pair[1],'cut');step(m,.64);assert.equal(m.winner,1)
m=duel();m.act(m.pair[1],'cut');step(m,.72,{guard:true});assert.equal(m.winner,null);assert(m.events.some(e=>e.kind==='guard'))
m=duel();m.act(m.pair[1],'cut');step(m,.38,{guard:true});m.flick(false);step(m,.23,{guard:true});assert.equal(m.pair[1].state,'stun')
for(let move of [{},{x:-1}]){
 m=duel();m.act(m.pair[1],'cut');step(m,.32);m.input('q',move);step(m,.52)
 assert.equal(m.winner,null);assert(m.events.some(e=>e.kind==='evade'))
}
m=duel();m.pair[1].state='guard';m.input('e');step(m,.58);assert.equal(m.winner,null);assert.equal(m.pair[1].state,'stun')
step(m,.27);m.input('cut');step(m,.34);assert.equal(m.winner,0)
for(const held of [false,true]){
 m=duel();m.act(m.pair[1],'cut');step(m,.305);m.input('cut');step(m,.32);assert(m.bind)
 step(m,1.66,{held});assert.equal(m.pair[held?1:0].state,'stun')
}
m=duel();m.pair[1].state='guard';m.input('cut');m.input('cut');m.input('cut');step(m,.89);assert(m.bind)
m=duel();m.pair[1].x=2.7;m.input('cut');m.input('cut');step(m,.37);m.input('cut');step(m,.39)
assert.equal(m.pair[0].chain,2);assert.equal(m.winner,null)
m=duel();m.act(m.pair[1],'cut');step(m,.7,{z:1});assert.equal(m.winner,null)
for(let n=0;n<3;n++){
 m=new Match(swords,0,n,()=>.45);step(m,6);assert.equal(m.winner,1)
}
m=duel()
for(const [x,z] of [[-1,0],[1,1],[0,-1],[1,0]]){
 step(m,4,{x,z})
 for(const a of m.pair)assert(Math.hypot(a.x,a.z)<=9.0001)
}
console.log('Pass — 8 weapons, single KO, counter, dodge, flip, kick, bind, chain, strafe, AI, boundary')
