// Run the production arena module with its real event handlers and fixed-time scheduler;
// only the DOM, queued RAF clock, storage and drawing surfaces are replaced by a test fixture.
import assert from 'node:assert/strict'
import {fixture} from './input-check.mjs'
let inputRuns=0,resets=0,rateRuns=0
const ev=(x,type,ts,data)=>x.send(type,{timeStamp:ts,...data})
function advance(api,start,end,fps=60){for(let t=start+1000/fps;t<end-1e-7;t+=1000/fps)api.tick(t);api.tick(end)}
const actions=[['KeyR','r'],['KeyO','r2']]
for(let i=0;i<5;i++)for(let w=0;w<8;w++)for(const id of [0,1]){
 const owned={equipped:w,history:[w],tickets:331,skin:0,kept:'unchanged'}
 const F=await fixture(`?doi=1&san=${i}`,owned,100),{api,element,all,read}=F
 const b=actions[id];all.go.click();const a=api.game.pair[id],other=api.game.pair[1-id]
 assert.equal(api.blade,w);assert.equal(a.weapon,w);assert.equal(a.ki,0);assert.equal(other.ki,0)
 ev(F,'keydown',104,{code:b[0]});advance(api,104,700);assert.equal(a.state,'charge');assert(a.ki>10&&a.ki<45)
 ev(F,'blur',700,{});assert.equal(api.mode,'pause');assert.notEqual(a.state,'charge');ev(F,'keyup',710,{code:b[0]});assert.equal(a.cd[2],0)
 all.go.click();const target=element('charge',b[1]);ev(F,'pointerdown',710,{target,pointerType:'touch',pointerId:81,clientX:0,clientY:0});advance(api,710,900);assert.equal(a.state,'charge');ev(F,'lostpointercapture',901,{pointerType:'touch',pointerId:81,target});ev(F,'pointerup',902,{pointerType:'touch',pointerId:81,target});assert.notEqual(a.state,'charge');assert.equal(a.cd[2],0)
 ev(F,'keydown',920,{code:b[0]});advance(api,920,3500);assert.equal(a.ki,100);assert.equal(a.cd[2],0);assert.equal(other.ki,0);ev(F,'keyup',3501,{code:b[0]});assert.equal(a.state,'skill');assert(a.cd[2]>0);assert.equal(a.ki,0)
 // Input received twice should not spend twice or enqueue anything for the next round.
 ev(F,'keyup',3502,{code:b[0]});assert.equal(api.game.events.filter(e=>e.kind==='release'&&e.id===id).length,1);assert.deepEqual(read(),owned)
 F.win(id);all.go.click();assert.notEqual(api.game.pair[id],a);assert.equal(api.game.pair[id].ki,0);assert.equal(api.game.pair[id].cd[2],0);assert.equal(api.game.waves.length,0);assert.deepEqual(read(),owned);resets++;inputRuns++
}
// Timestamped real key events with variable RAF. Timing tolerance: at most one fixed 120 Hz step;
// only the first frame depends on the browser's first RAF timestamp, not the charging rules.
async function tape(fps,id){const F=await fixture('?doi=1&san=3',{equipped:3,history:[3]},100);const {api}=F;F.all.go.click();const code=actions[id][0];let next=100+1000/fps;const events=[[125,'keydown'],[625,'keyup'],[755,'keydown'],[3005,'keyup']];for(const [when,type] of events){while(next<when){api.tick(next);next+=1000/fps}ev(F,type,when,{code})}while(next<=3035){api.tick(next);next+=1000/fps}api.tick(3040);const a=api.game.pair[id];assert.equal(a.ki,0);assert.equal(a.state,'skill');assert.equal(api.game.events.filter(e=>e.kind==='release').length,1);return [api.game.clock,a.t,a.cd[2],a.ki]}
for(const id of [0,1]){const base=await tape(60,id);for(const fps of [30,120]){const got=await tape(fps,id);for(let k=0;k<base.length;k++)assert(Math.abs(base[k]-got[k])<=1/120+1e-7,`${fps} Hz: ${base} vs ${got}`);rateRuns++}}
console.log({inputRuns,resets,rateRuns,coverage:'actual keyboard/blur/canceled touch/hold to charged release + play again from data URL query, stub DOM, NOT a browser or true physical device'})
