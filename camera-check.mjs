import fs from 'node:fs'
import {Orbit} from './dist/view.mjs'
import {Match} from './dist/combat.mjs'
import assert from 'node:assert/strict'
const steps=process.argv.includes('--stress')?48:12
const k=JSON.parse(fs.readFileSync('dist/wardrobe.json')).katana
for(const [w,h] of [[360,812],[900,540],[1366,768]]){
 for(const duo of [false,true]){
 let total=0,behind=0,clipped=0,feet=0,head=0,peak=0
 for(const zoom of [.75,1,1.25])for(const preset of [0,1,2])for(let n=0;n<steps;n++){
 const m=new Match(k,7).open(2,duo),v=new Orbit(duo)
 const [a,b]=m.pair
 const angle=n*Math.PI*2/steps
 a.x=Math.cos(angle)*19.5;a.z=Math.sin(angle)*19.5
 b.x=Math.cos(angle+1)*19.5;b.z=Math.sin(angle+1)*19.5
 if(!duo)v.yaw=Math.atan2(b.z-a.z,b.x-a.x)
 v.zoom=zoom;v.setPreset(preset,true)
 for(let i=0;i<110;i++){
  if(i===1)m.input('dash')
  if(i===4)m.input('dash',{},1)
  m.step(1/120);m.step(1/120)
  const orig=v.yaw
  const lens=v.frame(m,1/60,w,h)
  peak=Math.max(peak,Math.abs(orig-v.yaw))
  for(const p of m.pair){
    const [x,y,s,d]=lens.project(p.x,p.z,1.66)
    if(!(d>0&&Number.isFinite(x+y+s+d)))behind++
    if(x<0||x>w||y<0||y>h)clipped++
    if(lens.project(p.x,p.z)[1]>.84*h)feet++
    if(y<.10*h)head++
    total++
  }
 }
 }
 assert.equal(behind+clipped+feet+head,0,JSON.stringify({w,h,duo,behind,clipped}))
 console.log({w,h,duo,total,behind,clipped,feet,head,peak})
 }
}
