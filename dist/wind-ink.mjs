// Short, world-anchored marks made by the feet. All distances are in metres.
// Each ribbon is rebuilt from its path in the current view, never screen history.
import {inkCloud} from './pressure.mjs'
const {sin,cos,PI,min,max,hypot,abs,sqrt}=Math
const sat=x=>min(1,max(0,x)),ease=x=>sat(x)**2*(3-2*sat(x))
const dice=Array.from({length:73},(_,i)=>{const a=sin(i*31.4+5.41)*9457;return a-Math.floor(a)})
const themes=[
 // edge width, curl frequency, undulation, broken edge
 [.78,3,.018,.09],[.89,5,.07,.19],[.9,4,.045,.19],[1.09,6,.099,.48],
 [1.12,4,.113,.35],[.96,7,.081,.27],[1.26,8,.078,.57],[1.18,5,.118,.28]
]
function aura(c,x,y,s,p,alpha,flat){
 if(alpha<.02||s<1)return
 c.save();c.translate(x,y);c.scale(s,s*flat)
 const g=c.createRadialGradient(0,0,0,0,0,1)
 g.addColorStop(0,p[3]);g.addColorStop(.22,p[2]+'ca');g.addColorStop(.6,p[1]+'49');g.addColorStop(1,p[1]+'00')
 c.globalAlpha=alpha;c.globalCompositeOperation='lighter';c.fillStyle=g
 c.fillRect(-1,-1,2,2);c.restore()
}
// Width is normal to the projected tangent. Taper both ends even when the
// near plane cuts the path. Stay narrow if the motion is toward the viewer.
function ribbon(c,v,p,k,path,width,alpha,n,detail,mask){
 if(alpha<.023)return
 const q=[]
 let length=0
 for(let i=0;i<=n;i++){
  const a=path(i/n)
  if(a[3]<.54||a[2]>min(1600,(v.h||720)*.93))break
  const prev=q.at(-1)
  if(prev){
   const l=hypot(a[0]-prev[0],a[1]-prev[1])
   if(l<.52)continue
   length+=l
  }
  a[4]=length
  q.push(a)
 }
 if(q.length<3||length<3)return
 const [power,,,grain]=themes[k]
 let last
 for(let i=0;i<q.length;i++){
  const a=q[i],u=a[4]/length,aa=q[max(0,i-1)],b=q[min(q.length-1,i+1)]
  const dx=b[0]-aa[0],dy=b[1]-aa[1]
  const flip=last&&(last[5]*dy-last[6]*dx)<0?-1:1
  const fade=mask?ease((hypot((a[0]-mask.x)/mask.r,(a[1]-mask.y)/mask.h)-.98)*2.84):1
  const r=fade*flip*min(length*.17,power*width*a[2])*sqrt(max(0,sin(u*PI)))*(.46+u*.74)/max(.1,hypot(dx,dy))
  a[5]=dy*r;a[6]=-dx*r;a[7]=1+grain*(.78*sin(28*u)+.22*sin(67*u))
  last=a
 }
 function layer(a,b,color,heat,texture=false){
  c.beginPath()
  for(const pt of q)c.lineTo(pt[0]+pt[5]*a,pt[1]+pt[6]*a)
  for(let j=q.length-1;j>=0;j--){
   const pt=q[j],r=texture?b*pt[7]:b
   c.lineTo(pt[0]+pt[5]*r,pt[1]+pt[6]*r)
  }
  c.closePath();c.globalAlpha=sat(heat*alpha);c.fillStyle=color;c.fill()
 }
 layer(-.59,1.13,p[0],.78,true)
 layer(-.48,.86,p[1],.94,true)
 layer(-.42,.23,p[2],1)
 if(detail){
  layer(-.3,-.09,p[3],1)
  // A detached, torn secondary lick on the outside of the longest curves.
  if(length>42&&width>.04){
   c.beginPath()
   for(const dir of [1,-1]){
    for(let j=0;j<q.length;j++){
     const pt=q[dir===1?j:q.length-1-j],u=pt[4]/length
     const bend=sin(PI*u)
     const offset=1.08+(.67-u*.46)*bend+.17*dir*bend*pt[7]
     c.lineTo(pt[0]+pt[5]*offset,pt[1]+pt[6]*offset)
    }
   }
   c.closePath();c.globalAlpha=alpha*.69;c.fillStyle=p[1];c.fill()
  }
  if(k>2)layer(.42,.59,p[2],.7,true)
 }
}
// Each sword leaves a distinct broken edge: steel needles, bamboo blades,
// ice chips, lotus petals, plumage, moon sickles, embers and curved sea spray.
function flakes(c,v,p,k,at,t,alpha,low){
 if(alpha<.04)return
 const n=low?6:13
 for(let pass=0;pass<2;pass++){
  c.beginPath()
  for(let i=pass;i<n;i+=2){
   const u=(dice[i+14]+t)%1
   const [x,y,s,d,theta]=at(u,dice[i],dice[i+35],i)
   if(d<.57||s>1500)continue
   const size=min(s,350)*(.039+.079*dice[i+51])*sqrt(max(0,sin(u*PI)))
   if(size<.54)continue
   const X=cos(theta)*size,Y=sin(theta)*size
   c.moveTo(x-X,y-Y)
   if(k===1||k===3||k===4||k===7){
    const r=k===3?.98:k===7?.77:.48
    c.quadraticCurveTo(x-Y*r,y+X*r,x+X,y+Y)
    if(k===4)c.lineTo(x+.38*X+.23*Y,y+.38*Y-.23*X)
    c.quadraticCurveTo(x+Y*(k===7?-.44:.3),y-X*(k===7?-.44:.3),x-X,y-Y)
   }else if(k===5){
    c.bezierCurveTo(x-X-Y,y-Y+X,x+X-Y,y+Y+X,x+X,y+Y)
    c.quadraticCurveTo(x-.75*Y,y+.75*X,x-X,y-Y)
   }else{
    const r=k===2?.51:k===6?.35:.13
    c.lineTo(x+.17*X-Y*r,y+.17*Y+X*r);c.lineTo(x+X,y+Y)
    c.lineTo(x+.14*Y,y-.14*X)
   }
   c.closePath()
  }
  c.fillStyle=p[pass?3:2];c.globalAlpha=sat(alpha*(pass?.9:1));c.fill()
 }
}
function protect(c,v,point,S){
 if(!point.head||!point.base||!v.w||!v.h)return
 const [x,y]=point.head,[X,Y]=point.base
 const cx=x*.72+X*.28,cy=y*.72+Y*.28
 const r=.235*S+abs(X-x)*.32,h=.19*S+abs(Y-y)*.29
 c.beginPath();c.rect(0,0,v.w,v.h)
 c.moveTo(cx+r,cy);c.ellipse(cx,cy,r,h,0,0,2*PI)
 c.clip('evenodd')
 return {x:cx,y:cy,r,h}
}
// Reproject the actual rig history to avoid apparent movement on camera pans.
function follow(c,v,p,k,points,time,S,mask,width,alpha,low,detail){
 const path=[]
 for(const q of points){
  if(q.at<time-.17)continue
  const base=q.pose?v.project(...q.pose):[q.foot[0],q.foot[1],S,2]
  if(base[3]>.55)path.push(base)
 }
 if(path.length>1){
  // A small binomial filter keeps the physical ankle path continuous when
  // a large quarter-turn spans only two rendered frames. Pin both ends.
  const soft=path.map((a,i)=>!i||i===path.length-1?a:a.map((n,j)=>.5*n+.25*(path[i-1][j]+path[i+1][j])))
  const interp=f=>{
   const u=(path.length-1)*f,i=min(path.length-2,Math.floor(u)),r=u-i
   const A=soft[i],B=soft[i+1],C=soft[max(0,i-1)],D=soft[min(path.length-1,i+2)]
   const blend=j=>A[j]+(B[j]-A[j])*ease(r)+.5*r*(1-r)*((1-r)*(B[j]-C[j])-r*(D[j]-A[j]))
   return [blend(0),blend(1),blend(2),blend(3)]
  }
  ribbon(c,v,p,k,interp,width,alpha,low?15:28,detail,mask)
 }
 return path
}
// The attacking ankle is the right one on this rig. Sample only the
// extension: drawing the return arc would tell the opponent it hits twice.
function heel(back,v,p,k,a,spot,h,S,low,reduce){
 const t=a.t/a.hit,foot=spot.feetWorld?.[0]
 // Bare-foot contact has no sword pigment, ankle arc or guessed hit. Only the planted shoe
 // displaces floor dust on extension. The resolved hit is handled by contactInk.
 if(!foot||t<.37||t>1.34)return
 const lift=(1-ease((t-1.04)/.30))*ease((t-.37)/.44),n=reduce?1:low?2:3
 for(let j=0;j<n;j++){
  const f=(j+.33)/n,z=(t-.37)*(.12+.24*f),side=(j%2?1:-1)*z*.29
  const pt=v.project(foot[0]-a.ux*z-a.uz*side,foot[1]-a.uz*z+a.ux*side,.025+.037*f)
  if(pt[3]<.54)continue
  const r=Math.min(28,pt[2]*(.075+.10*f));inkCloud(back,pt[0],pt[1],r*1.62,r*.35,.17*sin(6*j),lift*(.39-.13*f),0,j+3)
 }
}

