import {displaySteel} from './steel-v35.mjs'
// Depth-tested software skinning for machines with WebGL disabled.
// Sample the actual equipped rig in world space after stance / IK.
import * as T from './rig.mjs'
const V=new T.Vector3(),rgb=s=>s.match(/[a-f0-9]{2}/ig).map(v=>parseInt(v,16))
const coats={Kosode:1,Cowl:.87,Sode:.9,Greaves:.46,Hakama:.65,Kote:.68,Tabi:.45}
const maps=new WeakMap()
function read(im){
 if(!maps.has(im)){
  const c=document.createElement('canvas');c.width=c.height=512
  const g=c.getContext('2d');g.drawImage(im,0,0,512,512);maps.set(im,g.getImageData(0,0,512,512).data)
 }
 return maps.get(im)
}
function bake(o,skin){
 const g=o.geometry,att=g.attributes,p=att.position,uv=att.uv,ids=[],xyz=new Map,ref=[],tris=[],texCoords=[],mat=o.material,n=mat.name
 const [,cloth,sash]=T.clothes[skin],base=rgb('#'+mat.color.getHexString()),clothC=rgb(cloth),sashC=rgb(sash)
 const tex=mat.map?.image&&n!=='Buzz'&&n!=='ear'?read(mat.map.image):null
 const paintMap=!!(tex&&uv&&(n.startsWith('Y33 ')||n==='skin')),dyed=n.startsWith('Y33 ')
 const facial=/^(eye_|iris|pupil|glint|lash|brow|lip_shadow)/.test(n)
 const liveSteel=n==='Koshirae_steel'
 const size=liveSteel?.0019:o.userData.fitting?.004:facial?.0045:n.includes('Indigo')?.026:n==='skin'?.0085:n.startsWith('Y33 ')?.013:n==='Tsuka'?.021:n==='Buzz'?.025:o.isSkinnedMesh?.016:.007
 const edge=['Hamon','Inlay','Yakiba','Tamahagane'].includes(n)
 const pos=i=>Math.round(i/size)
 for(let i=0;i<p.count;i++){
  V.fromBufferAttribute(p,i)
  if(o.isSkinnedMesh)V.applyMatrix4(o.bindMatrix)
  // The same sword must retain its facets when swapped mid-animation.
  // Consolidate rigid fittings in local coordinates, independent of pose.
  else if(!o.userData.fitting)V.applyMatrix4(o.matrixWorld)
  const code=(pos(V.x)*2000+pos(V.y))*2000+pos(V.z)
  if(!xyz.has(code)){xyz.set(code,ids.length*3);ids.push(i)}
  ref[i]=xyz.get(code)
 }
 const el=g.index.array,seen=new Set()
 for(let i=0;i<el.length;i+=3){
  const a=el[i],b=el[i+1],c=el[i+2],u=ref[a],v=ref[b],w=ref[c]
  if(u===v||v===w||w===u)continue
  // A coarse cell can collapse many adjacent source triangles onto the
  // exact same face. The depth test keeps only the first of those faces.
  const first=Math.min(u,v,w),last=Math.max(u,v,w)
  const key=(first*65536+u+v+w-first-last)*65536+last
  if(seen.has(key))continue
  seen.add(key)
  let [r,gr,bl]=base
  if(liveSteel){
   const f=att.color
   r=displaySteel((f.getX(a)+f.getX(b)+f.getX(c))/3)
   gr=displaySteel((f.getY(a)+f.getY(b)+f.getY(c))/3)
   bl=displaySteel((f.getZ(a)+f.getZ(b)+f.getZ(c))/3)
  }else if(o.userData.fitting){
   const tone=(att.color.getX(a)+att.color.getX(b)+att.color.getX(c))/3
   r*=tone;gr*=tone;bl*=tone
  }
  if(tex&&uv){
   const off=4*((((uv.getY(a)+uv.getY(b)+uv.getY(c))*512/3|0)&511)*512+(((uv.getX(a)+uv.getX(b)+uv.getX(c))*512/3|0)&511))
   r=tex[off];gr=tex[off+1];bl=tex[off+2]
   if(n.startsWith('Y33 ')){r*=base[0]/255;gr*=base[1]/255;bl*=base[2]/255}
  }
  if(n==='Buzz'){r=29;gr=23;bl=40}
  if(n==='Obi'||n.startsWith('sash'))[r,gr,bl]=sashC
  if(coats[n]){
   const f=coats[n]*(.77+gr*.008)
   r=clothC[0]*f+5;gr=clothC[1]*f+4;bl=clothC[2]*f+13
  }
  tris.push(u,v,w,r,gr,bl)
  if(paintMap)texCoords.push(512*uv.getX(a),512*uv.getY(a),512*uv.getX(b),512*uv.getY(b),512*uv.getX(c),512*uv.getY(c))
 }
 // Discard vertices that belong only to collapsed triangles.
 const used=new Int32Array(ids.length).fill(-1)
 let count=0
 for(let i=0;i<tris.length;i+=6)for(let j=i;j<i+3;j++)used[tris[j]/3]=1
 for(let i=0;i<ids.length;i++)if(used[i]>=0){used[i]=count*3;ids[count++]=ids[i]}
 ids.length=count
 for(let i=0;i<tris.length;i+=6)for(let j=i;j<i+3;j++)tris[j]=used[tris[j]/3]
 // Bind-space coordinates are invariant. Compact the nonzero influences once.
 const offsets=[0],weights=[],indices=[],coords=[]
 const sk=o.isSkinnedMesh&&o.bindMode==='attached'?o.skeleton:null
 if(sk)for(const i of ids){
  V.fromBufferAttribute(p,i).applyMatrix4(o.bindMatrix)
  coords.push(V.x,V.y,V.z)
  for(let j=0;j<4;j++){
   const w=att.skinWeight.getComponent(i,j)
   if(!w)continue
   weights.push(w);indices.push(att.skinIndex.getComponent(i,j)*16)
  }
  offsets.push(weights.length)
 }
 return {o,finish:o.userData.finish,edge,sk,soft:o.isSkinnedMesh&&!edge&&!o.userData.fitting,texture:paintMap?tex:null,texCoords:new Float32Array(texCoords),dye:dyed?base.map(x=>x/255):[1,1,1],shade:new Float32Array(ids.length),shadeWeight:new Float32Array(ids.length),offsets:new Uint32Array(offsets),weights:new Float32Array(weights),indices:new Uint32Array(indices),coords:new Float32Array(coords),ids,tris:new Float32Array(tris),out:new Float32Array(3*ids.length)}
}
// Smooth lighting on skin/fabric while keeping folded seams and steel crisp.
function smoothLighting(buf){
 const {tris,out,shade,shadeWeight}=buf
 shade.fill(0);shadeWeight.fill(0)
 for(let i=0;i<tris.length;i+=6){
  const a=tris[i],b=tris[i+1],c=tris[i+2]
  const X=out[b]-out[a],Y=out[b+1]-out[a+1],Z=out[b+2]-out[a+2],U=out[c]-out[a],V=out[c+1]-out[a+1],W=out[c+2]-out[a+2]
  const nz=X*V-Y*U
  if(Math.abs(nz)<.012)continue
  const nx=Y*W-Z*V,ny=Z*U-X*W,den=Math.sqrt(nx*nx+ny*ny+nz*nz)*Math.sign(nz)
  const l=(.32*nx-.70*ny+.51*nz)/den
  // An area cap lets small facial triangles retain detail, rather than inherit the whole cheek.
  const w=Math.min(36,Math.sqrt(Math.abs(nz))),light=Math.max(-.85,Math.min(.95,l))
  const av=a/3,bv=b/3,cv=c/3,k=light*w
  shade[av]+=k;shade[bv]+=k;shade[cv]+=k
  shadeWeight[av]+=w;shadeWeight[bv]+=w;shadeWeight[cv]+=w
 }
 for(let i=0;i<shade.length;i++)if(shadeWeight[i]>0)shade[i]/=shadeWeight[i]
}
const toneFor=l=>{const p=Math.max(0,Math.min(1,(l+.60)/1.45));return .59+.58*(p*p*(3-2*p))}
const byte=n=>Math.max(0,Math.min(255,n))
export function software(model,skin,atlas=null){
 const blade=model.getObjectByName('Forged_steel')?[]:['Edge_Start','Edge_End'].map(n=>model.getObjectByName(n))
 const buffers=[]
 model.updateMatrixWorld(true)
 model.traverse(o=>{if(o.isMesh){const b=bake(o,skin);if(b.tris.length)buffers.push(b)}})
 const bones=new Set(buffers.map(b=>b.sk).filter(Boolean)),pt=new Float64Array(4)
 const frame=document.createElement('canvas'),ctx=frame.getContext('2d')
 let pic,D,P,N=0,previousQuality=null
 return function(c,view,a,ink){
  const [cx,cy,scale,depth]=view.project(a.x,a.z,.95)
  if(depth<.6||cx< -scale*2||cx>view.w+scale*2)return
  // Do not repeatedly reallocate two depth buffers when the shoulder
  // camera bobs across a resolution threshold.
  const same=previousQuality===view.low
  const above=(limit,res)=>scale>limit+(same&&N>=res?-7:0)
  const size=atlas?atlas.size:view.replay&&!view.low&&above(213,1088)?1088:view.low?(above(162,736)?736:above(96,560)?560:416):above(165,800)?800:above(110,610)?610:above(78,448)?448:320
  previousQuality=view.low
  if(N!==size){
   N=frame.width=frame.height=size;pic=ctx.createImageData(N,N);D=new Float32Array(N*N);P=new Uint32Array(pic.data.buffer)
  }
  const factor=atlas?atlas.scale:N/4.55,half=N/2,dx=factor/scale
  const edgeColor=rgb(ink)
  D.fill(-999);P.fill(0);if(atlas)atlas.ids.fill(0)
  for(const sk of bones)sk.update()
  let left=N,right=0,top=N,bottom=0
  for(let j=0;j<buffers.length;j++){
   let buf=buffers[j]
   // A weapon swap changes the inlay geometry as well as the lacquer.
   // Refresh only the small fittings. The skeleton stays resident.
   if(buf.finish!==buf.o.userData.finish)buf=buffers[j]=bake(buf.o,skin)
   const region=atlas?atlas.slot(buf.o.material.name):0
   projectBuffer(buf,view,pt,cx,cy,dx,half,depth,factor)
   const {tris,out,edge,soft,shade,texture,texCoords,dye}=buf
   const shadePixels=soft&&scale>=59,texturePixels=texture&&scale>=(view.low?106:83)
   if(soft)smoothLighting(buf)
   for(let i=0;i<tris.length;i+=6){
    const a=tris[i],b=tris[i+1],d=tris[i+2],x=out[a],y=out[a+1],z=out[a+2]
    const X=out[b]-x,Y=out[b+1]-y,Z=out[b+2]-z,U=out[d]-x,Vy=out[d+1]-y,W=out[d+2]-z
    const nz=X*Vy-Y*U
    if(Math.abs(nz)<.012)continue
    // Test pixel centres only, skipping subpixel slivers before lighting.
    const x0=Math.max(0,Math.ceil(x+Math.min(0,X,U)-.5)),x1=Math.min(N-1,Math.floor(x+Math.max(0,X,U)-.5))
    const y0=Math.max(0,Math.ceil(y+Math.min(0,Y,Vy)-.5)),y1=Math.min(N-1,Math.floor(y+Math.max(0,Y,Vy)-.5))
    if(x1<x0||y1<y0)continue
    const inv=1/nz,du=Vy*inv,dv=-Y*inv,ox=x0+.5-x
    let col=0,fa=0,fu=0,fv=0,rim=0,red=0,green=0,blue=0,rx=0,ry=0,gx=0,gy=0,bx=0,by=0,ta=0,tb=0,tdu=0,tdv=0,teu=0,tev=0
    if(texturePixels){
     ta=texCoords[i];tb=texCoords[i+1];tdu=texCoords[i+2]-ta;tdv=texCoords[i+4]-ta;teu=texCoords[i+3]-tb;tev=texCoords[i+5]-tb
    }
    for(let j=y0;j<=y1;j++){
     const oy=j+.5-y
     let u=(ox*Vy-oy*U)*inv,v=(oy*X-ox*Y)*inv
     for(let k=x0,h=j*N+x0;k<=x1;k++,h++,u+=du,v+=dv){
      if(u<0||v<0||u+v>1)continue
      const value=z+Z*u+W*v
      if(value<=D[h])continue
      if(!col){
       left=Math.min(left,x0);right=Math.max(right,x1);top=Math.min(top,y0);bottom=Math.max(bottom,y1)
       const nx=Y*W-Z*Vy,ny=Z*U-X*W,den=Math.sqrt(nx*nx+ny*ny+nz*nz)*Math.sign(nz)
       const facet=(.32*nx-.70*ny+.51*nz)/den
       const la=.23*facet+.77*shade[a/3],lb=.23*facet+.77*shade[b/3],ld=.23*facet+.77*shade[d/3]
       const f=edge?1:soft?toneFor((la+lb+ld)/3):toneFor(facet)
       rim=Math.max(0,(-nx*.67-ny*.79)/den-.64)*(soft?36:72)
       if(shadePixels||texturePixels){
        fa=soft?toneFor(la):f;const fb=soft?toneFor(lb):f,fd=soft?toneFor(ld):f
        fu=fb-fa;fv=fd-fa
        const R=tris[i+3],G=tris[i+4],B=tris[i+5]
        red=byte(R*fa+rim);green=byte(G*fa+rim);blue=byte(B*fa+rim+3)
        rx=byte(R*fb+rim)-red;ry=byte(R*fd+rim)-red
        gx=byte(G*fb+rim)-green;gy=byte(G*fd+rim)-green
        bx=byte(B*fb+rim+3)-blue;by=byte(B*fd+rim+3)-blue
       }
       col=0xff000000|(byte((edge?155+edgeColor[2]*.46:tris[i+5])*f+rim+3)<<16)|(byte((edge?150+edgeColor[1]*.46:tris[i+4])*f+rim)<<8)|byte((edge?148+edgeColor[0]*.46:tris[i+3])*f+rim)
      }
      D[h]=value;if(atlas)atlas.ids[h]=region
      if(texturePixels){
       const t=4*((((tb+u*teu+v*tev)|0)&511)*512+(((ta+u*tdu+v*tdv)|0)&511)),l=fa+u*fu+v*fv
       P[h]=0xff000000|(byte(texture[t+2]*dye[2]*l+rim+3)<<16)|(byte(texture[t+1]*dye[1]*l+rim)<<8)|byte(texture[t]*dye[0]*l+rim)
      }else if(shadePixels)P[h]=0xff000000|((blue+bx*u+by*v)<<16)|((green+gx*u+gy*v)<<8)|(red+rx*u+ry*v)|0
      else P[h]=col
     }
    }
   }
  }
  // A katana can be thinner than a raster sample at distance. Fill only
  // missing fragments on the edge, leaving real blade and body pixels intact.
  if(view.low&&blade[0]&&blade[1]){
   const path=blade.map(o=>{
    o.getWorldPosition(V)
    const [x,y]=view.project(V.z,V.x,V.y)
    return [(x-cx)*dx+half,(y-cy)*dx+half]
   })
   const [[x,y],[x1,y1]]=path,X=x1-x,Y=y1-y,n=Math.min(N*2,Math.ceil(Math.max(Math.abs(X),Math.abs(Y))))
   const color=(145+edgeColor[2]*.4<<16)|(144+edgeColor[1]*.4<<8)|(144+edgeColor[0]*.4|0)
   for(let i=0;i<n;i++){
    const ix=Math.floor(x+X*i/n),iy=Math.floor(y+Y*i/n)
    if(ix<0||iy<0||ix>=N||iy>=N||P[iy*N+ix])continue
    P[iy*N+ix]=0xcc000000|color
    left=Math.min(left,ix);right=Math.max(right,ix);top=Math.min(top,iy);bottom=Math.max(bottom,iy)
   }
  }
  // Ink contour in screen-space around real projected opaque geometry. The
  // sentinel depth remains unchanged, so new outline pixels cannot propagate.
  if(right<left)return
  if(scale>=80||!view.low&&scale>=58){
   const L=Math.max(1,left-1),R=Math.min(N-2,right+1),T=Math.max(1,top-1),B=Math.min(N-2,bottom+1)
   for(let yy=T;yy<=B;yy++)for(let xx=L,h=yy*N+L;xx<=R;xx++,h++){
    if(P[h])continue
    const n=(D[h-1]>-998)+(D[h+1]>-998)+(D[h-N]>-998)+(D[h+N]>-998)
    if(n)P[h]=(n>1?0x93251e16:0x65251e16)
   }
   left=L;right=R;top=T;bottom=B
  }
  if(atlas){atlas.write(P,left,top,right,bottom);return}
  // Upload the occupied rectangle with a transparent filter margin.
  left=Math.max(0,left-2);top=Math.max(0,top-2)
  const w=Math.min(N,right+3)-left,h=Math.min(N,bottom+3)-top
  ctx.putImageData(pic,0,0,left,top,w,h)
  c.imageSmoothingEnabled=true;if('imageSmoothingQuality' in c)c.imageSmoothingQuality=view.low?'medium':'high'
  c.drawImage(frame,left,top,w,h,cx+(left-half)/dx,cy+(top-half)/dx,w/dx,h/dx)
 }
}

function projectBuffer({o,ids,out,coords,offsets,indices,weights,sk},view,pt,cx,cy,dx,half,depth,factor){
 const B=sk?.boneMatrices
 for(let i=0;i<ids.length;i++){
  if(sk){
   let X=0,Y=0,Z=0
   const x=coords[i*3],y=coords[i*3+1],z=coords[i*3+2]
   for(let k=offsets[i];k<offsets[i+1];k++){
    const u=indices[k],w=weights[k]
    X+=w*(x*B[u]+y*B[u+4]+z*B[u+8]+B[u+12])
    Y+=w*(x*B[u+1]+y*B[u+5]+z*B[u+9]+B[u+13])
    Z+=w*(x*B[u+2]+y*B[u+6]+z*B[u+10]+B[u+14])
   }
   view.project(Z,X,Y,pt)
  }else{
   o.getVertexPosition(ids[i],V).applyMatrix4(o.matrixWorld)
   view.project(V.z,V.x,V.y,pt)
  }
  out[i*3]=(pt[0]-cx)*dx+half;out[i*3+1]=(pt[1]-cy)*dx+half;out[i*3+2]=(depth-pt[3])*factor
 }
}
