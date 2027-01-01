import * as T from './dist/replay-deps.mjs'
import {clothes,paths,frames as atlas,GLTFLoader,clone} from './dist/replay-deps.mjs'
import {applyCostumePalette,atlasDyes} from './dist/costume-palette.mjs'
import {tailor,clothMotion} from './dist/weight-shift.mjs'
import {outfit} from './dist/tsuba.mjs'
import {software} from './dist/skin-cpu.mjs'
import {effect,sr} from './foley.js'
import {katana} from './wardrobe.json'
const $=id=>document.getElementById(id), V=(...a)=>new T.Vector3(...a),clamp=x=>Math.min(1,Math.max(0,x))
const spans=[['Toàn trận',0,14],['Liên trảm',.48,2.47],['Đỡ ngang dọc',1.71,3.46],['Tì kiếm',3.38,5.21],['Hất kiếm',4.87,6.12],['Né sát lưỡi',6.01,7.37],['Xoay đá',7.71,9.67],['Tụ lực',9.45,11.76],['Lộn né',10.25,13.45]]
const hits=[[1,.82],[1.5,.92],[104/48,1.31],[3.01,1],[3.625,1.32],[4.3,.49],[5.32,1.47],[7.755,1.55],[9,1.56],[12.042,.81],[12.375,1.03],[12.875,1.58]]
let t=0,rate=1,play=true,close=true,sound=true,idx=0,wait=0,ctx,channel,buffer={},last=0,slow=matchMedia('(prefers-reduced-motion: reduce)').matches
const saveKey='nt.swords.02'
function preferences(){
 try{const x=JSON.parse(localStorage.getItem(saveKey));return x&&typeof x==='object'&&!Array.isArray(x)?x:{}}catch{return {}}
}
sound=preferences().audio!==false
const icon=d=>'<svg viewBox="0 0 24 24"><path d="'+d+'"/></svg>'
function flash(){
 $('play').innerHTML=icon(play?'M8 4V20M16 4V20':'M6 4L20 12L6 20Z')
 $('play').ariaLabel=play?'Tạm dừng':'Phát'
 $('sound').innerHTML=icon('M3 9H7L12 5V19L7 15H3Z '+(sound?'M16 8Q20 12 16 16M19 5Q25 12 19 19':'M16 9L22 15 M22 9L16 15'))
 $('sound').ariaPressed=sound
 $('speed').textContent=rate+'×'
 $('angle').classList.toggle('on',close)
 $('angle').ariaPressed=close
 Array.from($('select').children).forEach((e,i)=>{e.classList.toggle('on',idx===i);e.ariaPressed=idx===i})
}
const marks=['toan-tran','lien-tram','do-kiem','ti-kiem','hat-kiem','ne-sat-luoi','xoay-da','tu-luc','lon-ne']
function cue(i){
 idx=i;t=spans[i][1];wait=0;play=true;flash()
 if(location.hash!=='#'+marks[i])history.replaceState(null,'','#'+marks[i])
 $('select').children[i]?.scrollIntoView({block:'nearest',inline:'center'})
}
for(let [i,[n]] of spans.entries()){
 const e=document.createElement('button');e.textContent=n;e.onclick=()=>cue(i);$('select').append(e)
}
function route(){let i=marks.indexOf(location.hash.slice(1));if(i>=0)cue(i)}
route();window.addEventListener('hashchange',route)
function audio(){
 if(!window.AudioContext||(!sound&&!ctx))return
 if(!ctx){try{ctx=new AudioContext();channel=ctx.createGain();channel.connect(ctx.destination)}catch{ctx=null;return}}
 if(ctx.state==='suspended')ctx.resume()
 channel.gain.value=sound?.65:0
}
window.addEventListener('pointerdown',audio)
function hitSound(i,p,air=false){
 if(!ctx||!sound)return
 let key=air?'air':i
 if(!buffer[key]){
 let data=effect('guard',p,i%4)
 if(air)for(let j=0;j<data.length;j++)data[j]*=clamp((.18-j/sr)*60)
 let b=buffer[key]=ctx.createBuffer(1,data.length,sr);b.copyToChannel(data,0)
 }
 const src=ctx.createBufferSource();src.buffer=buffer[key];src.playbackRate.value=air?.48:Math.max(.62,rate)
 src.connect(channel);src.start(0,air?0:.168)
}
$('sound').onclick=()=>{
 sound=!sound
 try{localStorage.setItem(saveKey,JSON.stringify({...preferences(),audio:sound}))}catch{}
 audio();flash()
}
function syncAudio(){
 sound=preferences().audio!==false
 if(channel)channel.gain.value=sound?.65:0
 flash()
}
window.addEventListener('pageshow',syncAudio)
window.addEventListener('storage',e=>{if(e.key===saveKey||e.key===null)syncAudio()})
$('play').onclick=$('stage').onclick=()=>{play=!play;flash()}
$('speed').onclick=()=>{rate=rate===1?.5:rate===.5?.25:1;flash()}
$('angle').onclick=()=>{close=!close;flash()}
$('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.().catch(()=>{})
if(!document.fullscreenEnabled)$('full').style.display='none'
function seek(value){
 t=Math.min(14,Math.max(0,value))
 if(idx&&(t<spans[idx][1]||t>=spans[idx][2])){idx=0;history.replaceState(null,'','#toan-tran')}
 wait=0;play=false;flash()
}
$('time').oninput=e=>seek(e.target.value/1000)
window.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.altKey||e.metaKey)return
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
  e.preventDefault();seek(t+(e.key==='ArrowLeft'?-1:1)/48);return
 }
 if(e.code==='Space'){e.preventDefault();if(!e.repeat){audio();$('play').click()}}
 if(!e.repeat&&/^[0-8]$/.test(e.key))cue(+e.key)
})
flash()
const scene=new T.Scene(),cam=new T.PerspectiveCamera(27,1,.05,36),teams=[],names=['Vermilion','Jade']
const saved=preferences(),first=Number.isInteger(saved.skin)&&clothes[saved.skin]?saved.skin:0
const arm=Number.isInteger(saved.equipped)&&katana[saved.equipped]&&saved.count?.[saved.equipped]>0?saved.equipped:0
const arms=[arm,arm===6?7:6],people=[]
const mats=new Map(),tone=[first,first===4?5:4],buttons=[$('red'),$('blue')]
function colorize(i,a){
 tone[i]=a
 if(people[i])applyCostumePalette(people[i],a)
 const [name]=clothes[a],[col,belt]=atlasDyes(a),e=buttons[i]
 e.textContent=name;e.style.setProperty('--ink',col);e.style.setProperty('--sash',belt)
 for(const [m,side] of mats)if(side===i){
 if(m.userData.dye)m.userData.dye.set(m.name==='Obi'?belt:col).multiplyScalar(({Greaves:.25,Tabi:.14,Kote:.31,Sode:.71,Hakama:.59,Obi:1.03,Cowl:.81}[m.name]||1.14)*(a===0?1.55:1))
 if(m.name==='sash'||m.name==='sash_dark')m.color.set(belt).multiplyScalar(m.name==='sash'?.93:.54)
 }
}
for(let i=0;i<2;i++){
 colorize(i,tone[i]);buttons[i].onclick=()=>{let n=(tone[i]+1)%6;if(n===tone[1-i])n=(n+1)%6;colorize(i,n)}
}
function mesh(geo,mat){let o=new T.Mesh(geo,mat);scene.add(o);return o}
function shadow(w,d,dark){
 let m=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{density:{value:dark}},vertexShader:'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 u;uniform float density;void main(){gl_FragColor=vec4(.015,.043,.041,density*pow(max(0.,1.-dot(u,u)),2.5));}'})
 let o=mesh(new T.PlaneGeometry(w,d),m);o.rotation.x=-Math.PI/2;return o
}
const tint=arms.map(k=>katana[k].color)
function fighter(gl,i,cpu=false){
 let model=clone(gl.scene),map=new Map()
 people[i]=model;tailor(model);scene.add(model);model.rotation.y=Math.PI*i;model.position.z=i?1.02:-1.02
 model.traverse(o=>{
 if(!o.isMesh)return
 o.frustumCulled=false
 let m=o.material
 if(map.has(m)){o.material=map.get(m);return}
 let x=o.material=m.clone();map.set(m,x);mats.set(x,i)
 if(x.map)x.map.anisotropy=4
 if(['Kosode','Cowl','Sode','Greaves','Hakama','Tabi','Kote','Obi'].includes(x.name)){
 x.userData.dye=new T.Color()
 x.onBeforeCompile=s=>{
  s.uniforms.dye={value:x.userData.dye}
  s.fragmentShader='uniform vec3 dye;\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
  float v=dot(diffuseColor.rgb,vec3(.32,.52,.16));
  float k=clamp((sqrt(v)-.042)*3.87,.062,1.4);
  diffuseColor.rgb=dye*k+vec3(.005,.004,.008)+diffuseColor.rgb*vec3(.125,.127,.19);`)
 }}
 if(['Inlay','Hamon','Yakiba','Tamahagane'].includes(x.name)){
 x.color.set(tint[i]).lerp(new T.Color('white'),.55)
 x.emissive.set(tint[i]).multiplyScalar(x.name==='Hamon'?.92:.26)
 }
 })
 colorize(i,tone[i])
 const wear=outfit(model),cloth=clothMotion(model),motion={state:'idle',step:0}
 let lastPose=-1
 let mixer=new T.AnimationMixer(model),action=mixer.clipAction(gl.animations[i]);action.setLoop(T.LoopOnce,1).play();action.paused=true;action.clampWhenFinished=true
 const dots=['mixamorigHips','mixamorigRightFoot','mixamorigLeftFoot'].map(n=>model.getObjectByName(n)),sh=cpu?[]:[shadow(1.5,2.57,.47),shadow(.52,.74,.88),shadow(.52,.74,.88)]
 const trail=cpu?null:ribbon(i)
 const pose=()=>{
  if(t===lastPose)return
  action.time=t;mixer.update(0)
  const next=hits.find(([at])=>at>=t-.15),start=(next?.[0]??-1)-.23
  motion.state=next&&t>=start?'cut':'idle'
  motion.t=t-start;motion.hit=.23;motion.duration=.38
  cloth(motion,t,Math.max(0,Math.min(.05,t-lastPose)));lastPose=t
  wear(arms[i]);model.updateMatrixWorld(true)
 }
 if(cpu){
  let raster,slot=-1
  const root=V()
  return (c,view)=>{
   pose()
   if(slot!==tone[i]){slot=tone[i];raster=software(model,slot)}
   dots[0].getWorldPosition(root)
   raster(c,view,{x:root.z,z:root.x},tint[i])
  }
 }
 return ()=>{pose()
 sh.forEach((o,k)=>{dots[k].getWorldPosition(o.position);if(k)o.material.uniforms.density.value=.89*clamp((.28-o.position.y)*5.7);else o.material.uniforms.density.value=.49*clamp(1.91-o.position.y);o.position.y=.001})
 trail()}
}
function sample(i,time){
 let path=paths[names[i]],u=clamp(time/14)*672,j=Math.min(671,Math.floor(u)),a=path[j],b=path[j+1],sg=i?-1:1
 const f=k=>a[k]+(b[k]-a[k])*(u-j),pt=k=>V(f(k)*sg,f(k+1),(f(k+2)-1.02)*sg)
 return [pt(1),pt(4)]
}
function at(time){
 if(time===9){const [l,h]=sample(1,9);return l.lerp(h,.355)}
 let [a,b]=sample(0,time),[c,d]=sample(1,time)
 let v=b.sub(a),w=d.sub(c),q=c.sub(a),r=(q.z*w.y-q.y*w.z)/(v.z*w.y-v.y*w.z)
 return a.addScaledVector(v,clamp(r||0))
}
function ribbon(i){
 const n=18,v=new Float32Array((n+1)*6),u=[],f=[],g=new T.BufferGeometry()
 for(let j=0;j<=n;j++){u.push(j/n,0,j/n,1);let k=j*2;if(j<n)f.push(k,k+1,k+2,k+1,k+2,k+3)}
 g.setIndex(f);g.setAttribute('position',new T.BufferAttribute(v,3));g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(u),2))
 let m=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{tint:{value:new T.Color(tint[i])},opacity:{value:1}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec2 u;uniform vec3 tint;uniform float opacity;void main(){float a=pow(1.-u.x,1.7)*smoothstep(.08,.94,u.y);float e=smoothstep(.8,.99,u.y);gl_FragColor=vec4(mix(tint,vec3(1.),.67*e),opacity*a*(.56+.43*e));\n#include <colorspace_fragment>\n}`})
 let o=mesh(g,m);o.frustumCulled=false
 return ()=>{let vel=sample(i,t)[1].distanceTo(sample(i,t-.04)[1])/.04
 o.visible=vel>2.1
 if(!o.visible)return
 m.uniforms.opacity.value=clamp((vel-2.1)/6)*.86
 for(let j=0;j<=n;j++){let [a,b]=sample(i,t-j*.093/n);a.toArray(v,j*6);b.toArray(v,j*6+3)}
 g.attributes.position.needsUpdate=true}
}
let renderer
const glow=new T.PointLight(0xffcb6a,0,2.6),flashes=[]
function sparks(){
 const shape=new T.OctahedronGeometry(1)
 const pal=[0xff9835,0xffedb8,0xffbd59,0xffffff].map(color=>new T.MeshBasicMaterial({color,transparent:true,depthWrite:false}))
 for(let i=0;i<61;i++)flashes.push(mesh(shape,pal[i%4]))
 scene.add(glow)
}
function flashAt(){
 let [time,p]=hits.filter(z=>z[0]<=t).at(-1)||[-2,0]
 let dt=t-time,bind=t>3.625&&t<5.32
 let pos=at(bind?t:time),f=clamp(1-dt/.345)
 glow.position.copy(pos);glow.position.x-=.094
 glow.intensity=4.7*p*Math.exp(-dt*35)+(bind?.27+.13*Math.sin(200*t):0)
 for(let [i,o]of flashes.entries()){
 let scrape=bind&&i<18
 let elapsed=scrape?(t+i*.10671)%.235:dt
 let k=scrape?.34:p,life=scrape?.235:.245+.02*(i%6)
 o.visible=elapsed<life
 if(!o.visible)continue
 let ang=i*2.4+time*4.77,r=(.26+(i%13)/14)*k
 let d=V(Math.sin(ang*7)*.53,Math.sin(ang)*.84+.17,Math.cos(ang)).normalize()
 let s=(1-Math.exp(-6.4*elapsed))*r*.83
 o.position.copy(pos).addScaledVector(d,s)
 o.position.y-=elapsed*elapsed*3.98
 o.quaternion.setFromUnitVectors(V(0,1,0),d)
 let w=(1-elapsed/life)
 o.scale.set(.004*w,.113*w*w*r*(.24+.76*clamp(elapsed*36)+.24*(i%6===0)),.004*w)
 if(i===60&&!scrape){o.scale.set(.012,.56,.012).multiplyScalar(Math.exp(-elapsed*35)*k);o.rotation.set(1.73,0,0)}
 }
 return slow?0:Math.exp(-dt*29)*p
}
function weather(){
 let gg=new T.BufferGeometry(),pos=new Float32Array(6*320)
 gg.setAttribute('position',new T.BufferAttribute(pos,3))
 let rain=new T.LineSegments(gg,new T.LineBasicMaterial({color:0xe6fffb,transparent:true,opacity:.24,depthWrite:false}));rain.frustumCulled=false;scene.add(rain)
 let mats=[0xcb5329,0x71672d,0xc89b49].map(color=>new T.MeshBasicMaterial({color,side:T.DoubleSide}))
 let blade=new T.OctahedronGeometry(1)
 const leaves=Array.from({length:24},(_,i)=>mesh(blade,mats[i%3]))
 return ()=>{
 for(let j=0;j<320;j++){
 let y=4.5*(1-(j*.618+t*(1+j%9/9))%1)-.45,z=(j*.279%1)*8-4+y*.13,x=j*.861%1*6-2
 pos.set([x,y,z,x,y-.13,z-.016],6*j)
 }
 gg.attributes.position.needsUpdate=true
 leaves.forEach((o,j)=>{
 const u=(j*.613+t/14)%1
 o.position.set(j*.613%1*5-1.7,3.5-3.74*u+.088*Math.cos(18*u+j),j*.278%1*7-3.1-1.46*u+.46*Math.cos(12*u+j))
 o.rotation.set(7*u+j,4*u+j,26*u+j);o.scale.set(.005,.058,.017).multiplyScalar(.49+j%6/9)
 })
 }
}
function fit(){
 let w=innerWidth,h=innerHeight
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.75,Math.sqrt(2350000/(w*h))))
 renderer.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()
}
let lens
function camera(impulse){
 const windowAt=(a,b,u,v)=>{let x=clamp((t-a)/(b-a))*clamp((v-t)/(v-u));return x*x*(3-2*x)}
 const lock=close?windowAt(3.24,3.97,5.31,5.96):0,evade=close?windowAt(6.09,6.53,6.81,7.32):0,attack=close?windowAt(.5,1,2.24,2.66):0
 let w=innerWidth/innerHeight,vertical=w<1
 let turn=close?windowAt(8.08,8.83,9.11,9.58):0,sky=windowAt(10.35,10.82,11.21,11.76),travel=windowAt(10.47,11.13,11.88,12.94)
 let face=close?windowAt(3.77,4.17,4.87,5.29):0
 let roof=close?windowAt(1.82,2.14,2.26,2.8)+windowAt(12.55,12.84,12.98,13.39):0
 let height=Math.max(3.06-.77*lock-.84*face-1.11*evade-.30*attack-.31*turn+.68*sky,(3.92-.99*lock-1.14*face-1.53*evade-.33*attack-.57*turn+.53*sky)/w)
 let target=V(0,(vertical?.81:.94)+.206*lock+.17*face+.25*evade+.09*turn+.22*sky,-.484*evade+.108*attack+.11*turn-.612*travel)
 let k=impulse*.026
 let a=close?-.085+.105*Math.sin(t*2*Math.PI/14)+lock*.3-evade*.13+turn*.32+roof*.54-.22*sky+.66*windowAt(9.45,10.06,10.48,10.96):0
 let d=height*2.082*(1-k)
 cam.position.set(-d*Math.cos(a),.26-.32*lock-.207*evade,d*Math.sin(a)).add(target)
 target.y+=k*Math.sin(t*173);target.z+=k*Math.cos(t*112)
 cam.lookAt(target)
 $('vista').style.transform='scale('+(1+.15*face+.15*lock+.23*evade+.044*attack+k)+')'
 return lens={height,target,impulse}
}
async function launch(){
 let flat,sprinkle
 if(!$('stage').getContext('webgl2',{antialias:true,alpha:true,powerPreference:'high-performance'})){
 let rig
 // Replay can use V37's baked Yến on modest devices. The live CPU rig
 // keeps the exact equipped steel and moving fabric on stronger machines.
 if((navigator.hardwareConcurrency??4)>=6&&(navigator.deviceMemory??4)>=4){
  try{rig=await new GLTFLoader().loadAsync('yen-v33.glb')}catch(err){console.warn('Yến',err)}
 }
 flat=await canvasStage(rig)
 }else{
 renderer=new T.WebGLRenderer({antialias:true,alpha:true,canvas:$('stage'),powerPreference:'high-performance'})
 fit();window.addEventListener('resize',fit)
 let gl=await new GLTFLoader().loadAsync('yen-v33.glb')
 scene.add(new T.HemisphereLight(0xfffbe8,0xb7ccd8,1.49))
 for(let [x,y,z,n,col] of [[-3,4,-3,1.83,0xfff6e4],[-2,1,4,1.52,0xf1faff],[2,3,0,3,0xfff4ca]]){
 let lamp=new T.DirectionalLight(col,n);lamp.position.set(x,y,z);scene.add(lamp)
 }
 teams.push(fighter(gl,0),fighter(gl,1));sparks();sprinkle=weather()
 }
 function draw(){
  if(flat)flat();else{
  teams.forEach(f=>f());sprinkle();camera(flashAt())
  renderer.render(scene,cam)}
  wind(!!flat)
  $('time').value=Math.round(t*1000);$('time').style.setProperty('--at',t*100/14+'%')
 }
 draw();$('wait').remove()
 let prev=''
 function tick(now){
 let dt=last?Math.min(.055,(now-last)*.001):0;last=now
 const loaded=!flat||flat.available(t)
 if(loaded&&play&&!document.hidden){
 let [,start,end]=spans[idx],vel=rate
 if(close&&rate===1&&!slow){
 if(t>6.497&&t<6.831)vel=.31
 else if(t>8.91&&t<9.155)vel=.45
 else if(t>10.84&&t<11.135)vel=.52
 else if(t>5.22&&t<5.58)vel=.66
 }
 let next=t+Math.max(0,dt-wait)*vel;wait=Math.max(0,wait-dt)
 let i=hits.findIndex(([at])=>at>t&&at<=next)
 if(i>=0){
 const [s,p]=hits[i];hitSound(i,p);wait=(p>=1.3?.062:p>.8?.032:.013)
 next=s
 }
 if(t<6.5&&next>=6.5)hitSound(0,1,true)
 if(t<8.71&&next>=8.71)hitSound(0,.78,true)
 if(t<9.74&&next>=9.74)airRush('coil')
 if(t<10.79&&next>=10.79)airRush('slash')
 if(t<11.38&&next>=11.38)airRush('land')
 if(t<9&&next===9)airRush('kick')
 if(next>=end){next=start;wait=0}
 t=next
 }
 const key=[t,close,innerWidth,innerHeight,...tone].join('/')
 if(key!==prev&&(!flat||flat.available(t))){draw();prev=key}
 requestAnimationFrame(tick)
 }
 requestAnimationFrame(tick)
}
Promise.resolve().then(launch).catch(e=>{console.error(e);$('wait').innerHTML='<button onclick="location.reload()">Tải lại giao đấu</button>'})
// A 24 fps orthographic bake from the paired rig for browsers without WebGL 2.

