// The banner has one shared blade geometry, eight lacquer and silk treatments.
// Use the same curved profile on the rig, keeping its grip and blade markers.
import * as T from './rig.mjs'
import packed from './tsuka-data.mjs'
import {temperGeometry} from './steel-v35.mjs'
const finishes=[
 // silk     urushi   fitting   hamon
 [0x9b4828,0x431e17,0xe5a56b,0xddf4ff],
 [0x169765,0x074137,0xe1ba7e,0x71ffad],
 [0x50688f,0x17213e,0xcbdcf6,0xaddaff],
 [0xc52343,0x60132d,0xffbd78,0xff5374],
 [0xf16d0a,0x6f230b,0xffcf69,0xff9e35],
 [0x7444c3,0x361958,0xf5c785,0xc590ff],
 [0xe72a0b,0x30171f,0xffb348,0xff5420],
 [0x00899e,0x082f46,0xffdf99,0x1cf4e5]
]
const shapes=new Map(),tempered=new Map()
function decode(name){
 const a=Uint8Array.from(atob(packed[name]),x=>x.charCodeAt(0))
 const b=new DataView(a.buffer),n=b.getUint16(0,true),m=b.getUint16(2,true)
 const positions=[],colors=[],index=[]
 for(let j=0;j<n;j++){
  const k=4+j*8
  positions.push(b.getInt16(k,true)/30000,b.getInt16(k+2,true)/30000,b.getInt16(k+4,true)/30000)
  const tone=b.getInt16(k+6,true)/17000
  colors.push(tone,tone,tone)
 }
 for(let j=0;j<3*m;j++)index.push(b.getUint16(4+n*8+2*j,true))
 return {positions,colors,index}
}
function shape(name,builder){
 if(shapes.has(name))return shapes.get(name)
 const {positions,index,colors}=builder?builder():decode(name)
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.setIndex(index);g.computeVertexNormals()
 shapes.set(name,g);return g
}
// Low-poly raised fittings, bound as one mesh per finish. All coordinates
// run from the scabbard mouth to its cap, in the same frame as the OBJ.
const curve=y=>-.051*(y/.798)**2
function relief(){
 const positions=[],colors=[],index=[]
 function pt(x,y,z,c=1){
  const i=positions.length/3;positions.push(x,y,z);colors.push(c,c,c);return i
 }
 function quad(a,b,c,d){index.push(a,b,c,a,c,d)}
 function band(y,w,rx,rz,bend=curve,tilt=0){
  let prev
  for(let j=0;j<=12;j++){
   const a=j*Math.PI/6,x=rx*Math.cos(a),z=rz*Math.sin(a),p=y+tilt*Math.sin(a)
   const k=pt(x,p,z+bend(p),.73);pt(x,p+w,z+bend(p+w),1.1)
   if(j)quad(prev,k,k+1,prev+1)
   prev=k
  }
 }
 // The sageo runs over the suspension ring and knots behind the belt.
 // Its tails sit below the saya, clear of the sword hand.
 function braid(f){
  const n=16
  for(let j=0;j<=n;j++){
   const t=j/n,[x,y,z,r]=f(t)
   const k=positions.length/3
   for(let h=0;h<5;h++){
    const a=h*Math.PI*.4
    pt(x+r*Math.cos(a),y,z+r*Math.sin(a),j%2?.84:1.19)
    if(j){
     const u=k+h,v=k+(h+1)%5
     quad(u-5,v-5,v,u)
    }
   }
  }
 }
 function line(path,w,n=16){
  for(const side of [-1,1]){
   for(let j=0;j<=n;j++){
    const t=j/n,[y,z]=path(t),h=w*(.17+.83*Math.sin(Math.PI*t)**.51)
    const i=pt(side*.0167,y,curve(y)+z-h,.86)
    pt(side*.0167,y,curve(y)+z+h,1.3)
    if(j)quad(i-2,i-1,i+1,i)
   }
  }
 }
 return {positions,colors,index,band,line,braid}
}
function trim(){
 const b=relief()
 for(const [y,w] of [[.002,.011],[.042,.006],[.081,.006],[.768,.004],[.779,.006],[.79,.009]])b.band(y,w,.018,.027)
 b.braid(t=>[.008,.362+t*.025,-.0875,.009])
 return b
}
function silk(){
 const b=relief()
 for(let j=0;j<5;j++)b.band(.046+j*.007,.006,.019,.029,curve,-.005)
 for(const sign of [-1,1]){
  b.braid(t=>[.008+.016*Math.sin(t*3.2)+.005*sign,.184+t*.19,.022-.11*t-.05*Math.sin(t*Math.PI)+sign*.007*Math.sin(t*13),.0037])
  b.braid(t=>[.008-.004*t,.374+t*(.087+sign*.012),-.088-.018*t+.011*sign*t,.005+.003*t])
 }
 return b
}
function engraving(k){
 const b=relief()
 if(k===7){
  for(const s of [-1,1])b.line(t=>[.21+t*.53,.012*Math.sin(t*14)+s*(.004+.003*Math.cos(t*8))],.002,48)
  for(let j=0;j<14;j++)b.line(t=>[.24+j*.033+.022*t,.011*Math.sin(14*(.03+j*.033+.022*t)/.53)+.006*Math.sin(t*Math.PI)],.0024,5)
 }else if(k===5||k===2){
  for(let j=0;j<6;j++)b.line(t=>[.26+j*.088+.013*Math.sin(3.9*t-.31),.018*Math.cos(3.9*t-.31)],.0038)
 }else if(k===3){
  for(let j=0;j<6;j++)for(let i=0;i<5;i++){
   const a=i*Math.PI*.4
   b.line(t=>[.246+j*.092+.017*Math.cos(a)*t,.017*Math.sin(a)*t],.0045,4)
  }
 }else if(k){
  for(let j=0;j<5;j++)for(let i=-1;i<=1;i++)
   b.line(t=>[.215+j*.096+t*.09,.018*(2*t-1)+i*.008*Math.sin(Math.PI*t)+.005*Math.sin((k===6?9:5)*t)],.0018)
 }else{
  for(let j=0;j<3;j++)b.line(t=>[.238+.018*j+.025*t,.01*Math.sin(t*Math.PI)],.003,6)
 }
 return b
}
function collar(){
 const b=relief()
 b.band(.078,.034,.009,.022,()=>0)
 b.band(-.216,.016,.017,.024,()=>0)
 b.band(.042,.012,.016,.025,()=>0)
 return b
}
const up=new T.Vector3(0,1,0)
export function outfit(model){
 const sword=model.getObjectByName('Katana'),hips=model.getObjectByName('mixamorigHips')
 if(!sword||!hips)return ()=>{}
 // Remove the placeholder, including from software depth rasterization.
 for(const old of [...sword.children])if(!old.name.startsWith('Edge_'))sword.remove(old)
 const sheath=new T.Group();sheath.name='Saya';hips.add(sheath)
 sheath.position.set(.184,.086,.125)
 const components=[]
 function piece(parent,name,channel,metal,builder){
  const geometry=shape(name,builder)
  const material=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,metalness:metal,roughness:.68-.69*metal})
  material.name='Koshirae_'+name
  const obj=new T.Mesh(geometry,material)
  obj.name='Forged_'+name;obj.userData.fitting=true
  parent.add(obj)
  components.push([obj,channel]);return obj
 }
 piece(sword,'steel',4,.49)
 piece(sword,'guard',2,.51)
 piece(sword,'base',5,.06)
 piece(sword,'wrap',0,.045)
 piece(sword,'collar',2,.46,collar)
 piece(sheath,'saya',1,.28)
 piece(sheath,'ring',2,.45)
 piece(sheath,'trim',2,.38,trim)
 piece(sheath,'silk',0,.035,silk)
 const design=piece(sheath,'art0',2,.17,()=>engraving(0))
 const q=new T.Quaternion(),p=new T.Vector3(),axis=new T.Vector3()
 let last=-1
 function equip(id=0){
  const i=finishes[id]?id:0
  if(i!==last){
   last=i
   const swatch=finishes[i]
   design.geometry=shape('art'+i,()=>engraving(i))
   for(const [obj,j] of components){
    const m=obj.material
    if(j===4){
     if(!tempered.has(i))tempered.set(i,temperGeometry(T,shape('steel'),swatch[3]))
     obj.geometry=tempered.get(i);m.color.setHex(0xffffff);m.roughness=.34
    }
    else m.color.set(j===5?0xe6dabe:swatch[j])
    m.emissive.copy(m.color).multiplyScalar(j===4?.022:j===2?.145:.086)
    obj.userData.finish=i
   }
  }
  // The belt follows the pelvis. Let the scabbard cant at its tie
  // so the tip skims clear of the ground during rolls and deep guards.
  hips.getWorldQuaternion(q);sheath.getWorldPosition(p)
  axis.set(.21,-.20,-1).normalize().applyQuaternion(q)
  const low=Math.max(-.87,(.081-p.y)/.798)
  if(axis.y<low){
   const h=Math.sqrt(Math.max(0,1-low*low))/Math.max(1e-6,Math.hypot(axis.x,axis.z))
   axis.set(axis.x*h,low,axis.z*h)
  }
  sheath.quaternion.setFromUnitVectors(up,axis.applyQuaternion(q.invert()).normalize())
 }
 equip()
 return equip
}
