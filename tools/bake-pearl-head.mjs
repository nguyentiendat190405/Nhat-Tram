// Original derivative of the project's articulated Họa Long rig, not repainted concept art.
// CPU fallback: eighteen projections of the identical pearl variant used by the Three shader.
import fs from 'node:fs'
import {createRequire} from 'node:module'
import * as T from '../dist/rig.mjs'
import {forgeDragon} from '../dist/dragon-rig.mjs'
const require=createRequire(import.meta.url),{createCanvas}=require('@napi-rs/canvas')
const S=192,SS=2*S,atlas=createCanvas(9*S,2*S),ctx=atlas.getContext('2d'),out=createCanvas(SS,SS),oc=out.getContext('2d')
const d=forgeDragon(T,2,false,'bach'),v=new T.Vector3(),n=new T.Vector3(),origin=new T.Vector3(),axis=new T.Vector3(1,0,0)
function srgb(a){return 255*Math.min(1,a<=.00313?12.92*a:1.055*a**(1/2.4)-.055)}
for(let frame=0;frame<2;frame++){
 d.update(.41+frame*.17,origin,axis,.22+frame*.52,1,(s,p)=>p.set(-s,0,0));d.head.scale.set(1.24,1.17,1.22);d.group.updateMatrixWorld(true)
 for(let j=0;j<9;j++){
  const θ=j*Math.PI/8,el=.19,cx=Math.cos(θ)*Math.cos(el),cy=Math.sin(el),cz=Math.sin(θ)*Math.cos(el),A=Math.sin(θ),B=-Math.cos(θ)
  const buf=oc.createImageData(SS,SS),px=buf.data,Z=new Float32Array(SS*SS).fill(-1e7)
  d.head.traverse(obj=>{
   const g=obj.geometry;if(!g||!g.attributes.color||!g.index)return
   const a=g.attributes.position,co=g.attributes.color,nor=g.attributes.normal,finish=g.attributes.finish
   const pos=new Float32Array(3*a.count),cols=new Float32Array(3*a.count),dim=7.25
   for(let i=0;i<a.count;i++){
    v.fromBufferAttribute(a,i).applyMatrix4(obj.matrixWorld); n.fromBufferAttribute(nor,i).transformDirection(obj.matrixWorld)
    const x=v.x,y=v.y,z=v.z,di=x*cx+y*cy+z*cz,l=i*3
    pos[l]=SS*.5+(A*x+B*z)*SS/dim;pos[l+1]=SS*.5-(y*Math.cos(el)-(x*Math.cos(θ)+z*Math.sin(θ))*Math.sin(el))*SS/dim;pos[l+2]=di
    const toView=n.x*cx+n.y*cy+n.z*cz;if(toView<0)n.multiplyScalar(-1)
    const lam=.45+.84*Math.max(0,-.32*n.x+.74*n.y+.59*n.z)
    const rim=(1-Math.abs(toView))**2.8,gl=(finish?.getY(i)||0)
    const spec=Math.max(0,n.x*(cx-.32)*.60+n.y*(cy+.74)*.60+n.z*(cz+.59)*.60)**15
    for(let k=0;k<3;k++){const t=co.array[l+k]||0,foil=gl*(.14*spec+.08*rim),em=(finish?.getX(i)||0)*t*.6
     cols[l+k]=srgb(Math.pow(t,.73)*(lam+.17)+(1-k*.11)*foil*1.32+em+rim*(.025+.012*k))
    }
   }
   const ids=g.index.array
   for(let h=0;h<ids.length;h+=3){const a=ids[h]*3,b=ids[h+1]*3,k=ids[h+2]*3,
    X=pos[a],Y=pos[a+1],u=pos[b]-X,v=pos[b+1]-Y,r=pos[k]-X,s=pos[k+1]-Y,det=u*s-v*r
    if(Math.abs(det)<.05)continue
    const x0=Math.max(0,Math.floor(Math.min(X,X+u,X+r))),x1=Math.min(SS-1,Math.ceil(Math.max(X,X+u,X+r))),y0=Math.max(0,Math.floor(Math.min(Y,Y+v,Y+s))),y1=Math.min(SS-1,Math.ceil(Math.max(Y,Y+v,Y+s)))
    for(let yy=y0;yy<=y1;yy++)for(let xx=x0;xx<=x1;xx++){
     const mx=xx+.5-X,my=yy+.5-Y,p=(mx*s-my*r)/det,q=(u*my-v*mx)/det,m=1-p-q
     if(p<0||q<0||m<0)continue
     const iz=xx+yy*SS,z=m*pos[a+2]+p*pos[b+2]+q*pos[k+2];if(z<Z[iz])continue
     Z[iz]=z;const ii=iz*4;for(let ch=0;ch<3;ch++)px[ii+ch]=m*cols[a+ch]+p*cols[b+ch]+q*cols[k+ch];px[ii+3]=255
    }
   }
  })
  oc.putImageData(buf,0,0);ctx.drawImage(out,j*S,frame*S,S,S)
 }
}
fs.writeFileSync(new URL('../dist/pearl-heads.webp',import.meta.url),atlas.toBuffer('image/webp',91))
