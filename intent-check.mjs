// Replay through the actual input handlers and fixed 120 Hz combat loop.
import assert from 'node:assert/strict'
import {fixture} from './battle-fixture.mjs'
import {delta} from './dist/view.mjs'

const near=(a,b)=>assert(Math.abs(a-b)<1e-8,`${a} != ${b}`)
const seats=[
 {cut:'KeyJ',guard:'KeyK',dash:'Space',q:'KeyQ',e:'KeyE',r:'KeyL',left:'KeyA',right:'KeyD'},
 {cut:'KeyU',guard:'KeyI',dash:'KeyY',q:'KeyP',e:'BracketLeft',r:'KeyO',left:'ArrowLeft',right:'ArrowRight'}
]
async function start(id,duo=true,d=8.8){
 const f=await fixture(duo?'?doi=1':'')
 f.api.run()
 const m=f.api.game,a=m.pair[id],b=m.pair[1-id]
 m.cpu=false
 m.pair[0].x=-d/2;m.pair[1].x=d/2
 const tap=k=>{f.down(k);f.up(k)}
 const step=n=>{for(let i=0;i<n;i++)m.step(1/120,f.api.input())}
 return {...f,m,a,b,tap,step}
}
for(const [id,k] of seats.entries()){
 const opponent=seats[1-id]
 for(const evade of [false,true])for(const retry of [false,true]){
  const {m,a,down,step,tap}=await start(id,true,2.65)
  tap(k.dash);step(1);tap(k.guard);step(10);tap(k.cut);step(9)
  if(evade)tap(k.q)
  step(4)
  const before=a.queue
  assert.equal(before?.key,evade?'q':undefined)
  assert(a.dashCD>0)
  if(retry)tap(k.dash)
  assert.equal(a.queue,before)
  step(2);down(k.guard,240);step(2);tap(opponent.cut);step(40)
  assert.equal(m.winner,null)
  assert(m.events.some(e=>e.kind==='guard'&&e.id===1-id))
 }
 for(const buffered of ['e','r','q','dash','cut']){
  const {m,a,down,step,tap}=await start(id,true,2.65)
  tap(k.cut);step(9);tap(k[buffered]);step(4);down(k.guard)
  assert.equal(a.state,'cut')
  assert(!a.queue&&!a.next&&!a.third)
  step(4);tap(opponent.cut);step(40)
  assert.equal(m.winner,null)
  assert(m.events.some(e=>e.kind==='guard'&&e.id===1-id))
  assert.deepEqual(m.events.filter(e=>e.kind==='strike'&&e.id===id).map(e=>e.state),['cut'])
  assert.deepEqual(a.cd,[0,0,0])
 }
 // Holding guard before a new command must not erase it on every tick.
 for(const [move,state] of [['e','kick'],['q','slip']]){
  const {a,down,step,tap}=await start(id)
  down(k.guard);tap(k.cut);step(9);tap(k[move]);step(14)
  assert.equal(a.state,state)
 }
 {
  const {a,m,down,tap,step}=await start(id)
  tap(k.e);step(6);tap(k.cut);step(3);down(k.guard)
  assert.equal(a.state,'kick')
  step(72)
  assert.equal(a.state,'guard')
  assert.deepEqual(m.events.filter(e=>e.kind==='strike').map(e=>e.state),['kick'])
 }
 {
  const {a,down,up,step}=await start(id)
  down(k.r);step(5);down(k.guard);up(k.r);step(40)
  assert.equal(a.aim,null);assert.equal(a.cd[2],0);assert.equal(a.state,'guard')
 }
 for(const [dx,dy] of [[.01,0],[0,-4],[5,5],[8,0],[0,-45],[45,0],[-25,25]]){
  const {all,touch,element,a,b,step}=await start(id)
  const stick=id?all.stick2:all.stick,button=element('dodge',id?'q2':'q')
  touch('pointerdown',11,stick,50+dx,50+dy)
  const origin=a.x,other=b.x
  touch('pointerdown',12,button,0,0);touch('pointerup',12,button)
  touch('pointerup',11,stick)
  const length=Math.hypot(dx,dy),rest=length<=8
  assert.equal(a.state,rest?'slip':'flip')
  step(62)
  near(a.x-origin,rest?(id?.28:-.28):2.72*dx/length)
  near(a.z,rest?0:-2.72*dy/length)
  near(b.x,other)
 }
 for(const sign of [-1,1]){
  const {a,b,element,touch,step}=await start(id)
  a.ki=100
  const button=element('skill',id?'r2':'r')
  touch('pointerdown',22,button,500,200)
  const heading=a.aim
  touch('pointermove',22,button,500+sign*100,205)
  near(a.aim,heading-sign*.5);assert(b.aim==null)
  step(56)
  touch('pointerup',22,button)
  near(a.ux,Math.cos(heading-sign*.5));near(a.uz,Math.sin(heading-sign*.5))
 }
}
for(const duo of [false,true])for(const id of duo?[0,1]:[0]){
 const k=seats[id],r=duo?k.r:'KeyR'
 for(const dir of ['left','right'])for(const strafe of [false,true]){
  const {a,b,down,up,api}=await start(id,duo)
  const origin=a.x
  if(strafe)down(k[dir])
  down(r)
  const initial=a.aim
  if(!strafe)down(k[dir])
  for(let i=1;i<=12;i++)api.tick(i*1000/60)
  const dist=Math.hypot(a.x-origin,a.z)
  if(strafe){assert(dist>.05&&dist<.9,'charge permits reduced strafe, not full-speed sprint');near(a.aim,initial)}
  else{near(dist,0);near(delta(a.aim-initial),(dir==='left'?1:-1)*.41262)}
  assert(b.aim==null)
  up(k[dir]);up(r)
 }
}
{
 const {a,b,down,up,api,step}=await start(0)
 a.ki=b.ki=100
 down('KeyL');down('KeyO');down('KeyA');down('ArrowRight')
 const left=a.aim,right=b.aim
 api.tick(10);api.tick(110)
 near(a.aim-left,.116*2.07);near(b.aim-right,-.116*2.07)
 near(a.x,-4.4);near(b.x,4.4)
 down('KeyK');up('KeyL');step(57);up('KeyO')
 assert.equal(a.state,'guard');assert.equal(b.state,'skill')
}
{
 const {a,b,touch,element,all,api,step}=await start(0)
 a.ki=b.ki=100
 const one=element('one','r'),two=element('two','r2')
 touch('pointerdown',11,all.stick,50,5)
 touch('pointerdown',12,all.stick2,50,95)
 touch('pointerdown',21,one,500,180)
 touch('pointerdown',22,two,490,530)
 touch('pointermove',21,one,520,180)
 touch('pointermove',12,all.stick2,50,50)
 const command=api.input()
 assert(command.run&&command.z>.99);assert(!command.two.run);near(command.two.z,0)
 near(a.aim,-.1);near(b.aim,Math.PI)
 step(56)
 touch('pointerup',22,two,390,530)
 touch('pointerup',21,one,560,180)
 near(a.uz,Math.sin(-.3));near(b.uz,Math.sin(Math.PI+.5))
}
for(const prior of [false,true]){
 const {a,down,up,send,step}=await start(0,false)
 a.ki=100
 const move=(clientX,movementX)=>send('pointermove',{pointerType:'mouse',pointerId:1,clientX,movementX})
 if(prior)move(180,15)
 down('KeyR');move(280,prior?0:100)
 near(a.aim,-.5)
 move(260,-20);step(56);up('KeyR')
 near(a.ux,Math.cos(-.4));near(a.uz,Math.sin(-.4))
}
console.log('OK: both seats, cooldown, guard timing, buffered attacks, touch dead zone, aim direction, strafe and first mouse sample')
