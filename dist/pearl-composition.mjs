// Camera-space composition for the visual pearl rig only. The original combat
// centre and head anchor stay fixed. This is a proportional visual-size fit,
// not a second collision capsule or an altered gameplay camera.
import * as T from './rig.mjs'
const p=new T.Vector3(),q=new Float64Array(4),a=new Float64Array(4)
export function fitPearlView(d,v,scale){
 if(!(v.w>0&&v.h>0&&v.project&&scale>0))return scale
 const c=d.group.position
 v.project(c.z,c.x,c.y,a)
 if(a[3]<.7||a[1]<v.h*.17)return scale
 // Respect a small ceiling margin at the exact projected edge. Perspective
 // projection from the pinned head gives a closed form upper limit for scale.
 const margin=Math.max(10,Math.min(28,v.h*.043)),da=a[3],ay=a[1],ax=a[0]
 // Allow a travelling dragon to enter/exit naturally. Once its source/head
 // is in the duel's central area, fit the visible side edges as well.
 const central=Math.min(1,Math.max(0,(Math.min(ax,v.w-ax)/v.w-.115)/.115))
 const side=margin*central
 let f=1
 function test(x,y,z){
  v.project(z,x,y,q)
  if(q[3]<.45)return
  if(q[1]<margin){
   const k=da*(ay-margin),bound=k/(k+q[3]*(margin-q[1]))
   if(Number.isFinite(bound))f=Math.min(f,bound)
  }
  if(central>0&&(q[0]<side||q[0]>v.w-side)){
   const left=q[0]<side,k=da*(left?ax-side:v.w-side-ax),delta=q[3]*(left?side-q[0]:q[0]-v.w+side),
     bound=k/(k+delta)
   if(Number.isFinite(bound))f=Math.min(f,1-central*(1-bound))
  }
 }
 // Test the rendered mesh's root, crest and tail plume, not an extrapolated
 // envelope from the collision path. Source mesh has smooth continuous motion.
 d.group.updateMatrixWorld(true)
 for(const s of d.spine){
  const r=s.r
  // Side and dorsal radius plus a conservative crestal tip.
  for(const u of [-1,1]){
   test(c.x+(s.p.x+s.z.x*u*(r+.025))*scale,c.y+(s.p.y+s.z.y*u*(r+.025))*scale,c.z+(s.p.z+s.z.z*u*(r+.025))*scale)
   test(c.x+(s.p.x+s.y.x*u*(r+.36))*scale,c.y+(s.p.y+s.y.y*u*(r+.36))*scale,c.z+(s.p.z+s.y.z*u*(r+.36))*scale)
  }
 }
 // Sample the actual flowing tail geometry; its extrema, rather than spine
 // markers, were the source of the earlier out-of-frame upper tail.
 for(const plume of d.plumes||[]){
  const mesh=plume.children[0],pb=mesh.geometry.attributes.position
  for(let i=0;i<pb.count;i++){
   p.fromBufferAttribute(pb,i).applyMatrix4(mesh.matrixWorld);test(p.x,p.y,p.z)
  }
 }
 // Head may rise near the screen edge on an air cast. A loose bounding set
 // covers horns while the exact head anchor is fixed.
 for(const [x,y,z] of [[0,1.6,0],[-1.4,1.2,0],[1.3,.7,0],[0,1.1,1],[0,1.1,-1]]){
  p.set(x,y,z).applyMatrix4(d.head.matrixWorld);test(p.x,p.y,p.z)
 }
 // Keep a sensible minimum in the exceptional near-screen-edge perspective.
 // The fit is continuous in pose and camera, with no temporal state leakage
 // between simultaneously travelling dragons.
 const s=Math.max(.60,Math.min(1,f))*scale
 d.group.scale.setScalar(s)
 return s
}
