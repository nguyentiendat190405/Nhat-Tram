// Arena adapter for SunneV's Eteru Blade, Apache-2.0 (eteru/NOTICE).
import {lcg} from './eteru/src/core/rng.js'
import {playBlade} from './eteru/src/effects/collections/bladeScore.js'
import {bladeSpace,bladeLines,bladeCuts} from './eteru/src/effects/collections/bladeStrokes.js'
import {bladeImpacts,bladeParticles} from './eteru/src/effects/collections/bladeImpacts.js'
import {bladeEdge,bladeParticles as mist} from './eteru/src/effects/collections/bladeShaders.js'
import {sat,rot} from './eteru/src/core/glsl/math.js'
export const ids=[2001,2038,2289,2147,2181,2244,2193,2159,2101,2081]
export const palette=[
 ['#264062','#b9dfff','#ffffff'],['#084233','#39ec9c','#ffffce'],
 ['#273993','#89bbff','#f3ffff'],['#59072c','#ff214b','#fff4ce'],
 ['#963206','#ffad26','#fffdb0'],['#310b63','#b352ff','#ffe7ff'],
 ['#581019','#ff4513','#ffed80'],['#054777','#19fcd6','#e6ffff'],
 ['#602509','#ff9530','#fffee0'],['#70431c','#ffc342','#fffefa']
]
const cache=[]
export function score(i){
 if(cache[i])return cache[i]
 const id=ids[i],variant=id-1981,family=Math.floor(variant/10),accent=variant%10
 const rnd=lcg(id),random=(a,b)=>a+(b-a)*rnd(),arcFlash=family>=16
 const context={...bladeSpace({},accent,false),rnd,random,density:.24,lodFactor:.66,accent,arcFlash,spirit:family>=25,turb:.84,real:false,film:true,paint:false,ink:false}
 const particles=bladeParticles(context),{trace,lines}=bladeLines(context)
 const {hit,charge}=bladeImpacts(context,particles,trace)
 playBlade(family,{hit,charge,trace,...bladeCuts(context,particles,trace)})
 return cache[i]={lines,sprites:particles.sprites,accent,arcFlash:+arcFlash}
}
const prefix=sat+'\n'+rot+'\nfloat hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}\n'
function geometry(T,data,attrs){
 const g=new T.BufferGeometry()
 for(const [name,[k,n]] of Object.entries(attrs))g.setAttribute(name,new T.Float32BufferAttribute(data[k],n))
 g.setIndex(data.i)
 return g
}
// The heel has one choreography but borrows the equipped blade's materials.
const pigments=(i,e)=>palette[e.style==='heel'&&palette[e.weapon]?e.weapon:i]
export function setup(T,scene,r,cam){
 const shapes=[],pool=[]
 function create(){
  const group=new T.Group(),uniforms={}
  const values={inkWeight:1,clock:0,tempo:.68,blast:.88,mode:2,arcFlash:0,eclipse:0,variant:0,breeze:new T.Vector2(),hue:new T.Color(),shade:new T.Color(),hot:new T.Color()}
  for(const key in values)uniforms[key]={value:values[key]}
  for(const shader of [bladeEdge(.66),mist]){
   // The score is an accent to the physical blade, not a second projectile.
   const fragmentShader=prefix+'uniform float inkWeight;\n'+shader.fragment.replace('void main()', 'void scoreMain()')+'\nvoid main(){scoreMain();gl_FragColor.a*=inkWeight;}'
   const mat=new T.ShaderMaterial({uniforms,vertexShader:prefix+shader.vertex,fragmentShader,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true})
   const mesh=new T.Mesh(new T.BufferGeometry(),mat)
   mesh.frustumCulled=false;mesh.renderOrder=group.children.length?6:7;group.add(mesh)
  }
  scene.add(group)
  return {group,uniforms}
 }
 const starter=pool[0]=create()
 r.compile(scene,cam)
 starter.group.visible=false
 return (m,v)=>{
  v.bladeGPU=true
  let count=0
  for(const e of m.shows){
   const pose=sample(m,e,v.reduce)
   if(!pose)continue
   const {i,k,t}=pose,{lines,sprites,accent,arcFlash}=score(i)
   const {group,uniforms:u}=pool[count]??(pool[count]=create())
   count++
   const attrs={position:['p',3],uv:['uv',2],span:['span',4],info:['info',4]}
   const [edge,grain]=shapes[i]??(shapes[i]=[geometry(T,lines,{...attrs,tangent3:['dir',3]}),geometry(T,sprites,{...attrs,velocity:['vel',3]})])
   group.children[0].geometry=edge;group.children[1].geometry=grain
   group.children[1].visible=!v.low&&!v.reduce
   group.visible=true
   const anchor=e.contact??e
   group.position.set(anchor.z+e.uz*pose.lead,pose.height,anchor.x+e.ux*pose.lead)
   group.rotation.y=Math.atan2(e.uz,e.ux)
   u.inkWeight.value=pose.weight
   group.scale.setScalar(k);group.scale.y*=pose.flat
   u.clock.value=t;u.arcFlash.value=arcFlash;u.variant.value=accent
   const [shade,hue,hot]=pigments(i,e)
   u.shade.value.set(shade);u.hue.value.set(hue);u.hot.value.set(hot)
  }
  for(;count<pool.length;count++)pool[count].group.visible=false
 }
}
function sample(m,e,reduce){
 const cast=e.style==='cast',heel=e.style==='heel'
 if(heel)return // The planted foot displaces real dust in movingInk; no spell under a kick.
 // Eteru's cut score opens around the contact, independent of caster motion.
 if(!reduce&&['hit','shatter','clash','deflect','break','block'].includes(e.style)&&Number.isFinite(e.ux+e.uz)){
  const u=(m.clock-e.born)/.3
  if(u<0||u>=1)return
  const steel=e.style==='block'||e.style==='deflect'
  const index=steel?(e.style==='deflect'?2:9):e.weapon??9
  return {i:index,t:.11+.83*u,k:steel?.128:.214,lead:0,flat:.84,height:e.contact?.h??1,weight:.8*(1-u)**.7}
 }
 if(!cast&&(reduce||!heel&&e.style!=='pierce'))return
 const age=m.clock-e.born,i=cast?e.weapon:heel?8:9
 // One brief release stroke per swing. The pressure front and its
 // measured wake own all travel after release. Never replay the hit at the caster.
 if(cast&&(e.form==='f'||e.form==='g')){
  if(reduce||age<0||age>=.118)return
  const u=age/.118,fast=e.form==='f'
  return {i,t:.12+u*.63,k:fast?.105:.138,lead:.52,flat:fast?.56:.79,height:.91,weight:.68*(1-u)**1.5}
 }
 // The small GPU piercing glint lives on the actual impact, never back at a caster.
 if(e.style==='pierce')return age<.205?{i:9,t:.11+age/.23,k:.077,lead:0,flat:.53,height:e.contact?.h??1.04,weight:.60}:null
 const t=.11+age/[.21,.25,.32,.24,.38,.32,.36,.34,.26,.3][i]
 if(t>=1)return
 const k=[.184,.186,.34,.23,.28,.26,.29,.24,.27,.246][i]
 const lead=[.74,.58,.24,.76,.61,.69,.46,.81,.62,.13][i]
 const flat=[.57,.76,.067,.78,.88,.79,.95,.76,.93,.78][i]
 const height=[.62,.51,.039,.41,.11,.36,.06,.31,.12,.32][i]
 const weight=[.43,.41,.63,.56,.63,.52,.66,.53,.78,.87][i]
 // Both renderers shrink the decorative cast around its original anchor.
 // The moving wave is rendered separately at full size.
 return {i,t,k:reduce?k*.73:k,lead,flat,height,weight:reduce?weight*.65:weight}
}
// Same timed world-space strokes on devices without WebGL2.
export function paintStrokes(c,v,m){
 if(v.bladeGPU)return
 for(const e of m.shows){
  if(e.style==='pierce')continue // CPU impact owns the entire flash; no second score at the source
  const pose=sample(m,e,v.reduce)
  if(!pose)continue
  const anchor=e.contact??e
  const {i,t,k,weight}=pose,{lines:l}=score(i),[shade,hue,hot]=pigments(i,e)
  const path=[],layers=[[1.15,shade,.53],[.86,hue,.88],[.22,hot,1]]
  let n=0,strokes=0
  function flush(){
   if(n<2){n=0;return}
   strokes++
   for(let j=0;j<n;j++){
    const a=path[j?j-1:0],b=path[Math.min(n-1,j+1)]
    const dx=b[0]-a[0],dy=b[1]-a[1]
    const f=path[j][2]/Math.max(.05,Math.hypot(dx,dy))
    path[j][3]=dy*f;path[j][4]=-dx*f
   }
   for(const [scale,col,alpha] of layers){
    c.beginPath()
    for(let j=0;j<n;j++){
     const [x,y,,dx,dy]=path[j];c.lineTo(x+dx*scale,y+dy*scale)
    }
    for(let j=n-1;j>=0;j--){
     const [x,y,,dx,dy]=path[j];c.lineTo(x-dx*scale,y-dy*scale)
    }
    c.globalAlpha=alpha*weight*(1-path[n>>1][5])**.76;c.fillStyle=col;c.fill()
   }
   n=0
  }
  for(let j=0;j<l.p.length/3;j+=2){
   const u=l.uv[2*j],offset=4*j,role=l.info[offset+1]
   if(u===0)flush()
   if(e.style!=="cast"&&strokes>=(v.low?1:3))break
   const f=(t-l.span[offset]-l.span[offset+1]*u)/l.span[offset+2]
   if(f<0||f>1||(v.low||v.reduce)&&role>0&&role!==4)continue
   const r=k*l.p[j*3],d=pose.lead+k*l.p[j*3+2]
   const [x,y,s,z]=v.project(anchor.x+d*e.ux-r*e.uz,anchor.z+d*e.uz+r*e.ux,pose.height+pose.flat*k*l.p[3*j+1])
   if(z<.25){flush();continue}
   const width=Math.min(.121,l.span[offset+3])*k*s*(1-f)**.7*Math.min(1,.12+8*f)
   const p=path[n]??(path[n]=[0,0,0,0,0,0])
   p[0]=x;p[1]=y;p[2]=width;p[5]=f;n++
  }
  flush()
 }
 c.globalAlpha=1
}
