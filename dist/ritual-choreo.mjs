// Presentation only: never move the hitboxes or feed ceremonial footsteps to the AI.
const sat=n=>Math.max(0,Math.min(1,n))
const C=(a,b,t)=>{const x=sat((t-a)/(b-a));return x*x*(3-2*x)}
const mix=(a,b,u)=>a+(b-a)*u
const proxies=new WeakMap()
export function openingActor(m,a){
 const time=m.openingTime
 if(!Number.isFinite(time)||time>=3.18)return a
 // Half a beat separates the two footfalls, not the bows themselves.
 const off=a.id*.055,walk=C(.40+off,1.73+off,time),distance=1.60
 const op=m.pair[1-a.id],dx=op.x-a.x,dz=op.z-a.z,len=Math.hypot(dx,dz)||1,ux=dx/len,uz=dz/len
 const angle=Math.atan2(uz,ux),p=proxies.get(a)||Object.create(a)
 if(!proxies.has(a))proxies.set(a,p)
 p.x=a.x-ux*distance*(1-walk);p.z=a.z-uz*distance*(1-walk)
 p.aim=angle;p.gait=0;p.step=(.52+walk*distance/.624)%1
 p.walk=C(.40+off,.65+off,time)*(1-C(1.45+off,1.77+off,time))
 p.run=0;p.stepX=ux*p.walk;p.stepZ=uz*p.walk
 p.reiCarry=1-C(2.78,3.18,time)
 p.reiBow=C(2.02,2.40,time)*(1-C(2.68,3.09,time))
 return p
}
// Crane into a side two-shot, hold long enough to read the bow, then match the
// actual saved gameplay lens. World geometry, ground shadows and both skins
// are projected by the same camera, including on the software renderer.
export function openingCamera(m,w,h,cx,cy,cz,tx,ty,tz,px){
 const t=m.openingTime
 if(!Number.isFinite(t)||t>=5.02)return null
 const [a,b]=m.pair.map(a=>openingActor(m,a)),dx=b.x-a.x,dz=b.z-a.z,span=m.openingReduced?Math.hypot(m.pair[1].x-m.pair[0].x,m.pair[1].z-m.pair[0].z)+3.2:Math.hypot(dx,dz)
 const mx=(m.pair[0].x+m.pair[1].x)*.5,mz=(m.pair[0].z+m.pair[1].z)*.5,dir=Math.atan2(dz,dx)
 const reduce=!!m.openingReduced,fall=reduce?1:C(.06,1.87,t),blend=reduce?0:C(3.03,5.02,t)
 // When reduced motion is active use a steady two-shot followed by a clean cut.
 if(reduce&&t>=3.15)return null
 const narrow=w/h<.82,yaw=dir+(narrow?.73:1.39)
 const pitch=mix(1.14,narrow?.39:.286,fall)
 const targetY=mix(.08,.91,fall)
 const fov=(narrow?53:41)*Math.PI/180, focal=h/(2*Math.tan(fov/2))
 const extent=Math.max(5.15,(span*Math.sin(yaw-dir)+1.0)*focal/(w*.82)+.56*span*Math.abs(Math.cos(yaw-dir)),(2.85+.41*span*Math.cos(yaw-dir))*focal/(h*.65))
 const horiz=Math.cos(pitch)*extent,x=mx-horiz*Math.cos(yaw),z=mz-horiz*Math.sin(yaw),y=targetY+Math.sin(pitch)*extent
 // Interpolate focus points at comparable focal distances. The native lens
 // uses arbitrary lookAt-lengths, which otherwise creates an end-of-shot whip.
 const nd=Math.hypot(tx-cx,tz-cz,ty-cy)||1,dist=extent/nd
 const fx=cx+(tx-cx)*dist,fy=cy+(ty-cy)*dist,fz=cz+(tz-cz)*dist
 return {cx:mix(x,cx,blend),cy:mix(y,cy,blend),cz:mix(z,cz,blend),
   tx:mix(mx,fx,blend),ty:mix(targetY,fy,blend),tz:mix(mz,fz,blend),px:mix(focal,px,blend),pair:[a,b]}
}
