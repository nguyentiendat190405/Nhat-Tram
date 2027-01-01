// A small software mesh for the Canvas renderer only. World is [arena x,z,height].
// Cross-sections, scalloped armour, dorsal spines and articulated limbs share a depth sort.
// The WebGL renderer draws the project's real instanced creature instead.
const {sin,cos,PI,min,max,hypot,floor}=Math,TAU=2*PI,lim=(n,a=0,b=1)=>min(b,max(a,n))
const unit=a=>{const d=hypot(...a)||1;return a.map(x=>x/d)},minus=(a,b)=>a.map((x,j)=>x-b[j]),add=(a,b,s)=>a.map((x,j)=>x+b[j]*s)
const shade=(C,mat,n,light,gleam=0)=>{const key=max(0,n[0]*-.32+n[1]*-.48+n[2]*.815)
 const F=(C===paints[0]?.72:.61)+.40*key+light;return C[mat].map((x,j)=>lim(Math.round(x*F+gleam*(1-j*.06)),0,255))}
const rgb=a=>'rgb('+a.join(',')+')'
const paints=[
 // tinted neck, armoured flank, ventral scutes, shadow socket, bone attachments
 [[124,143,147],[177,189,186],[197,193,175],[73,86,89],[199,181,147]],
 [[60,73,86],[91,109,119],[132,131,116],[37,45,48],[156,144,112]],
 [[105,63,60],[137,78,65],[175,129,96],[61,41,41],[178,139,102]]]
