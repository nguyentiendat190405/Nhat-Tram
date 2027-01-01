import {pathToFileURL} from 'node:url';import path from 'node:path';import fs from 'node:fs';
const base=path.resolve(process.argv[2]),{Match}=await import(pathToFileURL(base+'/dist/combat.mjs')),weapons=JSON.parse(fs.readFileSync(base+'/dist/wardrobe.json')).katana;
const rng=s=>()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296);
const out=[];const count=Number(process.argv[3]||500),groups=[[150,50],[250,67],[350,100],[500,125],[750,117],[1000,167]];const dt=1/120;
for(const [ms,jitter] of groups){const row={ms,jitter,rounds:count,wins:0,loss:0,timeout:0,first:0,afterGuard:0,afterEvade:0,other:0,blocked:0,evaded:0,double:0,mean:0};for(let j=0;j<count;j++){
 const rnd=rng(0x9977+j*101),ai=rng(0x6ad753+j*31991),m=new Match(weapons,0,2,ai).open(j%5);
 let t=0,next=rnd()*.5,guard=false,dodge=false,press=0;
 for(;t<25&&m.winner===null;t+=dt){
 if(t+1e-8>=next){m.input('dash',{});press++;next+=(ms+jitter*(2*rnd()-1))/1000}
 m.step(dt,{});for(const e of m.events){if(e.kind==='guard'&&e.impact!=='cross'){guard=true;row.blocked++}if(e.impact==='cross')row.double++;if(e.kind==='evade'){dodge=true;row.evaded++}} m.events.length=0}
 row.mean+=t/count;if(m.winner===0){row.wins++;if(dodge)row.afterEvade++;else if(guard)row.afterGuard++;else if(m.pair[0].dashCD>0)row.first++;else row.other++}else if(m.winner===1)row.loss++;else row.timeout++
}out.push(row);console.log(JSON.stringify(row))}