function pressure(c,v,p,k,a,spot,S,low){
 const u=a.t/a.hit
 if(u<.22||u>1||a.done||!spot.blade)return
 const [root,tip]=spot.blade
 const dx=tip[0]-root[0],dy=tip[1]-root[1],len=hypot(dx,dy)
 if(len<.15*S||len>1.6*S)return
 c.save()
 protect(c,v,spot,S)
 const theta=Math.atan2(dy,dx)
 const fade=ease((u-.22)*1.8)*(1-ease((u-.91)/.09))
 const charge=ease((u-.22)/.78)
 flakes(c,v,p,k,(t,q,r)=>{
  const toward=1-t
  const a=theta+q*6.28+t*.9
  const d=S*(.24+.4*r)*toward
  return [root[0]+dx*(.54+.44*charge)+cos(a)*d,root[1]+dy*(.54+.44*charge)+sin(a)*d,S,1,a-.3]
 },u*1.35,fade,low)
 c.restore()
}
export function movingInk(c,back,v,a,spot,h,S,low,reduce,p){
 if(!v.project||!spot.feet||!spot.base||!S)return
 const k=a.weapon
 if(a.state==='kick'){heel(back,v,p,k,a,spot,h,S,low,reduce);return}
 else h.heel=null
 const charge=a.state==='skill'&&!a.done
 if(charge&&!reduce)pressure(c,v,p,k,a,spot,S,low)
 const roll=a.state==='flip',slip=a.state==='slip',rush=a.state==='rush'&&a.whoosh&&!a.done
 const walking=a.state==='idle'&&a.run>.35&&a.walk>.1
 const vx=roll||slip?a.dx:rush?a.ux:charge?a.ux:a.stepX,vz=roll||slip?a.dz:rush?a.uz:charge?a.uz:a.stepZ
 const speed=hypot(vx,vz)
 const run=walking&&speed>3.6
 const distance=hypot(a.x-h.X,a.z-h.Z)
 if(distance>3.6||h.weapon!==k)h.marks=[]
 h.X=a.x;h.Z=a.z;h.weapon=k
 const moving=run||roll||slip||rush||charge
 const u=roll||slip?a.t/a.duration:charge?a.t/a.hit:0
 const mode=run?'run':a.state
 if(!roll||reduce||a.t<h.t)h.roll=null
 // Two brief skid marks under the sandals separate a guarded rush from
 // evasive travel. The wall can stop the slide short of its intended end.
 if(a.state==='recoil'&&a.slide&&!reduce){
  const dx=a.x-a.slide.x,dz=a.z-a.slide.z,length=hypot(dx,dz)
  const alpha=(1-ease(a.t/a.duration))*ease(length/.29)
  if(alpha>.04){
   back.save()
   for(let j=0;j<2;j++){
    const foot=spot.feetWorld?.[j]
    if(!foot||foot[2]>.26)continue
    const path=t=>v.project(foot[0]-dx*(1-t),foot[1]-dz*(1-t),.022+.083*(1-t)**4)
    ribbon(back,v,p,k,path,.05,alpha,low?8:12,!low)
    const [x,y,s,d]=path(1)
    if(d>.54&&s<700)aura(back,x,y,.27*s,p,.61*alpha,.39)
   }
   back.restore()
  }
 }
 if(!moving||!(speed>.01)||reduce){
  h.mode=null
  if(reduce)h.marks=[]
 }else{
  const ux=vx/speed,uz=vz/speed
  const fast=run?sat((speed-4.9)/2.5):1
  const changed=h.mode!==mode||h.fast<.48&&fast>=.48||h.ux*ux+h.uz*uz<.5||a.t<h.t
  if(changed)h.start=h.clock
  const beat=run?Math.floor(a.step*2):rush?Math.floor(a.swept*1.1):roll&&u>.82?1:0
  if(!charge&&(changed||beat!==h.beat)){
   const side=run?(beat?1:-1):0
   const foot=run?spot.feetWorld?.[beat]:null
   const x=foot?.[0]??a.x,z=foot?.[1]??a.z
   h.marks.push({x,z,ux,uz,side,time:h.clock,fast,seed:dice[(h.marks.length+beat)%17],power:changed||roll||slip,life:run?.24:.32})
   if(h.marks.length>5)h.marks.shift()
  }
  Object.assign(h,{mode,beat,fast,ux,uz,t:a.t})
  const [,freq,wave]=themes[k]
  const boost=1-ease((h.clock-h.start)/.29)
  const power=roll||slip?sin(u*PI):charge?ease((u-.18)*1.5):rush?ease(a.swept/.56):.44+.4*fast+.16*boost
  const pos=(d,y,r)=>v.project(a.x+d*ux-r*uz,a.z+d*uz+r*ux,y)
  c.save();const mask=protect(c,v,spot,S)
  if(roll&&spot.feetWorld){
   // The two ankles do not travel around the same circle during a vault.
   // Follow both at their own height, including during a turn at the apex.
   if(!h.roll||changed)h.roll=[[],[]]
   for(let j=0;j<2;j++){
    const samples=h.roll[j]
    if(!samples.length||a.t-samples.at(-1).at>.006){
     samples.push({at:a.t,pose:spot.feetWorld[j]})
     if(samples.length>18)samples.shift()
    }
    follow(c,v,p,k,samples,a.t,S,mask,j?.075:.042,power*.94,low,!low)
   }
  }else if(slip||roll){
   // A release at the feet, a curved airborne stroke, then a separate landing.
   for(const sign of [-1,1]){
    const len=roll?min(speed*ease(u),1.83):.7
    if(len<.24)continue
    const curve=t=>{
     const rise=roll?sin(PI*sat(u-.51*(1-t))):sin(PI*t)
     const y=roll?.16+rise*(1.29+.32*sign):.045+t*1.43
     return pos(-len*(1-t)-.32*rise,y,sign*(.16+.31*rise)+wave*sin(5*t))
    }
    ribbon(c,v,p,k,curve,sign>0?.065:.037,power*.96,low?12:20,true,mask)
   }
  }else if(rush||charge||run){
   // Accelerating runners carry the stronger, raised slipstream. The
   // stationary sword-prime uses inward gusts; travel is never faked.
   for(const sign of [-1,1]){
    const sideStep=run?.5+.5*sign*sin(2*PI*a.step):.5+sign*.31
    const len=rush?min(a.swept,2.8):charge?.86+u*.32:.56+.77*fast+.37*boost+.22*sideStep
    if(len<.24)continue
    const curve=t=>{
     const l=1-t,bend=sin(t*PI),spiral=sin(freq*t+h.clock*6)*wave*bend
     const r=charge?sign*(.76*l+.23+.09*bend):sign*(.15+(.18+sideStep*.24)*l+.065*bend+spiral)
     const height=charge?.045+.3*t*t+.18*bend:rush?.19+.33*t+.28*sideStep+.13*bend+spiral:.14+.14*sideStep+.22*fast*t+.13*l*l+spiral
     return pos(-l*len-.09,height,r)
    }
    ribbon(c,v,p,k,curve,rush?.066:charge?.031:.028+.022*fast,power*(rush?.96:charge?.88:.82),low?11:18,!low||rush,mask)
   }
  }
  c.restore()
 }
 const marks=h.marks
 if(!marks?.length)return
 back.save()
 for(let j=marks.length-1;j>=0;j--){
  const r=marks[j],u=(h.clock-r.time)/r.life
  if(u>=1){marks.splice(j,1);continue}
  const {x,z,ux,uz,side,fast}=r
  const pos=(d,y,b)=>v.project(x+d*ux-b*uz,z+d*uz+b*ux,y)
  const [anchorX,anchorY,s,d]=pos(0,.02,0)
  if(d<.65||s>700)continue
  const strength=(1-u)**1.6*(r.power?1:.44+.29*fast)
  const sideSign=side||1
  aura(back,anchorX,anchorY,.49*s,p,strength*.68,.23)
  const spread=.16+.6*sqrt(u),drift=(.24+.58*u)*(r.power?1.45:.84)
  const sides=r.power?[-1,1]:[sideSign]
  for(const sign of sides){
   ribbon(back,v,p,k,t=>pos(-drift*(1-t),.026+.1*(1-t)**3,sign*(spread*(1-t)+.13*sin(t*PI))),
    .051,strength,low?6:9,false)
  }
  if(!low||r.power)flakes(back,v,p,k,(w,q,b)=>{
   const offset=(q-.5)*1.6*spread,dist=drift*(.24+b+.28*r.seed)
   const [X,Y,s,d]=pos(-dist,.07+(.14+.39*w)*sin(u*PI),offset)
   return [X,Y,s,d,Math.atan2(Y-anchorY,X-anchorX)+.63*u]
  },0,strength,low)
 }
 back.restore()
}
