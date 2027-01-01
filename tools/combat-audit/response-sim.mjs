import fs from 'node:fs';import path from 'node:path';import {pathToFileURL} from 'node:url'
const root=path.resolve(process.argv[2]),{Match}=await import(pathToFileURL(root+'/dist/combat.mjs')),weapons=JSON.parse(fs.readFileSync(root+'/dist/wardrobe.json')).katana
const rng=x=>()=>((x=(Math.imul(x,1664525)+1013904223)>>>0)/4294967296),dt=1/120;
const per={kickVsGuard:{},eApproach:[],dodge:{}};function fresh(d,id=0,duo=true,map=0,seed=0){const m=new Match(weapons,0,2,rng(((0xa909b+seed)*47531)>>>0)).open(map,duo); m.pair[id].x=-d/2;m.pair[1-id].x=d/2;return m}
for(const d of [1.4,1.6,1.8,2,2.2,2.3,2.4]){let x=per.kickVsGuard[d]={contact:0,wonAtMs:[],guardedAtMs:[]};for(const ms of [0,50,100,180,235,250,300,350,400,450,500,550,650,750,900]){
const m=fresh(d);m.input('guard',{},1);m.input('e',{});for(let f=0;f<230;f++){if(f===Math.round(ms/1000/dt))m.input('cut',{});m.step(dt,{two:{guard:true}})}x.contact+=m.events.some(e=>e.kind==='kick');(m.winner===0?x.wonAtMs:x.guardedAtMs).push(ms)}}
for(const method of ['e','cut'])for(const n of [0,1,2]){let x={method,n,success:0,loss:0,timeout:0,kicks:0,attempts:0,confirmed:0},tries=120;
for(let j=0;j<tries;j++){const m=fresh(8.8,0,false,j%5,j);m.level=n;m.pair[1].weapon=[1,3,6][n];let next=0,confirm=0,did=false;for(let f=0;f<2200&&m.winner===null;f++){let [p,b]=m.pair,dx=b.x-p.x,dz=b.z-p.z,d=Math.hypot(dx,dz)||1;
if(d<2.05&&m.clock>=next){next=m.clock+.41+((j*.037)%0.21);if(method==='e'&&!p.cd[1]){m.input('e');x.attempts++}else if(method==='cut')m.input('cut')}
if(confirm&&m.clock>=confirm){m.input('cut');confirm=0;x.confirmed++}m.step(dt,{x:d>1.89?dx/d:0,z:d>1.89?dz/d:0}); for(const e of m.events)if(e.kind==='kick'&&e.id===0){x.kicks++;confirm=m.clock+.083+(j%6)*.0133}m.events.length=0}
 x[m.winner===0?'success':m.winner===1?'loss':'timeout']++}per.eApproach.push(x)}
for(const wall of [0,1])for(const mov of [0,1])for(const id of [0,1]){
 let prev=null,maxDelta=0,peak=0,push=0,sample=[]
 for(let i=0;i<=8;i++){const d=1.68+.005*i,m=fresh(d,id,true);const [a,b]=[m.pair[id],m.pair[1-id]],sign=id?-1:1,rb=wall?m.radius-.04:3;b.x=sign*rb;a.x=sign*(rb-d);m.input('q',{x:sign},id);let b0=b.x
 const st=a.x
 for(let f=0;f<80;f++){let x=a.x,z=a.z;const mvt={z:mov&&f>20&&f<44?.28:0};m.step(dt,id?mvt:{two:mvt});peak=Math.max(peak,Math.hypot(a.x-x,a.z-z))}
 const end=[a.x-st,a.z];if(prev)maxDelta=Math.max(maxDelta,Math.hypot(prev[0]-end[0],prev[1]-end[1]));prev=end;push=Math.max(push,Math.abs(b.x-b0));sample.push(end.map(x=>+x.toFixed(3)))}
 per.dodge[[wall,mov,id].join('-')]={maxDelta,peak,push,landing:sample}}
console.log(JSON.stringify(per,null,1))
