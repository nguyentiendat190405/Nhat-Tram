import assert from 'node:assert/strict'
import {fixture} from './battle-fixture.mjs'
import {readFileSync} from 'node:fs'
const html=readFileSync('dist/dau-may.html','utf8')
assert(html.indexOf('combat-hud-v33.css')>html.indexOf('combat-ink.css'))
for(const id of [0,1]){
 const F=await fixture('?doi=1'),{api,all,down,up}=F
 api.run()
 const m=api.game,a=m.pair[id],b=m.pair[1-id]
 a.x=id?1.05:-1.05;b.x=-a.x;a.z=b.z=0
 const guard=id?'KeyK':'KeyI',attack=id?'KeyU':'KeyJ'
 down(guard);down(attack);up(attack)
 for(let i=0;i<60;i++)m.step(1/120,api.input())
 assert.equal(m.winner,null,'a blocked strike must not end the round')
 assert(b.poise<100,'poise must drain on actual guard')
 api.updateKi()
 assert.equal(all['poiseFill'+(1-id)].style.width,Math.floor(b.poise)+'%')
 assert.equal(all['poiseFill'+id].style.width,Math.floor(a.poise)+'%')
 up(guard)
 assert.equal(all.duoLegend.hidden,false)
}
{
 const {api,all}=await fixture('?doi=1',{},100,{rawOpening:true})
 api.run()
 assert.equal(api.mode,'opening')
 assert.equal(all.duoLegend.hidden,true)
 assert.equal(all.combatCue.hidden,true)
}
console.log('PASS two-seat HUD tracks true guard state and does not overlay user opening')
