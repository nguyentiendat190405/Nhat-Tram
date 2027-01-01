const assert=require('node:assert/strict')
const fs=require('node:fs')
const vm=require('node:vm')
const app=fs.readFileSync('app.js','utf8')
const slice=(a,b)=>app.slice(app.indexOf(a),app.indexOf(b,app.indexOf(a)+a.length))
let store,deny=false
const listeners={}
const ctx={
  localStorage:{getItem(){return store},setItem(k,v){if(deny)throw Error('quota');store=v}},
  crypto:{getRandomValues(a){a[0]=100;return a}},
  window:{addEventListener(k,fn){listeners[k]=fn}},
  layer:{querySelector:()=>null},view:'home',stopModal(){},hud(){},notify(){},
}
vm.createContext(ctx)
vm.runInContext(slice('const catalog','let view')+slice('function save()', 'function hud()')+slice('function drawOne','function pull')+
slice('function restoreLobby','document.addEventListener("visibilitychange"')+
slice('function handle','function pause()')+'\nthis.s=state;',ctx)
const {s}=ctx
assert.equal(s.tickets,50)
ctx.claim();ctx.claim();assert.equal(s.tickets,60)
store=JSON.stringify({...s,tickets:75,wins:1,cleared:1,skin:5})
listeners.pageshow()
assert.equal(s.tickets,75);assert.equal(s.cleared,1)
store=JSON.stringify({...s,tickets:65,history:[7],equipped:7,shards:12})
ctx.handle('sound')
assert.equal(s.tickets,65);assert.equal(s.wins,1);assert.equal(s.equipped,7)
assert.equal(JSON.parse(store).audio,false)
ctx.handle('swap');ctx.handle('swap')
assert.equal(s.tickets,70);assert.equal(s.shards,2)
store=JSON.stringify({...s,tickets:20,pity:499})
listeners.storage({key:'nt.swords.02',newValue:store})
assert.equal(ctx.drawOne().i,7);assert.equal(s.pity,0);assert.equal(s.shards,3)
deny=true;ctx.save();listeners.pageshow();assert.equal(s.tickets,19)
deny=false;ctx.save();assert.equal(JSON.parse(store).tickets,19)
store=null;listeners.storage({key:null,newValue:null})
assert.equal(s.equipped,0);assert.equal(s.tickets,50)
const duel=fs.readFileSync('duel.js','utf8')
const movie={history:{replaceState(a,b,url){movie.url=url}},flash(){},localStorage:ctx.localStorage}
vm.createContext(movie)
store=JSON.stringify({audio:false,tickets:75})
vm.runInContext(duel.slice(duel.indexOf('const spans='),duel.indexOf('let t='))+
 'let idx=1,t=.48,wait=.03,play=true;'+duel.slice(duel.indexOf('const saveKey'),duel.indexOf('sound=preferences()'))+
 duel.slice(duel.indexOf('function seek('),duel.indexOf("$('time').oninput"))+';this.tick=()=>[idx,t,wait,play];',movie)
assert.equal(movie.preferences().audio,false)
movie.seek(1.5);assert.deepEqual([...movie.tick()],[1,1.5,0,false])
movie.seek(.4);assert.deepEqual([...movie.tick()],[0,.4,0,false])
assert.equal(movie.url,'#toan-tran')
console.log('OK: daily, tickets, stale tabs, restored progress, ownership, history, storage failure, pity, shards, audio and scrubbing')
