import {polish} from "./lumina.js";
import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
const stands=["dai6.glb","dai7.glb"],sheets=["spin6.webp","spin7.webp"];
export const posters=["dai6.webp","dai7.webp"];
export function mountStand(panel,index){
 const area=panel.querySelector(".turnArea"),canvas=area.querySelector("canvas"),toggle=panel.querySelector(".turnToggle"),reset=panel.querySelector(".turnReset");
 const id=index-6,still=matchMedia("(prefers-reduced-motion: reduce)").matches;
 let angle=-.19,auto=!still,t0=performance.now(),frame,drag=null,scene,camera,renderer,model,env,closed=false,paint=()=>{},prev=-99;
 const shine=id?polish(area):null;let lastShine=-100,modeDraw=false;
 function mode(on){
   auto=on;toggle.textContent=on?"Dừng xoay":"Tự xoay";toggle.setAttribute("aria-pressed",String(on))
 }
 mode(auto);
 toggle.onclick=()=>mode(!auto);
 reset.onclick=()=>{angle=0;mode(false)};
 function arrows(e){
   if(!["ArrowLeft","ArrowRight"].includes(e.key))return;
   e.preventDefault();mode(false);angle+=(e.key==="ArrowRight"?1:-1)*Math.PI/24
 }
 document.addEventListener("keydown",arrows);
 area.onpointerdown=e=>{
   if(drag||e.button!==0)return;
   drag={start:angle,x:e.clientX,id:e.pointerId};area.setPointerCapture(e.pointerId);mode(false)
 };
 area.onpointermove=e=>{
   if(drag?.id!==e.pointerId)return;
   angle=drag.start+Math.PI*2*(e.clientX-drag.x)/Math.max(280,area.clientWidth*.91)
 };
 area.onlostpointercapture=()=>{drag=null};
 function tick(t){
  if(closed)return;
  const dt=Math.min(55,t-t0);t0=t;
  if(auto&&!drag)angle+=dt*.00047;
  const moved=prev!==angle;
  if(moved){prev=angle;paint()}
  if(shine&&(moved||!modeDraw||(!still&&t-lastShine>=32))){
   const pos=area.classList.contains("sheetReady")?Math.round(angle*24/Math.PI)*Math.PI/24:area.classList.contains("live")?angle:0;
   shine(still?900:t,pos);lastShine=t;modeDraw=true
  }
  frame=requestAnimationFrame(tick)
 }
 function release(root){
  const materials=new Set();root?.traverse(o=>{if(o.isMesh){o.geometry.dispose();materials.add(o.material)}});
  for(const m of materials)m.dispose()
 }
 function cleanup(){
  release(model);model=null;env?.dispose();env=null;renderer?.dispose();renderer?.forceContextLoss();renderer=null
 }
 // Full rotation from the same model for devices without a WebGL 2 context.
 function fallback(){
  if(closed)return;
  const sheet=new Image();sheet.onload=()=>{
    if(closed)return;
    area.style.backgroundImage='url("'+sheets[id]+'")';area.classList.add("sheetReady");modeDraw=false;
    paint=()=>{let f=((Math.round(angle*24/Math.PI)%48)+48)%48;
     area.style.backgroundPosition=(f%6*20)+'% '+(Math.floor(f/6)*100/7)+'%'};
    paint()
  };
  sheet.onerror=()=>{if(!closed){mode(false);panel.querySelector(".turnHint").textContent="Không tải được góc xoay. Hãy mở lại bệ kiếm.";toggle.disabled=reset.disabled=true}};
  sheet.src=sheets[id]
 }
 async function load(){
  const gl=canvas.getContext("webgl2",{alpha:true,antialias:true});
  if(!gl){fallback();return}
  renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true});
  renderer.setPixelRatio(1);renderer.setSize(1600,920,false);
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.03;
  const gltf=await new GLTFLoader().loadAsync(stands[id]);
  if(closed){release(gltf.scene);return}
  model=gltf.scene;scene=new T.Scene();
  const room=new RoomEnvironment(),gen=new T.PMREMGenerator(renderer);
  env=gen.fromScene(room,.04);scene.environment=env.texture;scene.environmentIntensity=.85;
  room.dispose();gen.dispose();scene.add(model);
  const h=3.5075;camera=new T.OrthographicCamera(-3.05,3.05,h/2,-h/2,.01,30);
  camera.position.set(0,3.53,10);camera.lookAt(0,1.14,0);
  function lamp(x,y,z,color,n){let light=new T.DirectionalLight(color,n);light.position.set(x,y,z);scene.add(light)}
  lamp(-2,4,4,0xfff7e6,2.12);lamp(4,1,2,0xffe7bb,1.2);lamp(0,3,-3,id?0x60fff2:0xff460e,3.2);
  model.traverse(o=>{if(o.isMesh&&o.material.name==="Hagane"){o.material.emissive.setHex(0x293741);o.material.emissiveIntensity=id?1.1:.72;if(id){o.material.emissive.setHex(0x036373);o.material.roughness=.22}}});
  paint=()=>{model.rotation.y=angle;renderer.render(scene,camera)};
  paint();area.classList.add("live");modeDraw=false
 }
 load().catch(()=>{cleanup();if(!closed)fallback()});
 frame=requestAnimationFrame(tick);
 return ()=>{closed=true;cancelAnimationFrame(frame);document.removeEventListener("keydown",arrows);cleanup()}
}
