import {BufferGeometry,Float32BufferAttribute,Uint16BufferAttribute} from './rig.mjs'
// Character movement on Yến's actual skinned rig. No effects or camera cheats.
const clamp=x=>Math.max(0,Math.min(1,x))
const ease=x=>{x=clamp(x);return x*x*(3-2*x)}
export function strokeTiming(t,hit,duration){
 const u=clamp(t/Math.max(.001,hit))
 // Reserve the last part of the preparation for acceleration, but keep the
 // authored contact pose at exactly hit. Braking starts after crossing.
 const before=u*(.89+.11*u*u)
 const v=clamp((t-hit)/Math.max(.001,duration-hit))
 return {before,after:1-(1-v)**1.65}
}
export function bodyPhrase(a){
 const u=clamp(a.t/Math.max(.001,a.hit||1)),v=clamp((a.t-(a.hit||1))/Math.max(.001,a.duration-(a.hit||1)))
 const coil=Math.sin(Math.PI*u)**1.5
 const drive=ease((u-.57)/.43)*(1-ease(v/.86))
 const brake=Math.sin(Math.PI*v)
 const sign=a.chain===1?-1:1,heavy=a.heavy||a.form==='g'?1.16:1
 return {drop:heavy*(.034*coil+.024*drive+.012*brake),lean:heavy*(.07*drive-.055*coil),
 twist:sign*heavy*(.095*coil-.064*drive),shift:heavy*(-.042*coil+.047*drive),follow:brake}
}
const clothCache=new WeakMap()
// Two individually skinned cloth legs. Extending the original short cuffs
// stretched their shared inner seams across the lunge; use closed folded panels
// instead. Only cloth is remeshed. All limb lengths and the original skin stay.
function trouser(mesh){
 const idx=n=>mesh.skeleton.bones.findIndex(b=>b.name==='mixamorig'+n)
 const pelvis=idx('Hips'),pos=[],uv=[],ids=[],wt=[],faces=[]
 // heights, half width/depth, pleat depth, pelvis influence, shin influence
 const rings=[
  [1.02,.090,.119,.015,.99,0],[.975,.104,.124,.025,.93,0],[.90,.112,.135,.030,.73,0],
  [.82,.124,.139,.049,.38,0],[.72,.130,.144,.060,.12,0],[.63,.134,.144,.067,.015,.07],
  [.56,.135,.135,.073,0,.37],[.505,.132,.136,.075,0,.63],[.44,.134,.133,.079,0,.88],
  [.366,.132,.128,.083,0,.97],[.290,.127,.120,.093,0,1],[.246,.118,.104,.085,0,1],
  [.238,.109,.099,.080,0,1]]
 const num=44
 for(const side of [-1,1]){
  const sideName=side<0?'Right':'Left',thigh=idx(sideName+'UpLeg'),shin=idx(sideName+'Leg')
  const base=pos.length/3
  for(let j=0;j<rings.length;j++){
   const [y,rx,rz,pleat,hipW,shinW]=rings[j],v=(1.02-y)/.782
   const center=side*(.078+.067*v),cz=-.048*v+.007
   for(let k=0;k<=num;k++){
    const u=k/num,phi=u*Math.PI*2,theta=phi+side*.08*v
    // One inverted center fold and repeated knife pleats. Keep the inner
    // radius narrow above the crotch so panels meet rather than overlap.
    const lobe=Math.cos(theta)*side,fac=1+pleat*(.37*Math.cos(8*theta)+.62*Math.cos(5*theta+.48))
    const gap=lobe<0&&j<5?.89:1
    const x=center+Math.cos(phi)*rx*fac*gap,z=cz+Math.sin(phi)*rz*fac
    pos.push(x,y+(j>9?.012*Math.cos(2*theta+.4):0),z);uv.push(u,v)
    ids.push(pelvis,thigh,shin,0);wt.push(hipW,1-hipW-shinW,shinW,0)
    if(j&&k){
     const d=base+j*(num+1)+k,c=d-1,b=d-num-1,a=b-1
     faces.push(a,b,c,b,d,c)
    }
   }
  }
 }
 const g=new BufferGeometry()
 g.setAttribute('position',new Float32BufferAttribute(pos,3));g.setAttribute('uv',new Float32BufferAttribute(uv,2))
 g.setAttribute('skinWeight',new Float32BufferAttribute(wt,4));g.setAttribute('skinIndex',new Uint16BufferAttribute(ids,4));g.setIndex(faces);g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere()
 return g
}
// Tailor the existing Yến costume once per source mesh. Both fighters can
// share the immutable cut of cloth; each keeps its own animated skeleton.
export function tailor(model){
 for(const name of ['Hakama','Sode']){
  const mesh=model.getObjectByName(name)
  if(!mesh?.geometry||mesh.userData?.authoredGarment)continue
  const old=mesh.geometry
  if(clothCache.has(old)){mesh.geometry=clothCache.get(old);continue}
  if(name==='Hakama'){const geo=trouser(mesh);clothCache.set(old,geo);mesh.geometry=geo;continue}
  const geo=old.clone(),pts=geo.attributes.position
  let lo=Infinity,hi=-Infinity
  for(let i=0;i<pts.count;i++){lo=Math.min(lo,pts.getY(i));hi=Math.max(hi,pts.getY(i))}
  for(let i=0;i<pts.count;i++){
   const x=pts.getX(i),y=pts.getY(i),z=pts.getZ(i),s=x<0?-1:1
   // Structured sleeve around the upper arm, not thicker wrists or hands.
   const fullness=ease((hi-y)/(hi-lo))*(1-ease((Math.abs(x)-.39)/.1))
   pts.setXYZ(i,x+s*.012*fullness,y-.012*fullness,z*(1+.14*fullness))
  }
  geo.computeVertexNormals();geo.computeBoundingSphere();geo.computeBoundingBox()
  clothCache.set(old,geo);mesh.geometry=geo
 }
}
// A separate hinge under each greave moves only the lower panels of the
// tailored hakama. Faces, knees, foot lock, and all baked attack markers
// keep using the original skeleton. The CPU raster reads the same weights.
function hemJoints(model){
 const sides=['Left','Right'],info=sides.map(s=>{
  const shin=model.getObjectByName('mixamorig'+s+'Leg')
  if(!shin)return null
  const b=new shin.constructor();b.name='HakamaHem'+s;shin.add(b);return [shin,b]
 })
 if(info.includes(null))return []
 const baked=new Map()
 model.traverse(o=>{
  if(!o.isSkinnedMesh||!o.userData.authoredGarment||!/Hakama/i.test(o.name))return
  const old=o.skeleton
  if(!baked.has(old)){
   const ii=info.map(([s])=>old.bones.indexOf(s))
   if(ii.includes(-1))return
   const skeleton=new old.constructor([...old.bones,...info.map(p=>p[1])],[...old.boneInverses,...ii.map(i=>old.boneInverses[i].clone())])
   baked.set(old,{skeleton,ii,n:old.bones.length})
  }
  const {skeleton,ii,n}=baked.get(old),geo=o.geometry.clone(),attr=geo.attributes.skinIndex
  for(let i=0;i<attr.count;i++)for(let j=0;j<4;j++){
   const side=ii.indexOf(attr.getComponent(i,j));if(side>=0)attr.setComponent(i,j,n+side)
  }
  attr.needsUpdate=true;o.geometry=geo;o.bind(skeleton,o.bindMatrix.clone())
 })
 return info.map(p=>p[1])
}
export function clothMotion(model){
 const hem=hemJoints(model)
 let inertia=0,vel=0,lift=0,upV=0
 const names=['A','B'].map(s=>Array.from({length:6},(_,i)=>model.getObjectByName('Sash'+s+(i+1))))
 const pony=Array.from({length:8},(_,i)=>model.getObjectByName('Pony0'+i))
 let time=-1,was=null,pulse=0,wave=0
 return (a,clock,dt)=>{
  if(a!==was||clock<time){pulse=wave=inertia=vel=lift=upV=0;was=a}
  time=clock;dt=clamp(dt)
  const moving=a.state==='cut'||a.state==='skill'||a.state==='kick'
  const twist=moving?Math.sin(Math.PI*clamp(a.t/Math.max(a.hit,.01)))*(a.chain===1?-1:1):0
  const phase=a.hit>0?clamp(a.t/a.hit):0,finish=a.duration>a.hit?clamp((a.t-a.hit)/(a.duration-a.hit)):0
  const roll=a.state==='flip'?Math.sin(Math.PI*clamp(a.t/a.duration)):0
  const curl=moving?(a.chain===1?-1:1)*(.30*Math.sin(phase*Math.PI)-.58*clamp((phase-.52)/.48)*(1-finish)):0
  const trail=(a.run||0)*Math.sin(a.step*Math.PI*2)*.13
  const target=curl+trail+(a.state==='rush'?.13:0),rise=roll*.33+(a.state==='rush'?.19:0)+(a.run||0)*.085
  for(let left=a.hitStop>0?0:Math.min(dt,.05);left>0;){
   const h=Math.min(left,1/120);left-=h
   vel+=((target-inertia)*230-vel*20)*h;inertia+=h*vel
   upV+=((rise-lift)*150-upV*16)*h;lift+=h*upV
  }
  for(let i=0;i<hem.length;i++){
   const b=hem[i],sign=i?-1:1;b.rotation.set(-lift*.58+sign*trail*.19,inertia*.36,sign*lift*.31+inertia*.26)
  }
  pulse+=(twist-pulse)*(1-Math.exp(-dt*19));wave+=(pulse-wave)*(1-Math.exp(-dt*10))
  for(let s=0;s<2;s++)for(let i=0;i<6;i++){
   const b=names[s][i];if(!b)continue
   // Both shipped clips key all twelve sash bones. Add to the fresh
   // animation sample, retaining the baked clearance around each hip.
   const mask=(i+1)/6,phase=clock*2.45-i*.48+s*1.2
   b.rotation.x+=mask*(.032*Math.sin(phase)+.095*wave+.072*(a.run||0)*Math.sin(a.step*6.28-i*.6))
   b.rotation.z+=mask*(.035*Math.cos(phase*1.3)+.095*(pulse-wave)*(s?-1:1))
  }
  if(moving||a.state==='charge')for(let i=0;i<pony.length;i++){
   const b=pony[i];if(!b)continue
   b.rotation.y+=(i+1)/8*(.087*wave+.019*Math.sin(clock*3.2-.54*i))
  }
 }
}
