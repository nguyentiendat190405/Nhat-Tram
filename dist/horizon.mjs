import {printURL,displayURL,prints,backcloth} from './arena-art.mjs'
import {fightFloor,stagePalette,mutedBackdrop,backdropGrade} from './fight-stage-art.mjs'
// Perspective projection of the floor and scenery for browsers without WebGL 2.
export async function fallback(index,surface=null){
 const load=async name=>{const im=new Image();im.src=name;await im.decode();return im}
 const painting=await load(displayURL(index)).catch(()=>load(printURL(index)))
 const water=index===2,bell=index===3
 const bg=document.createElement('canvas'),c=bg.getContext('2d')
 const {sin,cos,PI,tan}=Math
 let cache='',data,pixels
 const sheet=fightFloor(index)
 const tex=new Uint32Array(sheet.getContext('2d').getImageData(0,0,2048,2048).data.buffer)
 const mips=floorMips(tex,2048)
 const [,,,,ambient]=stagePalette(index)
 // Uniform framing comes from the owner's actual five prints. Depth comes
 // from the perspective-mapped live floor and that floor alone: no cut-out
 // buildings suspended in front of the painting, and no stitched strip edges.
 const source=prints[index]
 function prepLayer(im){
  const plate=document.createElement('canvas');plate.width=painting.width;plate.height=painting.height
  const pc=plate.getContext('2d');pc.drawImage(im,0,0)
  const H=plate.height,mask=pc.createLinearGradient(0,(source.horizon-.025)*H,0,source.horizon*H)
  mask.addColorStop(0,'#000');mask.addColorStop(.64,'#000b');mask.addColorStop(1,'#0000')
  pc.globalCompositeOperation='destination-in';pc.fillStyle=mask;pc.fillRect(0,0,plate.width,H);pc.globalCompositeOperation='source-over'
  const horizonTint=document.createElement('canvas');horizonTint.width=96;horizonTint.height=96
  const hc=horizonTint.getContext('2d')
  hc.drawImage(im,0,(source.horizon-.027)*H,plate.width,H*.038,0,0,96,96)
  hc.globalCompositeOperation='destination-in'
  const tg=hc.createLinearGradient(0,0,0,96);tg.addColorStop(0,'#000');tg.addColorStop(.26,'#0008');tg.addColorStop(1,'#0000')
  hc.fillStyle=tg;hc.fillRect(0,0,96,96)
  const refl=document.createElement('canvas');refl.width=plate.width>>1;refl.height=plate.height>>1
  const rc=refl.getContext('2d');rc.drawImage(im,0,0,refl.width,refl.height)
  rc.globalCompositeOperation='destination-in'
  const fade=rc.createLinearGradient(0,0,0,refl.height);fade.addColorStop(0,'#0000');fade.addColorStop(source.horizon-.28,'#0000');fade.addColorStop(source.horizon-.04,'#0008');fade.addColorStop(source.horizon,'#0009');fade.addColorStop(Math.min(.99,source.horizon+.009),'#0000')
  rc.fillStyle=fade;rc.fillRect(0,0,refl.width,refl.height)
  // Paint-styled soft reflected luminaires on dry polished wood. This is
  // an integrated lobe on the floor, not screen glare or second architecture.
  const diffuse=document.createElement('canvas');diffuse.width=76;diffuse.height=45
  diffuse.getContext('2d').drawImage(refl,0,0,diffuse.width,diffuse.height)
  return {plate,horizonTint,refl,diffuse}
 }
 const original=prepLayer(painting),softImage=mutedBackdrop(painting,index),graded=softImage===painting?original:prepLayer(softImage)
 return (ctx,v,m)=>{
  // Keep characters at the foreground resolution even when expensive
  // reflections and scenery need to be sampled at a lower resolution.
  const {cx,cy,cz,tx,ty,tz}=v
  const ratio=Math.min(1,Math.sqrt((v.compact?700000:v.low?1036800:1800000)/(v.w*v.h)))
  const w=Math.round(v.w*ratio),h=Math.round(v.h*ratio),sx=w/v.w,sy=h/v.h
  const project=ratio===1?v.project:(x,z,y)=>{
   const p=v.project(x,z,y)
   p[0]*=sx;p[1]*=sy;p[2]*=sy
   return p
  }
  const theta=Math.atan2(tz-cz,tx-cx)
  const R=m.radius,sa=sin(theta),ca=cos(theta),pitch=Math.atan2(cy-ty,Math.hypot(tz-cz,tx-cx)),up=sin(pitch),co=cos(pitch)
  const px=h/(2*tan(v.fov*PI/360)),top=h/2-up*px/co
  // Cache at subpixel precision. Include focal length so a zoom-only
  // camera change cannot slide the actors across a stale floor.
  const rot=v.compact?7500:40000,pos=v.compact?1600:8500
  const grade=graded===original?0:Math.round(backdropGrade(m)*16)/16
  const reflectPhase=water||bell||Number.isFinite(m.openingTime)?0:Math.round(Math.max(0,Math.min(1,((m.clock||0)-.1)*2))*10)
  const dw=surface?Math.max(1,innerWidth):v.w,dh=surface?Math.max(1,innerHeight):v.h
  const density=surface?Math.min(devicePixelRatio||1,1.5,Math.sqrt(2500000/(dw*dh))):1
  const nw=Math.max(1,Math.round(dw*density)),nh=Math.max(1,Math.round(dh*density))
  const sig=[w,h,nw,nh,grade,reflectPhase,Math.round(theta*rot),Math.round(cx*pos),Math.round(cy*pos),Math.round(cz*pos),Math.round(pitch*rot),Math.round(px*24)].join()
  if(cache!==sig){
   cache=sig
   if(!data||bg.width!==w||bg.height!==h){bg.width=w;bg.height=h;data=c.createImageData(w,h);pixels=new Uint32Array(data.data.buffer)}
   c.fillStyle=water?'#8ab8e7':'#5f4356';c.fillRect(0,0,w,h)
   const scale=2048/(R*2.5)
   for(let row=Math.max(0,Math.floor(top));row<h;row++){
    const y=(h*.5-row-.5)/px,dist=cy/Math.max(.00001,up-y*co),front=(y*up+co)*dist
    let X=(cx+ca*front-sa*w*.5*dist/px)*scale+1024,Z=(cz+sa*front+ca*w*.5*dist/px)*scale+1024
    const dx=sa*dist/px*scale,dz=-ca*dist/px*scale
    const level=floorLevel(Math.max(Math.abs(dx),Math.abs(dz),dist*dist*scale/(Math.max(.01,cy)*px)))
    const mip=mips[level],shift=11-level,mask=(1<<shift)-1,k=1/(1<<level)
    X*=k;Z*=k
    const incX=dx*k,incZ=dz*k
    for(let i=row*w,end=i+w;i<end;i++,X+=incX,Z+=incZ)pixels[i]=mip[((X&mask)<<shift)+(Z&mask)]
   }
   const start=Math.max(0,Math.min(h,Math.floor(top)))
   if(start<h){
    c.putImageData(data,0,0,0,start,w,h-start)
   }
   const shade=c.createLinearGradient(0,top,0,h)
   shade.addColorStop(0,ambient+'96');shade.addColorStop(.25,ambient+'17');shade.addColorStop(.72,ambient+'05');shade.addColorStop(1,'#24233314')
   c.fillStyle=shade;c.fillRect(0,top,w,h-top)
   if(water&&grade>0&&top<h){
    const restraint=c.createLinearGradient(0,top,0,h),wash=op=>'rgba(44,71,87,'+(op*grade)+')'
    restraint.addColorStop(0,wash(.08));restraint.addColorStop(.22,wash(.18));restraint.addColorStop(.56,wash(.15));restraint.addColorStop(1,wash(.08))
    c.fillStyle=restraint;c.fillRect(0,top,w,h-top)
   }
   const uv=backcloth(index,w/h,v.fov,pitch,theta)
   const sw=w/uv.width,sh=h/uv.height,left=-uv.left*sw
   // A crane/high camera sees down onto the actual floor, not a band of sky
   // pasted above it. Anchor the scenic horizon at the far arena perimeter.
   const beyond=Math.max(8,R*1.8),far=project(cx+ca*beyond,cz+sa*beyond,0)[1]
   const seam=Math.min(-uv.top*sh+source.horizon*sh,far),upper=seam-source.horizon*sh
   function renderAir({plate,horizonTint,refl,diffuse},mix){
    if(mix<.001)return
    if(water||bell){
     c.save();c.translate(0,seam*2);c.scale(1,-1);c.globalAlpha=(water?.38-.07*grade:.25)*mix;c.drawImage(refl,left,upper,sw,sh);c.restore()
    }else if(!Number.isFinite(m.openingTime)&&(m.clock||0)>.1){
     c.save();const fall=.54
     c.translate(0,seam*(1+fall));c.scale(1,-fall)
     c.globalAlpha=.26*mix*Math.min(1,(m.clock-.1)*2.0);c.drawImage(diffuse,left,upper,sw,sh);c.restore()
    }
    c.save();c.globalAlpha=(water?.36:.48)*mix;c.drawImage(horizonTint,left,seam-.026*sh,sw,Math.min(h*.175,.105*sh));c.restore()
    c.globalAlpha=1
   }
   renderAir(original,1-grade);renderAir(graded,grade)
   c.globalAlpha=1
   // The native-size scenery plate is independent of adaptive raster quality.
   const sky=surface?surface.getContext('2d'):c
   if(surface){
    if(surface.width!==nw||surface.height!==nh){surface.width=nw;surface.height=nh}
    sky.setTransform(nw/w,0,0,nh/h,0,0)
    sky.clearRect(0,0,w,h);sky.drawImage(bg,0,0,w,h)
    if(surface.hidden)surface.hidden=false
   }
   if(grade<1)sky.drawImage(original.plate,left,upper,sw,sh)
   if(grade>0){sky.globalAlpha=grade;sky.drawImage(graded.plate,left,upper,sw,sh);sky.globalAlpha=1}
  }
  if(!surface)ctx.drawImage(bg,0,0,v.w,v.h)
 }
}

// Two pairwise channel averages with the odd carry restored. All four RGBA
// lanes stay separate on big- and little-endian platforms.
const half=(a,b)=>((a&0xfefefefe)>>>1)+((b&0xfefefefe)>>>1)+(a&b&0x01010101)
export function floorMips(src,size){
 const chain=[src]
 for(let level=1;level<=4&&size>=2;level++){
  const halfSize=size>>1,out=new Uint32Array(halfSize*halfSize)
  for(let x=0;x<halfSize;x++)for(let z=0;z<halfSize;z++){
   const i=(x*size+z)*2
   out[x*halfSize+z]=half(half(src[i],src[i+1]),half(src[i+size],src[i+size+1]))
  }
  chain.push(out);src=out;size=halfSize
 }
 return chain
}
export const floorLevel=footprint=>footprint<1.8?0:footprint<3.6?1:footprint<7.2?2:footprint<14.4?3:4
