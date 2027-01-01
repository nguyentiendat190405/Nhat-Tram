// Offline QA plate using the game's *actual* CPU z-buffer, skinned GLB,
// wardrobe and texture maps. No screenshots manufactured from reference art.
// node rig-plate-v26.mjs OUT [--film] [--baseline ../original] ; Pillow + ffmpeg.
import fs from 'node:fs';import path from 'node:path';import {pathToFileURL} from 'node:url'
import {spawn,spawnSync} from 'node:child_process';import {once} from 'node:events'
const args=process.argv.slice(2),save=path.resolve(args[0]||'qa-rig'),base=path.resolve(args.includes('--baseline')?args[args.indexOf('--baseline')+1]:'.')
const from=x=>import(pathToFileURL(path.join(base,'dist',x)))
globalThis.self=globalThis
globalThis.createImageBitmap=async blob=>{
 const src=Buffer.from(await blob.arrayBuffer()),p=spawnSync('python',['-c','from PIL import Image; import sys,io; sys.stdout.buffer.write(Image.open(io.BytesIO(sys.stdin.buffer.read())).convert("RGBA").resize((512,512)).tobytes())'],{input:src,maxBuffer:512*512*5})
 if(p.status)throw Error('decode embedded image failed')
 return {width:512,height:512,rgba:new Uint8ClampedArray(p.stdout),close(){}}
}
const T=await from('rig.mjs'),{makeActor}=await from('actors.mjs'),{Match}=await from('combat.mjs'),{software}=await from('skin-cpu.mjs')
const {GLTFLoader,Scene,Vector3}=T
const bytes=fs.readFileSync(path.join(base,process.env.YEN_ASSET||'dist/yen-v33.glb'))
const gl=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')
globalThis.document={createElement(){let image,data;return {get pixels(){return data},getContext(){return {drawImage(im){image=im},getImageData(){return {data:image.rgba}},createImageData(w,h){return {data:new Uint8ClampedArray(w*h*4)}},putImageData(pic){data=pic.data}}}}}}
const weapons=JSON.parse(fs.readFileSync(path.join(base,'wardrobe.json'))).katana
const scene=new Scene(),draw=makeActor(gl,scene,0,weapons[2].color),mdl=scene.children[0],raster=software(mdl,0),m=new Match(weapons,2).open(2,true),a=m.pair[0]
const N=480,H=440,bg=Buffer.alloc(N*H*4),interstitial=Buffer.alloc(N*H*4)
for(let y=0;y<H;y++)for(let x=0;x<N;x++){
 const i=4*(y*N+x),ground=y>(H*.8)
 const value=Math.max(0,1-Math.hypot((x-N*.5)/N,(y-H*.32)/H))
 bg[i]=ground?41+value*8:34+value*18;bg[i+1]=ground?42+value*8:45+value*16;bg[i+2]=ground?40+value*8:51+value*17;bg[i+3]=255
}
const actions=[['01_tru', 'idle'],['02_di','idle',{walk:.6}],['03_chay_doc','idle',{walk:1,run:1,stepX:6}],['04_chay_ngang','idle',{walk:1,run:1,stepZ:6}],['05_ha_thu','guard',{vertical:true}],['06_do_ngang','guard',{vertical:false}],['07_tu_luc','charge'],['08_chuan_bi','cut',{chain:0}],['09_chem_tra','cut',{chain:1}],['10_ket_nhat','cut',{chain:2}],['11_lao_xuyen','rush'],['12_ne_lui','slip'],['13_nhao_lon','flip'],['14_da_pha','kick'],['15_tuyet_ky','skill',{form:'g'}],['16_day_nguoc','recoil'],['17_nga','fall'],['18_nhin_lai','idle']]
const picks=[0,2,4,5,6,7,8,9,12],labels=['Thủ thế','Giữ kiếm bên hông','Thủ dọc','Thủ ngang','Tụ lực','Chuẩn bị chém','Chém trả','Kết đòn','Nén chân né']
fs.mkdirSync(save,{recursive:true})
let clock=0
function frame(idx,u,az=-.92,still=false){
 const [name,state,extra={}]=actions[idx],len=state==='charge'?2.25:state==='rush'?.72:state==='fall'?.72:state==='flip'?.505:.55
 Object.assign(a,{id:0,x:0,z:0,aim:0,ux:1,uz:0,dx:.2,dz:.3,vertical:true,duration:len,wind:.24,reach:1.6,hit:len*.45,t:u*len,state,step:u%1,walk:0,run:0,stepX:0,stepZ:0,vx:0,vz:0,chain:0,stagger:0,done:u>.47,form:'',gait:0,travel:0,ki:100*u,heavy:false,...extra})
 if(idx===3)a.gait=2
 if(idx===0||idx===17)a.t=1.5+u
 m.clock=clock;clock+=1/24
 const v={w:N,h:H,low:false,project(x,z,y,pt=[]){const c=Math.cos(az),s=Math.sin(az),depth=7.8+(z*c+x*s),scale=135*7.8/depth;pt[0]=N*.5+(x*c-z*s)*scale;pt[1]=H*.81-y*scale-(x*s+z*c)*21;pt[2]=scale;pt[3]=depth;return pt}}
 let spots;for(let i=0;i<(still?12:1);i++)spots=draw(a,m,1/24,p=>p)
 const out=Buffer.from(bg)
 // Floor contact shadow is a presentation aid in this rig test strip;
 // derive its center and opacity from the actual foot positions.
 for(const [fx,fz,fy] of spots.feetWorld){
  const [sx,sy,sc]=v.project(fx,fz,0),rx=.175*sc,ry=.034*sc
  for(let y=Math.max(0,Math.floor(sy-ry));y<Math.min(H,sy+ry);y++)for(let x=Math.max(0,Math.floor(sx-rx));x<Math.min(N,sx+rx);x++){
   const r=((x-sx)/rx)**2+((y-sy)/ry)**2;if(r>1)continue
   const k=(y*N+x)*4,d=1-.52*(1-r)**2*Math.max(0,1-(fy-.1)/.55)
   for(let j=0;j<3;j++)out[k+j]*=d
  }
 }
 raster({drawImage(frame,l,t,w,h,xx,yy,ww,hh){
  const px=frame.pixels,sw=frame.width,sx=w/ww,sy=h/hh
  for(let j=Math.max(0,Math.floor(yy));j<Math.min(H,yy+hh);j++)for(let i=Math.max(0,Math.floor(xx));i<Math.min(N,xx+ww);i++){
   const source=4*((Math.max(0,Math.min(sw-1,Math.floor((j-yy)*sy+t))))*sw+Math.max(0,Math.min(sw-1,Math.floor((i-xx)*sx+l))))
   if(px[source+3]){const k=(j*N+i)*4;out[k]=px[source];out[k+1]=px[source+1];out[k+2]=px[source+2]}
  }
 }},v,a,weapons[2].color)
 return out
}
const png=(output,p)=>{const x=spawnSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgba','-video_size',N+'x'+H,'-i','-','-frames:v','1','-threads','1',output],{input:p});if(x.status)throw Error(x.stderr.toString())}
for(let j=0;j<picks.length;j++)for(let k=0;k<3;k++)png(path.join(save,'p'+j+'-'+k+'.png'),frame(picks[j],[.58,.32,.47,.47,.86,.29,.5,.73,.38][j],[-.86,.36,-2.65][k],true))
fs.writeFileSync(path.join(save,'rows.json'),JSON.stringify(labels))
