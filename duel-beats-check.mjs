import assert from 'node:assert/strict'
import {playback,panAt,impactKind} from './dist/duel-beats.mjs'
import {sr,clip,sounds} from './dist/foley.mjs'
const moments=[]
for(const pass of [false,true]){
 for(const fps of [24,30,60,120]){
  const match={pass,winner:0,end:0}
  let frames=0,first=0
  while(match.end<.79){
   const rate=playback(match,false)
   assert(rate>=.28&&rate<=1)
   assert.equal(playback(match,true),1)
   match.end+=rate/fps
   frames++
   if(!first&&match.end>=.095)first=frames/fps
   assert(frames<fps*1.5)
  }
  assert(first<.14,'contact was frozen for too long')
  assert(frames/fps>.87&&frames/fps<1.36)
  moments.push({fps,pass,duration:frames/fps,first})
 }
}
assert.equal(playback({winner:null},false),1)
for(const pair of [[{kind:'parry',sourceId:1,targetId:0},{kind:'guard',impact:'parry',sourceId:1,targetId:0}],[{kind:'strike',impact:'finish'},{kind:'finish'}],[{kind:'burst',style:'hit'},{kind:'finish'}]]){
 assert.equal(pair.filter(e=>impactKind(e,pair)).length,1)
}
const pan=x=>panAt({id:1,contact:{x,z:0,h:.9}},{w:1024,project:x=>[x]},[{},{base:[920,0]}])
assert(pan(32)<0&&pan(512)===0&&pan(820)>0)
for(const [kind,power] of sounds){
 const data=clip(kind,power)
 assert(data.every(x=>Math.abs(x)<=.86))
 if(!['finish','parry'].includes(kind))continue
 assert(data.findIndex(x=>Math.abs(x)>.08)/sr<.01)
 const rms=(a,b)=>Math.sqrt(data.slice(sr*a,sr*b).reduce((r,x)=>r+x*x,0)/(sr*(b-a)))
 assert(rms(.002,.04)>rms(.19,.24))
 assert(rms(.13,.17)>.01)
 assert(rms(data.length/sr-.012,data.length/sr)<.01)
}
console.table(moments)
const guard={kind:'guard',impact:'block',sourceId:0,targetId:1,contact:{x:0,z:-1,h:1.08}}
const breaking={...guard,kind:'shatter',impact:'shatter',contact:{...guard.contact}}
assert.equal(impactKind(guard,[guard,breaking]),null)
assert.equal(impactKind(breaking,[guard,breaking]),'shatter')
assert.equal(impactKind(guard,[guard,{...breaking,targetId:0}]),'block')
assert.equal(impactKind({kind:'burst',style:'evade'},[]),null)
