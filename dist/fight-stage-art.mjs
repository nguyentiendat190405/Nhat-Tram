// Combat-only surface/lighting pass. All distances are arena metres. Do not
// alter the shared showroom or either opening movie to polish the battle.
import {inlay} from './rig.mjs'
const TAU=Math.PI*2
const palette=[
 // floor, seam, grain, worn brass / stone inlay, reflected daylight, atmospheric wash
 ['#5a5056','#302e36','#998979','#aa9675','#b0a7bd','#918396'],
 ['#765044','#443237','#b0826b','#ac9374','#dc9a81','#ae817f'],
 ['#8da9b6','#617f91','#c7d6db','#afc3bf','#d6e2ed','#b5c9d7'],
 ['#59474a','#302730','#987571','#9b8783','#ce877c','#8b747e'],
 ['#68524d','#40393e','#947062','#ad9274','#d6b190','#a18588']
]
const rand = s=>()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296)
const fmt=(hex,a)=>hex+Math.min(255,Math.max(0,Math.round(255*a))).toString(16).padStart(2,'0')
export const stagePalette=i=>palette[i]||palette[0]
const sat=n=>Math.min(1,Math.max(0,n))
// Source coordinates, measured in the 1199×473 Bell and 858×905 Lake
// paintings. Never vignette on top of the rig or shift the user's lens.
// The highlight shoulder is monotone: details compress, they do not clip.
export function distantHighlight(index,u,v,r,g,b){
 const bell=index===3
 const lake=index===2
 if(!lake&&!bell)return 1
 const y=(r*.2126+g*.7152+b*.0722)/255
 const x=bell?(u-.496)/.142:(u-.5)/.48
 const h=bell?(v-.73)/.205:(v-.67)/.29
 const zone=Math.exp(-x*x-h*h)*(bell?1:.91)
 const knee=bell?.365:.425
 const over=Math.max(0,y-knee)
 const compressed=knee+over/(1+(bell?8.4:4.7)*over)
 return Math.max(.48,1-zone*(Math.max(0,y-compressed)/Math.max(.001,y)))
}
export function mutedBackdrop(image,index){
 if(index!==2&&index!==3)return image
 const w=image?.naturalWidth||image?.width,h=image?.naturalHeight||image?.height
 if(!(w>2&&h>2))return image
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h
 const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(image,0,0,w,h)
 const data=ctx.getImageData(0,0,w,h);if(!data?.data)return image
 const p=data.data
 // Generated transient copies only. Source PNG remains byte-identical.
 // This is light grading once at loading time, not a per-frame CPU filter.
 for(let y=0,n=0;y<h;y++)for(let x=0;x<w;x++,n+=4){
   const k=distantHighlight(index,x/w,y/h,p[n],p[n+1],p[n+2])
   if(k>.9999)continue
   // Retain the hue of afternoon sky at the shoulder. A tiny warm floor
   // keeps the centre sun copper rather than gray; red stays the signature.
   const copper=index===3?sat((Math.min(p[n],p[n+1],p[n+2])-128)/112):0
   p[n]=Math.round(p[n]*Math.min(1,k+(index===3?(.085+.42*copper)*(1-k):0)))
   p[n+1]=Math.round(p[n+1]*(k+(index===3?.016*copper*(1-k):0)))
   p[n+2]=Math.round(p[n+2]*Math.min(1,k+(index===2?.04*(1-k):-.10*copper*(1-k))))
 }
 ctx.putImageData(data,0,0)
 return canvas
}
// Never change the ceremonial print while the bow/countdown is visible.
// The cinematic art gives way to the fight lighting after START, over 0.5 s.
export function backdropGrade(match){
 if(Number.isFinite(match.openingTime))return 0
 const x=sat((match.clock||0)*2)
 return x*x*(3-2*x)
}
export function fightFloor(index,N=2048){
 const [base,seam,grain,metal]=stagePalette(index),water=index===2,stone=index===3,dojo=index===0,cn=document.createElement('canvas')
 cn.width=cn.height=N
 const g=cn.getContext('2d'),u=N/2048,R=rand(19027+743*index)
 g.scale(u,u);g.fillStyle=base;g.fillRect(0,0,2048,2048)
 if(!water){
  const H=stone?72:dojo?48:58, W=stone?124:dojo?262:218
  for(let r=0,y=0;y<2048;r++,y+=H){
   const offset=(r*.379+R()*.19)%1*W
   for(let x=-W+offset;x<2048;x+=W){
    const h=H-.8,w=W-.85,m=R()
    g.fillStyle=fmt(m<.46?seam:grain,.018+R()*.082);g.fillRect(x,y,w,h)
    const wash=g.createLinearGradient(x,y,x+(stone?W:8),y+H);wash.addColorStop(0,fmt(seam,.18));wash.addColorStop(.08,fmt(grain,.054));wash.addColorStop(.48,fmt(grain,.017));wash.addColorStop(.96,fmt(seam,.027));wash.addColorStop(1,fmt(seam,.1))
    g.fillStyle=wash;g.fillRect(x,y,w,h)
    // Irregular fibre lengths, not repeated glowing outlines.
    for(let i=0;i<(stone?85:46);i++){
     const xx=x+3+R()*(w-5), yy=y+3+R()*(h-6),l=Math.min(x+w-xx,stone?1+R()*7:4+R()*74)
     g.strokeStyle=fmt(R()<.44?grain:seam,.045+.15*R());g.lineWidth=.35+R()*.61;g.beginPath();g.moveTo(xx,yy)
     g.bezierCurveTo(xx+.28*l,yy-.5,xx+.69*l,yy+.7+1.2*R(),xx+l,yy+R()*.68);g.stroke()
    }
    // Tiny chamfer and dark fibre seam. Fine end joints must not form a
    // high-contrast chessboard in distant shots.
    g.fillStyle=fmt(seam,.43);g.fillRect(x,y,w,1.05);g.fillRect(x,y,.91,h)
    g.fillStyle=fmt(grain,.26);g.fillRect(x+.8,y+1.6,w-1.6,.58)
    const pore=stone?3:2
    for(let i=0;i<pore;i++){
      const xx=x+3+R()*(w-7),yy=y+3+R()*(h-7)
      const l=stone?1.1+.8*R():6+R()*13
      g.fillStyle=fmt(seam,.06+.11*R());g.fillRect(xx,yy,l,.53+R()*.7)
    }
   }
  }
 }
 // The floor receives the window/sky, not a radial spotlight following an
 // avatar. Broad falloff and irregular brush marks stay fixed under strafing.
 if(!water){
  g.save();g.translate(1030,1020);g.rotate([-.39,-.53,.24,.32,-.45][index])
  const glaze=g.createLinearGradient(-810,0,900,0)
  const tint=['#dbba8f','#ffc48a','#cce7e8','#e9a58c','#ffb99d'][index]
  for(const [at,op] of [[0,.002],[.18,.01],[.36,.10],[.53,.24],[.71,.12],[.91,.028],[1,0]])glaze.addColorStop(at,fmt(tint,op))
  g.fillStyle=glaze;g.fillRect(-810,-1700,1710,3400)
  // Light interrupted by the temple mullions. Away from the sunlit band
  // the ambient light remains coloured, never crushed to black.
  if(index!==3)for(let n=-1;n<3;n++){
   const xx=n*130+18,pen=g.createLinearGradient(xx-17,0,xx+17,0)
   pen.addColorStop(0,'#201a2400');pen.addColorStop(.4,'#28222e10');pen.addColorStop(.57,'#28222e10');pen.addColorStop(1,'#201a2400')
   g.fillStyle=pen;g.fillRect(xx-18,-1700,36,3400)
  }
  g.restore()
 }else{
  // Bake the broken reflection into the arena, so the current runs
  // underneath both players even when the horizon has left the frame.
  const depth=g.createRadialGradient(945,1010,50,1024,1024,1100)
  depth.addColorStop(0,'#6cacba');depth.addColorStop(.54,'#478299');depth.addColorStop(1,'#1d415a')
  g.fillStyle=depth;g.fillRect(0,0,2048,2048)
  for(let j=0;j<450;j++){
   const x=R()*2048,y=R()*2048,w=30+R()*150,h=8+R()*32
   const glaze=g.createRadialGradient(0,0,0,0,0,1)
   glaze.addColorStop(0,R()>.55?'#c1f9ff52':'#10365745');glaze.addColorStop(1,'#39779800')
   g.save();g.translate(x,y);g.rotate(-.24+.38*R());g.scale(w,h)
   g.fillStyle=glaze;g.fillRect(-1,-1,2,2);g.restore()
  }
  // A reflected sky needs a few long capillary ripples for scale. They run
  // across the current, not as UI rings around either character.
  for(let n=0;n<5200;n++){
   const x=R()*2048,y=R()*2048,l=3+R()*27
   g.lineWidth=.5+R()*1.5;g.strokeStyle=fmt(R()<.55?'#d6ffff':'#15475c',.07+.18*R());g.beginPath()
   const drift=(R()-.5)*.52*l
   g.moveTo(x,y);g.bezierCurveTo(x-1.4,y+l*.4,x+drift-1.5,y+l*.65,x+drift,y+l);g.stroke()
  }
 }
 // Restore the original inlaid ring, metal and centre flower in world
 // coordinates on both renderers. Keep the newer timber and ripples underneath.
 const original=inlay(index,rand(781))
 // Feather the old crest into the grain. Keep the rim as a distance reference.
 const coat=original.image.getContext('2d')
 const veil=coat.createRadialGradient(1024,1024,134,1024,1024,237)
 veil.addColorStop(0,water?'#0004':'#0008')
 veil.addColorStop(1,water?'#000a':'#000f')
 coat.save();coat.setTransform(1,0,0,1,0,0);coat.globalAlpha=1
 coat.globalCompositeOperation='destination-in';coat.fillStyle=veil;coat.fillRect(0,0,2048,2048);coat.restore()
 g.save();g.globalAlpha=water?.73:.75;g.drawImage(original.image,0,0,2048,2048);g.restore()
 if(water){
  // Split specular crests and a few floating petals give moving feet scale.
  for(let j=0;j<920;j++){
   const x=R()*2048,y=R()*2048,l=7+R()*40
   g.save();g.translate(x,y);g.rotate(1.24+.58*R())
   g.fillStyle=fmt('#e7ffff',.08+.26*R())
   g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(l*.51,-3,l,0)
   g.quadraticCurveTo(.53*l,1.6,0,0);g.fill()
   if(j%7===0){
    g.fillStyle=fmt('#ffcfdd',.5+.39*R());g.rotate(R()*TAU)
    g.beginPath();g.moveTo(0,0);g.bezierCurveTo(-6,-2,-2,-9,0,-7)
    g.bezierCurveTo(3,-10,5,-2,0,0);g.fill()
   }
   g.restore()
  }
 }
 original.dispose?.()
 // Inlaid border belongs to the platform, not the centre of the fight.

 g.save();g.translate(1024,1024)
 for(const [rad,lw,col,alpha] of [[807,7,seam,.5],[801,2,metal,.67],[814,1.6,metal,.58],[775,.9,metal,.36],[208,1.4,seam,.16]]){
   g.beginPath();g.arc(0,0,rad,0,TAU);g.strokeStyle=fmt(col,alpha);g.lineWidth=lw;g.stroke()
 }
 for(let j=0;j<24;j++){
  g.rotate(TAU/24);g.fillStyle=fmt(metal,.49);g.beginPath();g.moveTo(-7,807);g.lineTo(0,800);g.lineTo(7,807);g.lineTo(0,814);g.closePath();g.fill()
 }
 g.restore()
 if(!water)for(let i=0;i<700;i++){
   const a=R()*TAU,r=(.18+.86*Math.sqrt(R()))*1032,x=1024+Math.cos(a)*r,y=1024+Math.sin(a)*r
   if(r<460&&R()<.89)continue
   g.fillStyle=fmt(R()>.55?grain:seam,.06+.2*R());g.fillRect(x,y,1+R()*2.4,.5+R()*1.6)
 }
 return cn
}
// Change only materials created for the stage before fighters are added.
// Does not mutate actor/effect palettes or the original artist sky sources.
export function refineArena(T,scene,index){
 const p=stagePalette(index)
 if(scene.fog){
   scene.fog.color.set(p[5]);scene.fog.density=[.021,.024,.019,.023,.021][index]
 }
 // Scene lights are exclusively the renderer's fight stage lighting rig.
 // A single warm key casts the long shadow; the rest reveal the cloth planes.
 const keys=[0xffdfb5,0xffceaa,0xf2f6ff,0xffc3a0,0xffdfc6],rims=[0xc5d5ee,0xd5d5ed,0xb9d4f1,0xd5bfd8,0xd5d3e8]
 let di=0;const decals=[]
 const ungraded=scene.background
 const toned=mutedBackdrop(ungraded?.image,index)
 let backdrop=null,blendCanvas=null,blendContext=null,blend=-1,lakeUniform=null
 if(toned&&toned!==ungraded?.image&&ungraded?.isTexture){
  blendCanvas=document.createElement('canvas');blendCanvas.width=toned.width;blendCanvas.height=toned.height
  blendContext=blendCanvas.getContext('2d')
  // Separate texture/source from the owner's original; copy UV framing
  // afresh after field() updates the original texture for the active camera.
  backdrop=new ungraded.constructor(blendCanvas);backdrop.colorSpace=ungraded.colorSpace
  backdrop.wrapS=ungraded.wrapS;backdrop.wrapT=ungraded.wrapT
  backdrop.magFilter=ungraded.magFilter;backdrop.minFilter=ungraded.minFilter
  backdrop.flipY=ungraded.flipY;backdrop.generateMipmaps=ungraded.generateMipmaps
 }

 for(const o of scene.children){
  if(o.isHemisphereLight){o.intensity=1.48;o.color.set([0xffefda,0xffe7d2,0xe2f1ff,0xf6d5cf,0xffe6d8][index]);o.groundColor.set([0x9e959b,0xb39a91,0xa0b0bf,0x998b96,0xad999b][index]);continue}
  if(o.isDirectionalLight){
   const j=di++;o.intensity=[1.95,1.14,.49][j]??.4
   o.color.set(j===0?keys[index]:j===1?rims[index]:0xf8ede2)
   const dir=[[-3,5,-3],[-2,2,4],[3,3,1]][j];if(dir)o.position.set(...dir);continue
  }
  const mat=o.material;if(!mat)continue
  if(o.geometry?.type==='PlaneGeometry'&&mat.transparent&&mat.depthWrite===false&&mat.map?.image?.width===96&&mat.map?.image?.height===96){
   // Replaced by the two real planted contacts for every renderer.
   // Reuse the existing depth-tested plane. Each actor gets an independent
   // CanvasTexture; Texture.clone would share its Source across both fighters.
   const canvas=document.createElement('canvas');canvas.width=canvas.height=144
   const tex=new mat.map.constructor(canvas);tex.colorSpace=mat.map.colorSpace;tex.generateMipmaps=false
   if(T.LinearFilter){tex.minFilter=T.LinearFilter;tex.magFilter=T.LinearFilter}
   mat.map=tex;mat.color.set(0xffffff);mat.needsUpdate=true;mat.depthWrite=false
   const E=4.2;o.scale.set(E,E,1);o.renderOrder=1
   decals.push({mesh:o,tex,c:canvas.getContext('2d'),E,N:canvas.width,stamp:null})
  }else if(o.isReflector&&mat.uniforms?.boards?.value){
   const tex=mat.uniforms.boards.value
   tex.image=fightFloor(index);tex.needsUpdate=true
   mat.uniforms.amount.value=[.055,.055,.28,.17,.073][index]
   if(index===2)lakeUniform=mat.uniforms.amount
   mat.fragmentShader=mat.fragmentShader.replace('vec3(.97,.61,.29)*.55','vec3(.82,.63,.41)*.28');mat.needsUpdate=true
  }else if(o.isSprite&&mat.isSpriteMaterial){
   mat.opacity=.74
  }else if(o.isInstancedMesh&&o.instanceColor){
   // Reduce chroma of railings and brass inserts, leaving illuminated lanterns alive.
   const col=o.instanceColor.array
   for(let i=0;i<col.length;i+=3){
    const y=col[i]*.27+col[i+1]*.62+col[i+2]*.11
    for(let j=0;j<3;j++)col[i+j]=col[i+j]*.94+y*.05+.008
   }
   o.instanceColor.needsUpdate=true
  }
 }
 if(decals.length!==2)return null
 return function stamp(match,points){
  if(lakeUniform)lakeUniform.value=.28-.09*backdropGrade(match)
  if(backdrop){
   // The renderer's user-supplied art update still writes ungraded.repeat
   // and offset; keep them in sync even when graded image is in use.
   const grade=Math.round(backdropGrade(match)*8)/8
   if(grade===0)scene.background=ungraded
   else{
    backdrop.offset.copy(ungraded.offset);backdrop.repeat.copy(ungraded.repeat)
    if(grade!==blend){
     blend=grade;blendContext.globalAlpha=1
     blendContext.drawImage(ungraded.image,0,0,blendCanvas.width,blendCanvas.height)
     blendContext.globalAlpha=grade;blendContext.drawImage(toned,0,0);blendContext.globalAlpha=1;backdrop.needsUpdate=true
    }
    scene.background=backdrop
   }
  }

  for(const a of match.pair){
   const d=decals[a.id],p=points[a.id];if(!d||!p)continue
   const feet=p.feetWorld||[],fx=feet.length?(feet[0][0]+feet.at(-1)[0])*.5:a.x,fz=feet.length?(feet[0][1]+feet.at(-1)[1])*.5:a.z
   d.mesh.position.set(fz,.006,fx)
   const vals=[a.x-fx,a.z-fz,...feet.flatMap(f=>[f[0]-fx,f[1]-fz,f[2]]),...(p.bladeWorld||[]).flatMap(f=>[f[0]-fx,f[1]-fz,f[2]]),...(p.headWorld?[p.headWorld[0]-fx,p.headWorld[1]-fz,p.headWorld[2]]:[])]
   const stamp=vals.map(n=>Math.round(n*96)).join(',')
   if(d.stamp===stamp)continue;d.stamp=stamp
   d.c.clearRect(0,0,d.N,d.N)
   const projection={project:(x,z)=>[d.N*(.5+(z-fz)/d.E),d.N*(.5+(x-fx)/d.E),d.N/d.E,1]}
   contactShadows(d.c,projection,{pair:[a]},points,index)
   d.tex.needsUpdate=true
  }
 }

}
// World-ground caster. The contacts under the planted feet are independent
// from the longer body shadow; all three foreshorten correctly as the view turns.
export function contactShadows(g,v,m,points,index){
 if(!points||!m.pair||!v.project)return
 const factor=index===2?.54:index===3?.78:1
 const offset=[[.58,-.38],[.64,-.43],[-.48,.31],[.55,-.51],[-.43,-.42]][index]||[.52,-.34]
 const paint=(x,z,radX,radZ,ax,alpha)=>{
  const cc=Math.cos(ax),ss=Math.sin(ax),O=v.project(x,z,.002),X=v.project(x+cc*radX,z+ss*radX,.002),Z=v.project(x-ss*radZ,z+cc*radZ,.002)
  if(O[3]<.3)return
  g.save();g.transform(X[0]-O[0],X[1]-O[1],Z[0]-O[0],Z[1]-O[1],O[0],O[1])
  const gr=g.createRadialGradient(0,0,.03,0,0,1);gr.addColorStop(0,'rgba(24,21,27,'+alpha+')');gr.addColorStop(.53,'rgba(26,23,30,'+alpha*.60+')');gr.addColorStop(1,'rgba(29,24,32,0)')
  g.fillStyle=gr;g.fillRect(-1,-1,2,2);g.restore()
 }
 for(const a of m.pair){
  const pt=points[a.id];if(!pt)continue
  const feet=pt.feetWorld||[], lift=feet.length?Math.max(0,Math.min(...feet.map(f=>f[2]))):0
  const air=Math.max(.12,1-lift/1.12),f=air*factor
  const [ox,oz]=offset, dir=Math.atan2(oz,ox)
  const x=feet.length?(feet[0][0]+feet.at(-1)[0])*.5:a.x,z=feet.length?(feet[0][1]+feet.at(-1)[1])*.5:a.z
  const lay=(q)=>[q[0]+ox*q[2],q[1]+oz*q[2]]
  const link=(from,to,r,op)=>{
   const [a,b]=lay(from),[c,d]=lay(to),dx=c-a,dz=d-b
   paint((a+c)*.5,(b+d)*.5,Math.max(r,Math.hypot(dx,dz)*.56+r*.58),r,Math.atan2(dz,dx),op)
  }
  // A low rear light makes the standing/folded/crouched poses read on the
  // ground; the katana's cast mark follows the real hilt/tip, not an icon.
  const head=pt.headWorld||[x,z,1.48+lift],mid=[(head[0]+x)*.5,(head[1]+z)*.5,Math.max(.55,head[2]*.55)]
  paint(x+ox*.52,z+oz*.52,.86+lift*.20,.33+lift*.09,dir,.28*f)
  link(mid,head,.205+.06*lift,.47*factor)
  const h2=lay(head);paint(h2[0],h2[1],.18+lift*.04,.12+lift*.04,dir,.31*factor)
  for(const foot of feet)link(foot,mid,.13+.026*lift,.35*f)
  if(pt.bladeWorld?.length===2)link(pt.bladeWorld[0],pt.bladeWorld[1],.032+Math.min(.048,.013*pt.bladeWorld[1][2]),.37*factor)
  if(!feet.length){paint(x,z,.46,.26,dir,.34*f);continue}
  for(const [fx,fz,fy] of feet){
   const k=Math.max(0,Math.min(1,1-(fy-.065)/.32))*factor
   if(k>.015){paint(fx,fz,.23,.14,dir,.46*k);paint(fx,fz,.115,.082,dir,.53*k)}
  }
 }
}