export function drawScaleDragon(c,v,path,scale,age,phase,variant,alpha){
 const C=paints[variant],steps=v.low?26:38,ring=v.low?8:12,parts=[],P=(a)=>v.project(...a)
 if(!(scale>.013&&alpha>.02))return
 function part(pts,color,depth=-.0001,edge=false){
  const pix=pts.map(P)
  if(pix.some(a=>!(a[3]>.56&&a[2]<1550)))return
  if(pix.every(a=>a[0]<-5)||pix.every(a=>a[0]>v.w+5)||pix.every(a=>a[1]<-5)||pix.every(a=>a[1]>v.h+5))return
  parts.push({pix,color:rgb(color),depth:pix.reduce((s,p)=>s+p[3],0)/pix.length+depth,edge})
 }
 function axis(t){
  t=lim(t);const s=t*12.6,pt=path(s),T=unit(minus(path(min(12.6,s+.045)),path(max(0,s-.045)))),flat=hypot(T[0],T[1])||.001
  const side=[-T[1]/flat,T[0]/flat,0],up=[-T[2]*T[0]/flat,-T[2]*T[1]/flat,flat]
  const rr=scale*(.032+.415*(1-t)**.65+.087*(1-t*t))*(.96+.052*sin(8.9*t+.34))
  return {pt,side,up,T,rr,roll:.09*sin(phase*.44-t*6)}
 }
 function vert(frame,ang,shell=1){
  ang+=frame.roll;const a=sin(ang),b=cos(ang),n=add(frame.side,frame.up,0).map((_,k)=>frame.side[k]*a+frame.up[k]*b)
  return [add(add(frame.pt,frame.side,shell*frame.rr*a*.91),frame.up,shell*frame.rr*b*1.02),n]
 }
 function front(pos,n){
  if(!Number.isFinite(v.cx+v.cz+v.cy))return true
  return n[0]*(v.cx-pos[0])+n[1]*(v.cz-pos[1])+n[2]*(v.cy-pos[2])>-.10
 }
 const frames=Array.from({length:steps+1},(_,j)=>axis(j/steps))
 // Closely packed structural rings taper to a *round* tip; the visible half handles self-occlusion.
 const verts=frames.map(f=>Array.from({length:ring},(_,k)=>vert(f,k*TAU/ring)[0]))
 for(let j=0;j<steps;j++){
  const t=(j+.5)/steps,M=axis(t),F=frames[j],B=frames[j+1]
  for(let k=0;k<ring;k++){
   const kk=(k+1)%ring,ang=(k+.5)*TAU/ring,[center,n]=vert(M,ang)
   if(!front(center,n))continue
   const dorsal=cos(ang),mat=dorsal<-.33?2:dorsal>.63?0:1,facet=1+.019*sin(31*t+1.2*k)
   part([verts[j][k],verts[j][kk],verts[j+1][kk],verts[j+1][k]],shade(C,mat,n,.015*facet))
   if(t>.94)continue
   // Each scale overlaps its successor: a dark seated ridge, broad enamel facet and a small
   // off-axis rim. Alternate hemispheres so the result never reads as a flat arrow pattern.
   const a=ang+(j%2?.16:-.16)*TAU/ring,span=(v.low?.43:.50)*TAU/ring
   const m=vert(M,a,1.045)[0],left=vert(M,a-span,1.016)[0],right=vert(M,a+span,1.016)[0]
   const root=vert(F,a+.025,1.016)[0],tip=vert(B,a+.03,1.04)[0]
   const key=max(0,n[2]*.64-n[1]*.36)
   const factor=.036*sin(t*31.3+k*.77)+.018*sin(phase*.19+a)
   part([root,left,tip,m],shade(C,mat,n,-.06+factor,6*key),-.0015)
   part([root,m,tip,right],shade(C,mat,n,.024+factor,14*key),-.0017)
   if(!v.low&&(j+k)%2===0){const lip=add(left,minus(m,left),.16)
    part([left,tip,lip],shade(C,mat,n,.07,19*key),-.002)}
  }
  // Swept ivory keratin seated in dorsal skin. Outer face falls into cool shadow.
  if(j%2===1&&t<.89){
   const at=vert(M,0,1.00)[0],le=vert(M,-.52,.95)[0],ri=vert(M,.52,.95)[0],aft=vert(B,0,.99)[0]
   const high=add(add(at,M.up,M.rr*(.55+.18*sin(10*t))*(1-.55*t)),M.T,M.rr*.87)
   part([le,aft,high],shade(C,4,M.side,-.18),.001);part([at,ri,high],shade(C,4,M.up,-.02,8),-.0008)
  }
 }
 // Short tapered knuckles, carpals and three hooked toes. Each link is a lit voluminous
 // tapered tube between joints in world space; no screen-space stick limbs or face sprites.
 function link(A,B,r0,r1,mat){
  const T=unit(minus(B,A)),D=hypot(T[0],T[1])||.001,N=[-T[1]/D,T[0]/D,0],U=[-T[2]*T[0]/D,-T[2]*T[1]/D,D],ring=7
  const nn=Array.from({length:ring},(_,k)=>add(N.map(x=>x*cos(TAU*k/ring)),U,sin(TAU*k/ring)))
  for(let k=0;k<ring;k++){const l=(k+1)%ring,n=unit(add(nn[k],nn[l],1))
   if(!front(A,n))continue
   part([add(A,nn[k],r0),add(A,nn[l],r0),add(B,nn[l],r1),add(B,nn[k],r1)],shade(C,mat,n,-.025),-.0005)}
 }
 for(const [t,s] of [[.23,-1],[.245,1],[.59,-1],[.615,1]]){
  const F=axis(t),step=sin(phase*.53+12*t+s*1.17)
  const local=(forward,side,h)=>add(add(add(F.pt,F.T,forward*scale),F.side,s*side*scale),F.up,h*scale)
  const back=t>.45,shoulder=local(0,.25,-.10),elbow=local(back?.69:.41,.67+.11*step,-.37),heel=local(back?.47:-.025,.83+.07*step,-.67+.12*step),palm=local(back?.27:-.21,.98,-.72+.14*step)
  link(shoulder,elbow,F.rr*.60,F.rr*.34,0);link(elbow,heel,F.rr*.36,F.rr*.19,1);link(heel,palm,F.rr*.22,F.rr*.15,2)
  for(const k of [-1,0,1]){
   const kn=local((back?.20:-.24)-.11*k,1.09+.11*k,-.71+.12*step),nail=local((back?.06:-.40)-.12*k,1.16+.14*k,-.86+.13*step)
   link(palm,kn,F.rr*.10,F.rr*.065,2);link(kn,nail,F.rr*.075,F.rr*.005,4)
  }
 }
 parts.sort((a,b)=>b.depth-a.depth);c.save();c.globalAlpha=alpha;c.lineJoin='round'
 for(const f of parts){
  c.beginPath();const A=f.pix[0];c.moveTo(A[0],A[1]);for(let j=1;j<f.pix.length;j++)c.lineTo(f.pix[j][0],f.pix[j][1]);c.closePath();c.fillStyle=f.color;c.fill()
  // Less than one physical pixel seals AA seams between independently projected polygons.
  c.strokeStyle=f.color;c.lineWidth=.47;c.stroke()
 }
 c.restore()
}
