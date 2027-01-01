import assert from 'node:assert/strict'
import fs from 'node:fs'
import {Match} from './dist/combat.mjs'
import {gap,range,RADIUS} from './dist/rush.mjs'
import {track,drawFloor,swordImpact} from './dist/stage.mjs'
import {PerspectiveCamera,Vector3} from './dist/rig.mjs'
const w=JSON.parse(fs.readFileSync('dist/wardrobe.json')).katana
function game(i=0){
 const m=new Match(w,i);m.cpu=false
 return m
}
function step(m,j,input={}){
 for(let n=0;n<j;n++)m.step(1/120,input)
}
for(const [attacker,guard] of [[0,false],[1,false],[0,true],[1,true]]){
 const m=game(),[p,b]=m.pair
 const a=m.pair[attacker],foe=m.pair[1-attacker]
 if(guard)foe.state='guard'
 m.act(a,'dash')
 const input=guard&&attacker?{guard:true}:{}
 for(let k=0;k<120&&!m.cinema;k++)step(m,1,input)
 assert.ok(m.cinema)
 assert.equal(m.cinema.block,guard)
 step(m,60,input)
 if(guard){assert.equal(m.winner,null);assert.ok(gap(p,b)>4);assert.ok(m.events.some(e=>e.kind==='guard'))}
 else{assert.equal(m.winner,attacker);assert.ok(p.x>b.x);assert.equal(m.events.filter(e=>e.kind==='finish').length,1)}
}
for(const offset of [-6,0,6]){
 const m=game()
 m.act(m.pair[1],'dash');step(m,38+offset);m.input('dash');step(m,42)
 assert.ok(m.cinema?.both)
 assert.equal(m.winner,offset===0?null:offset<0?0:1)
}
{
 const m=game()
 m.act(m.pair[1],'dash');step(m,42);m.input('q',{z:1});step(m,77)
 assert.equal(m.winner,null);assert.ok(m.pair[0].z>2.6)
}
for(let i=0;i<8;i++)for(const delta of [-.12,.12]){
 const m=game(i);m.pair[1].x=m.pair[0].x+range[i]+delta
 m.input('r')
 const log=[]
 for(let k=0;k<120&&!m.events.some(e=>e.kind==='strike');k++)step(m,1)
 assert.equal(m.winner,delta<0?0:null,w[i].name+' '+delta)
}
const ctx=new Proxy({createLinearGradient:()=>ctx,createRadialGradient:()=>ctx},{get:(o,k)=>o[k]||((...args)=>assert.ok(args.every(v=>typeof v!=='number'||Number.isFinite(v)),k))})
for(const [width,h] of [[1363,936],[412,890],[1920,1080]]){
 const m=game(),shot={}
 for(let n=0;n<360;n++){
  const ang=n*.024,d=.65+8.33*(.5+.5*Math.sin(n*.063))
  m.pair.forEach((a,i)=>{a.x=(i?d:-d)*Math.cos(ang);a.z=(i?d:-d)*Math.sin(ang)})
  const v={w:width,h,shake:0,zoom:0};track(v,m,1/60,shot)
  const cam=new PerspectiveCamera(360/Math.PI*Math.atan(h/(2*v.lens)),width/h,.1,60)
  const ct=Math.cos(v.tilt),st=Math.sin(v.tilt)
  cam.setViewOffset(width,h,width/2-v.ox,h/2-v.oy,width,h)
  cam.position.set(-v.c*v.distance*ct,v.focus+v.distance*st,v.s*v.distance*ct)
  cam.lookAt(0,v.focus,0);cam.updateProjectionMatrix();cam.updateMatrixWorld()
  for(const a of m.pair){
   const [x,y]=v.project(a.x,a.z)
   assert.ok(x>0&&x<width&&y>0&&y<h,[x,y,width,h])
   const p=new Vector3(a.z,0,a.x).project(cam)
   assert.ok(Math.abs((1+p.x)*width/2-x)<.001&&Math.abs((1-p.y)*h/2-y)<.001)
   assert.ok(Math.hypot(a.x,a.z)<=RADIUS)
  }
  if(n%72===0){
   const art={naturalWidth:1,width:1700,height:960}
   drawFloor(ctx,v,['dojo','bell','lake','bamboo','veranda'][n/72],false,art)
   swordImpact(ctx,v,m,['#ffffff','#fffabb'],false)
  }
 }
}
console.log('OK: two-way passing cuts, guard recoil, synchronized clash, lateral dodge, first-hit ranges, orbit and WebGL agreement')
