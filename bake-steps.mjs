import * as T from './dist/rig.mjs'
import {swordStance} from './dist/stance.mjs'
import fs from 'node:fs'
global.self=global;global.createImageBitmap=async()=>({width:1,height:1})
const gl=await new T.GLTFLoader().parseAsync(new Uint8Array(fs.readFileSync('dist/yen.glb')).buffer,'')
const o=gl.scene,m=new T.AnimationMixer(o),stance=swordStance(o)
import {execFileSync as run} from 'node:child_process'
const tex=fs.readFileSync(process.env.TEX)
const page=+process.argv[2],side=0
const act=m.clipAction(gl.animations[page>=6?1:0]);act.setLoop(T.LoopOnce,1).play();act.paused=true
const meshes=[],v=new T.Vector3(),meta=[]
o.traverse(x=>{if(x.isMesh)meshes.push(x)})
const n=536,u=228,W=n*6,F=Buffer.alloc(W*n*8*4),Z=new Float32Array(n*n),P=new Uint32Array(n*n)
let idx=0
const clothes={Kosode:1,Cowl:.88,Sode:.87,Greaves:.51,Hakama:.65,Kote:.62,Tabi:.45}
for(let frame=0;frame<(page===5?32:48);frame++){
 const ox=(idx%6)*n,oy=Math.floor(idx/6)*n
 const id=page===5||page===4&&frame>=40?1:0
 const walk=page<4||page>=6,gait=page>=6?Math.floor(frame/12)*2:page*2+Math.floor(frame/24)
 const phase=(frame%(page>=6?12:24))/(page>=6?12:24)
 const clock=walk?phase*.48:((page===5?frame+8:frame%40)/40-.16*id)*(id?3.48:3.17)
 const t=page===6?1:page===7?2.167:.2+.19*Math.sin(clock*2)
 act.time=t;m.update(0)
 const root=o.getObjectByName('mixamorigHips');root.position.x=root.position.z=0
 stance(id,clock,walk?gait:0,phase,+walk,page>=6);o.updateMatrixWorld(true)
 let verts=[],xmin=50,xmax=-50,ymin=50,ymax=-50;
 for(let obj of meshes){
  const geo=obj.geometry,A=geo.attributes,VV=new Float32Array(A.position.count*3);
  for(let j=0;j<A.position.count;j++){
   obj.getVertexPosition(j,v);v.applyMatrix4(obj.matrixWorld);
   VV[j*3]=v.z;VV[j*3+1]=v.y;VV[j*3+2]=-v.x;
   xmin=Math.min(xmin,v.z);xmax=Math.max(xmax,v.z);ymin=Math.min(ymin,v.y);ymax=Math.max(ymax,v.y)
  }
  verts.push([obj,VV])
 }

let x0=(xmin+xmax)/2-n/(2*u),y0=(ymin+ymax)/2+n/(2*u)
if(Math.max(xmax-xmin,ymax-ymin)*u>n-2)console.log('bounds',frame,xmax-xmin,ymax-ymin)
let feet=['RightFoot','LeftFoot','Hips'].map(x=>o.getObjectByName('mixamorig'+x).getWorldPosition(new T.Vector3()).toArray())
meta.push([x0,y0,...feet.flat(),t,...['Edge_Start','Edge_End'].flatMap(k=>o.getObjectByName(k).getWorldPosition(new T.Vector3()).toArray())])
 Z.fill(-99);P.fill(0);
 for(let [o,p] of verts){
 let g=o.geometry,uv=g.attributes.uv,mat=o.material,tag=mat.name,index=g.index?.array||Array.from({length:p.length/3},(_,i)=>i);
 let c=mat.color.clone().convertLinearToSRGB(),rgb=[c.r*255,c.g*255,c.b*255];
 if(tag==='Buzz')rgb=[30,26,41]
 for(let k=0;k<index.length;k+=3){
 let i=index[k],j=index[k+1],l=index[k+2];
 let ax=p[i*3],ay=p[i*3+1],az=p[i*3+2],bx=p[j*3]-ax,by=p[j*3+1]-ay,bz=p[j*3+2]-az,cx=p[l*3]-ax,cy=p[l*3+1]-ay,cz=p[l*3+2]-az;
 let nz=bx*cy-by*cx;if(Math.abs(nz)<1e-10)continue;
 let nx=by*cz-bz*cy,ny=bz*cx-bx*cz,nm=Math.hypot(nx,ny,nz)*Math.sign(nz);
 let lam=(.42*nx+.69*ny+.45*nz)/nm,light=lam>.57?1.03:lam>.01?.81:.58,rim=Math.min(1,Math.max(0,(-nx*.86+ny*.61)/nm-.56)*2.9)

 let r=rgb[0],gr=rgb[1],b=rgb[2],body=clothes[tag],sash=tag.startsWith("sash")||tag==='Obi'
 if(mat.map&&uv&&tag!=='Buzz'&&tag!=='ear'){
  const off=Math.max(0,Math.min(tex.length-3,(Math.floor(2048*(uv.getY(i)+uv.getY(j)+uv.getY(l))/3)*2048+Math.floor(2048*(uv.getX(i)+uv.getX(j)+uv.getX(l))/3))*3))
  r=tex[off];gr=tex[off+1];b=tex[off+2]
 }
 if(tag==='Hamon'||tag==='Yakiba'||tag==='Inlay'){r=side?135:255;gr=231;b=side?255:169;light=1}
 let color
 if(sash)color=(255<<24)|((Math.min(255,233*light+rim*49)|0)<<16)
 else if(body)color=(255<<24)|((Math.min(255,Math.min(255,(gr*.97+107))*body*light+rim*56)|0)<<8)
 else color=(255<<24)|(Math.min(255,b*light+rim*41)<<16)|(Math.min(255,gr*light+rim*55)<<8)|Math.min(255,r*light+rim*79)
 let x=(ax-x0)*u,y=(y0-ay)*u;
 let xlo=Math.max(0,Math.floor(x+u*Math.min(0,bx,cx))),xhi=Math.min(n-1,Math.ceil(x+u*Math.max(0,bx,cx))),ylo=Math.max(0,Math.floor(y-u*Math.max(0,by,cy))),yhi=Math.min(n-1,Math.ceil(y-u*Math.min(0,by,cy)));
 for(let Y=ylo;Y<=yhi;Y++)for(let X=xlo;X<=xhi;X++){
 let dx=(X+.5-x)/u,dy=(y-Y-.5)/u,t=(dx*cy-dy*cx)/nz,q=(bx*dy-by*dx)/nz;
 if(t<0||q<0||t+q>1)continue;
 const z=az+bz*t+cz*q,h=Y*n+X;
 if(z>Z[h]){Z[h]=z;P[h]=color}
 }
 }
 }
 for(let y=1;y<n-1;y++)for(let x=1;x<n-1;x++){
 const i=y*n+x;let val=P[i];if(!val)continue;
 if([1,-1,n,-n].some(d=>Z[i]-Z[i+d]>.115))val=0xff241817;
 F.writeUInt32LE(val,(x+ox+(y+oy)*W)*4)
 }
 idx++
}

let file='/tmp/steps'+page
fs.writeFileSync(file+'.json',JSON.stringify(meta))
run('convert',['-size',W+'x'+8*n,'-depth','8','rgba:-','-quality','15','-define','webp:lossless=true',file+'.webp'],{input:F})
