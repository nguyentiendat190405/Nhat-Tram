// Match-by-Match check: physical boot witnesses vs rendered bones on the actual shipped GLB.
// No visual ratings inferred. This test fails on fake hits at the old sword-length range.
import {strict as assert} from 'node:assert'
import {readFileSync} from 'node:fs'
import {Match} from './dist/combat.mjs'
import {makeActor} from './dist/actors.mjs'
import * as T from './dist/rig.mjs'
globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}})
const gl=await new T.GLTFLoader().parseAsync(new Uint8Array(readFileSync(new URL('./dist/yen-v33.glb',import.meta.url))).buffer,'')
const defs=JSON.parse(readFileSync(new URL('./dist/wardrobe.json',import.meta.url))).katana,dt=1/120
let count=0,maxGap=0
function pointToSegment(q,a,b){const axis=b.clone().sub(a),t=Math.max(0,Math.min(1,q.clone().sub(a).dot(axis)/axis.lengthSq()));return q.distanceTo(a.clone().addScaledVector(axis,t))}
for(const id of [0,1])for(const yaw of [0,.79,1.57,2.82])for(const d of [1.6,2.30]){
 const m=new Match(defs,3).open(2,true),a=m.pair[id],b=m.pair[1-id],u=new T.Vector2(Math.cos(yaw),Math.sin(yaw));for(const f of m.pair){f.x=(f===a?-1:1)*u.x*d/2;f.z=(f===a?-1:1)*u.y*d/2}
 const scene=new T.Scene(),draw=makeActor(gl,scene,0,'#eeeeee'),paint=()=>draw(a,m,dt,p=>p.toArray());for(let t=0;t<28;t++){m.step(dt);paint()}m.input('e',{},id)
 let got=false
 for(let t=0;t<48;t++){
  m.step(dt);paint();const e=m.events.find(v=>v.kind==='kick');if(!e)continue;got=true
  const world=n=>scene.children[0].getObjectByName('mixamorigRight'+n).getWorldPosition(new T.Vector3()),h=e.contact
  const error=pointToSegment(new T.Vector3(h.z,h.h,h.x),world('Foot'),world('Toe_End'))
  assert(error<.13,'spark too far from rendered boot: '+error);maxGap=Math.max(maxGap,error);break
 }
 assert.equal(got,d<2,'short kick must not damage an opponent in clear air');count++
}
console.log(count+' real GLB impact/miss checks; max rendered ankle–toe to flash gap '+maxGap.toFixed(3)+'m')
