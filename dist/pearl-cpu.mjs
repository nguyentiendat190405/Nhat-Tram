// Bạch Long CPU render: identical articulated source mesh, not a strip of drawn facets.
// Rasterize the shaded indexed geometry and instanced scales into a bounded tile;
// triangle depth prevents self-intersection from reversing front/back when the tail coils.
import * as T from './rig.mjs'
import {forgeDragon} from './dragon-rig.mjs'
import {fitPearlView} from './pearl-composition.mjs'
const {min,max,cos,sin,hypot}=Math
const linearToByte=new Uint8Array(4096),nacre=new Float32Array(4096)
for(let i=0;i<linearToByte.length;i++){const x=i/(linearToByte.length-1);linearToByte[i]=Math.round(255*(x<=.00313?12.92*x:1.055*x**(1/2.4)-.055));nacre[i]=x**.70}
function encode(x){return linearToByte[max(0,min(4095,(4095*x+.5)|0))]}
function lift(x){return nacre[max(0,min(4095,(4095*x+.5)|0))]}
function createTile(c){
 try{
  const f=typeof document!=='undefined'&&document.createElement?document.createElement('canvas'):typeof OffscreenCanvas==='function'?new OffscreenCanvas(1,1):new c.canvas.constructor(1,1)
  return f?.getContext('2d')?f:null
 }catch{return null}
}
const buffer=[null,null]
function renderer(c,tier){
 const frame=createTile(c)
 if(!frame)return null
 const g=frame.getContext('2d'),rig=forgeDragon(T,tier,false,'bach'),meshes=[]
 const world=new T.Matrix4(),instance=new T.Matrix4(),at=new T.Vector3(),forward=new T.Vector3(),tint=new T.Color()
 const pt=new Float64Array(4)
 let W=0,H=0,img,depth,px,N=0
 rig.group.traverse(m=>{if(m.geometry&&m.geometry.index){const a=m.geometry.attributes; meshes.push({m,a,ids:m.geometry.index.array,xyz:new Float32Array(a.position.count*3),lit:new Uint8Array(a.position.count*3),cr:new Uint8Array(a.position.count*3)})}})
 // Transparent buffer is sampled at a bounded physical resolution on every device.
 // A 4K display does not imply 4K compute for the moving reptile.
 function paint(c,v,w,clock,hooks){
  const {x,z,height,scale:sourceScale,facingX,facingZ,tilt,phase,bend,emerge}=w
  const a=v.cx-x,b=v.cy-height,d=v.cz-z
  const inv=1/(hypot(a,b,d)||1),cx=d*inv,cy=b*inv,cz=a*inv
  const sx=v.tz-v.cz,sz=v.tx-v.cx,viewNorm=1/(hypot(sx,sz)||1),hx=sz*viewNorm,hz=-sx*viewNorm
  // World Z/X are swapped in the shared Three coordinate system. Use a
  // stable stage key relative to the camera so the enamel reflects correctly.
  const kx=-.50*hx+.36*cx,ky=.80,kz=-.50*hz+.36*cz,bx=.72*hx+.12*cx,by=.40,bz=.72*hz+.12*cz
  const jaw=.63+.20*sin(phase)
  rig.update(clock,at.set(z,height,x),forward.set(facingZ,tilt,facingX),jaw,sourceScale,(s,p)=>{const [back,side,y]=bend(s);return p.set(w.uz*back+w.ux*side,y,w.ux*back-w.uz*side)})
  const scale=fitPearlView(rig,v,sourceScale)
  rig.group.updateMatrixWorld(true)
  // The exact source spine, head and flexible tail brush provide a conservative
  // clip rectangle. Expanding on both sides also covers the animated whiskers.
  let L=Infinity,R=-Infinity,U=Infinity,B=-Infinity
  function bound(p,r){
   v.project(p.z*scale+x,p.x*scale+z,p.y*scale+height,pt)
   if(pt[3]<.55)return
   const s=(r*scale)*pt[2]
   L=min(L,pt[0]-s);R=max(R,pt[0]+s);U=min(U,pt[1]-s);B=max(B,pt[1]+s)
  }
  for(let j=0;j<rig.spine.length;j+=2){const f=rig.spine[j];bound(f.p, j===0?3.7:j>rig.spine.length-6?2.8:1.35)}
  L=max(0,Math.floor(L)-2);R=min(v.w,Math.ceil(R)+2);U=max(0,Math.floor(U)-2);B=min(v.h,Math.ceil(B)+2)
  if(R<=L||B<=U)return false
  const ratio=min(v.low?.8:1.05,960/(R-L),540/(B-U)),rw=Math.ceil((R-L)*ratio),rh=Math.ceil((B-U)*ratio)
  // Grow to 32px bins; shifting bounds do not cause per-frame allocations.
  const bw=(rw+31)&~31,bh=(rh+31)&~31
  if(W<bw||H<bh){W=frame.width=max(W,bw);H=frame.height=max(H,bh);N=W*H;img=g.createImageData(W,H);px=new Uint32Array(img.data.buffer);depth=new Float32Array(N)}
  depth.fill(0,0,W*rh);px.fill(0,0,W*rh)
  let touched=false
  function draw(mesh,index){
   const {m,a,ids,xyz,cr,lit}=mesh
   if(index>=0){m.getMatrixAt(index,instance);world.multiplyMatrices(m.matrixWorld,instance);if(m.instanceColor)m.getColorAt(index,tint);else tint.setRGB(1,1,1)}
   else {world.copy(m.matrixWorld);tint.setRGB(1,1,1)}
   const M=world.elements
   if(m===rig.plates){
    // Scutes buried well behind the opaque tube cannot contribute a silhouette.
    // Keep the entire tangent band (and all dorsal/leg/tail ornaments).
    const A=v.cz-M[12],B=v.cy-M[13],C=v.cx-M[14],D=M[4]*A+M[5]*B+M[6]*C
    if(D<0&&D*D>.28*(A*A+B*B+C*C)*(M[4]*M[4]+M[5]*M[5]+M[6]*M[6]))return
   }
   if(index>=0){
    v.project(M[14],M[12],M[13],pt)
    const r=pt[2]*scale
    if(pt[3]<.4||pt[0]+r<L||pt[0]-r>R||pt[1]+r<U||pt[1]-r>B)return
   }
   const xx=1/(M[0]*M[0]+M[1]*M[1]+M[2]*M[2]||1),yy=1/(M[4]*M[4]+M[5]*M[5]+M[6]*M[6]||1),zz=1/(M[8]*M[8]+M[9]*M[9]+M[10]*M[10]||1),ap=a.position.array,an=a.normal.array
   let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity
   for(let j=0,i=0;j<a.position.count;j++,i+=3){
    const x=ap[i],y=ap[i+1],z=ap[i+2];
    v.project(M[2]*x+M[6]*y+M[10]*z+M[14],M[0]*x+M[4]*y+M[8]*z+M[12],M[1]*x+M[5]*y+M[9]*z+M[13],pt)
    const dz=pt[3];xyz[i]=(pt[0]-L)*ratio;xyz[i+1]=(pt[1]-U)*ratio;xyz[i+2]=dz>.48?1/dz:-1
    left=min(left,xyz[i]);right=max(right,xyz[i]);top=min(top,xyz[i+1]);bottom=max(bottom,xyz[i+1])
   }
   // Resolve a source vertex's material only once a triangle using
   // it covers a visible pixel. Most of the tiny scales are subpixel.
   lit.fill(0)
   const colors=a.color.array,finish=a.finish?.array
   function shade(i){
    lit[i]=1
    const X=xx*an[i],Y=yy*an[i+1],Z=zz*an[i+2]
    let nx=M[0]*X+M[4]*Y+M[8]*Z,ny=M[1]*X+M[5]*Y+M[9]*Z,nz=M[2]*X+M[6]*Y+M[10]*Z;
    const q=1/(Math.sqrt(nx*nx+ny*ny+nz*nz)||1);nx*=q;ny*=q;nz*=q
    let dot=nx*cx+ny*cy+nz*cz
    if(dot<0){nx=-nx;ny=-ny;nz=-nz;dot=-dot}
    // Double-sided source surfaces (horn lips and outer feather panels)
    // use the same eye-facing normal convention as the Three material.
    const key=max(0,nx*kx+ny*ky+nz*kz),back=max(0,nx*bx+ny*by+nz*bz)
    const gloss=finish?.[i+1]||.28,ao=finish?.[i+2]??1,emit=(finish?.[i]||0)*.55
    let spec=min(1,max(0,(nx*(cx+kx)+ny*(cy+ky)+nz*(cz+kz))*.54))
    const spec2=spec*spec,spec4=spec2*spec2,spec8=spec4*spec4;spec=spec8*spec8
    const r0=1-min(1,dot),rim=r0*r0*r0,light=(.50+.94*key+.24*back)*ao+emit
    const foil=gloss*(.20*spec+.058*rim)
    cr[i]=encode(lift(colors[i]*tint.r)*light+foil+rim*.025)
    cr[i+1]=encode(lift(colors[i+1]*tint.g)*light+.97*foil+rim*.25+.05*back)
    cr[i+2]=encode(lift(colors[i+2]*tint.b)*light+.89*foil+rim*.22+.03*back)
   }
   if(right<0||left>rw||bottom<0||top>rh)return
   for(let j=0;j<ids.length;j+=3){
    const i=ids[j]*3,i1=ids[j+1]*3,i2=ids[j+2]*3,ox=xyz[i],oy=xyz[i+1],z0=xyz[i+2],
     ax=xyz[i1]-ox,ay=xyz[i1+1]-oy,bx=xyz[i2]-ox,by=xyz[i2+1]-oy,det=ax*by-ay*bx
    if(Math.abs(det)<.04||min(z0,xyz[i1+2],xyz[i2+2])<=0)continue
    const x0=max(0,Math.ceil(ox+min(0,ax,bx)-.5)),x1=min(rw-1,Math.floor(ox+max(0,ax,bx)-.5))
    const y0=max(0,Math.ceil(oy+min(0,ay,by)-.5)),y1=min(rh-1,Math.floor(oy+max(0,ay,by)-.5))
    if(x1<x0||y1<y0)continue
    const az=xyz[i1+2]-z0,bz=xyz[i2+2]-z0,iv=1/det,du=by*iv,dv=-ay*iv
    let shaded=false,r0,g0,b0,ar,ag,ab,br,bg,bb
    for(let y=y0;y<=y1;y++){
     const X=x0+.5-ox,Y=y+.5-oy
     let p=(X*by-Y*bx)*iv,q=(ax*Y-ay*X)*iv
     for(let k=x0,ind=y*W+x0;k<=x1;k++,ind++,p+=du,q+=dv){
      if(p<0||q<0||p+q>1)continue
      const d0=z0+az*p+bz*q;if(d0<=depth[ind])continue
      if(!shaded){
       if(!lit[i])shade(i)
       if(!lit[i1])shade(i1)
       if(!lit[i2])shade(i2)
       r0=cr[i];g0=cr[i+1];b0=cr[i+2];ar=cr[i1]-r0;ag=cr[i1+1]-g0;ab=cr[i1+2]-b0;br=cr[i2]-r0;bg=cr[i2+1]-g0;bb=cr[i2+2]-b0
       shaded=true
      }
      depth[ind]=d0;px[ind]=0xff000000|((b0+ab*p+bb*q+.5|0)<<16)|((g0+ag*p+bg*q+.5|0)<<8)|(r0+ar*p+br*q+.5|0);touched=true
     }
    }
   }
  }
  for(const mesh of meshes)if(mesh.m.isInstancedMesh){for(let j=0;j<mesh.m.count;j++)draw(mesh,j)}else draw(mesh,-1)
  if(!touched)return false
  g.putImageData(img,0,0,0,0,rw,rh)
  hooks?.(rig,scale,false)
  c.save();c.globalAlpha=emerge;c.imageSmoothingEnabled=true;c.drawImage(frame,0,0,rw,rh,L,U,rw/ratio,rh/ratio);c.restore()
  hooks?.(rig,scale,true)
  return true
 }
 return paint
}
// Create the lower-detail winding body during the loading screen. Never
// allocate the frame/depth tiles until a visible pearl actually needs them.
export function preparePearl(c){
 buffer[1]??=renderer(c,3)
}
export function drawPearlCPU(c,v,w,clock,hooks){
 // Use denser tessellation only for a true near/large projection. Both modes
 // retain the same live rig function and overlapping scutes.
 const unit=v.project(w.x,w.z,w.height)[2]*w.scale,i=+(v.low||unit<44)
 buffer[i]??=renderer(c,i?3:2)
 return !!buffer[i]?.(c,v,w,clock,hooks)
}
