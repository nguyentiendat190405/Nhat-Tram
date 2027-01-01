// Actual source-mesh raster regression. It samples the real combat projectile
// (incl the delayed second wave) without altering its hit logic or its rig motion.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
import {Match} from './dist/combat.mjs'
import {Orbit} from './dist/view.mjs'
import {forgeDragon} from './dist/dragon-rig.mjs'
import {dragonPath} from './dist/long-stage.mjs'
import {drawPearlCPU} from './dist/pearl-cpu.mjs'
import * as T from './dist/rig.mjs'
const require=createRequire(import.meta.url)
try{require.resolve('@napi-rs/canvas')}catch{console.log('Requires optional @napi-rs/canvas');process.exit(0)}
const {createCanvas}=require('@napi-rs/canvas'),weapons=JSON.parse(readFileSync('dist/wardrobe.json')).katana
const W=860,H=484,ctx=createCanvas(W,H).getContext('2d')
const count=[0,0],bounds=[],times={full:[],low:[]}
for(const low of [false,true]){
 const tier=low?3:2,rig=forgeDragon(T,tier,false,'bach'),vec=new T.Vector3(),fwd=new T.Vector3(),dx=12.6/(rig.spine.length-1)
 // The geometry cannot drift back toward the old triangular body proxy.
 assert(rig.plates.geometry.attributes.position.count>=(low?17:21),'pearl scales have a curved surface')
 assert(rig.spine.length>40,'source vertebrae required')
 for(let j=0;j<rig.plates.geometry.attributes.finish.count;j++)assert(rig.plates.geometry.attributes.finish.getX(j)<.1,'pearl edges cannot emit vibrant stripes')
 const m=new Match(weapons,7,1,()=>.5).open(3,true),[a,b]=m.pair,motion=1/120,cam=new Orbit(true);a.x=-3.2;b.x=3.2
 m.input('r',{aim:0});for(let t=0;t<278;t++)m.step(motion);assert(m.release('r',{aim:0}));m.events.length=0
 for(let tick=0;tick<190;tick++){
  m.step(motion,{two:{guard:true}})
  if(tick%3)continue
  const v=cam.frame(m,motion*3,W,H);v.low=low
  for(const w of m.waves){
   const p=dragonPath(m,w,false),{x,z,height,facingX,facingZ,tilt,scale,phase,bend}=p
   rig.update(m.clock,vec.set(z,height,x),fwd.set(facingZ,tilt,facingX),.63+.2*Math.sin(phase),scale,(s,v)=>{const [back,side,y]=bend(s);return v.set(w.uz*back+w.ux*side,y,w.ux*back-w.uz*side)})
   for(let i=1;i<rig.spine.length;i++)assert(Math.abs(rig.spine[i].p.distanceTo(rig.spine[i-1].p)-dx)<1e-5,'source vertebra gap')
   ctx.clearRect(0,0,W,H)
   const start=performance.now(),ok=drawPearlCPU(ctx,v,p,m.clock)
   const t=performance.now()-start
   if(!ok)continue // When the complete source mesh has actually left the frustum.
   times[low?'low':'full'].push(t);count[+low]++
   if(tick%12===0&&Math.abs(w.x)<2){
    const pix=ctx.getImageData(0,0,W,H).data;let seen=0,lit=0,L=255,U=0,black=0
    for(let k=0;k<pix.length;k+=4)if(pix[k+3]>=128){
     const l=Math.round(.2126*pix[k]+.7152*pix[k+1]+.0722*pix[k+2])
     L=Math.min(L,l);U=Math.max(U,l);seen++;lit+=+(l>150);black+=+(l<6)
    }
    assert(seen>500,'live dragon mesh invisible');assert(U-L>60,'unshaded silhouette')
    assert(lit>40,'luminous enamel lost');assert(black<seen*.07,'invalid black regions')
    bounds.push({low,tick,pixels:seen,highlights:lit,minLuma:L,maxLuma:U,nearBlack:black})
   }
  }
 }
}
for(const t of Object.values(times))t.sort((a,b)=>a-b)
assert(count.every(n=>n>=10));assert(bounds.length>=6)
console.log(JSON.stringify({checks:bounds.length,frames:count,sourceMesh:true,sampling:bounds,timing:Object.fromEntries(Object.entries(times).map(([k,t])=>[k,{p50:t[Math.floor(t.length*.5)],p95:t[Math.floor(t.length*.95)],scope:'isolated native CPU raster, not device FPS'}]))}))
