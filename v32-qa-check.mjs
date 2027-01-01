// Acceptance checks for the released arena simulation. No free charge/instant-cast debug paths.
// Every R begins on input and is released through the same path as human players.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Match,radii} from './dist/combat.mjs'
import {Orbit} from './dist/view.mjs'
const blades=JSON.parse(readFileSync(new URL('./dist/wardrobe.json',import.meta.url))).katana
const DT=1/120,counts={},failures=[]
function test(group,label,fn){try{fn();counts[group]=(counts[group]||0)+1}catch(e){failures.push({group,label,error:e.message})}}
function newRound(map,weapon,id,gap=6){const m=new Match(blades,weapon,1,()=>.5).open(map,true);for(const p of m.pair){p.weapon=weapon;p.x=(p.id?1:-1)*gap/2;p.z=0}return [m,m.pair[id],m.pair[1-id]]}
function ticks(m,n,input={}){for(let i=0;i<n;i++)m.step(DT,input)}
const key=(a,mov={})=>({...mov,aim:a.id?Math.PI:0})
function hold(m,a,n){m.input('r',key(a),a.id);assert.equal(a.state,'charge','R press should start charge, not cast');ticks(m,n)}
function validate(m){assert(Number.isFinite(m.clock));for(const p of m.pair){for(const k of ['x','z','vx','vz','t','ki','fc','gc'])assert(Number.isFinite(p[k]),`P${p.id+1}: ${k}`);assert(p.ki>=-1e-6&&p.ki<=100.000001);assert(Math.hypot(p.x,p.z)<=m.radius+.00001,'arena boundary');assert(p.cd.every(d=>Number.isFinite(d)&&d>=0))}for(const w of m.waves)for(const k of ['x','z','ux','uz','width','speed','left'])assert(Number.isFinite(w[k]),`wave.${k}`)}
for(let map=0;map<5;map++)for(let w=0;w<8;w++)for(let id=0;id<2;id++){
 const title=`map${map+1}/${blades[w].name}/P${id+1}`
 test('chargeFromZero',title,()=>{const [m,a,o]=newRound(map,w,id);assert.equal(a.ki,0);hold(m,a,12);assert(a.ki>0&&a.ki<100);assert.equal(a.cd[2],0);m.release('r',key(a),id);assert.notEqual(a.state,'charge');assert.equal(a.cd[2],0);assert(a.ki>0);assert.equal(o.ki,0);assert.equal(m.waves.length,0);validate(m)})
 test('halfFullRelease',title,()=>{const [m,a]=newRound(map,w,id);a.ki=50;hold(m,a,45);m.release('r',key(a),id);assert.equal(a.cd[2],0);assert(a.ki>50&&a.ki<100);hold(m,a,170);assert.equal(a.ki,100);assert.equal(a.cd[2],0);m.release('r',key(a),id);assert.equal(a.state,'skill');assert.equal(a.ki,0);assert(a.cd[2]>0);let cd=a.cd[2];m.release('r',key(a),id);assert.equal(a.cd[2],cd);validate(m)})
 test('minimumWindupAndCancel',title,()=>{const [m,a]=newRound(map,w,id);a.ki=100;hold(m,a,20);m.release('r',key(a),id);assert.equal(a.ki,100);assert.equal(a.cd[2],0);hold(m,a,60);m.cancelCharge(id);assert.notEqual(a.state,'charge');m.release('r',key(a),id);assert.equal(a.ki,100);assert.equal(a.cd[2],0);assert.equal(m.events.filter(e=>e.kind==='release').length,0);validate(m)})
 test('contactInterrupt',title,()=>{const [m,a,o]=newRound(map,w,id,1.5);a.ki=50;hold(m,a,8);m.input('e',{},o.id);let before=a.ki;for(let j=0;j<90&&a.state==='charge';j++){before=a.ki;m.step(DT)}assert.notEqual(a.state,'charge','landed kick should interrupt charge');assert(a.ki<=before-19.4,'interrupt has cost');m.release('r',key(a),id);assert.equal(a.cd[2],0);validate(m)})
 for(const form of ['f','g','r'])test('physicalCast',title+'/'+form,()=>{const [m,a]=newRound(map,w,id,4.5);if(form==='r'){hold(m,a,280);m.release(form,key(a),id)}else m.input(form,key(a),id);assert.equal(a.state,'skill',form+' accepted');let shots=0,visible=0;for(let t=0;t<480;t++){m.step(DT);if(t%8===0)validate(m);if(m.waves.length)visible++;if(m.winner!==null)break};shots=m.events.filter(e=>e.id===id&&e.kind==='strike').length;assert(shots>0,'no strike');assert(m.winner===id||visible>0,'no contact or emitted wave');if(m.winner!==null){ticks(m,90);assert.equal(m.events.filter(e=>e.kind==='finish').length,1);assert.equal(m.waves.length,0)}validate(m)})
 test('wrongSideMiss',title,()=>{const [m,a]=newRound(map,w,id,9);hold(m,a,272);m.release('r',{aim:id?0:Math.PI},id);ticks(m,480);assert.equal(m.winner,null,'reverse attack hit target behind');assert.equal(m.waves.length,0,'expired wave left behind');validate(m)})
 test('meleeFarMiss',title,()=>{const [m,a]=newRound(map,w,id,5);m.input('cut',{},a.id);ticks(m,160);assert.equal(m.winner,null);assert.equal(m.waves.length,0);assert.equal(m.events.filter(e=>e.kind==='finish').length,0)})
 for(let lens=0;lens<3;lens++)test('camera',title+'/'+lens,()=>{const [m,a]=newRound(map,w,id,7),cam=new Orbit(true);cam.setPreset(lens,true);m.input('f',key(a),id);for(let t=0;t<75;t++){m.step(DT);if(t%9)continue;const v=cam.frame(m,9*DT,1280,720);for(const p of m.pair)for(const y of [.03,1.72]){const [sx,sy,,d]=v.project(p.x,p.z,y);assert(d>0&&sx>0&&sx<1280&&sy>0&&sy<720,`fighter clipped at ${sx},${sy}`)}}})
}
// Driver mirrors fixed-step scheduling (not rendering cost). Input events land at the same sim tick.
function replay(map,w,id,fps){const [m,a]=newRound(map,w,id);let sim=0;for(let f=0;f<fps*4;f++){for(let s=0;s<120/fps;s++,sim++){if(sim===3)m.input('r',key(a),id);if(sim===24)m.release('r',key(a),id);if(sim===36)m.input('r',key(a),id);if(sim===320)m.release('r',key(a),id);if(sim===340)m.input('guard',{},1-id);const guard=sim>=340&&sim<=400;m.step(DT,id?{guard}:{two:{guard}})}}validate(m);return [m.winner,m.clock,...m.pair.map(p=>[p.state,p.x,p.z,p.ki,p.cd,p.t]),m.events.map(e=>[e.kind,e.style,e.id]) ]}
for(let map=0;map<5;map++)for(let w=0;w<8;w++)for(let id=0;id<2;id++)test('fixedStepReplay',`${map}/${w}/${id}`,()=>{const a=replay(map,w,id,30);assert.deepEqual(a,replay(map,w,id,60));assert.deepEqual(a,replay(map,w,id,120))})
// Five continuous simulated minutes, twenty fresh actual Match instances. No process-memory/FPS claim.
test('roundLifetime','5min/20 resets',()=>{for(let round=0;round<20;round++){const [m,a,b]=newRound(round%5,round%8,round%2);assert.equal(m.radius,radii[round%5]);assert.equal(a.ki,0);assert.equal(b.ki,0);for(let tick=0;tick<1800;tick++){if(tick===40||tick===960)m.input('r',key(a),a.id);if(tick===90||tick===1110)m.cancelCharge(a.id);if(tick===320)m.input('f',{aim:Math.PI/2},b.id);if(tick===620)m.input('g',{aim:-Math.PI/2},a.id);m.step(DT);if(tick%60===0)validate(m)}assert.equal(m.winner,null);validate(m)}})
// Nominal PvC, 120 seeded playthroughs, both fighters use gameplay inputs, no injected energy.
// Enforce equivalence of the machine's charge/telegraph/cooldown contract; not a human win-rate estimate.
const cpu={rounds:0,starts:0,releases:0,winners:[0,0,0]};let seedRandom=seed=>()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
for(let seed=1;seed<=120;seed++)test('PvC',String(seed),()=>{
 const m=new Match(blades,seed%8,(seed-1)%3,seedRandom(seed)).open(seed%5);let cpuStart=null;const [a,b]=m.pair
 for(let i=0;i<2400&&m.winner===null;i++){
  if(i%172===33)m.input('f',{aim:Math.atan2(b.z-a.z,b.x-a.x)})
  if(i%469===1)m.input('r');if(i%469===320)m.release('r',{})
  m.step(DT,{guard:i%300<172,x:i%690>399?-.2:0});if(i%60===0)validate(m)
  for(const e of m.events.splice(0))if(e.id===1){
   if(e.kind==='charge'){cpu.starts++;cpuStart=i}
   if(e.kind==='chargeCancel')cpuStart=null
   if(e.kind==='release'){assert(cpuStart!=null,'CPU release without charge');assert((i-cpuStart)*DT>=.45-1e-8,'CPU skipped anticipation');assert.equal(b.ki,0);assert(b.cd[2]>0);cpuStart=null;cpu.releases++}
  }
 }
 cpu.rounds++;cpu.winners[m.winner??2]++;validate(m)
});assert(cpu.releases>=1,'nominal AI never manages a charged release');console.log('scripted PvC',cpu)
console.log('V32 simulation/camera matrix',counts,'failures',failures.length);for(const f of failures.slice(0,8))console.error(f.group,f.label,f.error);if(failures.length)process.exitCode=1
