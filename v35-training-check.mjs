import {strict as assert} from 'node:assert'
import {fixture} from './battle-fixture.mjs'
const close=(a,b)=>assert(Math.abs(a-b)<1e-6,[a,b])
// Real input and normal cooldown in the training room, not a fake timer.
{
 const f=await fixture('?thu=7&san=2&art=g',{},100)
 const {api,all,location}=f
 const easy=api.game.techniques().gc
 all.distance.click();close(Math.abs(api.game.pair[1].x-api.game.pair[0].x),3);assert(location.search.includes('cuLy=3'))
 all.distance.click();close(Math.abs(api.game.pair[1].x-api.game.pair[0].x),6)
 all.distance.click();close(Math.abs(api.game.pair[1].x-api.game.pair[0].x),8.8)
 const prev=api.game;all.realCooldown.click()
 assert.notEqual(api.game,prev)
 assert.equal(api.game.realCooldown,true)
 assert(location.search.includes('hoi=that'))
 const actual=api.game.techniques().gc
 assert(actual>easy*2)
 all.cast.click()
 const a=api.game.pair[0]
 close(a.gc,actual)
 all.cast.click()
 close(a.gc,actual)
 assert.equal(a.form,'g')
 // New drill uses only opponent, and never substitutes an automatic dodge.
 all.defend.click()
 assert.equal(api.game.demo,3);assert(api.game.realCooldown)
 assert.equal(api.game.kickDemo,false)
 assert.deepEqual(Array.from(api.game.casts,c=>c.p.id),[1])
 assert(location.search.includes('doiChieu=3'))
 const g=api.game
 all.cast.click()
 assert.notEqual(g,api.game);assert.equal(api.game.realCooldown,true)
 assert.equal(api.game.demo,undefined)
 all.realCooldown.click()
 assert.equal(api.game.realCooldown,false)
 assert(!location.search.includes('hoi=that'))
 close(api.game.techniques().gc,easy)
}
// Keyboard stance switch both seats, no free parry window.
{
 const f=await fixture('?doi=1',{},100),{api,down,up}=f
 api.run()
 for(const [id,key,guard] of [[0,'KeyH','KeyK'],[1,'KeyT','KeyI']]){
  down(guard,100)
  const a=api.game.pair[id],v=a.vertical
  down(key,110);up(key)
  assert.notEqual(a.vertical,v);assert.equal(a.parry,0)
  down(key,130);up(key)
  assert.equal(a.vertical,v);up(guard)
 }
}
// Existing game input cannot automatically skip a result by spamming dash.
// First full entrance unchanged, rematch uses short bow.
{
 const f=await fixture('?san=2',{audio:false},100,{rawOpening:true}),{api,all,down,up,signals,setTime}=f
 let ms=100
 const tick=()=>{ms+=1000/60;setTime(ms);api.tick(ms)}
 all.go.click()
 while(api.mode==='opening')tick()
 const initial=ms-100
 assert(initial>=5000&&initial<5250)
 const m=api.game
 m.winner=0;m.end=1;m.lastFinish={form:'rush',weapon:0,sourceId:0,targetId:1,origin:'rush',distance:2.35,defenderState:'cut'}
 tick();assert.equal(api.mode,'result')
 assert.match(all.resultDetail.textContent,/Lao chém.*2,4 m.*đang chém/)
 for(let i=0;i<90;i++){down('Space',ms);up('Space');tick()}
 assert.equal(api.mode,'result');assert.equal(api.game,m)
 const before=signals.length,started=ms
 all.go.click();assert.equal(api.mode,'opening')
 while(api.mode==='opening')tick()
 const after=ms-started
 assert(after>2000&&after<2500)
 assert.deepEqual(signals.slice(before).map(x=>x.v).filter(Boolean),['1','START'])
 assert(api.game.clock===0)
 console.log('PASS first opening',initial.toFixed(2),'ms, retry',after.toFixed(2),'ms, no Space-spam restart')
}
console.log('PASS real cooldown training, defender drill, keyboard stance, observed result detail')
