// Input/intent regression tests exercise combat after (not instead of) the opening.
import assert from 'node:assert/strict'
import {fixture} from './battle-fixture.mjs'
export {fixture}

{
 const {api,send,down,up,all}=await fixture('?doi=1')
 api.run()
 down('KeyK');send('pointerdown',{pointerType:'mouse',pointerId:1})
 send('mousedown');send('pointerup',{pointerType:'mouse',pointerId:1});send('mouseup',{buttons:0})
 assert(api.input().guard);assert(!api.input().held)
 up('KeyK');assert(!api.input().guard)
 down('ShiftLeft');down('ShiftRight');up('ShiftRight');assert(api.input().run);up('ShiftLeft')
 down('KeyI');up('KeyI');down('KeyI',170);assert(api.game.pair[1].parry>0)
 down('KeyO');all.help.click();up('KeyO')
 assert.equal(api.mode,'pause');assert.equal(api.game.pair[1].aim,null);assert(!api.input().two.guard)
 api.run();assert.equal(api.mode,'pause');all.close.click();api.run();assert.equal(api.mode,'run')
}
{
 const {api,touch,all,element}=await fixture('?doi=1')
 api.run()
 touch('pointerdown',11,all.stick,50,0);touch('pointerdown',12,all.stick,50,100)
 assert(api.input().z>.9)
 touch('pointerup',12,all.stick);assert(api.input().z>.9)
 touch('lostpointercapture',11,all.stick);assert.equal(api.input().z,0)
 const aim=element('a','r2')
 touch('pointerdown',5,aim,0,0);touch('pointermove',5,aim,20,0)
 touch('pointercancel',5,aim);touch('pointerup',5,aim)
 assert.equal(api.game.pair[1].aim,null);assert.equal(api.game.pair[1].cd[2],0)
 const guard=element('g','guard2')
 touch('pointerdown',6,guard,0,0);touch('pointermove',6,guard,30,0)
 assert(api.game.pair[1].parry>0);assert.equal(api.game.pair[0].parry,0)
 touch('pointerup',6,guard);assert(!api.input().two.guard)
}
{
 const {api,win,read,all}=await fixture('?ai=0',{equipped:7,skin:'length',tickets:'75',wins:-5})
 assert.equal(api.blade,0)
 api.run();win(0);assert.equal(all.go.textContent,'Hiệp 2')
 api.run();win(1);assert.equal(all.go.textContent,'Hiệp 3')
 api.run();win(0);assert.equal(read().cleared,1);assert.equal(read().tickets,65);assert.equal(read().wins,1)
 assert(!all.continue.hidden);assert.equal(all.title.parts[1].alt,'Linh Quả');assert.match(all.title.parts[0],/\+15/)
 api.run();win(0);api.run();win(0);assert.equal(read().tickets,65)
}
{
 const {api,win,read,all}=await fixture('?san=3',{equipped:5,history:[5],level:2,tickets:0})
 assert.equal(api.blade,5);assert.equal(all.try.href,'?san=3&thu=5')
 api.run();win(0);assert.equal(read().tickets,20);assert.match(all.title.parts[0],/\+20/)
}
{
 const {api,all,location,down,read}=await fixture('?thu=7&doiChieu=1&san=3')
 api.tick(1);assert.equal(api.game.demo,1)
 all.break.click();assert(location.search.includes('doiChieu=2'))
 down('KeyE');assert(!api.game.kickDemo)
 all.cast.click();assert(!location.search.includes('doiChieu'));assert.equal(all.battle.href,'?san=3')
 api.game.winner=0;api.recordRound();assert.deepEqual(read(),{})
}
console.log('OK: mixed holds, parry, pause, canceled gestures, touch ownership, rewards and practice')
async function tap(dense){
 const {api,send}=await fixture('?doi=1')
 api.run();api.tick(100)
 const a=api.game.pair[0],x=a.x,z=a.z
 send('keydown',{code:'KeyW',timeStamp:108})
 if(dense)api.tick(115)
 if(dense)api.tick(129)
 send('keyup',{code:'KeyW',timeStamp:133})
 api.tick(142)
 return [Math.hypot(a.x-x,a.z-z),api.game.clock]
}
const sparse=await tap(false),dense=await tap(true)
assert(sparse[0]>.04,JSON.stringify(sparse))
assert.deepEqual(sparse,dense)
console.log('OK: sub-frame key tap',sparse)
{
 const {api,send,all}=await fixture('?doi=1',{},100)
 api.run()
 const a=api.game.pair[0],z=a.z
 send('keydown',{code:'KeyW',timeStamp:103})
 send('keyup',{code:'KeyW',timeStamp:129})
 api.tick(140)
 assert(a.z-z>.04,'tap before first frame')
 send('keydown',{code:'KeyR',timeStamp:146})
 const clock=api.game.clock
 all.rig.webglcontextlost({preventDefault(){}})
 assert(all.go.disabled)
 api.run();api.tick(320)
 assert.equal(api.game.clock,clock)
 assert.equal(api.mode,'pause')
 all.rig.webglcontextrestored()
 assert.equal(api.mode,'pause')
 api.run()
 assert(!all.go.disabled&&!a.aim&&!a.cd[2])
 console.log('OK: early taps, context loss, resume with no accidental cast')
}
{
 const {api,send}=await fixture('?doi=1',{},100)
 api.run()
 send('keydown',{code:'KeyL',timeStamp:102})
 send('keydown',{code:'KeyA',timeStamp:104})
 send('keyup',{code:'KeyA',timeStamp:126})
 send('keyup',{code:'KeyL',timeStamp:127})
 assert.equal(api.game.pair[0].state,'idle')
 assert.equal(api.game.pair[0].cd[2],0)
 assert(api.game.pair[0].ki<100)
 console.log('OK: early release does not cast within a single display frame')
}
for(const [code,form,player] of [['KeyF','f',0],['KeyG','g',0],['KeyN','f',1],['KeyM','g',1]]){
 const {api,down,up}=await fixture('?doi=1')
 api.run();down(code);up(code)
 assert.equal(api.game.pair[player].form,form)
 assert(api.game.pair[player][form+'c']>0)
 assert.equal(api.game.pair[1-player][form+'c'],0)
}
for(const code of ['f','g']){
 const {api,touch,element}=await fixture('?san=1')
 api.run()
 const action=element('art',code)
 touch('pointerdown',56,action,0,0);touch('pointerup',56,action,0,0)
 assert.equal(api.game.pair[0].form,code)
}

