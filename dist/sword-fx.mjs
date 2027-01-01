// Local coordinates in metres. Positive X points toward the other fighter,
// Y=0 is the floor. FX never participate in the combat hit test.
import {mineral,inkCloud} from './pressure.mjs'
import {contactInk,drawCharge} from './contact-ink.mjs'
import {movingInk} from './wind-ink.mjs'
import {sat,smooth} from './combat.mjs'
const PI=Math.PI,TAU=PI*2,{sin,cos}=Math
// Shadow ink, pigment, rim, incandescent core
const paint=[
 ['#173358','#467bba','#a7ddff','#f7ffff'],
 ['#062b28','#009670','#66ffbc','#edffbb'],
 ['#111c68','#136bea','#5ae4ff','#e7ffff'],
 ['#400a24','#c30949','#ff2d64','#fff3dd'],
 ['#69200c','#e85208','#ffb021','#fff9b5'],
 ['#27073d','#8124cf','#ef76ff','#fff1ff'],
 ['#320514','#ac061b','#ff3212','#fff0a5'],
 ['#05204e','#047fb5','#26f4e9','#ecffff']
]
const frac=x=>x-Math.floor(x),rand=i=>frac(sin(i*45.12+4.63)*13245.727)
function stroke(c,color,width,line){
 c.beginPath();c.moveTo(line[0],line[1])
 for(let i=2;i<line.length;i+=2)c.lineTo(line[i],line[i+1])
 c.strokeStyle=color;c.lineWidth=width;c.stroke()
}
function glow(c,x,y,w,h,color,strength){
 if(strength<.01)return
 c.save();c.translate(x,y);c.scale(w,h)
 const q=c.createRadialGradient(0,0,0,0,0,1)
 q.addColorStop(0,color);q.addColorStop(.32,color+'75');q.addColorStop(1,color+'00')
 c.globalCompositeOperation='lighter';c.globalAlpha*=sat(strength)
 c.fillStyle=q;c.fillRect(-1,-1,2,2);c.restore()
}
// A taper whose width and edge noise vary along a curved spine.
function brush(c,color,width,fn,rough=0,n=44){
 c.beginPath()
 for(let i=0;i<=n;i++){
  const t=i/n,[x,y]=fn(t,0)
  if(!i)c.moveTo(x,y);else c.lineTo(x,y)
 }
 for(let i=n;i>=0;i--){
  const t=i/n,[x,y]=fn(t,width*Math.pow(Math.max(0,sin(t*PI)),.72)*(1+rough*sin(67*t)*cos(27*t)))
  c.lineTo(x,y)
 }
 c.closePath();c.fillStyle=color;c.fill()
}
function star(c,x,y,r,p,angle){
 c.save();c.translate(x,y);c.rotate(angle)
 glow(c,0,0,r,r,p[2],.72)
 for(let i=0;i<4;i++){
  c.fillStyle=i%2?p[2]:p[3];c.beginPath()
  c.moveTo(-r*(1.3-i*.29),0);c.lineTo(0,-r*.074);c.lineTo(r*(1.4-i*.27),0);c.lineTo(0,r*.074);c.fill()
  c.rotate(PI/4)
 }
 c.restore()
}
function arc(c,p,x,y,rx,ry,a,b,w,seed){
 const curve=(t,h)=>{
  const k=a+(b-a)*t,r=1-h/rx
  return [x+rx*cos(k)*r,y+ry*sin(k)*r]
 }
 brush(c,p[0],w*1.18,(t,h)=>curve(t,h-.006),.23)
 brush(c,p[1],w,curve,.16)
 brush(c,p[2],w*.45,curve,.12)
 brush(c,p[3],.018+w*.046,curve)
 for(let j=0;j<6;j++){
  const start=rand(seed+j)*.53,stop=Math.min(.99,start+.13+rand(j+2)*.41),offset=(rand(seed+45+j)-.38)*w*1.81
  brush(c,p[2+j%2],.008+.024*rand(seed+j),(t,h)=>curve(start+t*(stop-start),h+offset*(1-t)),.09,13)
 }
}
function bolt(c,p,x,y,toX,toY,amp,seed){
 const points=[x,y]
 for(let i=1;i<13;i++){
  const t=i/13,g=amp*sin(PI*t)
  points.push(x+(toX-x)*t+g*(rand(seed+i*5)-.5),y+(toY-y)*t+g*(rand(seed+i)-.5))
 }
 points.push(toX,toY);stroke(c,p[1],.03,points);stroke(c,p[3],.006,points)
}
function leaf(c,x,y,angle,r,p){
 c.save();c.translate(x,y);c.rotate(angle)
 c.fillStyle=p[2];c.beginPath();c.moveTo(-r,0);c.quadraticCurveTo(0,-r*.78,r,0);c.quadraticCurveTo(0,.35*r,-r,0);c.fill()
 c.fillStyle=p[0];c.beginPath();c.moveTo(-r,0);c.quadraticCurveTo(0,-r*.55,r,0);c.fill();c.restore()
}
function scatter(c,p,u,k,budget){
 const count=budget?11:26
 for(let i=0;i<count;i++){
  const q=rand(i+4),f=rand(i+27),v=sat(u*(1+f*.9)-q*.13)
  if(v<=0||v>=1)continue
  const x=.28+q*1.24+(k===1?-.85:1.05)*v*(.6+f),y=-.89+(rand(i*2)-.49)*(.24+2.31*v)+.48*v*v
  const r=(.024+f*.086)*(1-v)
  if(k===1||k===3||k===4)leaf(c,x,y,i+v*6,r,p)
  else{
   c.fillStyle=p[2+(i%2)]
   c.beginPath();c.moveTo(x,y);c.lineTo(x-r*1.9,y+r*(q-.5)*2);c.lineTo(x-r,y-r*.27);c.fill()
  }
 }
}
// Gold feather, carved amethyst, molten fissure, and ocean wake use different
// geometry and profiles, not four copies of a hue-shifted particle emitter.
// All coordinates are local to the fighter, and floor marks are drawn BEHIND actors.
function feather(c,x,y,a,l,p,heat=1){
 c.save();c.translate(x,y);c.rotate(a);c.scale(l,l)
 const g=c.createLinearGradient(-.7,0,.6,0)
 g.addColorStop(0,p[0]+'00');g.addColorStop(.52,p[1]);g.addColorStop(.82,p[2]);g.addColorStop(1,p[3])
 c.fillStyle=g;c.beginPath();c.moveTo(-.72,0)
 c.bezierCurveTo(-.35,-.023,.18,-.27,.67,-.12)
 c.bezierCurveTo(.35,-.03,.27,.095,-.08,.066)
 c.quadraticCurveTo(-.33,.13,-.72,0);c.fill()
 c.strokeStyle=p[3];c.lineWidth=.011;c.globalAlpha*=heat*.72
 c.beginPath();c.moveTo(-.57,0);c.quadraticCurveTo(.02,.022,.58,-.106);c.stroke();c.restore()
}
function crescent(c,x,y,r,tilt,p){
 c.save();c.translate(x,y);c.rotate(tilt)
 c.beginPath();c.moveTo(r*.42,-r*.92)
 c.bezierCurveTo(-r*.94,-r*1.17,-r*1.32,r*.49,-r*.49,r*.91)
 c.quadraticCurveTo(-r*.04,r*1.15,r*.42,r*.92)
 c.bezierCurveTo(-r*.48,r*.65,-r*.67,-r*.69,r*.42,-r*.92);c.closePath()
 const g=c.createLinearGradient(-r,0,r*.2,0);g.addColorStop(0,p[3]);g.addColorStop(.19,p[2]);g.addColorStop(.54,p[1]);g.addColorStop(1,p[0])
 c.fillStyle=g;c.fill();c.restore()
}
function shard(c,x,y,r,angle,p){
 c.save();c.translate(x,y);c.rotate(angle)
 c.beginPath();c.moveTo(0,-r);c.lineTo(r*.49,r*.18);c.lineTo(.09*r,r*.77);c.lineTo(-r*.42,.21*r);c.closePath()
 c.fillStyle=p[1];c.fill();c.beginPath();c.moveTo(0,-r);c.lineTo(.09*r,r*.77);c.lineTo(r*.49,r*.18);c.closePath();c.fillStyle=p[2];c.fill();stroke(c,p[3],.009,[0,-r,.09*r,r*.77]);c.restore()
}
function groundCracks(c,p,span,t,count){
 const fade=sat(1-t),edge=smooth(t*5),x=.11
 if(!fade)return
 c.save();c.globalAlpha*=fade
 glow(c,span*.52,-.014,span*.71,.18,p[1],.51)
 for(let i=0;i<count;i++){
  const a=(i-2)*.24,side=i%2?1:-1,points=[x,-.012],n=7
  for(let j=1;j<=n;j++){
   const k=j/n*edge,dy=(rand(110+j*8+i)-.5)*.16+side*k*.13
   points.push(x+span*k*(.83+rand(i+66)*.27),-.025+dy+sin(k*5.2+a)*.052)
  }
  stroke(c,p[0],.041,points);stroke(c,p[1],.020,points);stroke(c,p[2],.009,points)
  if(t<.54){const tail=points.slice(-4);stroke(c,p[3],.005,tail)}
  const x1=points[6],y1=points[7],xn=x1+span*.19*edge,yn=y1+.1*side*edge
  stroke(c,p[1],.014,[x1,y1,xn,y1-.034*side,xn+span*.08*edge,yn])
 }
 c.restore()
}
function wake(c,p,x,y,r,t,phase){
 if(r<=.01)return
 // Two curved, tapering ribbons form a breaking surface; their inner rims read as foam.
 for(let i=0;i<2;i++){
  const curve=(u,h)=>{
   const a=(u*1.42+phase+i*.67)*PI
   const d=(.65+u*.5)*r
   return [x+d*cos(a),y+d*.19*sin(a)-h]
  }
  brush(c,p[0],.086,curve,.29,36);brush(c,p[1],.052,curve,.18,28)
  brush(c,p[2],.024,curve,.32,25);brush(c,p[3],.008,curve,.28,21)
 }
}
function engravedRing(c,p,x,y,r,theta,opacity,ornate){
 c.save();c.translate(x,y);c.scale(1,.19);c.rotate(theta);c.globalAlpha*=opacity
 const l=.008+(ornate?.004:0)
 for(const j of [.82,1,1.16]){
  const rr=r*j
  c.lineWidth=l;c.strokeStyle=j===1?p[2]:p[1];c.beginPath();c.arc(0,0,rr,0,TAU);c.stroke()
 }
 for(let i=0;i<(ornate?24:12);i++){
  const a=i*TAU/(ornate?24:12),len=i%3===0?.14:.06
  stroke(c,i%3===0?p[3]:p[2],l,[cos(a)*r*.86,sin(a)*r*.86,cos(a)*r*(.86+len),sin(a)*r*(.86+len)])
 }
 if(ornate)for(let i=0;i<4;i++){
  const a=i*PI*.5;c.save();c.rotate(a)
  c.beginPath();c.moveTo(r*.76,0);c.quadraticCurveTo(r*.96,-r*.19,r*1.13,0);c.quadraticCurveTo(r*.96,r*.19,r*.76,0);c.strokeStyle=p[3];c.lineWidth=l;c.stroke()
  c.restore()
 }
 c.restore()
}
function signatureCharge(c,p,k,q,time,low){
 if(k<4)return
 const t=smooth(q),f=.16+.84*t
 c.save();c.globalAlpha*=f
 if(k===4){
  glow(c,-.34,-1.13,.78,.89,p[1],.32*t)
  c.save();c.globalAlpha*=.66
  for(let i=0;i<(low?5:10);i++){
   const side=i%2?-1:1,a=(.16+i*.093)*PI
   feather(c,-.19-side*.57*(1-t*.3)*sin(a),-1.03-.64*cos(a)*(.7+.3*t),side>0?1.15+a:2.6-a,.25+rand(i+111)*.34,p,.5+t*.5)
  }
  c.restore()
 }else if(k===5){
  const r=.43+.25*t,x=-.06,y=-1.55
  engravedRing(c,p,0,-.036,.71+.18*t,q*.36,.76,false)
  glow(c,x,y,r*1.56,r*1.56,p[1],.45*t)
  c.fillStyle='#140e29e8';c.beginPath();c.arc(x,y,r*.88,0,TAU);c.fill()
  c.save();c.globalAlpha*=.68;crescent(c,x,y,r,-.79+t*.65,p);c.restore()
  for(let i=0;i<(low?6:12);i++){
   const a=i*TAU/12+q*1.9
   shard(c,x+cos(a)*r*1.3,y+sin(a)*r*1.16,.045+.04*rand(i),a,p)
  }
 }else if(k===6){
  glow(c,0,-.08,1.17,.19,p[1],.8*t)
  groundCracks(c,p,1.32,.16+.35*t,low?2:4)
  for(let i=0;i<(low?4:8);i++){
   const x=(rand(i+119)-.52)*1.6,height=(.25+rand(i+81)*.72)*f
   const fn=(u,h)=>[x+.09*sin(u*8+q*2)+h,-.03-height*u]
   brush(c,p[0],.13,fn,.65,17);brush(c,p[2],.037,fn,.4,14)
  }
 }else{
  glow(c,-.05,-.82,1.04,1.03,p[1],.32*t)
  engravedRing(c,p,0,-.055,.93+.18*t,-q*.36,.76,true)
  wake(c,p,0,-.055,.97-.2*t,q,q*.65)
  // A faint dragon shadow appears during the gathering tide, with the head
  // resolving only on the forward stroke.
  const a=getInk()
  if(a?.naturalWidth){c.save();c.globalAlpha*=.24*t;c.translate(-.24,-1.0);c.rotate(-.47);c.drawImage(a,0,0,768,512,-1.12,-.65,2.24,1.5);c.restore()}
  // A second rising helix unwinds towards the sword just before the strike.
  c.save();c.globalAlpha*=.66
  for(let i=0;i<(low?2:4);i++){
   const fn=(u,h)=>[sin(u*6.1+i*.52+q*2.2)*(.78-.55*u)+h,-.1-1.81*u*f]
   brush(c,p[0],.08,fn,.18,28);brush(c,p[2],.046,fn,.2,28);brush(c,p[3],.013,fn,.27,24)
  }
  c.restore()
  if(!low)for(let i=0;i<13;i++){
   const a=i*.48+q*2.2;glow(c,cos(a)*.79,-.05+.15*sin(a),.048,.016,p[3],.44)
  }
 }
 c.restore()
}
function signatureEcho(c,p,e,t,low){
 if(e.weapon<4||t>=1)return
 const k=e.weapon,fade=(1-t)**2,span=e.reach||2
 c.save();c.globalAlpha*=fade
 if(k===4){
  for(let i=0;i<(low?5:13);i++){
   const u=rand(i+30),h=rand(i+55)
   feather(c,span*(.18+u*.74)+t*.48,-.27-h*.86-t*(.46+h*.3),-.4-i*.11-t*.61,.14+.19*h,p,.58)
  }
 }else if(k===5){
  const x=span*.54,y=-.061
  glow(c,x,y,1.0+t*.39,.13,p[2],.48)
  for(let i=0;i<(low?5:11);i++){
   const a=i*TAU/11+t*.85;const r=.48+.77*t
   shard(c,x+r*cos(a),y+.13*sin(a)-.21*rand(i)*sin(t*PI),.05+.036*rand(i+89),a+.8,p)
  }
 }else if(k===6){
  groundCracks(c,p,span,t,low?3:6)
  for(let i=0;i<(low?6:16);i++){
   const x=span*(.14+rand(i+44)*.82),rise=(.2+rand(i+101)*.57)*sin(PI*t)
   shard(c,x+(rand(i+13)-.5)*t*1.2,-.036-rise,.038+.068*rand(i),i+t*5,p)
  }
 }else{
  engravedRing(c,p,span*.47,-.07,.95+t*.47,t*.36,.54,true)
  wake(c,p,span*.47,-.07,1.02+t*.78,t,.33+t*.82)
  wake(c,p,span*.55,-.022,.67+t*1.05,t,.82+t*.46)
  // Breaking crest: tapered tongues curl back into the current as fine spray.
  // This is most visible in the first half-second and then vanishes from the floor.
  for(let i=0;i<(low?3:6);i++){
   const side=i%2?1:-1,b=span*.46+side*(.4+rand(i+71)*.69),rise=(.18+rand(i+33)*.38)*sin(PI*Math.min(.91,t*1.8))
   const fn=(u,h)=>[b+side*(.54*u-.21*u*u)+h,-.07-rise*sin(u*PI*.8)]
   brush(c,p[1],.055,fn,.23,19);brush(c,p[2],.024,fn,.3,20);brush(c,p[3],.008,fn,.24,18)
  }
  for(let i=0;i<(low?8:22);i++){
   const a=rand(i+32)*TAU,r=.74+1.24*t
   const x=span*.5+r*cos(a),y=-.07+r*.17*sin(a)-.18*sin(PI*t)*rand(i+7)
   c.fillStyle=i%2?p[2]:p[3];c.beginPath();c.ellipse(x,y,.016+rand(i)*.019,.006+rand(i+2)*.009,a,0,TAU);c.fill()
  }
 }
 c.restore()
}
function release(c,p,e,u,ink,low){
 const k=e.weapon,heavy=e.state==='skill',s=smooth(u/.41),life=1-smooth((u-.28)/.72)
 c.save()
 c.globalAlpha*=life
 const end=e.reach||1.63
 if(e.state==='kick'){
  arc(c,p,.29,-.87,.66+s*.53,.31,2.76,6.25+.58*s,.076,7)
  glow(c,1.19,-1.07,.32,.17,p[3],.4)
  c.restore();return
 }
 if(!heavy){
  const down=e.chain===2||e.form==='kick'||e.form==='flip'||e.form==='lift'
  const flip=e.chain===1?-1:1
  c.save();c.translate(.23,-1.02);c.rotate(down?.94:flip*-.31)
  arc(c,p,.12,0,1.03+s*.34,down?.47:.31,3.06-.51*s,6.49+.48*s,down?.142:.102,e.chain*31)
  c.restore();glow(c,1.11,-1.06,.81,.15,p[2],.54)
  if(!low)scatter(c,p,u,-1,true)
  c.restore();return
 }
 const f=frac(u*1.4)
 glow(c,.93,-.83,1.20,.63,p[1],k<4?.60:.43)
 // Textured pigment is composited inside the moving shock front.
 function accent(tile,x,y,w,h,rot,opacity=1){
  if(!ink?.naturalWidth)return
  c.save();c.globalCompositeOperation='source-over';c.globalAlpha*=opacity
  c.translate(x,y);c.rotate(rot)
  c.scale(.76+.24*s,.72+.28*s)
  c.drawImage(ink,(tile%2)*768,Math.floor(tile/2)*512,768,512,-w*.5,-h*.5,w,h)
  c.restore()
 }
 if(k===0){
  // Iaijutsu: narrow twin cuts with a metal glint.
  for(let i=0;i<2;i++){
   const curve=(t,h)=>[-.39+t*(end+.78+s*.42),-.56-t*.63+i*.107+h-.08*sin(t*PI)]
   brush(c,p[0],.091,curve);brush(c,p[2],.066,curve,.22);brush(c,p[3],.022,curve)
  }
  star(c,end,-1.06,.25*(1-u),p,-.28)
 }else if(k===1){
  // Reversing bamboo strokes.
  for(let i=0;i<3;i++)arc(c,p,.55-i*.15-u*.48,-.95+i*.07,1.23+s*.23,.26+i*.086,3.65-i*.46,6.86+.61*s,.078,i*12)
  for(let i=0;i<9;i++)leaf(c,1.5-i*.209-u*.8,-1.2+.76*sin(i*5.3+u),i+u*5,.05+.057*rand(i),p)
 }else if(k===2){
  // Breaking surf and foam along a crescent.
  arc(c,p,.63,-.92,.87+.32*s,.89+.22*s,-2.65+u*.9,1.68+s*.41,.25,10)
  arc(c,p,.69,-.92,.77+.20*s,.77,1,3.46+u,.116,8)
  for(let i=0;i<(low?6:21);i++){
   const a=1.04+rand(i)*1.91,u1=rand(i+60)*u
   const x=.63+cos(a)*(1.04+u1*.43),y=-.95+sin(a)*(.9-u1*.24)
   glow(c,x,y,.064,.032,p[3],.86)
  }
 }else if(k===3){
  // Two crossing blades, then a red lotus blooming along the floor.
  const sign=e.chain?-1:1
  accent(2,.81+.32*s,-.93,2.42,1.43,sign>0?-.08:.81,.92)
  c.save();c.translate(.96,-.94);c.rotate(-.49*sign)
  arc(c,p,0,0,1.29,.32,2.74,6.2+.77*s,.163,35);c.restore()
  if(e.chain)for(let i=-2;i<=2;i++){
   const a=i*.51
   brush(c,i%2?p[1]:p[2],.136,(t,h)=>[1.42+sin(a)*t*.67+h,-.05-cos(a)*t*(.32+s*.58)],.15)
  }
 }else if(k===4){
  // Phượng Vũ: the wing opens in a fan, then the tips separate like sparks.
  // Use the existing original phoenix silhouette, with articulated flaming feathers.
  accent(1,.65+.60*s,-1.17,3.55,2.2,-.09+u*.15,.88)
  arc(c,p,.77,-.94,1.46+.30*s,.42,3.24,6.8,.15,7)
  c.save();c.globalAlpha*=.68
  for(let j=0;j<(low?6:12);j++){
   const a=j*.145,x=.24+1.46*s-j*.098,y=-.63-.74*sin(a)
   feather(c,x,y,-.52-a*.62+u*.17,.27+sin(a)*.33,p,.86)
  }
  if(!low)for(let j=0;j<7;j++)feather(c,1.74+j*.09+u*.35,-.85-(j%3)*.12-u*.28,-.28-j*.068,.2+rand(j+27)*.18,p,.68)
  c.restore()
 }else if(k===5){
  const x=.66+.26*s,y=-1.06,r=.47+.28*s
  glow(c,x,y,r*1.35,r*1.35,p[1],.61)
  // Khuyết Nguyệt: an eclipse leaves a negative dark center, sharp luminous crescent
  // and curved, orbiting crystal fragments; a narrow blade of violet exits the ring.
  c.fillStyle='#13091f';c.beginPath();c.arc(x,y,r*.84,0,TAU);c.fill()
  accent(3,1.01+.22*s,-1.11,3.13,1.93,-.12+u*.14,.82)
  c.save();c.globalAlpha*=.44;crescent(c,x,y,r,-.55+.4*s,p);c.restore()
  const tilt=-.17
  for(let j=0;j<(low?5:12);j++){
   const a=j*TAU/12+u*1.3,rr=r*(1.29+.17*rand(j+91))
   shard(c,x+rr*cos(a),y+rr*sin(a),.043+.072*rand(j+52),a+tilt,p)
  }
  for(let j=0;j<2;j++)bolt(c,p,x+.25,y-.24+j*.45,end+.35,-1.48+j*.53,.24,90+j+Math.floor(u*9))
  arc(c,p,x,y,r*1.13,r*1.13,PI*.94+f*.15,PI*1.58+f*.17,.055,56)
 }else if(k===6){
  // Phá Trận: a descending red slash drives a line of molten pillars from
  // the floor; black volcanic chips fly away instead of floating radial stars.
  accent(2,.91+.38*s,-.95,3.55,2.34,-.23,.78)
  c.save();c.globalAlpha*=.64
  for(let j=0;j<(low?3:5);j++){
   const x=.27+j*.33+u*.17+rand(j)*.19,h=(.57+j*.185+rand(j+57)*.33)*(.63+.37*s)
   const fn=(t,r)=>[x+t*.30+.11*sin(PI*t*2)-r,-.027-h*t]
   brush(c,p[0],.16,fn,.29,29);brush(c,p[1],.13,fn,.23,28);brush(c,p[2],.056,fn,.24,24);brush(c,p[3],.019,fn,.11,24)
   if(j%2===0)bolt(c,p,x,-.03,x+.24,-h*.92,.16,Math.floor(u*10)+j+112)
  }
  c.restore()
  for(let j=0;j<(low?6:17);j++){
   const x=.34+rand(j+31)*end+u*.39,y=-.10-(.55+rand(j+70)*1.07)*sin(PI*u*.75)
   shard(c,x,y,.05+rand(j)*.085,(j+1)*1.1+u*3,p)
  }
 }else{
  // Bạch Long Xuất Hải: the first strike is a rising dragon, the second a
  // diving white crest. Tail segments undulate while the head remains coherent.
  const j=e.chain,x=.44+.78*s,y=j?-1.15:-1.18,w=3.86,h=2.44
  const tilt=(j?.39:-.34)+u*(j?.14:-.09)
  if(ink?.naturalWidth){
   c.save();c.translate(x,y);c.rotate(tilt);c.globalAlpha*=.97
   const n=low?6:12,sw=768/n
   for(let i=0;i<n;i++){
    const q=(i+.5)/n,tail=(1-q)**1.3
    const dy=.17*tail*sin(q*8-u*6.8)+(j?.032:-.028)*sin(q*PI)
    const dx=-w*.5+i*w/n
    // One-pixel strip overlap avoids hairline seams on high-DPR browsers.
    c.drawImage(ink,i*sw,0,Math.min(sw+1,768-i*sw),512,dx,-h*.5+dy,w/n+.005,h)
   }
   c.restore()
  }
  for(let i=0;i<(low?2:5);i++){
   const fn=(t,h)=>[end+.36-3.15*t,-.61+.12*i-.19*cos(t*9-u*5+i*.42)+h+(j?.17*t:-.18*t)]
   c.save();c.globalAlpha*=.60;brush(c,p[1],.033+i*.007,fn,.32,28)
   brush(c,p[i%2+2],.013+i*.003,fn,.35,26);c.restore()
  }
  arc(c,p,.71,-.78,1.38,.94,j?-.65:2.41,j?1.58:5.64,.084,32)
  if(j){
   c.save();c.globalAlpha*=.44;for(let i=0;i<2;i++)bolt(c,p,1.04+i*.35,-1.92,1.39+i*.17,-.12,.24,Math.floor(u*9)+i+181);c.restore()
   glow(c,end*.83,-.1,.9,.29,p[3],.54)
  }
  if(!low)for(let i=0;i<18;i++){
    const a=rand(i+50)*TAU,d=.35+rand(i+39)*.95+u*.62
    c.fillStyle=i%2?p[2]:p[3];c.beginPath();c.ellipse(1.09+d*cos(a),-1.01+d*.68*sin(a),.031+rand(i+11)*.031,.011,a,0,TAU);c.fill()
  }
 }
 scatter(c,p,u,k,low)
 c.restore()
}
let sharedInk
function getInk(){
 if(!sharedInk&&typeof Image!=='undefined'){
  sharedInk=new Image();sharedInk.src='soul.webp'
 }
 return sharedInk
}
// The legacy same-machine/chapters route has its own simulation and camera;
// use its t/hit progress without driving or mutating its state. Return true
// only if this rare skill was handled; lower rarities retain their own style.
function quietLegacyBlade(c,p,dir,x,y,scale,progress,blade){
 const fixed=blade?.length===2&&blade.every(q=>q?.length>=2&&Number.isFinite(q[0]+q[1]))
 const [g,t]=fixed?blade:[[x+dir*scale*.17,y-scale*1.07],[x+dir*scale*.83,y-scale*1.38]]
 const warm=progress<.96,amount=warm?Math.min(1,progress/.2)*(.38+.42*progress):Math.max(0,1-(progress-.96)/.44)
 const d=Math.hypot(t[0]-g[0],t[1]-g[1]);if(!d)return
 c.save();c.translate(g[0],g[1]);c.rotate(Math.atan2(t[1]-g[1],t[0]-g[0]));c.globalAlpha*=.80*amount
 c.strokeStyle=p[2];c.lineCap='round';c.lineWidth=Math.max(.85,Math.min(2.8,scale*.018))
 c.beginPath();c.moveTo(.04*d,0);c.lineTo((warm?.41:.92)*d,0);c.stroke();c.restore()
}
export function drawLegacyRare(c,{weapon,dir=1,x,y,scale,progress,reduce=false,low=false,chain=0,reach,blade}){
 if(!(weapon>=4&&weapon<=7)||![x,y,scale,progress].every(Number.isFinite)||scale<=0)return false
 if(progress<0||progress>1.4)return true
 const p=paint[weapon],e={weapon,chain,state:'skill',reach:reach||[0,0,0,0,2.46,1.86,2.15,1.92][weapon]}
 if(reduce){quietLegacyBlade(c,p,dir,x,y,scale,progress,blade);return true}
 c.save();c.translate(x,y);c.scale(scale*(dir<0?-1:1),scale);c.globalAlpha*=.84
 if(progress<.96)signatureCharge(c,p,weapon,progress,progress,low)
 if(progress>=.96){
  const t=sat((progress-.96)/.44)
  signatureEcho(c,p,e,t,low)
  release(c,p,e,t,getInk(),low)
 }
 c.restore();return true
}
// A blade leaves one trace in world space. Its outside edge is the path of
// Edge_End. The ink narrows when the edge turns toward the viewer.
const sizes=[.079,.088,.119,.142,.157,.122,.19,.164]
const tails=[.078,.087,.1,.094,.113,.116,.124,.105]
function traceEdge(c,path,reverse){
 const step=reverse?-1:1
 let i=reverse?path.length-1:0
 let x,y
 for(let j=0;j<path.length;j++,i+=step){
  const a=path[i],r=reverse?a.outer:a.inner
  const X=a.x+a.nx*r,Y=a.y+a.ny*r
  if(!j){if(reverse)c.lineTo(X,Y);else c.moveTo(X,Y)}
  else if(j>1)c.quadraticCurveTo(x,y,(x+X)*.5,(y+Y)*.5)
  x=X;y=Y
 }
 c.lineTo(x,y)
}
// Tangents are bounded by the length of the shorter neighbour. This avoids
// loops near an abrupt stop, especially when a short freeze interrupts a cut.
function resample(samples,S,low){
 const path=[]
 for(let i=0;i<samples.length-1;i++){
  const a=samples[i],b=samples[i+1],l=samples[i-1]||a,r=samples[i+2]||b
  const L=Math.hypot(b.x-a.x,b.y-a.y)
  const steps=Math.min(low?4:8,Math.max(2,Math.ceil(L/(.077*S))))
  const A=L/Math.max(.00001,L+Math.hypot(l.x-a.x,l.y-a.y))
  const B=L/Math.max(.00001,L+Math.hypot(r.x-b.x,r.y-b.y))
  for(let j=0;j<steps;j++){
   const t=j/steps,h=t*t*(3-2*t),da=A*t*(1-t)*(1-t),db=B*(t-1)*t*t
   path.push({x:a.x+(b.x-a.x)*h+(b.x-l.x)*da+(r.x-a.x)*db,
     y:a.y+(b.y-a.y)*h+(b.y-l.y)*da+(r.y-a.y)*db,
     rx:a.rx+(b.rx-a.rx)*t,ry:a.ry+(b.ry-a.ry)*t})
  }
 }
 path.push(samples.at(-1))
 return path
}
function silk(c,trace,p,k,S,opacity,low,reduce){
 let distance=0
 for(let i=0;i<trace.length;i++){
  const P=trace[i],b=trace[i-1]
  if(b)distance+=Math.hypot(P.x-b.x,P.y-b.y)
  P.u=distance
 }
 if(distance<.041*S)return
 const speed=sat((distance/S-.04)/.72),w=S*sizes[k]*(.38+.62*speed)
 let prev
 for(let i=0;i<trace.length;i++){
  const P=trace[i],a=trace[i-1]||P,b=trace[i+1]||P
  const dx=b.x-a.x,dy=b.y-a.y,r=Math.max(.001,Math.hypot(dx,dy))
  let nx=-dy/r,ny=dx/r
  if(prev?nx*prev.nx+ny*prev.ny<0:nx*P.rx+ny*P.ry<0){nx*=-1;ny*=-1}
  P.nx=nx;P.ny=ny
  P.flank=Math.abs(dx*P.ry-dy*P.rx)/(r*Math.max(.001,Math.hypot(P.rx,P.ry)))
  const t=P.u/=distance
  const f=smooth(t/.91)*(1-.91*smooth((t-.62)/.38))
  P.w=Math.min(w,.36*Math.hypot(P.rx,P.ry)+S*.025)*f
  P.grain=.52*sin(19*t)+.24*cos(43*t)+.22*sin(65*t)
  prev=P
 }
 // Extra interior samples keep the low-FPS two-point case tapered.
 function band(color,alpha,offset,width,rag=0){
  for(const a of trace){
   a.inner=a.w*offset
   a.outer=a.inner+a.w*width*(1+rag*a.grain)
  }
  c.globalAlpha=opacity*alpha
  c.beginPath();traceEdge(c,trace,false);traceEdge(c,trace,true);c.closePath()
  const A=trace[0],B=trace.at(-1)
  if(!low&&Math.hypot(B.x-A.x,B.y-A.y)>.22*S){
   const ink=c.createLinearGradient(A.x,A.y,B.x,B.y)
   ink.addColorStop(0,color+'00');ink.addColorStop(.28,color+'a0');ink.addColorStop(.7,color)
   c.fillStyle=ink
  }else c.fillStyle=color
  c.fill()
 }
 c.save()
 // Blade ghost: a cut displaces a wafer of air *between its real tip and
 // real guard*. On a thrust, there is no broadside surface; very dark
 // translucent metal dissolves inward, leaving only the silver hairline.
 if(!reduce&&speed>.17){
  const wedge=(start,end,alpha,ink)=>{
   c.beginPath()
   for(let j=0;j<trace.length;j++){const a=trace[j],u=a.u,ease=sin(PI*u)**.71*smooth(a.flank)*start
    c[j?'lineTo':'moveTo'](a.x+a.rx*ease,a.y+a.ry*ease)}
   for(let j=trace.length-1;j>=0;j--){const a=trace[j],u=a.u,ease=sin(PI*u)**.71*smooth(a.flank)*end;c.lineTo(a.x+a.rx*ease,a.y+a.ry*ease)}
   c.closePath();c.fillStyle=ink;c.globalAlpha=opacity*alpha*speed;c.fill()
  }
  wedge(.018,.34,.17,p[0]);wedge(.024,.133,.22,p[1])
  if(!low)wedge(.080,.092,.29,p[2])
 }
 // Scraped-off steel dust stays inside the old trajectory. It never originates at an enemy on a miss.
 if(!reduce&&speed>.14&&trace.length>3)for(let j=0;j<(low?2:4);j++){
  const a=trace[Math.min(trace.length-1,1+Math.floor(j*(trace.length-2)/4))],r=Math.min(.14*S,Math.max(1.35*a.w,.031*S))
  inkCloud(c,a.x+a.nx*r*.4,a.y+a.ny*r*.4,r*1.35,r*.66,Math.atan2(-a.nx,a.ny),.30*opacity*(1-a.u),k,j+1)
 }
 // Cool negative edge stays legible against both hot lanterns and daylight.
 band(p[0],.31,-.10,1.01,.20)
 if(!low&&!reduce)band(p[1],.15,-.34,1.51,.19)
 band(p[1],.47,-.03,.83,.26)
 band(p[2],.69,.015,.28,.20)
 band(p[3],.86,.03,.071)
 if(!reduce){
  if(k===3||k===6){
   band(p[0],.78,.64,.28,.43)
   band(p[2],.54,.79,.047,.29)
  }else if(k===5||k===7){
   band(p[2],.38,-.205,.051,.36)
  }
  if(!low&&k!==0)band(p[3],.28,.51,.039,.49)
  if(!low&&k!==0&&speed>.21){
   // Fine fragments shed from the thinning, inside edge, away from the grip.
   let i=0
   for(const u of [.37,.52,.72]){
    while(i<trace.length-1&&trace[i].u<u)i++
    const s=trace[i]
    const r=s.w*(1.22+.86*sin(10*u)**2),x=s.x+s.nx*r,y=s.y+s.ny*r
    const a=Math.atan2(-s.nx,s.ny),h=s.w*.32
    c.globalAlpha=.75*opacity*speed
    if(k===1||k===3)leaf(c,x,y,a+.32,h,p)
    else if(k===4)feather(c,x,y,a-.22,h*2.7,p)
    else if(k===6){
     c.fillStyle=p[2];c.beginPath();c.moveTo(x,y);c.lineTo(x+s.ny*h*2,y-s.nx*h*2);c.lineTo(x+s.nx*h*.65,y+s.ny*h*.65);c.fill()
    }else{
     c.fillStyle=p[3];c.beginPath();c.ellipse(x,y,h*.71,h*.21,a,0,TAU);c.fill()
    }
   }
  }
 }
 c.restore()
}
function edgeTrail(c,v,a,point,history,clock,reduce,low,S){
 const k=a.weapon
 const state=a.state,skill=state==='skill'
 const life=tails[k]*(reduce?.57:1)
 const cutoff=clock-(state==='cut'?Math.min(life,a.t-a.hit*.29):life)
 const list=history.points
 // Keep the sample bracketing the tail. Dropping it before interpolation
 // erased whole cuts on slower devices, particularly with reduced effects.
 while(list.length>1&&list[1].time<=cutoff)list.shift()
 const world=!!(point.bladeWorld&&v.project)
 // In a rush the hip travels much faster than the sword swings. Sample
 // in the runner's frame so travel alone cannot draw a cut through the back.
 const rush=state==='rush'
 const origin=rush?(world?[a.x,a.z]:point.base||[0,0]):null
 if(!rush&&history.rush)list.length=0
 history.rush=rush
 const tag=state+':'+a.chain+':'+k+':'+world
 // Keep a single pre-release sample when the input landed between
 // frames. Clip the visible tail to the start of the actual blade sweep.
 if(state==='cut'&&a.t<=a.hit*.29){
  const [base,tip]=world?point.bladeWorld:point.blade
  list.length=0;list.push({base,tip,time:clock})
  history.tag=tag;history.sampleTime=a.t
  return
 }
 const finish=history.tag===tag&&list.length===1&&history.sampleTime<a.hit&&a.t<a.hit+.135
 const active=state==='cut'&&a.t>a.hit*.29&&(a.t<a.hit+.083||finish)||
  skill&&a.t>a.hit-Math.min(.16,a.hit*.46)&&a.t<a.hit+.069||
  state==='rush'&&a.t>a.wind&&(!a.done||a.t<.1)||
  state==='lift'&&a.t<a.duration*.76
 if(active){
  if(tag!==history.tag||a.t<history.sampleTime)list.length=0
  history.tag=tag;history.sampleTime=a.t
  let [base,tip]=world?point.bladeWorld:point.blade
  if(rush){
   base=[base[0]-origin[0],base[1]-origin[1],base[2]]
   tip=[tip[0]-origin[0],tip[1]-origin[1],tip[2]]
  }
  const last=list.at(-1)
  if(!last||clock-last.time>.005){
   const dt=last?clock-last.time:0
   if(last){
    const travel=Math.hypot(tip[0]-last.tip[0],tip[1]-last.tip[1],world?tip[2]-last.tip[2]:0)
    if(dt>.125||travel>(world?1:S)*Math.min(2.8,1.6+dt*13))list.length=0
   }
   list.push({base,tip,time:clock})
   if(list.length>24)list.shift()
  }
 }else history.tag=null
 if(list.length<2)return
 const trace=[]
 for(let i=0;i<list.length;i++){
  const s=list[i],next=list[i+1]
  let tip=s.tip,base=s.base
  if(i===0&&s.time<cutoff){
   const f=(cutoff-s.time)/(next.time-s.time)
   tip=tip.map((x,j)=>x+(next.tip[j]-x)*f)
   base=base.map((x,j)=>x+(next.base[j]-x)*f)
  }
  if(rush){
   base=[base[0]+origin[0],base[1]+origin[1],base[2]]
   tip=[tip[0]+origin[0],tip[1]+origin[1],tip[2]]
  }
  const [x,y,,d]=world?v.project(...tip):tip
  const [X,Y,,D]=world?v.project(...base):base
  if(world&&(d<.45||D<.45)){list.length=0;return}
  const prev=trace.at(-1)
  if(prev){
   const len=Math.hypot(x-prev.x,y-prev.y)
   if(len>S*2.8){list.length=0;return}
   if(len<S*.005)continue
  }
  trace.push({x,y,rx:X-x,ry:Y-y})
 }
 if(trace.length<2)return
 const fade=1-smooth((clock-list.at(-1).time)/(life*.67))
 if(!fade)return
 silk(c,resample(trace,S,low),mineral[k],k,S,fade*(skill?.64:reduce?.51:.85),low,reduce)
}
// Heel drag and the forward skid are drawn on the ground, from real travel.
function sweepFloor(back,v,a,history,q,low){
 if(!v.project)return
 const k=a.weapon
 const kick=a.state==='kick'
 if(!kick&&k!==1&&k!==2&&k!==5&&k!==6&&k!==7)return
 const p=mineral[k]
 const {x,z}=history.origin,[X,Y,S,D]=v.project(x,z,.025)
 const [x1,y1,,d]=v.project(a.x,a.z,.025)
 if(d<.4||D<.4)return
 const dx=x1-X,dy=y1-Y,L=Math.hypot(dx,dy)
 back.save()
 if(kick){
  // Ground contact only. The heel burst already marks the actual impact.
  const t=sat((a.t/a.hit-.44)/.81)
  if(t>0&&t<1&&L>.015*S){
   back.translate(x1,y1);back.rotate(Math.atan2(-dy,-dx))
   back.globalAlpha=.5*sin(t*PI)
   for(let j=-1;j<=1;j++){
    const path=(u,h)=>[L*u*.94,j*S*.126*t*u+h]
    brush(back,j===0?p[3]:p[2],.022*S,path,.51,11)
   }
  }
 }else if(k===6){
  back.translate(x1,y1);back.scale(S*(a.screen||a.dir),S)
  back.globalAlpha=.8*smooth(q*2.5)*(1-smooth((a.t-a.hit)/.22))
  groundCracks(back,p,1.28,.09+.21*q,low?2:4)
 }else if(k===7&&!a.done){
  if(L>.011*S)for(let j=0;j<(low?2:4);j++){
   const t=(j+.25)/4,r=S*(.13+.16*t)
   inkCloud(back,x1-dx*t,y1-dy*t,r*1.35,r*.31,Math.atan2(dy,dx),.48*(1-t)*sin(q*PI),0,j+2)
  }
 }else if(L>S*.036){
  back.translate(X,Y);back.rotate(Math.atan2(dy,dx))
  const f=a.done?1-smooth((a.t-a.hit)/.29):1
  back.globalAlpha=.63*f
  brush(back,p[1],S*.034,(t,h)=>[L*t,h+.008*S*sin(t*7)],.38,14)
  brush(back,p[3],S*.013,(t,h)=>[L*t,h+.008*S*sin(t*7)],.08,14)
  if(k===1&&a.done)for(let i=0;i<(low?3:7);i++){
   const t=frac((a.t-a.hit)*3.2+rand(i))
   leaf(back,L*t,S*(rand(i+22)-.5)*.44*t,t*3+i,S*.038*sin(PI*t),p)
  }
 }
 back.restore()
}
function windup(c,back,v,a,point,history,S,low,reduce){
 const k=a.weapon,p=mineral[k],q=sat(a.t/a.hit)
 if(history.move!==a.state||!history.origin||a.t<history.last||history.chain!==a.chain)history.origin={x:a.x,z:a.z}
 history.last=a.t;history.chain=a.chain;history.move=a.state
 if(!reduce)sweepFloor(back,v,a,history,q,low)
 if(a.done||a.state==='kick')return
 const [[x,y],[X,Y]]=point.blade,d=Math.hypot(X-x,Y-y)
 if(d<.03*S||d>1.85*S)return
 const tilt=Math.atan2(Y-y,X-x)
 c.save();c.translate(x,y);c.rotate(tilt)
 // A single, brief specular sweep, always on the visible blade.
 const f=smooth(q*.99),hot=.22+.74*f
 c.globalAlpha=hot
 const t=.18+.78*f,r=.012*S
 if(!reduce){
  const g=c.createLinearGradient(0,0,d,0)
  g.addColorStop(0,p[1]+'00');g.addColorStop(t,p[2]);g.addColorStop(1,p[3])
  brush(c,g,r*1.65,(u,h)=>[d*u,h-.77*r],.04,14)
  glow(c,t*d,0,.124*S,.036*S,p[2],hot*.7)
 }
 stroke(c,p[3],Math.max(.65,S*.005),[d*.14,0,d,0])
 if(!reduce&&k===4){
  for(let j=0;j<(low?3:6);j++){
   const u=frac(j*.171+q*.4)
   c.globalAlpha=.81*sin(PI*u)
   feather(c,d*(.38+.61*u),-S*(.11+.27*sin(PI*u))*(1-q*.77),-.69+.43*u,.28*S*(.41+.54*f),p)
  }
 }else if(!reduce&&k===5){
  c.globalAlpha=.76*sin(PI*q)
  crescent(c,d*.57,-S*.063,S*(.135+.124*sin(PI*q)),1.74+.67*f,p)
 }else if(!reduce&&k===7&&!a.form){
  const bend=(a.chain?-.1:.145)*S*sin(PI*q)
  for(let j=0;j<2;j++){
   const curve=(u,h)=>[d*u,(j?-.43:1)*bend*sin(PI*u)+h]
   brush(c,p[1],S*.028,curve,.15,17);brush(c,p[2],S*.012,curve,.23,17)
  }
 }
 c.globalAlpha=.92
 glow(c,d,0,S*(.039+.103*f),S*(.039+.103*f),p[2],hot)
 if(!reduce&&q>.73){
  const w=.027*S*smooth((q-.73)/.18)
  stroke(c,p[3],r*.58,[d,-w,d,w])
 }
 c.restore()
}
export function swordEffects(){
 let list=[]
 const traces=new Map(),ink=getInk(),contact=contactInk()
 return {
  clear(){list=[];traces.clear();contact.clear()},
  contact(e,actor,ownPoints,opponentPoints){return contact.add(e,actor,ownPoints,opponentPoints)},
  strike(e,actor){
   if(actor.radius&&e.state==='cut')return // Visible edge already paints the actual stroke.
   // Max simultaneous transient count protects fast restarts and multi-hit chains.
   const active=e.state==='skill'?[.51,.51,.51,.53,.57,.63,.66,.69][e.weapon]:.244
   const life=e.state==='skill'?[.51,.51,.51,.53,.72,.86,1.03,1.15][e.weapon]:active
   list.push({...e,age:0,x:actor.x,z:actor.z,dir:actor.screen||actor.dir,active,life})
   if(list.length>12)list.splice(0,list.length-12)
  },
  draw(c,back,v,actors,points,dt,time,reduce,low){
   for(const a of actors){
    const pv=v.project?.(a.x,a.z,.8),S=pv?Math.min(pv[2],v.scale*1.4):v.scale
    const point=points[a.id]
    if(!point||pv&&pv[3]<.45){traces.delete(a.id);continue}
    let history=traces.get(a.id)
    if(!history)traces.set(a.id,history={points:[],clock:0})
    // The first frozen frame already contains the pose that made contact.
    // Capture just its elapsed swing, then keep the trail still in hit-stop.
    const elapsed=v.freeze>0||a.hitStop>0?history.tag?Math.min(dt,a.t-history.sampleTime):0:dt
    history.clock+=Math.max(0,elapsed)
    if(a.state==='charge')drawCharge(c,back,v,a,point,mineral[a.weapon],reduce,low)
    movingInk(c,back,v,a,point,history,S,low,reduce,mineral[a.weapon])
    if(a.state==='skill')windup(c,back,v,a,point,history,S,low,reduce)
    else history.origin=null
    if(a.state==='kick'){history.points.length=0;history.tag=null}else edgeTrail(c,v,a,point,history,history.clock,reduce,low,S)
   }
   for(const e of list){
    const pv=v.project?.(e.x,e.z,.8),scale=pv?Math.min(pv[2],v.scale*1.4):v.scale
    if(pv&&pv[3]<.35){e.age+=Math.max(0,dt);continue}
    const t=sat(e.age/e.life),p=paint[e.weapon],pt=v.projectGround(e.x,e.z)
    let length=1,drop=0
    if(e.state==='skill'&&v.project&&e.ux!=null){
     const d=e.span||e.reach,goal=v.project(e.x+e.ux*d,e.z+e.uz*d)
     length=Math.max(1,Math.abs(goal[0]-pt[0])/(scale*1.94))
     drop=(goal[1]-pt[1])/(scale*1.94)
    }
    if(e.state==='skill'){
     back.save();back.translate(...pt);back.transform(scale*e.dir*length,scale*drop,0,scale,0,0)
     back.globalAlpha=(reduce?.28:.78)*(1-t)
     if(e.weapon>=4&&!reduce)signatureEcho(back,p,e,t,low)
     else{
      glow(back,1,-.038,1.84,.31,p[2],.67)
      for(let i=0;i<3;i++)arc(back,p,1,-.05,.58+t*1.04,.14+.11*t,i*2.1+t*3,i*2.1+t*3+1.81,.111,i)
     }
     back.restore()
    }
    if(e.age<e.active){
     c.save();c.translate(...pt);c.transform(scale*e.dir*length,scale*drop,0,scale,0,0)
     c.globalAlpha=reduce?.37:e.state==='skill'?.93:.81
     release(c,p,e,sat(e.age/e.active),ink,low||reduce);c.restore()
    }
    e.age+=Math.max(0,dt)
   }
   contact.draw(c,back,v,dt,reduce,low)
   if(list.length)list=list.filter(e=>e.age<e.life)
  }
 }
}
