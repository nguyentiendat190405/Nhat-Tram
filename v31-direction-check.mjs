// Mathematical camera framing + sample bank measures, independent of GPU.
import assert from 'node:assert/strict'
import {Orbit,angle} from './dist/view.mjs'
import {sr,clip,makeFoleyGate} from './dist/foley.mjs'
import {floorLevel,floorMips} from './dist/horizon.mjs'
const geom=(r,d,dir)=>{const a={x:-d*.5*Math.cos(dir),z:-d*.5*Math.sin(dir)},b={x:-a.x,z:-a.z};return {pair:[a,b],radius:r}}
const eye=v=>[v.cx,v.cy,v.cz];const gap=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]))
const frame=(o,m,w=1440,h=810)=>o.frame(m,1/60,w,h)
const m=geom(15,3,0),cam=new Orbit()
let v=frame(cam,m)
const proj=p=>v.project(p.x,p.z,.82)
const heights=m.pair.map(p=>Math.round(v.project(p.x,p.z)[1]-v.project(p.x,p.z,1.8)[1]))
assert(Math.min(...heights)>270)
assert(Math.abs(proj(m.pair[0])[0]-proj(m.pair[1])[0])>520)
const pos=eye(v)
m.pair[1].state='charge'
for(let i=0;i<50;i++)v=frame(cam,m)
assert(gap(pos,eye(v))<.19&&gap(pos,eye(v))>.10)
m.pair[1].state='idle'
for(let i=0;i<180;i++)frame(cam,m)
const reduced=new Orbit();reduced.reduce=true;const stable=eye(frame(reduced,m));reduced.contact('finish',1.6)
assert.deepEqual(eye(frame(reduced,m)),stable)
for(let i=0;i<20;i++)cam.contact('finish',1.65)
let peak=0;for(let i=0;i<25;i++)peak=Math.max(peak,gap(eye(frame(cam,m)),pos))
assert(peak>.001&&peak<.10)
assert(gap(eye(frame(cam,m)),pos)<.0005)
let checks=0
for(const ww of [390,844,1440])for(const hh of [390,844])for(let dir=0;dir<16;dir++){
 const sim=geom(17,17,dir*Math.PI/8),[a,b]=sim.pair
 a.x=17*Math.cos(dir*Math.PI/8);a.z=17*Math.sin(dir*Math.PI/8)
 b.x=17*Math.cos((dir+6)*Math.PI/8);b.z=17*Math.sin((dir+6)*Math.PI/8)
 const o=new Orbit();o.yaw=angle(a,b)
 for(const n of [0,1,2,0]){o.setPreset(n)
  for(let j=0;j<25;j++){
   const shot=frame(o,sim,ww,hh)
   for(const p of sim.pair)for(const h of [0,1.84]){
    const [x,y,k,d]=shot.project(p.x,p.z,h);assert(x>=-1&&x<=ww+1&&y>=0&&y<=hh&&d>0)
    checks++
   }
   if(n===0&&o.wide<.02&&o.high<.02)assert(Math.hypot(shot.cx,shot.cz)<=sim.radius+4.651)
  }
 }
}
const clips=['air','step','guard','kick','charge','chargeCancel','chargeReady','parry','release','finish']
const pcmMeasure=clips.map(k=>{
 const x=clip(k,k==='step'?.18:1),peak=x.reduce((m,v)=>Math.max(m,Math.abs(v)),0)
 const t=x.findIndex(v=>Math.abs(v)>.055)/sr
 assert(t>=0&&t<.120&&peak<.86&&peak>.16,k)
 assert(Number.isFinite(x[x.length-1])&&Math.abs(x[x.length-1])<.0001)
 return {cue:k,onsetMs:Math.round(t*1000),ms:Math.round(x.length*1000/sr)}
})
const gate=makeFoleyGate();assert(gate('air',0));assert(!gate('air',.01));assert(gate('step',.02));assert(gate('charge',.03));assert(!gate('air',.06))
assert(gate('guard',.06));assert(!gate('clash',.061));assert(gate('release',.062));assert(gate('step',.13));assert(!gate('unknown',.14))
const arr=Uint32Array.from({length:256},(_,i)=>((i^(i>>4))&1)?0xffe0e0e0:0xff202020)
const mips=floorMips(arr,16);assert.equal(mips.length,5)
for(const mip of mips.slice(1))for(const v of mip)assert.equal(v,0xff808080)
assert.equal(floorLevel(.9),0);assert.equal(floorLevel(9),3);assert.equal(floorLevel(30),4)
console.log(JSON.stringify({framingChecks:checks,bodyPxAtThreeMetres:heights,peakRecoilM:+peak.toFixed(3),pcmMeasure},null,1))
