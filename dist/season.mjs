// Local wind eddies in arena coordinates. Each mote keeps its phase through a camera change.
const {sin,cos,min,max,PI}=Math
const sat=n=>min(1,max(0,n))
const maple="M0 -29 4 -16 7 -18 6 -9 16 -20 15 -13 22 -16 14 -3 28 -7 23 0 27 1 15 6 20 10 4 11 10 18 1 14 0 24 -2 24 -1 13 -12 19 -8 11 -23 10 -18 6 -28 2 -24 -1 -29 -6 -14 -4 -22 -17 -15 -14 -15 -21 -6 -10 -7 -19 -4 -16Z"
const blossom="M0 24 C-9 15 -24 -7 -12 -21 Q-7 -26 0 -18 Q6 -27 12 -22 C23 -9 14 12 0 24Z"
function brush(kind,color){
 const im=document.createElement('canvas');im.width=im.height=64
 const g=im.getContext('2d');g.translate(32,32)
 if(kind==='snow'||kind==='gold'){
  const l=g.createRadialGradient(0,0,0,0,0,31)
  l.addColorStop(0,'#ffffff');l.addColorStop(kind==='snow'?.41:.14,color)
  l.addColorStop(.59,color+'48');l.addColorStop(1,color+'00')
  g.fillStyle=l;g.fillRect(-32,-32,64,64)
 }else{
  const shape=new Path2D(kind==='maple'?maple:blossom)
  const grad=g.createLinearGradient(-5,-25,10,23)
  grad.addColorStop(0,kind==='maple'?'#ffb141':'#fff9ee')
  grad.addColorStop(.54,color);grad.addColorStop(1,kind==='maple'?'#861328':'#bf3566')
  g.fillStyle=grad;g.fill(shape)
  g.strokeStyle=kind==='maple'?'#ffe68b91':'#fffaeea0';g.lineWidth=1.2
  g.stroke(new Path2D(kind==='maple'?'M0 12V-20M0 9L-16 -10M0 8L15 -10M0 9L-18 4M0 9L18 3':'M0 21Q3 9 1 -10'))
 }
 return im
}
const types={
 gold:['#ffb84b','#ffe39f'],maple:['#ee3111','#ff6f0a','#c62020'],
 petal:['#ff86ad','#ffb8ca','#ffd9df'],snow:['#dfecff','#fff6ed']
}
export function season(id){
 const kinds=[['gold'],['maple'],['petal'],['snow'],['petal','gold']][id]
 let seed=371+id
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 const brushes=kinds.map(k=>types[k].map(color=>brush(k,color)))
 const n=[345,475,535,1050,450][id]
 const drops=Array.from({length:n},(_,i)=>{
  const j=i%kinds.length,kind=kinds[j],gold=kind==='gold',snow=kind==='snow'
  return {im:brushes[j][i%brushes[j].length],x:rand()*46-23,z:rand()*46-23,y:rand()*9,
    speed:(gold?.24:snow?1.18:.82)*(.65+rand()*.7),p:rand()*PI*2,s:rand()*5,
    width:(gold?.065:snow?.075:kind==='maple'?.23:.135)*(.6+rand()*.8),gold,snow}
 })
 const out=new Float64Array(4)
 return function draw(g,v,match){
  if(v.reduce)return
  const t=v.time,w=v.w,h=v.h,r2=(match.radius+2.4)**2
  const gust=sin(t*.78)*1.3+sin(t*.29)*.78
  const actors=match.pair.map(a=>v.project(a.x,a.z,.97))
  const count=v.low?Math.floor(n*.66):n
  g.save()
  for(let i=0;i<count;i++){
   const d=drops[i],a=t*d.speed+d.p,u=(t*d.speed+d.y)%9
   const y=d.gold?u:9-u
   const wind=d.gold?.13:d.snow?.45:1
   const x=d.x+wind*(gust+sin(a*.86+d.s)*1.23),z=d.z+wind*(cos(a*.78)+sin(t*.65+d.s)*.43)
   if(x*x+z*z>r2)continue
   v.project(x,z,y,out)
   const sx=out[0],sy=out[1],k=out[2],depth=out[3]
   if(depth<.85||sx< -30||sx>w+30||sy< -30||sy>h+30)continue
   const radius=min(h*.036,max(d.snow?1.1:1.6,k*d.width*.5))
   let alpha=sat((depth-.85)*.85)*sat(min(u,9-u)*1.85)*(d.gold?.46+.36*sin(a*3.4):d.snow?.78:.94)
   // Keep the path of the sword visible, even during a close pass.
   for(const p of actors){
    if(p[3]<.6)continue
    const r=(sx-p[0])/(.6*p[2]),b=(sy-p[1])/p[2]
    if(r*r+b*b<1.22)alpha*=depth>p[3]?0:.3
   }
   if(alpha<.025)continue
   g.globalAlpha=alpha
   if(d.snow||d.gold)g.drawImage(d.im,sx-radius,sy-radius,2*radius,2*radius)
   else{
    const theta=a*1.45+d.s+sin(a*2.18)*1.03,flip=.24+.76*Math.abs(cos(a*2.83))
    const c=cos(theta),s=sin(theta)
    g.setTransform(c*flip,s*flip,-s,c,sx,sy)
    g.drawImage(d.im,-radius,-radius,2*radius,2*radius)
    g.resetTransform()
   }
  }
  g.restore()
 }
}
