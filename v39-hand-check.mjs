// Real GLB, original stage coordinates and real production listeners; no
// billboard, fake witness bones, percentages or image-diff surrogates.
import {readFileSync as read} from 'node:fs'
import assert from 'node:assert/strict'
import {productionFighter} from './qa-fighter.mjs'
import * as T from './dist/rig.mjs'
import {makeActor} from './dist/actors.mjs'
import {Match} from './dist/combat.mjs'

globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}})
const gl=await new T.GLTFLoader().parseAsync(new Uint8Array(read(productionFighter)).buffer,'')
const weapons=JSON.parse(read('dist/wardrobe.json')).katana
const pt=()=>new T.Vector3(),up=new T.Vector3(0,1,0),dt=1/120
function actor(id=0,yaw=0,x=0,z=0){
 const m=new Match(weapons).open(2,true),a=m.pair[id],b=m.pair[1-id],s=new T.Scene(),draw=makeActor(gl,s,id,weapons[0].color),o=s.children[0]
 Object.assign(a,{aim:yaw,ux:Math.cos(yaw),uz:Math.sin(yaw),x,z,stepX:0,stepZ:0,walk:0,run:0})
 b.x=x+4*a.ux;b.z=z+4*a.uz
 const tick=t=>{a.t=t;m.clock=t;return draw(a,m,dt,p=>p)}
 const p=n=>o.getObjectByName(n).getWorldPosition(pt())
 for(let i=0;i<161;i++)tick(i*dt)
 return {m,a,s,p,o,tick,j:n=>p('mixamorig'+n)}
}
const wrist=(j,k)=>{const h=j(k+'Hand');return j(k+'HandMiddle1').sub(h).angleTo(h.clone().sub(j(k+'ForeArm')))*180/Math.PI}
for(const full of [false,true])for(const state of ['idle','guard','charge','run','walk']){
const {a,m,j,p,tick}=actor()
if(full&&state!=='charge')continue
a.ki=full?100:0
m.pair[1].x=8.8
Object.assign(a,{state:['run','walk'].includes(state)?'idle':state,walk:+['run','walk'].includes(state),stepX:state==='run'?6:state==='walk'?3:0,run:+(state==='run'),vertical:true})
let ranges=[[],[]],turn=[[],[]],bend=[[],[]]
for(let t=0;t<=130;t++){
a.step=t*.044
tick(1.5+t/100)
if(t<35)continue
for(let i of [0,1]){
let k=i?'Left':'Right',s=j(k+'Arm'),e=j(k+'ForeArm'),h=j(k+'Hand')
ranges[i].push(wrist(j,k))
turn[i].push(e.y-s.y)
bend[i].push(s.sub(e).angleTo(h.sub(e))*180/Math.PI)
}}
assert(Math.max(...ranges.flat())<=43.1,state+' wrist')
if(state==='charge'){
 assert(Math.max(...turn.flat())<.06,'raised elbow')
 assert(Math.min(...bend.flat())>70,'folded forearm')
}
console.log(state,...[ranges,turn,bend].map(a=>a.map(b=>[+Math.min(...b).toFixed(3),+Math.max(...b).toFixed(3)])))
}