async function canvasStage(gl){
 const live=gl&&[fighter(gl,0,true),fighter(gl,1,true)]
 const canvas=$('stage'),cx=canvas.getContext('2d'),pages={},actors=[]
 const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16))
 for(let i=0;i<2;i++){
  let c=document.createElement('canvas');c.width=c.height=648
  actors.push({c,g:c.getContext('2d',{willReadFrequently:true})})
 }
 if(live)draw.available=()=>true
 else await loadSheets()
 async function loadSheets(){
 // A full decoded sequence can exceed 300 MiB. Keep the current pair
 // and the pair the viewer will visit next, including short looping clips.
 const cache=new Map()
 const pageAt=time=>Math.min(6,Math.floor(Math.round(time*24)/48))
 function request(n){
  if(cache.has(n))return cache.get(n)
  const key=i=>'y'+i+n,entry={loaded:false}
  cache.set(n,entry)
  entry.ready=Promise.all([0,1].map(async i=>{
   const image=new Image();image.src=key(i)+'.webp'
   await image.decode()
   return image
  })).then(pair=>{
   if(cache.get(n)!==entry)return
   pair.forEach((image,i)=>pages[key(i)]=image)
   entry.loaded=true
  }).catch(error=>{entry.error=error})
  return entry
 }
 function available(time){
  const n=pageAt(time),[,start,end]=spans[idx],next=n===pageAt(end-.00001)?pageAt(start):(n+1)%7
  for(const k of cache.keys())if(k!==n&&k!==next){
   cache.delete(k);delete pages['y0'+k];delete pages['y1'+k]
  }
  const entry=request(n)
  if(entry.error){
   play=false
   if(!$('wait')){
    const retry=document.createElement('button')
    retry.id='wait';retry.textContent='Tải lại giao đấu'
    retry.onclick=()=>location.reload();document.querySelector('main').append(retry)
   }
   return false
  }
  if(entry.loaded&&next!==n)request(next)
  return entry.loaded
 }
 // A user may scrub or select a different clip while the first pair decodes.
 while(!available(t)){
  const entry=request(pageAt(t));if(entry.error)throw entry.error
  await entry.ready
 }
 draw.available=available
 }
 function prepare(i,frame){
  let file='y'+i+Math.floor(frame/48),rec=atlas[file][frame%48],{g,c}=actors[i],key=frame+'/'+tone[i]
  if(actors[i].key===key)return rec
  const [x,y,w,h]=rec
  g.clearRect(0,0,648,648)
  g.drawImage(pages[file],x,y,w,h,0,0,w,h)
  let image=g.getImageData(0,0,w,h),p=image.data
  let [a,b]=atlasDyes(tone[i]).map(rgb)
  for(let j=0;j<p.length;j+=4){
    if(!p[j+3]||p[j])continue
    let fabric=!!p[j+1],col=fabric?a:b
    let v=(fabric?p[j+1]:p[j+2]),f=v/(fabric?144:231),s=Math.max(0,v-164)*.75
    p[j]=col[0]*f+s+4;p[j+1]=col[1]*f+s+5;p[j+2]=col[2]*f+s+10
  }
  g.putImageData(image,0,0);actors[i].key=key
  return rec
 }
 function draw(){
  let W=innerWidth,H=innerHeight,R=Math.min(devicePixelRatio,1.7)
  if(canvas.width!==Math.round(W*R)||canvas.height!==Math.round(H*R)){
   canvas.width=Math.round(W*R);canvas.height=Math.round(H*R)
  }
  let frame=Math.min(335,Math.round(t*24)),rec=actors.map((_,i)=>live?atlas['y'+i+Math.floor(frame/48)][frame%48]:prepare(i,frame))
  let [time,p]=hits.filter(a=>a[0]<=t).at(-1)||[-2,0],dt=t-time
  let kick=slow?0:p*Math.exp(-dt*29)
  let {height,target}=camera(kick)
  let scale=H/height*(1+kick*.021),base=W*.5-target.z*scale,ground=H*.5+target.y*scale
  cx.setTransform(R,0,0,R,0,0);cx.clearRect(0,0,W,H)
  cx.save();cx.translate(base,ground);cx.scale(scale,scale)
  function shadow2d(x,y,w,alpha){
    cx.save();cx.translate(x,y);cx.scale(w,w*.108)
    const g=cx.createRadialGradient(0,0,0,0,0,1)
    g.addColorStop(0,'rgba(3,18,21,'+alpha+')');g.addColorStop(1,'rgba(4,18,21,0)')
    cx.fillStyle=g;cx.fillRect(-1,-1,2,2);cx.restore()
  }
  for(let r of rec){
   shadow2d(r[14],.012,.97,.64*clamp(1.94-r[13]));for(let k of [6,9])shadow2d(r[k+2],-.05*r[k],.37,clamp((.26-r[k+1])*6))
  }
  for(let i=0;i<2;i++){
   let [x,y,w,h,u,v]=rec[i],ft=rec[i][15]
   if(live)ft=t
   let vel=sample(i,ft)[1].distanceTo(sample(i,ft-.05)[1])/.05
   cx.save()
   if(vel>2){
    for(let j=0;j<14;j++){
     let [a,b]=sample(i,ft-j*.007),[c,d]=sample(i,ft-j*.007-.007)
     cx.globalAlpha=(1-j/14)**1.5*clamp((vel-2)/8)*.6
     let g=cx.createLinearGradient(a.z,-a.y,b.z,-b.y)
     g.addColorStop(0,tint[i]+'00');g.addColorStop(.85,tint[i]);g.addColorStop(1,'#ffffff')
     cx.fillStyle=g;cx.beginPath();cx.moveTo(a.z,-a.y);cx.lineTo(b.z,-b.y);cx.lineTo(d.z,-d.y);cx.lineTo(c.z,-c.y);cx.fill()
     cx.strokeStyle=tint[i];cx.lineWidth=.007;cx.beginPath();cx.moveTo(b.z,-b.y);cx.lineTo(d.z,-d.y);cx.stroke()
    }
   }
   cx.restore()
   if(live){
    const project=(x,z,h,out=[])=>{out[0]=base+x*scale;out[1]=ground-h*scale;out[2]=scale;out[3]=7+z;return out}
    cx.save();cx.setTransform(R,0,0,R,0,0)
    live[i](cx,{project,w:W,h:H,low:W*H>1800000,replay:true})
    cx.restore()
   }else cx.drawImage(actors[i].c,0,0,w,h,u,-v,w/228,h/228)
  }
  let lock=t>3.625&&t<5.32
  if(dt<.31||lock){
   let pos=at(lock?(live?t:rec[0][15]):time)
   cx.save();cx.translate(pos.z,-pos.y);cx.globalCompositeOperation='lighter'
   let a=.77*Math.exp(-dt*31)*p+(lock?.19:0)
   let light=cx.createRadialGradient(0,0,0,0,0,.19)
   light.addColorStop(0,'#ffefab');light.addColorStop(1,'#ff660000')
   cx.globalAlpha=clamp(a);cx.fillStyle=light;cx.fillRect(-.2,-.2,.4,.4)
   for(let j=0;j<64;j++){
    const scrape=lock&&j<12,k=scrape?.34:p,z=scrape?(t+j*.107)%.24:dt,ang=j*2.4+time*4.77
    const r=(.27+j%13/15)*k*(1-Math.exp(-z*6.4))*.84
    const v=clamp(1-z/.26)
    if(!v)continue
    cx.save();cx.globalAlpha=v*.89;cx.translate(Math.cos(ang)*r,-(Math.sin(ang)*.82+.18)*r+z*z*3.96)
    cx.rotate(-ang);cx.scale((.27+.65*clamp(z*41)+.24*(j%7===0))*(.6+.47*(j%3)),.62);cx.fillStyle=j%3===1?'#ffa432':'#fff3ba'
    cx.beginPath();cx.moveTo(-.085*k*v*v,0);cx.lineTo(0,-.006);cx.lineTo(.079*k*v*v,0);cx.lineTo(0,.006);cx.fill();cx.restore()
   }
   cx.restore()
  }
  cx.restore()
  cx.lineWidth=.85;cx.strokeStyle='#e4ffff42';cx.beginPath()
  for(let j=0;j<240;j++){let y=H*(1-(j*.634+t*(.95+j%7/8))%1),x=(W*(j*.718%1)+y*.125)%W;cx.moveTo(x,y);cx.lineTo(x+4,y+29)}
  cx.stroke()
  for(let j=0;j<15;j++){let v=(j*.374+t/14)%1;cx.save();cx.translate(W*(j*.414%1)+35*Math.cos(v*13+j)-60*v,H*v);cx.rotate(v*17+j);cx.fillStyle=j%2?'#9d3c1dea':'#73752bc7';cx.beginPath();cx.ellipse(0,0,11,2.4,0,0,7);cx.fill();cx.restore()}
 }
 return draw
}

