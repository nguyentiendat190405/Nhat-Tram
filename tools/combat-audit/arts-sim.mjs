import fs from 'node:fs';import path from 'node:path';import {pathToFileURL} from 'node:url'
const root=path.resolve(process.argv[2]),{Match}=await import(pathToFileURL(root+'/dist/combat.mjs')),weapons=JSON.parse(fs.readFileSync(root+'/dist/wardrobe.json')).katana
let n=+(process.argv[3]||50);const dt=1/120,rows=[]
function rng(x){return()=>((x=(Math.imul(x,1664525)+1013904223)>>>0)/4294967296)}
for(const d of [3,6,8.8,12])for(const w of [0,1,2,3,4,5,6,7])for(const key of ['f','g','r']){
 const r={d,w,key,n,cast:0,impacted:0,dodge:0,block:0,break:0,parry:0,clash:0,whiff:0,dashes:0,noCast:0}
 for(let j=0;j<n;j++){
 const m=new Match(weapons,w,2,rng(193501+j*23991)).open(j%5),[a,b]=m.pair;a.x=-d/2;b.x=d/2
 if(key==='r'){// Show response to the visible RELEASED cast, without free cooldown shortcuts during live play.
 a.ki=100;m.input('r',{});a.t=.47;m.release('r',{})}
 else m.input(key,{});if(a.state!=='skill'){r.noCast++;continue}
 let outcome=null,dodged=false;
 for(let t=0;t<350;t++){m.step(dt); for(const e of m.events){if(e.kind==='strike'&&e.id===0)r.cast++;if(e.kind==='evade'&&e.id===1||b.state==='flip')dodged=true;
 if(e.kind==='burst'&&e.id===0&&['hit','block','deflect','break','clash','shatter'].includes(e.style))outcome={hit:'impacted',block:'block',shatter:'block',deflect:'parry',break:'break',clash:'clash'}[e.style];
 if(e.kind==='finish'&&e.id===0)outcome='impacted'; if(e.kind==='guard'&&e.id===0&&!outcome)outcome='block'}
 m.events.length=0;if(m.winner!==null||a.state!=='skill'&&!m.waves.length&&m.clock>.7)break}
 r[outcome||(dodged?'dodge':'whiff')]++}
 rows.push(r)
}console.log(JSON.stringify(rows))
