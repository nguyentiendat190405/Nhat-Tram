import * as T from 'three'
import {printURL,displayURL,backcloth} from './dist/arena-art.mjs'
import {Reflector} from 'three/examples/jsm/objects/Reflector.js'
const {PI,sin,cos}=Math, tau=PI*2,V=(x,y,z)=>new T.Vector3(x,y,z)
function canvas(size,draw){
 const c=document.createElement('canvas');c.width=c.height=size
 draw(c.getContext('2d'),size)
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4
 return t
}
export function inlay(id,rng){
 return canvas(2048,(g,N)=>{
 const pat=[['#211f32','#574437','#ffce79'],['#442117','#a86439','#ffd381'],['#305665','#64acb8','#ecfbfb'],['#211729','#523b45','#ff9751'],['#2b1822','#844838','#f9bb86']][id]
 const water=id===2,stone=id===3
 g.fillStyle=pat[0];g.fillRect(0,0,N,N)
 if(!water){
  const H=stone?128:id===1?48:32,W=stone?190:370
  for(let y=0;y<N;y+=H)for(let x=-rng()*W;x<N;x+=W){
   const gr=g.createLinearGradient(x,y,x,y+H)
   gr.addColorStop(0,pat[0]);gr.addColorStop(.18,pat[1]);gr.addColorStop(.98,pat[1]);gr.addColorStop(1,pat[0])
   g.fillStyle=gr;g.globalAlpha=.29+.48*rng();g.fillRect(x+1,y+1,W-2,H-1)
   g.globalAlpha=.21;g.fillStyle=pat[2];g.fillRect(x+2,y+1,W-3,1)
   for(let j=0;j<65;j++){
    g.globalAlpha=.13*rng();g.fillStyle=rng()<.42?'#ffd5af':'#10080c'
    g.fillRect(x+rng()*(W-99),y+rng()*H,stone?rng()*6:99*rng(),.6+rng())
   }
  }
 }else{
  const a=g.createRadialGradient(1024,1024,20,1024,1024,1300);a.addColorStop(0,pat[1]);a.addColorStop(1,pat[0]);g.fillStyle=a;g.fillRect(0,0,N,N)
 }
 g.translate(1024,1024)
 function circle(radius,lw,alpha,c=pat[2]){
  g.globalAlpha=alpha;g.strokeStyle=c;g.lineWidth=lw;g.beginPath();g.arc(0,0,radius,0,tau);g.stroke()
 }
 for(const radius of [248,820]){
  circle(radius,24,.58,pat[0]);circle(radius-11,2,.88);circle(radius+11,2,.88);circle(radius-19,1,.7)
  for(let j=0;j<96;j++){
   g.rotate(tau/96);g.fillStyle=pat[2];g.globalAlpha=.42
   g.fillRect(-1,radius-6,2,12)
   if(j%4===0){g.save();g.translate(0,radius);g.rotate(PI/4);g.fillRect(-6,-6,12,12);g.restore()}
  }
 }
 g.save();g.scale(.83,.83)
 circle(205,7,.64);circle(222,2,.6)
 for(let k=0;k<5;k++){
  g.rotate(tau/5);g.fillStyle=pat[2];g.globalAlpha=.62
  g.beginPath();g.moveTo(0,18);g.bezierCurveTo(-90,66,-102,160,-25,184);g.lineTo(0,154);g.lineTo(25,184);g.bezierCurveTo(102,160,90,66,0,18);g.fill()
  g.globalAlpha=.66;g.fillStyle=pat[0];g.beginPath();g.ellipse(0,72,6,48,0,0,tau);g.fill()
 }
 g.restore()
 for(let i=0;i<2400;i++){
  const a=tau*rng(),l=rng()**.34*1030,x=l*sin(a),y=l*cos(a)
  g.globalAlpha=.28+rng()*.6;g.fillStyle=id===0?'#cc9743':id===2||id===4?(rng()<.42?'#f290b9':'#ffdddd'):(rng()<.6?'#d13f13':'#ffad32')
  g.beginPath();g.ellipse(x,y,1+2*rng(),.7+1.2*rng(),a,0,tau);g.fill()
 }
 })
}
function lakeFloor(scene,id,radius,rng,reflectionPlate){
 const water=id===2,wet=water||id===3
 const shader=Reflector.ReflectorShader
 const mat={...shader,vertexShader:'varying vec2 st;\n'+shader.vertexShader.replace('vUv =','st=uv;vUv ='),
 fragmentShader:`uniform sampler2D boards;uniform float age,amount; varying vec2 st;
 float grit(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float noise(vec2 p){vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);return mix(mix(grit(i),grit(i+vec2(1,0)),u.x),mix(grit(i+vec2(0,1)),grit(i+1.),u.x),u.y);}`+shader.fragmentShader.replace(/vec4 base =[^;]+;\s*gl_FragColor =[^;]+;/,`
 vec3 wood=texture2D(boards,st).rgb;
 float r=length(st-.5);
 float n=noise(st*vec2(180.,590.)+age*.74)*.68+noise(st*vec2(69.,202.)-age*.33)*.32;
 vec2 off=(vec2(n,noise(st*vec2(98.,780.)+age*.7))-.5)*${water?'.042':wet?'.019':'.004'};
 vec2 proj=vUv.xy/vUv.w+off;
 vec3 reflection=texture2D(tDiffuse,proj).rgb;
 float amountF=amount*(1.-smoothstep(.485,.51,r)*.58);
 vec3 col=wood*(.85+n*.32)+min(vec3(1.35),reflection)*amountF;
 col+=vec3(.97,.61,.29)*.55*(1.-smoothstep(.0,.0016,abs(r-.4)));
 gl_FragColor=vec4(col,1.);
 `)}
 const size=wet?512:320,extent=radius*2.5
 const mirror=new Reflector(new T.PlaneGeometry(extent,extent),{shader:mat,textureWidth:size,textureHeight:size*.625,multisample:0,clipBias:.002})
 mirror.rotation.x=-PI/2
 const u=mirror.material.uniforms;u.boards={value:inlay(id,rng)};u.age={value:0};u.amount={value:[.14,.12,.54,.35,.18][id]}
 scene.add(mirror)
 const update=mirror.onBeforeRender
 let skip=false,i=0
 mirror.onBeforeRender=function(...args){
  if(skip&&i++%3!==0)return
  // The viewer sees the native CSS plate; only the mirrored camera needs
  // that same print in its offscreen scene, never in the main color pass.
  const previous=scene.background
  if(reflectionPlate)scene.background=reflectionPlate
  try{update.apply(this,args)}finally{scene.background=previous}
 }
 return (t,low)=>{u.age.value=water?t:0;skip=low}
}
export async function createField(scene,id,radius,nativePlate=false){
 let seed=id*347+79001
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const dojo=id===0,fall=id===1,water=id===2,bell=id===3,spring=water||id===4
 const phase=[2,1,0,2,1][id],R=radius+5.8
 const loader=new T.TextureLoader()
 const [print,tree]=await Promise.all([loader.loadAsync(displayURL(id)).catch(()=>loader.loadAsync(printURL(id))),loader.loadAsync('grove-'+[2,1,0,1,3][id]+'.webp')])
 print.colorSpace=tree.colorSpace=T.SRGBColorSpace
 // Source art is a distant scenic plate, not a texture stretched around a
 // cylinder. Only the selected arena is fetched. Foreground geometry stays 3D.
 scene.background=nativePlate?null:print
 const sight=new T.Vector3()
 scene.fog=new T.FogExp2([0xafcbdf,0xe69472,0x826280][phase],water?.011:.014)
 const floor=lakeFloor(scene,id,radius,rand,nativePlate?print:null)
 const bins=new Map(),cube=new T.BoxGeometry(),pole=new T.CylinderGeometry(1,1,1,12),ball=new T.SphereGeometry(1,10,7),rock=new T.DodecahedronGeometry(1),cone=new T.CylinderGeometry(.13,1,1,4)
 const mat=new T.MeshStandardMaterial({roughness:.79}),lit=new T.MeshBasicMaterial({fog:false})
 let root=new T.Matrix4()
 function frame(x,z,a=0,y=0){root.makeRotationY(a);root.setPosition(x,y,z)}
 function radial(a,r=R,y=0){frame(r*sin(a),r*cos(a),a,y)}
 const dummy=new T.Object3D()
 function put(geom,x,y,z,w,h,d,col,rx=0,ry=0,rz=0,shine=false){
  const key=geom.id+':'+shine
  if(!bins.has(key))bins.set(key,{geom,shine,parts:[]})
  dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(rx,ry,rz);dummy.updateMatrix()
  bins.get(key).parts.push([dummy.matrix.clone().premultiply(root),new T.Color(col)])
 }
 const box=(...a)=>put(cube,...a),cyl=(x,y,z,r,h,c)=>put(pole,x,y,z,r,h,r,c)
 const rail=water?0xaf3218:dojo?0x321a22:0x841e16,gold=0xc58b43,dark=0x2d1b21,top=0x202231,stone=0x706877
 const lightMap=canvas(64,(g,n)=>{let a=g.createRadialGradient(32,32,0,32,32,32);a.addColorStop(0,'#fffbd6');a.addColorStop(.18,'#ffad5b9c');a.addColorStop(.54,'#ff693433');a.addColorStop(1,'#ff641000');g.fillStyle=a;g.fillRect(0,0,n,n)})
 const warm=new T.SpriteMaterial({map:lightMap,transparent:true,blending:T.AdditiveBlending,depthWrite:false})
 function lantern(x,y,z,s=1){
  put(ball,x,y,z,.32*s,.48*s,.32*s,0xffb04b,0,0,0,true)
  for(const d of [-1,1])cyl(x,y+d*.45*s,z,.2*s,.115*s,dark)
  for(let j=-2;j<=2;j++)cyl(x,y+j*.136*s,z,(.321-.013*j*j)*s,.012*s,0x962918)
  cyl(x,y-.69*s,z,.035*s,.4*s,0xc42d19)
  const glow=new T.Sprite(warm);glow.position.copy(V(x,y,z).applyMatrix4(root));glow.scale.setScalar(2.23*s);scene.add(glow)
 }
 function post(x,z,h){
  cyl(x,h/2,z,.34,h,rail)
  for(const y of [.32,.62,h-.25,h-.75])cyl(x,y,z,.372,.068,gold)
  cyl(x,.16,z,.51,.32,stone);cyl(x,h-.46,z,.37,.25,dark)
  box(x,h,z,1.5,.3,1.12,dark)
 }
 function roof(width,h,d=1){
  for(let i=0;i<8;i++){
   const y=h+1.6*(1-i/8)**2
   box(0,y,0,width*(.8+i*.031),.31,d*(.95+.53*i),i===7?dark:top)
   if(i===7)box(0,y-.16,0,width*1.014,.055,d*4.68,gold)
  }
  box(0,h+1.92,0,width*.86,.18,.3,top)
  for(const sign of [-1,1]){
   box(sign*width*.5,h+.19,0,1.45,.2,d*4.85,top,0,0,sign*.3)
   put(ball,sign*width*.43,h+2.05,0,.15,.27,.15,gold)
  }
 }
 function shrine(x,z,y,tiers,s){
  frame(x,z,Math.atan2(x,z),y)
  for(let i=0;i<tiers;i++){
   const w=s*(1-.095*i),h=3.4*i
   box(0,h+1.49,0,w,.15+3,w,dark)
   for(let j=0;j<4;j++){
    const tmp=root.clone();root.multiply(new T.Matrix4().makeRotationY(j*PI*.5))
    box(0,h+1.6,-w/2,w*.87,1.7,.09,0xcd6935)
    for(let k=-6;k<=6;k++)box(k*w/14,h+1.6,-w/2-.07,.09,1.9,.11,dark)
    for(let k=0;k<4;k++)box(0,h+.87+k*.5,-w/2-.1,w,.066,.12,dark)
    for(let k of [-1,1])cyl(k*w*.5,h+1.5,-w/2,.22,3.2,rail)
    root.copy(tmp)
   }
   roof(w+2.9,h+3,(w+2.9)/4.75)
  }
  cyl(0,tiers*3.4+2.3,0,.09,4.6,gold)
  for(let j=0;j<7;j++)cyl(0,tiers*3.4+1.5+j*.35,0,.54-j*.055,.1,top)
 }
 function torii(a,r,s=1,withBell=false){
  radial(a,r)
  for(const sign of [-1,1]){
   post(sign*4*s,0,8*s)
   box(sign*6*s,8.86*s,0,2.5*s,.46*s,1.24,top,0,0,sign*.18)
   lantern(sign*4.9*s,5.6*s,0,1.3*s)
  }
  box(0,6.59*s,0,11.7*s,.4*s,.55,rail)
  box(0,8.22*s,0,13.2*s,.59*s,.91,rail)
  box(0,8.65*s,0,12*s,.45*s,1.18,top)
  box(0,7.38*s,0,1.5*s,1.82*s,.81,gold)
  box(0,7.38*s,-.46,1.35*s,1.64*s,.1,dark)
  put(ball,0,7.38*s,-.56,.4,.4,.04,gold)
  for(let j=-15;j<=15;j++) {
   const f=j/15
   box(f*4*s,(5.61+f*f*.68)*s,0,.31*s,.08,.08,gold,0,0,f*.31)
   if(Math.abs(j)%4===2)box(f*4*s,(5.35+f*f*.68)*s,0,.19,.54,.045,0xf8eed5,0,0,.21)
  }
  if(withBell){
   cyl(0,5.95,0,.095,2.2,gold)
   put(ball,0,5.1,0,1.03,.82,1.03,0x69533b)
   cyl(0,4.43,0,1.04,1.45,0x68513d)
   for(const y of [3.32,3.5,3.62,4.1,4.2,4.9,5.1])cyl(0,y,0,y<3.6?1.31:1.11,.125,gold)
   cyl(0,2.82,0,.052,1.05,0xe8a057);put(ball,0,2.36,0,.15,.27,.15,rail)
  }
 }
 // Open space between the playable rim and the first tall obstacle also fits the chase camera.
 const skirt=new T.Mesh(new T.CircleGeometry(150,96),new T.MeshBasicMaterial({color:water?0x73a4bb:bell?0x382233:0x53362a}))
 skirt.rotation.x=-PI/2;skirt.position.y=-.08;scene.add(skirt)
 const treeGeo=new T.PlaneGeometry(1,1),canopy=new T.MeshBasicMaterial({map:tree,alphaTest:.39,side:T.DoubleSide,color:bell?0xd294c2:0xffffff})
 function grove(a,r,w,h=w,bottom=-.43){
  const m=new T.Mesh(treeGeo,canopy);m.rotation.y=a+PI;m.position.set(sin(a)*r,h*.5+bottom,cos(a)*r)
  m.scale.set(w*(rand()<.5?-1:1),h,1);scene.add(m)
 }
 for(let j=0;j<29;j++){
  const a=(j+.5)*tau/29
  if(cos(a)>.88||j%6===0)continue
  const r=R+10+rand()*16,h=6+rand()*12
  grove(a,r,h*1.2,h,-2.2)
 }
 
 if(!water){
  const count=64,L=2*(radius+3.55)*Math.tan(PI/count)
  for(let j=0;j<count;j++){
   radial(tau*j/count,radius+3.55)
   box(0,.14,0,.37,.28,.37,stone);box(0,.66,0,.215,1.13,.22,rail)
   box(0,1.24,0,.295,.13,.295,dark);cyl(0,1.39,0,.093,.16,gold)
   root.multiply(new T.Matrix4().makeRotationY(PI/count))
   for(const y of [.31,.55,1.04])box(L/2,y,0,L,.108,.16,rail)
   box(L/2,1.12,0,L,.036,.19,gold)
   if(j%4===2)lantern(0,1.85,0,.83)
  }
 }
 if(dojo||fall||id===4){
  const N=16,W=2*R*Math.tan(PI/N)
  for(let i=0;i<N;i++){
   const a=tau*i/N
   if(!dojo&&(fall?i%4===0||i%4===1:i%4!==2))continue
   radial(a)
   post(-W/2,0,6.43);post(W/2,0,6.43)
   box(0,6.28,0,W+.28,.64,.75,dark)
   for(const y of [5.95,6.47])box(0,y,-.39,W,.055,.1,gold)
   roof(W+.6,6.61,1)
   for(let k=-4;k<=4;k++)box(k*W/9,6.28,-.96,.21,.34,1.64,rail)
   for(const side of [-1,1])lantern(side*(W*.5-1),5,-.55,1.32)
   if((dojo&&i%4!==2)||fall){
    box(0,2.88,.54,W,5.8,.32,dark)
    box(0,3,.28,W-.82,4.72,.12,dojo?0x393557:0xf59a52)
    for(let k=-9;k<=9;k++)box(k*(W-.8)/18,3,.17,.067,4.78,.085,dark)
    for(let k=0;k<=9;k++)box(0,.65+k*.52,.15,W-.74,.071,.086,dark)
    for(let k of [-1,1])box(k*W*.28,3,.02,.12,5,.11,rail)
    if(dojo&&i%4===0){
     box(0,3,-.12,4.9,5.73,.23,0x24203e)
     box(0,3,-.27,4.75,5.6,.08,gold);box(0,3,-.34,4.64,5.45,.1,0x282749)
     put(pole,0,3,-.43,1.5,.08,1.5,gold,PI/2)
     put(pole,0,3,-.49,1.42,.08,1.42,0x26233b,PI/2)
     for(let l=0;l<5;l++)put(ball,.72*sin(l*tau/5),3+.72*cos(l*tau/5),-.54,.4,.54,.09,gold,0,0,-l*tau/5)
    }
   }
  }
 }
 if(bell||water){
  torii(0,R,1,bell)
  torii(PI,R+1,.86);torii(PI*.5,R+5,.78)
  for(let i=0;i<60;i++){
   const a=(i+.125)*tau/60
   if(Math.abs(sin(a))<.22)continue
   radial(a,radius+3+rand()*5)
   put(rock,0,-.44,0,1+rand()*2,1.1+rand()*1.31,1+rand()*1.4,rand()>.45?stone:0x453e4b,rand(),rand())
   if(i%6===0){
    for(const [h,w,k] of [[.3,1.13,.51],[.92,.46,1.1],[1.51,1.1,.18],[1.93,.72,.8],[2.37,1.4,.15]])box(0,h,-1,w,k,w,h===1.93?0xffb75d:stone)
    put(cone,0,2.74,-1,.94,.66,.94,stone,0,PI/4);cyl(0,3.14,-1,.13,.28,stone)
   }
  }
 }
 if(!dojo){
  const w=bell?21:water?17:15
  grove(-.45,R+.6,w,w*1.04);grove(.57,R+2,w*1.12,w*.87)
  for(let i=0;i<8;i++){const a=.95+i*.61;grove(a,R+rand()*6,9+rand()*8,10+rand()*4)}
 }
 shrine(-23,34,-2,water?3:5,7)
 shrine(23,-27,-2,3,8)
 if(id===4)shrine(5,41,-3,5,8.3)
 for(const {geom,shine,parts} of bins.values()){
  const m=new T.InstancedMesh(geom,shine?lit:mat,parts.length)
  parts.forEach(([matrix,c],j)=>{m.setMatrixAt(j,matrix);m.setColorAt(j,c)})
  scene.add(m)
 }
 const shadow=canvas(96,(g,n)=>{const a=g.createRadialGradient(48,48,1,48,48,48);a.addColorStop(0,'#120a18d5');a.addColorStop(.46,'#0e071699');a.addColorStop(1,'#13081300');g.fillStyle=a;g.fillRect(0,0,n,n)})
 const blobs=Array.from({length:2},()=>{
  const m=new T.Mesh(treeGeo,new T.MeshBasicMaterial({map:shadow,transparent:true,depthWrite:false}))
  m.rotation.x=-PI/2;m.scale.set(1.35,1.13,1);scene.add(m);return m
 })
 return function update(match,t,cam,low,reduced){
  floor(t,low)
  cam.getWorldDirection(sight)
  const uv=backcloth(id,cam.aspect,cam.fov,Math.asin(-sight.y),Math.atan2(sight.x,sight.z))
  print.repeat.set(uv.width,uv.height);print.offset.set(uv.left,1-uv.top-uv.height)
  match.pair.forEach((p,i)=>blobs[i].position.set(p.z,.017,p.x))
 }
}
