// Camera-independent vortices rolling off the pressure front. The nose is the simulated wave,
// not a free-running sprite; width and central openings are in the same metres as combat.
const {sin,cos,PI,min,max,pow}=Math,TWO=PI*2
const pigments=[
 ['#8798ad','#d7e5dd','#f9f3da'],['#618c74','#b9d2aa','#ececc6'],
 ['#688eac','#bbd9d8','#f1edd7'],['#854352','#d47c81','#ffd9ad'],
 ['#a65d35','#e6b875','#fff1c5'],['#806486','#cba6c6','#f5decc'],
 ['#8f5038','#dda079','#ffe2a4'],['#65858f','#c1d5ce','#ecf4db']
]
// Length, rise, screw count, angle of the cutting plane. Not eight recolours.
const shapes=[[1.37,.10,.62,.24],[1.57,.24,1.03,-.38],[2.03,.19,.79,.73],
 [1.63,.34,1.39,.77],[1.29,.47,.92,.29],[1.60,.25,1.04,-.34],[1.26,.49,.69,1.08],[2.01,.38,1.27,-.72]]
function plume(c,x,y,r,sy,a,tint,turn){
 if(r<.6||a<.006)return
 c.save();c.translate(x,y);c.rotate(turn);c.scale(r,Math.max(.65,r*sy));c.globalAlpha=min(1,a)
 const g=c.createRadialGradient(-.14,.11,.01,0,0,1)
 g.addColorStop(0,tint+'ce');g.addColorStop(.35,tint+'ab');g.addColorStop(.65,tint+'69');g.addColorStop(.86,tint+'26');g.addColorStop(1,tint+'00')
 c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
}
export function waveBreath(c,v,w,clock){
 if(!v.project||w.gap>.035||w.weapon===7&&(!w.form||w.form==='r')&&(v.dragonPainted||v.dragon3D))return
 const i=w.weapon,form=w.form||'r',f=form==='f',color=pigments[i],{ux,uz}=w,W=w.width
 const age=w.born==null?.26:Math.max(0,clock-w.born)
 const [L,rise,spiral,tilt]=shapes[i],turn=w.chain?-1:1
 const length=Math.min(L*Math.min(1.38,.89+.29*W)*(f?.77:1),.12+age*(w.rate||w.speed||15)),time=v.reduce?.2:clock
 const pos=(r,d,h)=>v.project(w.x+ux*d-uz*r,w.z+uz*d+ux*r,h)
 const levels=v.reduce?3:v.low?6:10,slices=v.reduce?1:v.low?2:3
 const reach=f&&i===0?.40:f?.84:1,mid=i===6?.77:.91
 const wave=(u,t)=>.76*sin(t*PI*1.2*spiral-u*.94-time*3.5)+.24*sin(2*t*PI+u*1.7)
 c.save()
 // Back to front; each cross section curls as separate cool pigment → body → lit lip.
 for(let j=levels-1;j>=0;j--){
  const t=(j+.5)/levels,fade=pow(1-t,.84),kink=sin(PI*t),radius=(.145+.255*t)*W*(f&&i===0?.64:1)*(v.reduce?1.15:1)
  for(let layer=0;layer<slices;layer++){
   const u=slices===1?0:layer/(slices-1)*2-1,twist=wave(u,t)
   const lateral=u*W*(.16+.44*kink)*reach+W*t*.14*twist
   const h=mid+turn*tilt*lateral+(rise+.18)*t+.12*kink*twist
   const d=-length*t-.23*u*u-.07*twist
   const [x,y,s,z]=pos(lateral,d,h)
   if(z<.52||s<0||s>1600)continue
   const big=Math.min(84,s*radius*(1+.24*twist))
   const alpha=(f?.42:.56)*fade*(1-.14*Math.abs(u))
   // Cool diffuse low edge, denser midtone and warm rolled lip, never an outlined decal.
   plume(c,x,y,big*1.55,.64+.15*kink,alpha*.63,color[0],turn*(.36*tilt+.27*twist))
   plume(c,x,y-big*.08,big,.66,alpha*.81,color[1],turn*(.44*tilt+.19*twist))
   if(!v.reduce&&!v.low&&j%2===0)plume(c,x+big*.04,y-big*.21,big*.67,.38,alpha*.57,color[2],turn*.48*twist)
  }
 }
 // Shear layers connected to the contact plane. Draw the ridges as broad, tapering plies,
 // not parallel neon hairlines. Crimson has a pair of opposed lobes/white has one honed sheet.
 for(let layer=0;layer<(v.reduce?1:i===3?3:2);layer++){
  const side=layer%2?1:-1,spine=[]
  for(let j=0;j<=16;j++){
   const t=j/16,sw=sin(PI*t),u=side*(.16+.64*(1-t))*reach
   const det=i===3?.21*sin(1.65*PI*t+layer):.10*sin(1.13*PI*t)
   const lateral=W*(u+det*sw),d=-length*(.02+.98*t)-.2*u*u
   const p=pos(lateral,d,mid+turn*tilt*lateral+rise*t+.19*sw*cos(3.5*t+layer))
   if(p[3]<.53||p[2]>1600)continue
   spine.push({x:p[0],y:p[1],w:p[2]*W*sw*(.044+.033*(1-t))*(f?.78:1)})
  }
  if(spine.length<4)continue
  for(let j=0;j<spine.length;j++){const a=spine[max(0,j-1)],b=spine[min(spine.length-1,j+1)],p=spine[j],D=Math.hypot(b.x-a.x,b.y-a.y)||1;p.nx=(a.y-b.y)/D*p.w;p.ny=(b.x-a.x)/D*p.w}
  c.beginPath();for(const [k,j] of spine.entries())c[k?'lineTo':'moveTo'](j.x-j.nx,j.y-j.ny)
  for(let k=spine.length-1;k>=0;k--){const j=spine[k];c.lineTo(j.x+j.nx,j.y+j.ny)}c.closePath()
  const A=spine[0],B=spine.at(-1)
  if(Math.hypot(A.x-B.x,A.y-B.y)>.5){
   const grad=c.createLinearGradient(A.x,A.y,B.x,B.y)
   grad.addColorStop(0,color[2]+'32');grad.addColorStop(.28,color[2]+'b2');grad.addColorStop(.68,color[1]+'5a');grad.addColorStop(1,color[1]+'00')
   c.fillStyle=grad
  }else c.fillStyle=color[1]
  c.globalAlpha=layer===2?.39:.68;c.fill()
 }
 // Weight against the floor: expanding dust only on heavy/descending work, not every hit.
 if(!v.reduce&&(!f&&[3,4,6].includes(i)||f&&i===6)){
  for(let j=0;j<(v.low?3:6);j++){
   const t=(j+.5)/(v.low?3:6),side=j%2?1:-1,pt=pos(side*W*(.13+.52*t),-length*t,.037+.09*t)
   if(pt[3]>.54&&pt[2]<1600)plume(c,pt[0],pt[1],min(65,pt[2]*W*(.16+.32*t)),.31,.40*(1-t),'#c6a47e',.13*side)
  }
 }
 c.restore()
}
