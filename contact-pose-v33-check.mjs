// Isolate the animation read of an incoming contact without camera shake, overlays
// or root knockback. Source and receiver bone transforms are sampled on the actual rig.
import fs from 'node:fs';import assert from 'node:assert/strict'
import * as T from './dist/rig.mjs';import {makeActor} from './dist/actors.mjs';import {Match} from './dist/combat.mjs'
globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}})
const gl=await new T.GLTFLoader().parseAsync(new Uint8Array(fs.readFileSync('dist/yen-v33.glb')).buffer,'')
const w=JSON.parse(fs.readFileSync('wardrobe.json')).katana
function sample(id,kind,az,role){
 const m=new Match(w,1).open(2,true),a=m.pair[id],b=m.pair[1-id],s=new T.Scene()
 const actor=makeActor(gl,s,id,'#fff'),model=s.children[0],read=()=>model.getObjectByName('mixamorigHead').getWorldPosition(new T.Vector3())
 const dir=id?-1:1
 Object.assign(a,{state:'stun',aim:id*Math.PI,x:0,z:0,ux:dir,uz:0,t:.10,duration:.36,run:0,walk:0,stepX:0,stepZ:0,reaction:null})
 b.x=dir*2;b.z=0
 const beam={role,kind,ux:Math.cos(az),uz:Math.sin(az),h:1.02,part:'body',power:1,duration:.32,t:0}
 const pose=()=>{const f=actor(a,m,1/120,p=>p);return read()}
 for(let k=0;k<15;k++)pose()
 const base=pose();a.reaction={...beam};const touch=pose()
 a.reaction.t=.09;const peak=pose()
 const d=peak.sub(base)
 const fwd=d.z*beam.ux+d.x*beam.uz
 a.reaction.t=.32;const settle=pose()
 return {dir,kind,az,fwd,drop:d.y,freeze:touch.distanceTo(base),settle:settle.distanceTo(base)}
}
const all=[]
for(let id=0;id<2;id++)for(const offset of [0,.5,-.5])for(const kind of ['kick','block','parry','finish'])all.push(sample(id,kind,(id?0:Math.PI)+offset,'receive'))
console.log(all.map(r=>[r.dir,r.kind,r.az.toFixed(2),r.fwd.toFixed(3),r.drop.toFixed(3),r.freeze.toFixed(3),r.settle.toFixed(3)].join(' ')).join('\n'))
assert(all.every(r=>r.freeze<.012&&r.settle<.012),'frozen or settled silhouette drift')
assert(all.filter(r=>r.kind==='kick'||r.kind==='finish').every(r=>r.fwd>.13),'major impact leans backward in the wrong direction / not visible')
assert(all.filter(r=>r.kind==='parry'||r.kind==='block').every(r=>r.fwd>.035),'defensive catch does not read')