// The actual handlers must not consume meter/cooldown on a short tap; both seats
// can use independent held actions and release their own fully charged ultimates.
for(const [id,code,left] of [[0,'KeyL','KeyA'],[1,'KeyO','ArrowLeft']]){
 const {api,down,up,send}=await fixture('?doi=1')
 api.run();const m=api.game,p=m.pair[id],b=m.pair[1-id]
 down(code);for(let i=0;i<12;i++)m.step(1/120,api.input());up(code)
 assert.equal(p.cd[2],0);assert(p.ki<100);assert.notEqual(p.state,'skill')
 p.ki=100
 down(code);const initial=p.aim
 down(left);for(let i=1;i<=36;i++)api.tick(i*1000/60)
 const aim=p.aim
 assert(Math.abs(aim-initial)>.1);assert.notEqual(b.state,'charge')
 up(left);up(code)
 assert.equal(p.state,'skill');assert(p.cd[2]>0);assert.equal(p.ki,0)
 assert(Math.abs(p.ux-Math.cos(aim))<1e-8)
 assert(Math.abs(p.uz-Math.sin(aim))<1e-8)
}
console.log('OK: independent charge, aim and release for both seats')

// Practice button exercises the real charge loop and cannot fire immediately.
{
 const {api,all}=await fixture('?thu=0')
 api.tick(1)
 const m=api.game,p=m.pair[0]
 assert.equal(p.state,'charge')
 assert.equal(p.cd[2],0)
 for(let i=1;i<=39;i++)api.tick(i*1000/60)
 assert.notEqual(p.state,'charge')
 assert(p.cd[2]>0)
 assert.equal(p.ki,0)
 // A new practice demonstration cancelled by opening the guide must not cast on resume.
 api.game.winner=null
 for(let i=40;i<=140;i++)api.tick(i*1000/60)
 if(api.game.pair[0].state==='idle'){
  all.cast.click();assert.equal(api.game.pair[0].state,'charge')
  all.help.click();assert.notEqual(api.game.pair[0].state,'charge')
  all.close.click();api.run()
  for(let i=141;i<=200;i++)api.tick(i*1000/60)
  assert.equal(api.game.pair[0].cd[2],0)
 }
}
console.log('OK: practice uses full meter and legitimate windup/release')

{
 const {api,all,down}=await fixture('?doi=1')
 api.run();const m=api.game,p=m.pair[0]
 down('KeyL')
 for(let i=0;i<263;i++)m.step(1/120,api.input())
 api.updateKi()
 assert.equal(all.kiLabel0.textContent,'Đang tụ lực 99%')
 m.step(1/120,api.input());api.updateKi()
 assert.equal(all.kiLabel0.textContent,'Thả để thi triển 100%')
}
console.log('OK: meter UI matches eligible cast boundary at 120 Hz')
{
 const {api,down,up}=await fixture('?thu=7&doiChieu=1')
 api.tick(1)
 down('KeyR');assert.equal(api.game.pair[0].state,'charge')
 down('KeyA');assert.equal(api.game.pair[0].state,'charge')
 up('KeyA');up('KeyR')
}
console.log('OK: manual takeover of practice retains charge during aim')
for(const [id,r,other] of [[0,'KeyL',['KeyJ','KeyE','Space','KeyF','KeyG']],[1,'KeyO',['KeyU','BracketLeft','KeyY','KeyN','KeyM']]]){
 const {api,down,up}=await fixture('?doi=1')
 api.run();const m=api.game,p=m.pair[id]
 down(r)
 for(let i=0;i<60;i++)m.step(1/120,api.input())
 for(const key of other){down(key);up(key);assert.equal(p.state,'charge');assert.equal(p.cd[1],0)}
 const q=id?'KeyP':'KeyQ';down(q);up(q);assert.notEqual(p.state,'charge')
 up(r);assert.equal(p.cd[2],0)
}
console.log('OK: UI cannot bypass charge commitment with attacks')
