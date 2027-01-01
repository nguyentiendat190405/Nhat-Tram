// Rebuild both low-end fallbacks from the production model. Each frame uses
// the animation clock and bone markers retained from the original duel.
import fs from 'node:fs'
import {createRequire} from 'node:module'
import {execFileSync} from 'node:child_process'
import {productionFighter} from '../qa-fighter.mjs'
import {swordStance} from '../dist/stance.mjs'
import {applyCostumePalette} from '../dist/costume-palette.mjs'
import {software} from '../dist/skin-cpu.mjs'
import * as T from '../dist/rig.mjs'
import steps from '../dist/step-atlas.mjs'
const {loadImage,createCanvas}=createRequire(import.meta.url)('@napi-rs/canvas')
const dir=process.argv[2],page=process.argv[3],walk=page.startsWith('steps'),pg=+page.at(-1),side=walk?0:+page[1]
const src=walk?steps[page]:T.frames[page]
globalThis.self=globalThis
globalThis.createImageBitmap=async b=>{const im=await loadImage(Buffer.from(await b.arrayBuffer()));im.close=()=>{};return im}
globalThis.document={createElement:()=>createCanvas(1,1)}
const gl=await new T.GLTFLoader().parseAsync(new Uint8Array(fs.readFileSync(productionFighter)).buffer,'')
const model=gl.scene,mixer=new T.AnimationMixer(model),stance=swordStance(model)
model.rotation.y=side*Math.PI;model.position.z=walk?0:side?1.02:-1.02
applyCostumePalette(model,0)
const action=mixer.clipAction(gl.animations[walk?+(pg>=6):side]);action.setLoop(T.LoopOnce,1).play();action.paused=true
const size=828,scale=228,half=size/2,ids=new Uint8Array(size*size)
let cx,cy,sprite
const slot=name=>/^Y33 (Aizome|Kasuri|Yomogi|Haori back)/.test(name)?1:/^Y33 Shu|^sash|^Obi/.test(name)?2:0
const cap=v=>Math.max(1,Math.min(255,Math.round(v)))
function write(P,l,t,r,b){
 if(l<2||t<2||r>=size-2||b>=size-2)throw Error('Clipped '+page)
 const w=r-l+1,h=b-t+1,p=Buffer.alloc(w*h*4)
 if(Math.max(w,h)>648)throw Error('Oversize')
 for(let y=t;y<=b;y++)for(let x=l;x<=r;x++){
  const i=y*size+x,j=((y-t)*w+x-l)*4,q=P[i],a=q>>>24
  if(!a)continue
  const R=q&255,G=q>>8&255,B=q>>16&255
  if(ids[i]===1)p[j+1]=cap(Math.round((G*1.15+B*.08)/3)*3)
  else if(ids[i]===2)p[j+2]=cap(Math.round(R*1.14/3)*3)
  else{p[j]=Math.max(1,R&252);p[j+1]=G&252;p[j+2]=B&252}
  p[j+3]=a
 }
 sprite={p,w,h,u:cx+(l-half)/scale,v:cy-(t-half)/scale}
}
const render=software(model,0,{ids,size,scale,write,slot})
const view={w:size,h:size,low:false,project(x,z,y,out=[]){out[0]=half+(x-cx)*scale;out[1]=half-(y-cy)*scale;out[2]=scale;out[3]=12+z;return out}}
const tiles=[],rows=[]
let row=0,x=0,height=0,width=0
for(const [f,rec] of src.entries()){
 action.time=rec[15];mixer.update(0)
 if(walk){
  const id=pg===5||pg===4&&f>=40?1:0,moving=pg<4||pg>=6,gait=pg>=6?Math.floor(f/12)*2:pg*2+Math.floor(f/24)
  const phase=(f%(pg>=6?12:24))/(pg>=6?12:24),clock=moving?phase*.48:((pg===5?f+8:f%40)/40-.16*id)*(id?3.48:3.17)
  const root=model.getObjectByName('mixamorigHips');root.position.x=root.position.z=0
  stance(id,clock,moving?gait:0,phase,+moving,pg>=6)
 }
 model.updateMatrixWorld(true)
 const hip=model.getObjectByName('mixamorigHips').getWorldPosition(new T.Vector3())
 if(Math.abs(hip.z-rec[14])>.002)throw Error('Hips '+page+' '+f+' '+hip.z+' expected '+rec[14])
 cx=hip.z;cy=.95;sprite=null
 render(null,view,{x:cx,z:0},side?'#84f6ff':'#ffb458')
 const {p,w,h,u,v}=sprite
 if(x+w>2816){row=height+3;x=0}
 rows.push([x,row,w,h,+u.toFixed(7),+v.toFixed(7),...rec.slice(6)])
 tiles.push({x,row,w,h,p})
 x+=w+3;width=Math.max(width,x);height=Math.max(height,row+h)
}
const out=Buffer.alloc(width*height*4)
for(const {x,row,w,h,p} of tiles)for(let y=0;y<h;y++)p.copy(out,((row+y)*width+x)*4,y*w*4,(y+1)*w*4)
const path=dir+'/'+page
execFileSync('ffmpeg',['-v','error','-y','-f','rawvideo','-pix_fmt','rgba','-s:v',width+'x'+height,'-i','pipe:0','-frames:v','1','-c:v','libwebp','-lossless','1','-quality','70','-compression_level','2',path+'.webp'],{input:out})
const dec=execFileSync('ffmpeg',['-v','error','-i',path+'.webp','-f','rawvideo','-pix_fmt','rgba','pipe:1'],{maxBuffer:64*1024*1024})
for(let i=0;i<out.length;i+=4)if(out[i+3]!==dec[i+3]||(out[i+3]&&out.readUInt32LE(i)!==dec.readUInt32LE(i)))throw Error('Wrong pixel data on '+page)
fs.writeFileSync(path+'.json',JSON.stringify(rows))
console.log(page,width,height,fs.statSync(path+'.webp').size)
