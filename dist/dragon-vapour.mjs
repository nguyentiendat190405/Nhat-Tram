// Wisps break the reveal in front/back layers instead of painting a sky-sized glow.
import {inkCloud} from './pressure.mjs'
import * as T from './rig.mjs'
const N=9,{sin,cos,PI}=Math
export function vapourKnot(i,time){
 const t=(i*.61803398875+time*.42)%1,theta=i*2.39996+time*.82,s=.08+.82*(i+.28*sin(time+i))/(N-1)
 return {u:Math.max(.04,Math.min(.94,s)),side:cos(theta)*(.70+.36*t),h:.17+sin(theta)*.48+t*.46,
  radius:.60+.64*t,alpha:.47*sin(PI*t)**.8,turn:theta*.58,seed:i+.5}
}
export function mountVapour(dragon){
 const geo=new T.BufferGeometry(),xyz=new T.Float32BufferAttribute(new Float32Array(N*12),3),rest=new T.Float32BufferAttribute(new Float32Array(N*16),4),quad=[],indices=[]
 xyz.setUsage(T.DynamicDrawUsage);rest.setUsage(T.DynamicDrawUsage)
 for(let j=0;j<N;j++){quad.push(-1,-1,1,-1,1,1,-1,1);const i=4*j;indices.push(i,i+1,i+2,i,i+2,i+3)}
 geo.setAttribute('position',xyz);geo.setAttribute('corner',new T.Float32BufferAttribute(quad,2));geo.setAttribute('knot',rest);geo.setIndex(indices)
 const mat=new T.ShaderMaterial({transparent:true,depthTest:true,depthWrite:false,
  uniforms:{scale:{value:1},ink:{value:new T.Color('#a1b9cc')}},
  vertexShader:`attribute vec2 corner;attribute vec4 knot;varying vec2 p;varying vec2 seed;
   uniform float scale;void main(){p=corner;seed=knot.yw;float a=knot.z;
   vec2 d=corner*vec2(1.,.58);d=mat2(cos(a),sin(a),-sin(a),cos(a))*d;
   vec4 eye=modelViewMatrix*vec4(position,1.);eye.xy+=scale*knot.x*d;gl_Position=projectionMatrix*eye;}`,
  fragmentShader:`varying vec2 p;varying vec2 seed;uniform vec3 ink;
   void main(){vec2 b=p+vec2(.08*sin(p.y*7.+seed.y),.11*sin(p.x*5.+seed.y));
    float d=dot(b,b);float eddy=.5+.5*sin(4.*b.x+2.2*sin(b.y*3.+seed.y)-b.y*5.+seed.y);
    float fine=.5+.5*cos(9.*b.x-3.*sin(4.*b.y+seed.y)+seed.y);
    float m=(1.-smoothstep(.05,1.,d+.12*(eddy-.5)))*(.38+.42*eddy+.20*fine);
    float a=m*seed.x;if(a<.007)discard;gl_FragColor=vec4(ink*(.55+.44*eddy+.14*fine),a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`})
 const mesh=new T.Mesh(geo,mat);mesh.frustumCulled=false;dragon.group.add(mesh)
 return (time,scale,low,reduce,tint)=>{
  mesh.visible=!reduce;if(reduce)return
  mat.uniforms.scale.value=scale;mat.uniforms.ink.value.set(tint)
  geo.setDrawRange(0,(low?5:N)*6)
  for(let i=0;i<(low?5:N);i++){
   const k=vapourKnot(i,time),frame=dragon.spine[Math.round(k.u*(dragon.spine.length-1))]
   const c=frame.p,n=frame.z,h=frame.y,x=c.x+n.x*k.side+h.x*k.h,y=c.y+n.y*k.side+h.y*k.h,z=c.z+n.z*k.side+h.z*k.h
   for(let j=0;j<4;j++){const ix=4*i+j;xyz.setXYZ(ix,x,y,z);rest.setXYZW(ix,k.radius,k.alpha,k.turn,k.seed)}
  }
  xyz.needsUpdate=rest.needsUpdate=true
 }
}
export function paintVapour(c,v,project,time,scale,front,tint){
 if(v.reduce)return
 for(let i=0;i<(v.low?5:N);i++){
  const k=vapourKnot(i,time),base=project(k.u*12.6),p=project(k.u*12.6,k.side,k.h)
  if((p[3]<base[3])!==front||p[3]<.63||p[2]>1250)continue
  const radius=Math.min(86,p[2]*scale*k.radius);if(radius<.7)continue
  inkCloud(c,p[0],p[1],radius*1.3,.77*radius,k.turn,k.alpha,tint==='#bc8772'?6:7,i+1)
 }
}

// Same pearl vertebra (including radius, roll and viewport fit) for both
// renderers. World Z/X are interchanged at the Orbit projection boundary.
export function rigMistProject(rig,v,scale){
 const org=rig.group.position,frames=rig.spine
 return (distance,side=0,up=0)=>{
  const f=frames[Math.round(Math.max(0,Math.min(1,distance/12.6))*(frames.length-1))]
  return v.project(org.z+scale*(f.p.z+f.z.z*side+f.y.z*up),org.x+scale*(f.p.x+f.z.x*side+f.y.x*up),org.y+scale*(f.p.y+f.z.y*side+f.y.y*up))
 }
}
