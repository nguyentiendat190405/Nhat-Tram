import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {sounds} from './dist/foley.mjs'
const pending=new Set(sounds.map(([k,p])=>k+p))
assert.equal(pending.size,23)
assert(pending.has('guardLow0.8'))
for(const k of ["charge","release","chargeCancel","chargeReady","parry"])assert(pending.has(k+"1"),k)
globalThis.postMessage=({id,pcm},buffers)=>{
 assert(pending.delete(id))
 assert(pcm instanceof Float32Array && buffers[0]===pcm.buffer)
 assert(pcm.every(Number.isFinite)&&pcm.some(v=>Math.abs(v)>.005),id)
}
let done=false
globalThis.close=()=>{done=true}
await import('./dist/foley-worker.mjs')
assert(done&&pending.size===0)
assert.equal(readFileSync('foley.js','utf8'),readFileSync('dist/foley.mjs','utf8'))
console.log('OK: '+sounds.length+' transferred audio clips and source parity')