function airRush(type){
 if(!sound||!ctx)return
 const count=Math.round(sr*(type==='coil'?1.14:.78))
 let buf=ctx.createBuffer(1,count,sr),samples=buf.getChannelData(0),w=0,h=0,l=0
 for(let i=0;i<count;i++){
  let u=i/count,n=Math.random()*2-1
  w+=.045*(n-w);h+=.28*(n-h);l+=.009*(w-l)
  let sec=i/sr
  if(type==='coil')samples[i]=((w-l)*2.7+h*.14)*u**1.56*clamp((1-u)*12)
  else if(type==='slash'){
   const env=Math.exp(-((sec-.14)**2)/.011)
   samples[i]=(3*(w-l)+.42*h)*env+.61*Math.sin(360*sec+5*(1-Math.exp(-22*sec)))*env
  }else samples[i]=Math.exp(-sec*(type==='kick'?21:14))*(.7*Math.sin(sec*310+10*(1-Math.exp(-30*sec)))+3*w+.13*h)
 }
 let src=ctx.createBufferSource();src.buffer=buf;src.playbackRate.value=rate;src.connect(channel);src.start()
}
function wind(flat){
 const c=$('wind'),g=c.getContext('2d'),W=innerWidth,H=innerHeight,D=Math.min(1.6,devicePixelRatio)
 if(c.width!==Math.round(W*D)||c.height!==Math.round(H*D)){c.width=Math.round(W*D);c.height=Math.round(H*D)}
 g.setTransform(D,0,0,D,0,0);g.clearRect(0,0,W,H)
 if(t<8.25||t>11.87)return
 let {height,target,impulse}=lens
 const scale=H/height*(1+impulse*.021)
 function screen(a){
  if(flat)return [W/2+(a.z-target.z)*scale,H/2+(target.y-a.y)*scale]
  let v=a.clone().project(cam);return [(1+v.x)*W/2,(1-v.y)*H/2]
 }
 function stroke(points,color,width,alpha,blur=0){
  g.save();g.lineJoin='round';g.lineCap='round';g.lineWidth=Math.max(.6,scale*width);g.strokeStyle=color;g.globalAlpha=clamp(alpha)
  if(blur){g.shadowColor=color;g.shadowBlur=blur}
  g.beginPath();for(let pt of points)g.lineTo(...pt);g.stroke();g.restore()
 }
 const tau=Math.PI*2
 const pulse=(start,rise,a,b)=>clamp((t-start)/rise)*clamp((b-t)/(b-a))
 const charge=pulse(9.71,.79,10.73,10.98)
 if(charge>0){
  const [a,b]=sample(1,t),q=a.clone().lerp(b,.46)
  let [x,y]=screen(q)
  let halo=g.createRadialGradient(x,y,.025*scale,x,y,1.91*scale)
  halo.addColorStop(0,'rgba(87,243,252,'+.21*charge+')');halo.addColorStop(.31,'rgba(0,43,52,0)');halo.addColorStop(1,'rgba(0,19,34,'+.32*charge+')')
  g.fillStyle=halo;g.fillRect(0,0,W,H)
  g.globalCompositeOperation='lighter'
  stroke([screen(a),screen(b)],'#27cfff',.031,charge*.46,19)
  stroke([screen(a),screen(b)],'#cffaff',.007,charge*.72,7)
  for(let i=0;i<47;i++){
   let u=(i*.618+(t-9.7)*1.45)%1,phi=i*7+t*3
   let path=[]
   for(let j=0;j<6;j++){
    let r=(1-u+j*.018)**2*(.59+i%8*.06),f=phi+r*1.084
    path.push([x+Math.cos(f)*r*scale,y+Math.sin(f)*r*scale*.714])
   }
   stroke(path,i%3?'#94d2f5':'#fff7cf',.004,charge*Math.sin(u*Math.PI)*.91)
  }
  for(let i=0;i<4;i++){
   let trail=[]
   for(let j=0;j<=42;j++){
    const phi=i*1.52+t*12+j*.083,r=.115+.045*i+j*.0049
    let p=q.clone().add(V(.62*r*Math.sin(phi),r*.46*Math.sin(phi*1.1),r*Math.cos(phi)))
    trail.push(screen(p))
   }
   stroke(trail,'#45cffa',.0034,charge*.64,8)
  }
 }
 g.globalCompositeOperation='lighter'
 const release=pulse(10.73,.225,11.027,11.42)
 if(release){
  const tip=sample(1,Math.min(10.995,t))[1]
  for(let j=0;j<13;j++){
    let pts=[]
    for(let k=0;k<46;k++){
     let u=k/45,z=tip.z+(1-u)*(1.47+.69*Math.sin(j*1.73))-Math.max(0,t-10.978)*(2.7+j*.077)
     let y=.725+.14*(1-u)**2+.069*Math.sin(j*.75+u*2.7)*(.23+(1-u)*.95)+j*.004
     pts.push(screen(V(-.23,y,z)))
    }
    for(let i=0;i<9;i++){
     const k=(i+.5)/9,weight=Math.sin(k*Math.PI)**.7
     stroke(pts.slice(i*5,i*5+6),j===0?'#acfbff':j%3?'#31b9f3':'#e3ffe9',weight*(j===0?.023:.002+j%3*.002),release*weight*(j===0?.86:.43),j===0?16:1)
    }
  }
 }
 for(let [start,z,w]of [[8.595,-.64,.7],[10.611,-.99,.72],[11.379,-1.68,1.25]]){
  let u=(t-start)/.436
  if(u<0||u>1)continue
  for(let j=0;j<21;j++){
   let path=[]
   for(let k=0;k<7;k++){
    const v=clamp(u-.006*k)
    path.push(screen(V(-.16,.014+(j%5)*.004+v*(1-v)*.47*(j%7)/7,z+(j%2?-1:1)*(.04+Math.sqrt(v)*(.22+j%9*.12)*w))))
   }
   stroke(path,'#caf4e6',.004+j%4*.0028,(1-u)**2*.86)
  }
 }
 g.globalCompositeOperation='source-over'
}
