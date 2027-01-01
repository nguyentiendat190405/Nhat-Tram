// Directed ink, paper and steel. Source-over only; all tips share the fixed-step wave's
// head plane. Pigment is a small, original noise study, not a flipbook of someone else's art.
const {PI,sin,cos,min,max,abs,pow,hypot}=Math,cl=x=>max(0,min(1,x))
export const mineral=[
 ['#213240','#567b8f','#c3e7f9','#fff6df'],['#103e32','#209964','#87f5ac','#f6ffce'],
 ['#203265','#498fde','#87d5ff','#eefdff'],['#610e2d','#d72846','#ff7271','#ffe9cf'],
 ['#76270c','#e57419','#ffc647','#fffbca'],['#360d62','#973be1','#d8a3ff','#fff0ff'],
 ['#58111b','#e43617','#ff9342','#fff4ab'],['#063956','#039fa7','#5effe6','#edffff']]
let atlas
function getPlate(){if(atlas===undefined&&typeof Image!=='undefined'){atlas=new Image();const u=new URL('./ink-billows.webp',import.meta.url);atlas.src=u.protocol==='file:'?u.pathname:u.href}return atlas}
export function inkCloud(c,x,y,rx,ry,angle,opacity,pigment,slice){
 if(!(rx>.6&&ry>.4&&opacity>.012))return
 const img=getPlate();c.save();c.translate(x,y);c.rotate(angle);c.globalAlpha=cl(opacity);rx=min(rx,230);ry=min(ry,200)
 if(img&&(img.naturalWidth||img.width)&&typeof c.drawImage==='function'){
  const n=(img.naturalWidth||img.width)/8;c.drawImage(img,((slice|0)&7)*n,pigment*n,n,n,-rx,-ry,rx*2,ry*2)
 }else{
  c.scale(rx,ry);const m=mineral[pigment],g=c.createRadialGradient(-.11,-.18,0,0,0,1);g.addColorStop(0,m[2]);g.addColorStop(.34,m[1]+'b0');g.addColorStop(.72,m[0]+'55');g.addColorStop(1,m[0]+'00');c.fillStyle=g;c.fillRect(-1,-1,2,2)
 }
 c.restore()
}
// A surface described by independent edge and back curves: width is not a
// constant screen-space line. The hilt is heavy, the tip dies to a hair.
export function pressureWave(c,v,w,clock){
 const i=w.weapon,C=mineral[i],F=w.form==='f',chain=w.chain?1:0,gap=w.gap||0
 if(i===7&&!F)return
 const W=w.width,age=max(0,clock-(w.born??clock-.24)),motion=age,drift=motion*5.7
 const pos=(u,h,d)=>v.project(w.x+w.ux*d-w.uz*u*W,w.z+w.uz*d+w.ux*u*W,h)
 const base=pos(0,.9,0);if(base[3]<.55||base[2]>1500||base[2]<0)return
 const screenP=(s)=>s[3]>.48&&s[2]<1650&&Number.isFinite(s[0]+s[1])
 const near=cl((base[3]-.57)/.8),n=v.low?15:26
 function wash(a,b,stops){
  if(!c.createLinearGradient||hypot(a[0]-b[0],a[1]-b[1])<.9)return stops[stops.length>>1][1]
  const g=c.createLinearGradient(a[0],a[1],b[0],b[1]);if(!g?.addColorStop)return stops[stops.length>>1][1];for(const [t,col] of stops)g.addColorStop(t,col);return g
 }
 // curve(t) -> primary edge [lateral, world height, advance], back vector in the same units.
 function sheet(curve,back,opacity=1,seed=0,opt={}){
  const edge=[],side=[],mix=(A,B,t)=>[A[0]+(B[0]-A[0])*t,A[1]+(B[1]-A[1])*t],V=opt.palette||C
  for(let j=0;j<=n;j++){
   const t=j/n,a=curve(t),b=back(t),grain=1+.09*sin(t*27+drift+seed)*cos(11*t+seed)
   const first=pos(...a),last=pos(a[0]+b[0]*grain,a[1]+b[1]*grain,a[2]+b[2]*grain)
   if(!screenP(first)||!screenP(last))return
   edge.push(first);side.push(last)
  }
  const center=n>>1,A=edge[center],B=side[center]
  function band(lo,hi,fill,alpha,start=0,end=n){
   if(end-start<2)return
   c.beginPath();for(let j=start;j<=end;j++){const p=mix(edge[j],side[j],lo(j/n));j===start?c.moveTo(...p):c.lineTo(...p)}
   for(let j=end;j>=start;j--)c.lineTo(...mix(edge[j],side[j],hi(j/n)))
   c.closePath();c.fillStyle=fill;c.globalAlpha=cl(alpha*opacity*near);c.fill()
  }
  const K=k=>()=>k
  band(K(0),K(1),wash(A,B,[[0,V[2]],[.11,V[1]],[.43,V[1]],[.72,V[0]],[1,V[0]+'02']]),.76)
  const chop=t=>.74+.18*sin(23*t+seed)+.09*cos(47*t+seed)
  band(t=>.57-.10*sin(8*t+seed),chop,wash(edge[0],edge[n],[[0,V[0]+'10'],[.38,V[0]+'c4'],[.64,V[0]+'7e'],[1,V[0]+'08']]),.46)
  const s1=opt.flip?.25:.09,s2=opt.flip?.86:.75
  band(K(.015),t=>.11+.085*sin(PI*cl((t-s1)/(s2-s1))),wash(edge[0],edge[n],[[0,V[2]+'42'],[.25,V[2]],[.51,V[3]],[.82,V[2]],[1,V[2]+'10']]),.97)
  if(!v.reduce){
   c.globalCompositeOperation='lighter'
   band(K(.007),t=>.062+.032*sin(t*PI),V[2],.81)
   c.globalCompositeOperation='source-over'
  }
  if(!v.reduce&&!v.low){
   band(K(.24),t=>.285+.045*sin(t*PI*3+drift*.45),V[2],.45,Math.floor(n*.21),Math.ceil(n*.78))
   band(K(.06),K(.105),V[3],.94,Math.floor(n*.38),Math.ceil(n*.61))
  }
 }
 // Diffused billows sit on the lee side of the foil, never in the moon's safe corridor.
 // There is no opaque fill under a stamp; black halos on light maps cannot occur.
 function fog(u,h,d,r,z,angle,alpha,seed,tone=i){
  const a=pos(u,h,d);if(!screenP(a))return
  inkCloud(c,a[0],a[1],a[2]*r,a[2]*z,angle,alpha*near,tone,seed)
 }
 const ageScale=min(1,.26+age*5.5),trail=(F?.96:1.48)*ageScale,slope=chain?-1:1
 const count=v.low?3:6
 if(!(i===5&&gap>.035))for(let j=count-1;j>=0;j--){
  const t=(j+.43)/count,f=sin((i+1)*3.3+j*1.73),rise=i===3?.44:i===6?.65:.21
  let u=f*(i===0?.10:i===4?.18:.31)*(1-t),h=.79+t*rise+slope*.21*u,d=-.1-t*trail
  if(i===2){h=.53+.17*t;d-=.32*t}if(i===6){h=.19+.55*t;u=f*.49}
  if(i===1){u=.52*sin(2.6*t);h=.87+.27*t}
  const r=(.20+(.31+.11*(i===6))*t)*min(1.3,.79+.23*W)*(F?.86:1)
  fog(u,h,d,r*1.55,r*(i===6?1.1:.74),.23*f+.2*sin(drift+t),(.87-.52*t)*(i===4&&F?.29:i===1&&F?.53:1),j*3+i)
 }
 function frond(u,h,d,dx,dy,dz,wide,k,op=1){
  sheet(t=>[u+dx*t,h+dy*t+.11*sin(PI*t),d+dz*t],t=>{const r=sin(PI*t)*wide;return [-r*.28*k,r*.38*k,-r*1.15]},op,k*2.38)
 }
 function dash(slope=.19,long=1.7){
  // Kissaki: a tempered tip behind the leading point, not a glowing rod.
  const side=F?.23:.76
  sheet(t=>[(F?.016:side)*(1-t),.94+slope*(1-t)+.05*sin(PI*t),-(1-t)*long],
    t=>{const r=pow(sin(PI*t),.8);return [-side*r,-.19*r,-.22*r]},1,.7)
  if(!v.reduce)sheet(t=>[-side*.13+.09*(1-t),.8+slope*(1-t),-.06-(1-t)*long*1.16],
    t=>[-.08*sin(PI*t),-.038*sin(PI*t),-.18*sin(PI*t)],.69,1.7)
 }
 c.save()
 switch(i){
 case 0:
  if(F)dash(.055,1.62)
  else{
   // A broad, almost level cleaver; fine edge and wide matte back.
   sheet(t=>{const f=2*t-1;return [f,.85+.28*f+.17*(1-f*f),-.66*f*f-.08*(1-f)]},t=>{const k=sin(PI*t);return [-.055*k,-.09*k,-.37*k]},.98,1)
   sheet(t=>{const f=1.54*t-.73;return [f,.80+.27*f+.14*(1-f*f),-.57*f*f-.54*(1-t)]},t=>[-.04*sin(PI*t),-.055*sin(PI*t),-.13*sin(PI*t)],.52,2)
  }break
 case 1:{
  // A segmented bamboo casting: two indepedent leaves unfurl at offset nodes.
  if(F){
   // Each leg has a discernible elbow. Mirrored reed-edged hooks make
   // the physical return leg immediately readable without another icon.
   const flip=w.flight?.returning||w.returned?-1:1
   for(const hand of [-1,1])sheet(t=>[hand*t*(hand<0?.89:.68),.86+flip*(.14*t+(hand<0?.28:-.19)*t*t),-.07-.98*t*t],
    t=>[-hand*.16*sin(PI*t),-.082*sin(PI*t),-(.22+.16*(1-t))*sin(PI*t)],.97,hand+5)
   break
  }
  // Hồi Trúc actually reverses only after a clean miss at max range.
  // A returning head has a folded back spur and a short, recurved belly.
  if(w.flight?.returning||w.backstroke){
   sheet(t=>[-.91+.98*t,.78+.16*t+.27*t*t,-.07-.79*(1-t)**2],t=>[-.085*sin(PI*t),-.17*sin(PI*t),-.36*sin(PI*t)],1,8)
   sheet(t=>[.07+.68*t,1.21-.26*t,-.07-.99*t*t],t=>[-.12*sin(PI*t),.07*sin(PI*t),-.23*sin(PI*t)],1,9)
   break
  }
  frond(-.64,.82,-1.42,1.56,.25,1.31,.72,-1,.98)
  frond(-.18,.95,-.48,-.65,.39,-.51,.65,1,.94)
  if(!F)frond(.19,1.04,-.35,.39,-.28,-.96,.81,-1,.94)
  break}
 case 2:{
  // Swallow: long downstroke plus forked tips in the slipstream.
  if(F){dash(-.42,1.79);frond(-.10,.80,-.09,-.83,.65,-1.46,.31,-1,.97);frond(.07,.71,-.21,.63,-.36,-.98,.22,1,.94);break}
  sheet(t=>{const f=t*2-1;return [f,.81-.63*f+.15*sin(PI*t),-.77*(1-t)**2]},t=>{const k=sin(PI*t);return [-.095*k,-.21*k,-.75*k]},1,4.9)
  for(const k of [-1,1])frond(.38,.61,-.05,.38*k,-.35+.12*k,-(F?.9:1.5),.24,k,.9)
  break}
 case 3:{
  // Opposed two-tone petals. The chain really turns the whole centre volume.
  const s=chain?-1:1
  if(F){for(let j=0;j<2;j++){const k=j?-1:1;sheet(t=>[k*(.05+.94*t),.86+s*k*.65*t,-.81*t*t-j*.33],t=>[-k*.16*sin(PI*t),-.18*s*sin(PI*t),-.67*sin(PI*t)],1,k+3)}break}
  for(let j=0;j<3;j++){
   const theta=j*(F?PI:2*PI/3)+.45+.38*sin(drift),R=j===0?1:.72
   sheet(t=>{const a=theta+s*(1-t)*1.47,r=(.15+.88*sin(t*PI*.86))*R;return [cos(a)*r,.88+s*sin(a)*r*.77,-(1-t)*(F?1.01:1.51)]},
    t=>{const q=sin(PI*t);return [-.23*cos(theta)*q,-s*.31*sin(theta+.72)*q,-.53*q]},.95,j+3,{flip:!!chain})
  }break}
 case 4:{
  // Feathered phoenix with a genuine serrated trailing vane, not parallel outlines.
  if(F){
   // Tán Vũ is already three *physical* projectiles. Give each a
   // separate spearhead and narrow vane, not three overlapping cloud banks.
   sheet(t=>[.028*sin(PI*t),.90+.18*(1-t),-1.27*(1-t)],
    t=>[-.29*sin(PI*t),-.12*sin(PI*t),-.15*sin(PI*t)],1,2)
   frond(-.09,.90,-.16,-.23,.29,-.68,.22,1,.73)
   break
  }
  for(let j=0;j<5;j++){
   const f=j/4,u=F?.02:.85-1.47*f,k=.86-.38*f
   frond(u,.99+.21*u,-.22*u*u,-k*(.59+.12*f),.46*k,-k*(1.31-.31*f),F?.48:.52,1,.88+f*.11)
  }
  if(!F)sheet(t=>[t*1.86-.96,.78+.51*t,-.74*(1-t)**2],t=>[-.14*sin(PI*t),-.20*sin(PI*t),-.61*sin(PI*t)],.96,3)
  break}
 case 5:{
  if(!F)break // safe opening and curved crescent are drawn in the view-facing read path
  for(let j=0;j<2;j++){const s=j?-1:1
   sheet(t=>[s*(.06+.92*t),.78+.52*t*t,-1.15*t*t+.13*sin(PI*t)],
    t=>[-s*.24*sin(PI*t),-.30*sin(PI*t),-.47*sin(PI*t)],1,5+j)
  }break}
 case 6:{
  // A top-heavy guillotine waterfall that *terminates* at the ground. Ochre dust follows.
  if(!F){for(let j=0;j<2;j++){const k=j?-1:1;sheet(t=>[k*(.13+.77*t),.18+1.34*t+.20*sin(PI*t),-.24-.92*t*t],t=>[-k*.31*sin(PI*t),.15*sin(PI*t),-.95*sin(PI*t)],1,k+9)}}
  sheet(t=>{const f=t*2-1;return [f,.89-f*.81+.24*sin(PI*t),-.35+(.35*sin(PI*t))]},t=>{const q=sin(PI*t);return [-.22*q,.31*q,-(F?.79:1.42)*q]},1,6)
  for(let j=0;j<3;j++){const q=j/3;frond(.70-.57*q,.20+.57*q,-.24,-.28,.45+q*.43,-.67-q*.42,.34,1,.78)}
  for(let j=0;j<(v.low?2:4);j++){const t=(j+.4)/4,s=(j%2?1:-1);fog(.28+s*.51*t,.06+.09*t,-.12-t*1.41,.38+.29*t,.12+.14*t,s*.18,.68-.16*t,j+2)}
  break}
 case 7:{
  // Reverse-scale: two overlapping hard scales fold around the actual strike plane.
  for(const k of [-1,1])sheet(t=>[k*(1-t),.91+slope*k*.63*(1-t),-.93*(1-t)**2],t=>{const q=sin(PI*t);return [-k*.28*q,-k*slope*.27*q,-.65*q]},1,k+3)
  break}
 }
 if(!v.reduce&&i!==5){
  // Sparse ballistic flakes intentionally converge at age=0 and lag the wave nose.
  for(let j=0;j<(v.low?3:7);j++){
   const t=((j*.618+motion*(i===6?2.1:1.45))%1),s=sin(j*39.73+i),P=pos(s*(.23+.50*t),.78+.26*s+.28*sin(PI*t)-.36*t*t,-(.08+1.17*t)*ageScale)
   if(!screenP(P))continue
   const r=max(.55,P[2]*(.010+.017*(j%3)))*(1-.55*t);c.fillStyle=j%3===0?C[3]:C[j%2];c.globalAlpha=(.74-.47*t)*near;c.beginPath();c.moveTo(P[0]-r,P[1]);c.lineTo(P[0]+r*.6,P[1]-r*.74);c.lineTo(P[0]+r*1.36,P[1]+r*.35);c.closePath();c.fill()
  }
 }
 c.restore()
}
