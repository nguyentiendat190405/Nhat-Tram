// Original cross section, temper profile sampled from the equipped in-game OBJ,
// not the separate GLB's discarded palette. Geometry positions/indices never change.
const stepped=(a,b,x)=>{let t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)}
const toLinear=x=>{let t=x/255;return t<.04045?t/12.92:((t+.055)/1.055)**2.4}
export const displaySteel=t=>255*(t<.0031308?t*12.92:1.055*Math.max(0,t)**(1/2.4)-.055)
const prof=new WeakMap()
function outline(base){
 if(prof.has(base))return prof.get(base)
 const p=base.attributes.position,ids=base.index.array
 let lo=Infinity,hi=-Infinity
 for(let k=0;k<p.count;k++){lo=Math.min(lo,p.getY(k));hi=Math.max(hi,p.getY(k))}
 const bins=[]
 for(let q=0;q<=68;q++){
  const y=lo+(hi-lo)*(.00001+.99998*q/68);let left=Infinity,right=-Infinity
  for(let h=0;h<ids.length;h+=3)for(let j=0;j<3;j++){
   const a=ids[h+j],b=ids[h+(j+1)%3],y0=p.getY(a),dy=p.getY(b)-y0
   if(!dy)continue
   const t=(y-y0)/dy
   if(t<0||t>1)continue
   const z=p.getZ(a)+t*(p.getZ(b)-p.getZ(a));left=Math.min(left,z);right=Math.max(right,z)
  }
  bins.push([left,right])
 }
 const r={bins,lo,span:hi-lo};prof.set(base,r);return r
}
export function temperGeometry(T,base,tint){
 const g=new T.BufferGeometry(),p=base.attributes.position,org=base.attributes.color
 const {lo,span,bins}=outline(base),colors=[],clr=[tint>>16&255,tint>>8&255,tint&255]
 for(let k=0;k<p.count;k++){
  const t=Math.max(0,Math.min(1,(p.getY(k)-lo)/span)),j=t*68,i=Math.min(67,Math.floor(j)),f=j-i
  const l=bins[i][0]*(1-f)+bins[i+1][0]*f,r=bins[i][1]*(1-f)+bins[i+1][1]*f
  const z=Math.min(1,Math.max(0,(p.getZ(k)-l)/Math.max(.0006,r-l)))
  const edge=stepped(.615+.039*Math.sin(t*18)+.018*Math.sin(t*39),.848+.029*Math.sin(t*18),z),spine=1-stepped(.085,.28,z)
  const tip=stepped(.90,1,t),temper=.15+.15*Math.exp(-(((z-.64)/.13)**2))
  const h=.83+.22*(org.getX(k)-.71)/.73+.10*Math.cos(t*3.15+.3)
  for(let c=0;c<3;c++){
   let neutral=[109,132,154][c]+edge*[120,112,102][c]-spine*[44,46,47][c]+tip*(1-edge)*[42,40,38][c]
   const dye=neutral+(clr[c]-neutral)*temper*(1-.54*edge)
   colors.push(toLinear(Math.max(0,Math.min(255,dye*h))))
  }
 }
 g.setAttribute('position',p);g.setAttribute('normal',base.attributes.normal)
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(base.index);return g
}
