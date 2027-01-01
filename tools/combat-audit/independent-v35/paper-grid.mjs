import fs from 'node:fs';import path from 'node:path';import {pathToFileURL} from 'node:url'
const dir=path.resolve(process.argv[2]),{Match}=await import(pathToFileURL(dir+'/dist/combat.mjs')),w=JSON.parse(fs.readFileSync(dir+'/dist/wardrobe.json')).katana;let variant=process.argv[3]||'hard';
const rng=seed=>()=>{let x=(seed+=0x9e3779b9)>>>0;x=Math.imul(x^(x>>>16),0x21f0aaad);x=Math.imul(x^(x>>>15),0x735a2d97);return((x^(x>>>15))>>>0)/4294967296},dt=1/120;
const rows=variant==='chapter'?Array.from({length:5},(_,i)=>['Space','closingJ','closingEJ','F+G'].map(type=>({map:i,level:[0,0,1,1,2][i],weapon:[0,2,5,3,7][i],type,period:150,jitter:0,n:200}))).flat():variant==='hard'?[[150,50],[250,67],[350,100],[500,125],[750,117],[1000,167]].map(([period,jitter])=>({map:0,level:2,weapon:6,type:'Space',period,jitter,n:500})):Array.from({length:3},(_,level)=>['closingJ','closingEJ','closeEJ'].map(type=>({map:0,level,weapon:[1,3,6][level],period:150,jitter:15,type,n:250}))).flat();
for(const r of rows){let {map,level,weapon,type,period,jitter,n}=r;let wins=0,timeout=0,pre=0,everEvaded=0,kickTouch=0,kickMiss=0,kickJ=0,publicGap=0,vault=0,afterGuard=0,guarding=0;
for(let i=0;i<n;i++){
const rr=rng(23293461+i*9109),ctrl=rng(21290211+i*8029),m=new Match(w,0,level,rr).open(map);m.pair[1].weapon=weapon;if(variant==='chapter')m.chapter=map;if(type==='closeEJ'){m.pair[0].x=-.95;m.pair[1].x=.95}
let next=type==='Space'&&jitter?ctrl()*.5:0,off=0,observedD=false,observedG=false,sawConfirm=false,startedNear=false;
for(let f=0;f<1440&&m.winner===null;f++){let [a,b]=m.pair,dist=Math.hypot(a.x-b.x,a.z-b.z);const close=type.startsWith('closing')&&dist>1.72;const ux=(b.x-a.x)/dist,uz=(b.z-a.z)/dist,inp={x:close?ux:0,z:close?uz:0,run:close};if(f*dt>=next){if(type==='Space')m.input('dash',{});else if(type==='F+G')m.input(off++%2?'g':'f',{});else if(type==='closingJ'&&dist<2.4)m.input('cut',inp);else if(type!=='closingJ'&&dist<2.5){if(a.cd[1]<.04&&a.state!=='kick')m.input('e',inp);m.input('cut',{})}
 next+=(period+jitter*(2*ctrl()-1))/1000}
 m.step(dt,inp);for(const e of m.events){if(e.kind==='guard'&&e.impact!=='cross')observedG=true;if(e.kind==='evade'||(b.state==='flip'&&a.state==='kick'))observedD=true;if(e.id===0&&e.kind==='kick'){sawConfirm=true;kickTouch++}if(e.id===0&&e.kind==='miss'&&e.state==='kick')kickMiss++
 }m.events.length=0}
 if(observedD)everEvaded++;if(observedG)guarding++;if(m.winner===0){wins++;if(m.lastFinish?.form==='kick'||sawConfirm)kickJ++;if(observedG)afterGuard++;if(!observedG&&!observedD)pre++}else if(m.winner==null)timeout++}
console.log(JSON.stringify({...r,wins,loss:n-wins-timeout,timeout,pre,everEvaded,kickTouch,kickMiss,kickJ,afterGuard,guarding}))}
