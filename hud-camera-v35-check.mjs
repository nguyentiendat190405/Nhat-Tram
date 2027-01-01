import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Match} from './dist/combat.mjs'
import {Orbit} from './dist/view.mjs'
import {targetMarker} from './dist/target-marker-v35.mjs'
import {fixture} from './battle-fixture.mjs'
const weapons=JSON.parse(readFileSync('dist/wardrobe.json')).katana
let checks=0,front=0
for(const [w,h] of [[360,780],[390,844],[844,390],[1280,720],[1600,900]])for(const arena of [0,1,2,3,4]){
 const m=new Match(weapons).open(arena,false),orbit=new Orbit(false)
 const [a,b]=m.pair
 for(let t=0;t<240;t++){
  const f=t/239,r=Math.PI*f
  a.x=-4*Math.cos(r);b.x=4*Math.cos(r);a.z=-.74*Math.sin(r);b.z=.74*Math.sin(r);m.clock=1+t/60
  // Three B presses return to original lens. Two C presses restore tracking.
  if([40,100,160].includes(t))orbit.setPreset((orbit.preset+1)%3,false)
  if(t===65||t===80)orbit.lock=!orbit.lock
  const v=orbit.frame(m,1/60,w,h);v.locked=orbit.lock
  // Off-centred head mimics a flinch and a level change. The ground root
  // alone cannot represent where the head is in a hit or a step.
  const head=[b.x+.10*Math.sin(t*.28),b.z+.15*Math.cos(t*.17),1.56-.37*(.5+.5*Math.cos(t*.21))]
  const is=targetMarker(v,m,b,{headWorld:head})
  assert.equal(targetMarker(v,m,a,{headWorld:head}),null)
  if(!v.locked)assert.equal(is,null)
  else{
   assert(is&&Number.isFinite(is.x)&&Number.isFinite(is.y))
   assert(is.x>=0&&is.y>=0&&is.x<=w&&is.y<=h)
   if(!is.edge){
    const p=v.project(head[0],head[1],head[2]+.43)
    assert(Math.hypot(is.x-p[0],is.y-p[1])<.001);front++
   }
  }checks++
 }
 assert.equal(orbit.preset,0);assert(orbit.lock)
 m.duo=true;assert.equal(targetMarker(orbit.frame(m,1/60,w,h),m,b),null)
 m.duo=false;m.openingTime=0;assert.equal(targetMarker(orbit.frame(m,1/60,w,h),m,b),null)
 m.openingTime=null;m.winner=0;assert.equal(targetMarker(orbit.frame(m,1/60,w,h),m,b),null)
}
{
 // Fit the actual long-range lesson, not just whether roots project on screen.
 const m=new Match(weapons).open(2,false),[a,b]=m.pair,cam=new Orbit()
 a.x=-4.4;b.x=4.4;a.z=b.z=0;m.clock=1.2
 let v;for(let i=0;i<80;i++)v=cam.frame(m,1/60,352,644)
 const body=p=>v.project(p.x,p.z)[1]-v.project(p.x,p.z,1.7)[1]
 assert(body(a)>175&&body(b)>81,'long portrait must resolve opposite figure, not a speck')
 assert(v.project(a.x,a.z,1.3)[0]>352*.1,'near shoulder crowded against screen edge')
}
{
 // Exercise the shipped key handlers, not just camera internals. Lens changes,
 // unlocking during a charged hold and relocking before release must never
 // replace the stored shot direction with camera yaw.
 const {api,down,up}=await fixture('?thu=0',{},100);api.run()
 const m=api.game,[a,b]=m.pair;a.x=1.3;a.z=-.2;b.x=-1.3;b.z=.7
 a.ki=100;const theta=Math.atan2(b.z-a.z,b.x-a.x)
 down('KeyR');assert.equal(a.state,'charge')
 down('KeyB');up('KeyB');down('KeyC');up('KeyC');assert(!api.view.lock)
 down('KeyB');up('KeyB');down('KeyB');up('KeyB');assert.equal(api.view.preset,0)
 api.view.yaw=theta-.85
 for(let i=0;i<65;i++)m.step(1/120,api.input())
 down('KeyC');up('KeyC');assert(api.view.lock)
 up('KeyR');assert.equal(a.state,'skill')
 assert(Math.hypot(a.ux-Math.cos(theta),a.uz-Math.sin(theta))<1e-7)
}
const F=await fixture('?thu=0');F.api.run()
const toggles=new Map();F.all.poise0.classList.toggle=(key,value)=>toggles.set(key,value);
for(const g of [99,34.9,20,19.8,0,75]){
 F.api.game.pair[0].poise=g;F.api.updateKi()
 const node=F.all.poise0,value=Math.floor(g)
 assert.equal(toggles.get('critical'),value<20)
 assert.equal(F.all.poiseFill0.style.width,value+'%')
 assert.equal(toggles.get('low'),value<35)
}
const css=readFileSync('dist/combat-hud-v33.css','utf8')
assert(css.includes("attr(aria-valuenow)"));assert(css.includes("attr(data-cd)"))
// Even composited against pure white snow, the badge text clears AA for
// small text. It must not depend on greying text against a map.
const lum=rgb=>rgb.map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4}).reduce((s,x,i)=>s+x*[.2126,.7152,.0722][i],0)
const bg=[37,42,48].map(v=>v*242/255+255*(1-242/255)),ratio=(lum([255,244,217])+.05)/(lum(bg)+.05)
assert(ratio>7)
assert(front>checks*.88)
console.log('PASS',checks,'frames / 5 maps / 5 shapes; B×3 C×2; animated enemy tracked, open/duo/win suppressed;',front,'on-screen checks; guard 20/19 threshold; min cooldown badge contrast',ratio.toFixed(2)+':1')
