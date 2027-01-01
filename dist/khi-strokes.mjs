// Ink and vapour lie in the projectile's local metre-space; x is forward, z is lateral.
// The hit head stays at the simulation position; the decaying tail never extends the hitbox.
import * as T from './rig.mjs'
import {inkCloud,mineral} from './pressure.mjs'
const {sin,cos,PI,min,max}=Math,unit=n=>max(0,min(1,n))
const sheets=3,steps=24
const tones=[['#91b8d0','#e5f3f8'],['#70bd95','#dbedb0'],['#86aad0','#dceaf6'],['#b55364','#ffd7b8'],['#dfad64','#fce9b1'],['#aa8db9','#e7d9f4']]
const variants=[
 [1.8,.14,.24,.10], [2.4,.44,.34,.23], [2.5,.28,.22,.13],
 [2.3,.58,.44,.27], [2.8,.42,.36,.23], [2.7,.45,.38,.20]
]
export function khiSample(weapon,band,t,time,scale=1){
 const k=weapon<6?weapon:0,[long,spread,lift,girth]=variants[k],q=t*t*(3-2*t),spring=sin(PI*t),phase=time*4.3-6.6*t+k*.67,off=band-1
 let x=-long*t,z=0,y=0,r=0
 switch(k){
 case 0: // Steel drill, short ferrule and tapered point.
  z=(.026+.14*t)*sin(phase+off*2.12)*spring;y=.08*spring+.11*cos(phase+off*2.12)*spring
  r=(off?.061:.174)*spring**.63*(1-.65*t);break
 case 1: // Bamboo: stalk and oppositely rolled leaves, anchored at their winding bases.
  x=-long*(off?.65*t+.19:t);z=.19*sin(3.8*t)+off*.79*t*t;y=.24*spring+(off?off*.34*t:0)
  r=(off?.17:.063)*spring**.65;break
 case 2: // Twin swallow streamers peel from one diving nose.
  x=-long*(off?.76*t+.16:t);z=off*.71*t**1.36+.13*sin(phase)*spring;
  y=.26*spring-.59*t*t+(off?.11*off*t:.16*spring)
  r=(off?.129:.181)*spring**.72;break
 case 3: // Pomegranate silk, two opposite volutés curl around a dark spine.
  {const a=phase*.62-2.58*t+off*2.12,rad=.44*(.13+spring)*Math.min(1,4.8*t)
  z=rad*cos(a);y=rad*sin(a)+.15*t;r=(band===1?.196:.176)*spring**.68}break
 case 4: // A fan of three pinions stepped in altitude and length.
  x=-long*t*(1-.19*Math.abs(off));z=.21*spring+off*.68*t;y=.15*spring+.46*t*t+off*.21*t
  r=(.24-.044*Math.abs(off))*spring**.52*(1-.26*t);break
 case 5: // Hook the tail dorsally rather than opening a flat decorative ring.
  x=-long*t+.35*spring;z=.69*(1-cos(1.53*PI*t))+.19*off*spring;
  y=.31*sin(1.43*PI*t)+.19*off*spring;r=(off?.107:.25)*spring**.82;break
 }
 return {x:x*scale,y:y*scale,z:z*scale,r:r*scale,fade:unit(.83*(1-t)+.26)}
}
const V=new T.Vector3(),N=new T.Vector3(),A=new T.Vector3(),B=new T.Vector3(),E=new T.Vector3()
export function forgeKhi(){
 const group=new T.Group(),n=(steps+1)*sheets*2,geo=new T.BufferGeometry(),idx=[]
 const xyz=new Float32Array(n*3),uv=new Float32Array(n*2)
 for(let b=0;b<sheets;b++)for(let j=0;j<=steps;j++){
  const i=2*(b*(steps+1)+j);uv.set([j/steps,-1,j/steps,1],2*i)
  if(j<steps)idx.push(i,i+1,i+2,i+2,i+1,i+3)
 }
 const attr=new T.Float32BufferAttribute(xyz,3);attr.setUsage(T.DynamicDrawUsage)
 geo.setAttribute('position',attr);geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx)
 const mat=new T.ShaderMaterial({transparent:true,depthTest:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
 uniforms:{ink:{value:new T.Color()},rim:{value:new T.Color()},opacity:{value:.7},tide:{value:0}},
 vertexShader:'varying vec2 field;void main(){field=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec2 field;uniform vec3 ink,rim;uniform float opacity,tide;
 void main(){float grain=sin(field.x*29.+tide*.83)*.054+sin(field.x*15.-tide)*.084;
 float u=abs(field.y+grain);float soft=1.-smoothstep(.15,1.,u);
 float roll=sin(11.*field.x-2.6*field.y+tide*.31)+.42*sin(22.*field.x+3.1*field.y-tide*.27);
 float edge=1.-smoothstep(.02,.40,abs(field.y-.17*roll-.21));float mist=(.54+.46*soft)*soft;
 float a=(.75*mist+.25*edge)*opacity*(1.-smoothstep(.42,1.,field.x)*.8);
 if(a<=.014)discard;gl_FragColor=vec4(mix(ink,rim,edge*.74),a);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`})
 const mesh=new T.Mesh(geo,mat);mesh.frustumCulled=false;group.add(mesh);group.name='Khí kiếm • khói lụa'
 function update(w,time,x,z,h,scale,alpha,camera){
  group.position.set(z,h,x);const M=mineral[w.weapon]||mineral[0],c=[M[1],M[3]]
  mat.uniforms.ink.value.set(c[0]);mat.uniforms.rim.value.set(c[1]);mat.uniforms.opacity.value=alpha*.82;mat.uniforms.tide.value=time*3
  // Each strip rolls to the camera. Direction and hit head remain world-space.
  const cam=camera?.position
  const put=(o,p)=>o.set(w.uz*p.x+w.ux*p.z,p.y,w.ux*p.x-w.uz*p.z)
  let ix=0
  for(let b=0;b<sheets;b++)for(let j=0;j<=steps;j++){
   const t=j/steps,p=khiSample(w.weapon,b,t,time,scale);put(V,p)
   put(A,khiSample(w.weapon,b,max(0,t-.014),time,scale));put(B,khiSample(w.weapon,b,min(1,t+.014),time,scale))
   B.sub(A).normalize()
   if(cam)E.copy(cam).sub(group.position).sub(V).normalize();else E.set(.1,.8,1).normalize()
   N.crossVectors(B,E);if(N.lengthSq()<1e-5)N.crossVectors(B,new T.Vector3(0,1,0));N.normalize().multiplyScalar(p.r)
   attr.setXYZ(ix++,V.x-N.x,V.y-N.y,V.z-N.z);attr.setXYZ(ix++,V.x+N.x,V.y+N.y,V.z+N.z)
  }attr.needsUpdate=true
 }
 return {group,update}
}
export function drawKhi(c,v,w,time,x,z,h,scale,alpha){
 const M=mineral[w.weapon]||mineral[0],colors=[M[1],M[2]],n=v.low||v.reduce?12:21
 const {ux,uz}=w
 c.save()
 for(let band=v.reduce?1:0;band<(v.reduce?2:sheets);band++){
  const pts=[]
  for(let j=0;j<=n;j++){
   const s=khiSample(w.weapon,band,j/n,time,scale),p=v.project(x+ux*s.x-uz*s.z,z+uz*s.x+ux*s.z,h+s.y)
   if(p[3]<.54||p[2]>1600)break
   pts.push({x:p[0],y:p[1],r:s.r*p[2]})
  }
  if(pts.length<3)continue
  for(let i=0;i<pts.length;i++){
   const p=pts[i],a=pts[max(0,i-1)],b=pts[min(i+1,pts.length-1)],dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||1
   p.nx=-dy*p.r/d;p.ny=dx*p.r/d
  }
  for(const [left,right,color,op] of [[-1,1,colors[0],.13],[-.70,.73,colors[0],.26],[-.40,.48,colors[0],.42],[.08,.26,colors[1],.88]]){
   c.fillStyle=color;c.globalAlpha=alpha*op;c.beginPath()
   pts.forEach((p,i)=>c[i?'lineTo':'moveTo'](p.x+p.nx*left,p.y+p.ny*left))
   for(let i=pts.length-1;i>=0;i--){const p=pts[i];c.lineTo(p.x+p.nx*right,p.y+p.ny*right)}
   c.closePath();c.fill()
  }
 }
 c.restore()
}

export function khiWeather(c,v,w,time,x,z,h,scale,alpha){
 if(v.reduce||scale<.06)return
 const k=w.weapon,pts=v.low?3:6,ux=w.ux,uz=w.uz
 for(let j=pts-1;j>=0;j--){
  const drift=(j+.36+.12*sin(time*3+j*1.7))/pts,p=khiSample(k,j%3,drift,time,scale),f=sin(18*j+2.7)
  const pt=v.project(x+ux*p.x-uz*p.z,z+uz*p.x+ux*p.z,h+p.y)
  if(pt[3]<.56||pt[2]<0||pt[2]>1550)continue
  const r=pt[2]*scale*(.14+.20*drift)*(k===0?.83:1)
  inkCloud(c,pt[0],pt[1],r*1.44,r*(.71+.14*f),.45*f+.22*sin(drift*8-time*2),alpha*(.60-.24*drift),k,k+j*3)
 }
}
