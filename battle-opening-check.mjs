// Deterministic checks of shipped battle handlers. This is intentionally not a GPU test.
import assert from 'node:assert/strict'
import {fixture} from './battle-fixture.mjs'
import {readFileSync} from 'node:fs'
const ids=['dojo','bamboo','lake','bell','veranda']
const modes=['solo','pvp','campaign']
function attach(frame,rate=60){
 let t=200
 const {api,setTime}=frame
 function advance(){t+=1000/rate;setTime(t);api.tick(t)}
 return {advance,time:()=>t,move(n){for(let i=0;i<n;i++)advance()}}
}
function observeInstance(game){
 const calls={}
 for(const method of ['step','input','flick']){
  const next=game[method]
  assert.equal(typeof next,'function')
  calls[method]=0
  game[method]=function(...args){calls[method]++;return next.apply(this,args)}
 }
 return calls
}
const blank={step:0,input:0,flick:0}
function protect(f,calls,clock,think){
 assert.deepEqual(calls,blank,'no simulation, commands or parry before START')
 assert.equal(f.api.game.clock,clock,'no elapsed bout time')
 assert.equal(f.api.game.think,think,'no elapsed CPU decision timer')
 assert.equal(f.api.game.winner,null)
 assert.equal(f.api.game.bind,null)
 assert.equal(f.api.game.waves.length,0)
 assert.equal(f.api.game.events.length,0)
 for(const p of f.api.game.pair){
  assert(!p.queue&&!p.aim&&!p.parry,'no queued technique')
  assert.deepEqual(p.cd,[0,0,0])
  assert.equal(p.ki,0,'Kiếm Ý cannot fill before START')
  assert.equal(p.state,'idle','no charge/attack state before START')
 }
}
function attackDuringOpening(f,ms){
 const {send,touch,down,up,all,element,api}=f
 const lens=api.view.preset,lock=api.view.lock,zoom=api.view.zoom
 send('keydown',{code:'KeyB',key:'b',timeStamp:ms});send('keydown',{code:'KeyC',key:'c',timeStamp:ms})
 all.lens.click();all.lock.click()
 assert.equal(api.view.preset,lens);assert.equal(api.view.lock,lock)
 for(const k of ['KeyJ','KeyU','KeyF','KeyG','KeyI','KeyO','KeyQ','KeyE','Space']){
  down(k,ms);up(k)
 }
 down('KeyW',ms);down('KeyK',ms);down('KeyL',ms);down('KeyR',ms);down('KeyO',ms);down('ArrowLeft',ms)
 send('pointerdown',{pointerType:'mouse',pointerId:12,clientX:255,timeStamp:ms})
 send('mousedown',{pointerType:'mouse',clientX:255,timeStamp:ms})
 touch('pointerdown',91,all.stick,50,95);touch('pointermove',91,all.stick,50,0)
 touch('pointerdown',92,element('test','cut2'),50,50)
 send('wheel',{deltaY:9,timeStamp:ms});assert.equal(api.view.zoom,zoom)
}
function release(f){
 for(const k of ['KeyW','KeyK','KeyL','KeyR','KeyO','ArrowLeft'])f.up(k)
 f.touch('pointerup',91,f.all.stick);f.touch('pointerup',92,f.all.stick)
 f.send('pointerup',{pointerType:'mouse',pointerId:12});f.send('mouseup',{buttons:0})
}
function phases(f,from=0){return f.signals.slice(from).map(x=>x.v).filter(Boolean)}
function complete(f,raf,calls){
 const {api,signals,hud}=f,m=api.game,clock=m.clock,think=m.think
 const begin=signals.length,started=raf.time(),rematch=m.openingTime>0
 assert.equal(api.mode,'opening')
 for(let i=0;i<1500;i++){
  if(i%19===0)attackDuringOpening(f,raf.time())
  protect(f,calls,clock,think)
  raf.advance()
  if(api.mode==='run')break
  assert.equal(api.mode,'opening')
 }
 assert.equal(api.mode,'run')
 assert.equal(hud.value,'START')
 const seq=phases(f,begin)
 assert.deepEqual(seq,rematch?['1','START']:['1','2','3','START'])
 assert.equal(m.winner,null)
 const ticks=signals.slice(begin).filter(x=>x.v)
 for(let i=1;i<ticks.length;i++)assert(ticks[i].at>ticks[i-1].at)
 if(rematch)assert(raf.time()-started>=1900&&raf.time()-started<=3200,'retry bow must be present and shorter')
 else assert(raf.time()-started>=4850,'must not skip first bow/counts')
 const held=api.input()
 assert(!held.x&&!held.z&&!held.held&&!held.guard&&!held.two?.x&&!held.two?.z&&!held.two?.held&&!held.two?.guard)
 release(f)
 assert(calls.input===0&&!m.pair[0].aim,'release after START cannot cast an opening-held button')
 f.down('KeyJ',raf.time());f.up('KeyJ')
 assert(calls.input>0,'accept fresh strike at START')
 for(let i=0;i<300&&f.hud.value;i++)raf.advance()
 assert.equal(hud.value,'','START clears after brief hold')
 assert(calls.step>0,'real simulation now active')
 return Math.round(ticks.at(-1).at-ticks[0].at)
}
for(const [ri,mode] of modes.entries()){
 for(let i=0;i<5;i++){
  const search=mode==='pvp'?'?doi=1&san='+i:mode==='campaign'?'?ai='+i:'?san='+i
  const options={rawOpening:true,reduce:(i+ri)%2===0}
  const f=await fixture(search,{cleared:5,audio:false},200,options)
  const raf=attach(f,[24,30,60,90,120][(i+ri)%5])
  const {api,all}=f
  // Leaving the ready panel open must not advance the round or CPU.
  raf.move(13);assert.equal(api.game.clock,0)
  assert.equal(all.vista.dataset.arena,ids[i]);assert.equal(api.mode,'ready')
  const calls=observeInstance(api.game)
  all.go.click();assert.equal(api.mode,'opening')
  // Duplicate events must not restart/bypass the intro.
  api.run();all.go.click();assert.equal(api.mode,'opening')
  complete(f,raf,calls)
  assert.deepEqual(f.read(),{cleared:5,audio:false},'standing intro cannot earn rewards')
 }
}
console.log('PASS fifteen real battle entries: 5 arenas × 3 routes; 24/30/60/90/120 Hz, both motion settings, keyboard/mouse/touch, hard lock, ordered cues, release and first strike')
{
 const f=await fixture('?doi=1&san=2',{},200,{rawOpening:true}),{api,signals}=f,raf=attach(f)
 f.all.go.click();raf.move(234)
 const saved=api.game.openingTime
 assert.equal(api.mode,'opening');assert(saved>3.5&&saved<4.15)
 f.send('blur');const mode=api.mode
 assert.notEqual(mode,'run')
 const clock=api.game.clock
 raf.move(10*60)
 assert.equal(api.game.clock,clock);assert.equal(api.game.openingTime,saved)
 assert(!phases(f).includes('START'))
 api.run();assert.equal(api.mode,'opening')
 f.all.rig.webglcontextlost({preventDefault(){}});assert(f.all.go.disabled)
 raf.move(10*60);assert.equal(api.game.openingTime,saved)
 f.all.rig.webglcontextrestored();assert(!f.all.go.disabled)
 if(api.mode!=='opening')api.run()
 f.visible(false);raf.move(360);assert.equal(api.game.openingTime,saved)
 f.visible(true);if(api.mode!=='opening')api.run()
 const prior=signals.length
 raf.move(118)
 assert.equal(api.mode,'run');assert.equal(phases(f,prior).filter(x=>x==='START').length,1)
 api.pause();assert.equal(api.mode,'pause');api.run();assert.equal(api.mode,'run')
 assert(!f.hud.value);console.log('PASS mid-count blur, visibility, GPU context loss and live pause/resume without replay')
}
// A slow renderer must present every cue, not jump directly across START into live combat.
for(const delta of [260,400,666,1700]){
 const f=await fixture('?doi=1',{},200,{rawOpening:true}),raf=attach(f,1000/delta)
 const calls=observeInstance(f.api.game)
 f.all.go.click();complete(f,raf,calls)
}
console.log('PASS repeated long RAF stalls (260/400/666/1700 ms): ordered cues and live frame with START')
for(const [query,single] of [['?doi=1',false],['?ai=0',false],['?san=2',true]]){
 const f=await fixture(query,{cleared:0,wins:0,tickets:0},200,{rawOpening:true}),raf=attach(f)
 f.all.go.click()
 for(let i=0;i<(single?2:3);i++){
  const game=f.api.game
  const idx=f.signals.length,calls=observeInstance(game)
  complete(f,raf,calls)
  assert.equal(phases(f,idx).filter(v=>v==='START').length,1)
  game.winner=0;game.end=1
  raf.advance();assert.equal(f.api.mode,'result')
  const before=JSON.stringify(f.read())
  f.all.go.click();assert.equal(f.api.mode,'opening')
  assert.notEqual(f.api.game,game);assert.equal(JSON.stringify(f.read()),before)
 }
}
console.log('PASS 8 complete/restart iterations across PvC rematches, PvP rounds/rematches and campaign rounds/rematches')
for(let i=0;i<5;i++){
 const f=await fixture('?san='+i+'&thu=7',{arena:0},200,{rawOpening:true})
 assert.equal(f.api.mode,'run');assert.equal(f.api.game.practice,true)
 assert.equal(f.api.game.cpu,false)
 assert.equal(f.all.vista.dataset.arena,ids[i]);assert.deepEqual(phases(f),[])
}
for(const path of ['app.js','dist/app.js']){
 const app=readFileSync(path,'utf8')
 for(const route of ['dau-may.html?ai=','dau-may.html?doi=1','"dau-may.html"','dau-may.html?thu='])assert(app.includes(route),path+': '+route)
}
console.log('PASS all five non-scoring practice rooms bypass the battle greeting; verified menu route mappings')
