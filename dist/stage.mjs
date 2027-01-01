// A pinhole camera on an orbit around the midpoint. The canvas scenery,
// the skinned models, ground marks and the fallback share this projection.
import {gap,RADIUS} from './rush.mjs'
import {smooth} from './combat.mjs'
import {bladeAt} from './blade-contact.mjs'
const {sin,cos,PI,max,min}=Math
export function track(v,m,dt,shot){
 const [a,b]=m.pair,d=gap(a,b),{w,h}=v,portrait=w/h<.83
 const f=smooth((d-1.55)/7)
 const diff=Math.atan2(b.z-a.z,b.x-a.x)
 const rush=m.pair.some(p=>p.state==='rush')
 const yaw=shot.yaw||0
 // Follow the closest orientation of the duel axis, so crossing never whips the camera 180°.
 const target=diff-(.12+f*(portrait?1.04:.74))
 const offset=.5*Math.atan2(sin(2*(target-yaw)),cos(2*(target-yaw)))
 const k=1-Math.exp(-dt*7)
 shot.yaw=shot.yaw==null?target:yaw+(m.cinema||d<.83?0:offset*k)
 const c=cos(shot.yaw),s=sin(shot.yaw)
 const X=(x,z)=>x*c+z*s,Z=(x,z)=>z*c-x*s
 const dx=Math.abs(X(b.x-a.x,b.z-a.z)),dz=Math.abs(Z(b.x-a.x,b.z-a.z))
 const mid=(a.x+b.x)*.5,depth=(a.z+b.z)*.5
 const tilt=.131+f*.114+min(.12,dz*.017)-v.zoom*.045
 const distance=6.3+d*.96+dz*.61
 const pad=m.pair.some(a=>a.state==='flip')?.41:0
 const scale=min(h/(3.31+pad+dz*tilt*1.4-v.zoom*.52),w/(dx+2.68+dz*.19-v.zoom*.37))
 const goal=scale*(1-.5*dz/distance)
 shot.scale=shot.scale==null?goal:min(goal*1.09,shot.scale+(goal-shot.scale)*(1-Math.exp(-dt*(rush?5:10))))
 const mag=shot.scale*(1+v.shake),focus=.89+pad*.2
 const pitch=tilt,ct=cos(pitch),st=sin(pitch)
 const lens=distance*mag
 const oy=h*(portrait?.545:.536+.075*f)+v.shake*h*sin(m.clock*97)
 const ox=w*.5+v.shake*w*cos(m.clock*119)
 const ahead=(x,z)=>Z(x-mid,z-depth)
 function project(x,z,y=0){
  const r=ahead(x,z),up=y-focus,depthCam=max(.6,distance+r*ct-up*st)
  const sc=lens/depthCam
  return [ox+X(x-mid,z-depth)*sc,oy-(r*st+up*ct)*sc,sc]
 }
 Object.assign(v,{mid,depth,scale:mag,distance,tilt,c,s,ahead,project,focus,ox,oy,lens,
  projectGround:(x,z)=>project(x,z).slice(0,2),scaleAt:(x,z)=>project(x,z)[2]})
 for(const p of m.pair){
  const op=m.pair[1-p.id]
  const dir=(p.state==='rush'||m.pass)&&p.ux!=null?X(p.ux,p.uz):X(op.x-p.x,op.z-p.z)
  if(Math.abs(dir)>.008)p.screen=dir>0?1:-1
 }
}
const palette={
 dojo:['#1b1928','#564452','#ffc479','#b4cdff'],
 bamboo:['#412327','#b76737','#ffe1a1','#ff9745'],
 lake:['#283348','#76849a','#fff0c4','#c7f2ff'],
 bell:['#210f20','#592634','#ffa04b','#ff5348'],
 veranda:['#241626','#753737','#ffd1a0','#ffb798']
}
const noise=i=>{const x=Math.sin(i*317.13+21.8)*4781.18;return x-Math.floor(x)}
// Circular wooden platform in world coordinates. Ink lines and concentric
// metal inlay stay anchored to the floor as the camera moves.
export function drawFloor(g,v,arena,low,art){
 const {w,h,project:P,scale}=v
 const [dark,wood,gold,light]=palette[arena]
 const rad=RADIUS+.53
 function path(points){
  g.beginPath()
  for(let i=0;i<points.length;i++){const [x,y]=P(...points[i]);if(i)g.lineTo(x,y);else g.moveTo(x,y)}
 }
 function edge(color,width,alpha){
  g.strokeStyle=color;g.lineWidth=Math.max(.62,width*scale)
  g.globalAlpha=alpha;g.stroke()
 }
 function circle(r,from=0,to=2*PI,n=112){
  const pts=[]
  for(let i=0;i<=n;i++){const a=from+(to-from)*i/n;pts.push([cos(a)*r,sin(a)*r])}
  path(pts)
 }
 function fill(color,alpha=1){g.globalAlpha=alpha;g.fillStyle=color;g.fill()}
 g.save()
 circle(rad);fill(dark);g.clip()
 const y=P(v.mid-v.s*4,v.depth+v.c*4)[1]
 const grad=g.createLinearGradient(0,y-h*.25,0,h)
 grad.addColorStop(0,dark);grad.addColorStop(.55,wood);grad.addColorStop(1,dark)
 fill(grad,.88)
 const water=arena==='lake'||arena==='bell'
 if(art?.naturalWidth){
  const top=P(v.mid-v.s*9.6,v.depth+v.c*9.6)[1]
  g.globalAlpha=water?.67:.31
  const edge={dojo:.81,bamboo:.726,veranda:.752,lake:.733,bell:.765}[arena]
  g.drawImage(art,0,edge*art.height,art.width,art.height*(1-edge),-w*.15+sin(v.mid*.41)*w*.086,top-h*.21,w*1.3,h*1.3-top)
 }
 const n=42
 for(let i=0;i<n;i++){
  const z=rad*(2*i/n-1),q=z+rad*2/n
  path([[-10,z],[10,z],[10,q],[-10,q]])
  fill(i%3?dark:light,noise(i)*(water?.037:.11))
  path([[-10,z],[10,z]]);edge('#090914',.009,water?.19:.44)
  path([[-10,z+.016],[10,z+.016]]);edge(gold,.006,water?.07:.18)
  for(let j=-2;j<=2;j++){
   const x=j*4.6+noise(i*3)*4
   path([[x,z],[x,q]]);edge(dark,.01,water?.14:.52)
  }
  for(let j=0;j<(low?3:10);j++){
   const k=i*73+j,x=-11+noise(k)*21,r=z+noise(k+27)*.43
   path([[x,r],[x+noise(k-4)*4+.6,r+.006]])
   edge(j%3?gold:dark,.0035,.04+.115*noise(k+2))
  }
 }
 for(const [r,t,a] of [[rad-.05,.035,.61],[9.24,.012,.81],[9,.028,.74],[8.88,.011,.45],[6.45,.013,.32],[2.37,.033,.58],[2.26,.014,.7],[1.94,.013,.48],[.37,.024,.6]]){
  circle(r);edge(gold,t,a)
 }
 for(let i=0;i<12;i++){
  const ang=i*PI/6
  circle(2.11,ang+.038,ang+.49,10);edge(gold,.092,.32)
  const local=(r,t)=>[cos(ang+t)*r,sin(ang+t)*r]
  path([local(.42,0),local(1.13,-.18),local(1.88,0),local(1.13,.18),local(.42,0)])
  fill(gold,.23);edge(gold,.009,.52)
  path([local(1.68,0),local(.73,0)]);edge(dark,.023,.55)
  path([local(9.32,-.018),local(8.65,0),local(9.32,.018)]);fill(gold,.77)
 }
 const sheen=g.createRadialGradient(w*.51,y,0,w*.5,y,h*.69)
 sheen.addColorStop(0,light+'75');sheen.addColorStop(.53,light+'19');sheen.addColorStop(1,light+'00')
 g.globalAlpha=.73;g.fillStyle=sheen;g.fillRect(0,0,w,h)
 // Fallen leaves sit on the arena plane and reveal the speed of an orbit.
 if(!low)for(let i=0;i<106;i++){
  const a=2*PI*noise(i*19),r=2.1+7.18*Math.sqrt(noise(i+71))
  const [px,py,size]=P(cos(a)*r,sin(a)*r)
  if(px<0||px>w||py<0||py>h)continue
  g.beginPath();g.ellipse(px,py,size*.032,size*.011,cos(i*19)*.4,0,2*PI)
  fill(i%3?light:gold,.36+.58*noise(i))
 }
 g.restore()
}
// Store the simulation witness before the event queue is consumed. A
// mark is attached to the world even after the victim starts falling.
const contacts=new WeakMap(),finishAngle=new WeakMap()
export function rememberImpact(m,e){
 const lethal=e.kind==='finish',rush=e.origin==='rush'&&m.cinema
 if(!lethal&&!(rush&&(e.kind==='guard'||e.kind==='shatter')))return
 const p=e.contact
 if(!p||!Number.isFinite(p.x+p.z+p.h))return
 const mark={x:p.x,z:p.z,h:p.h,origin:e.origin,kind:e.impact}
 const a=m.pair[e.id]
 if(lethal&&a.state==='cut'&&a.hit>0&&Number.isFinite(a.t+a.duration)){
  // The tangent of the killing sweep differs from the direction in
  // which the sword points, most clearly on the vertical third cut.
  mark.sweep=[bladeAt(a,a.t-.009)[1],bladeAt(a,a.t+.009)[1]]
 }
 if(lethal)contacts.set(m,mark)
 if(rush)contacts.set(m.cinema,mark)
}
export function swordImpact(g,v,m,ink,reduce,points){
 const {project:P,w,h}=v
 function streak(x,y,tx,ty,r,col,alpha){
  const L=Math.hypot(tx-x,ty-y)
  if(L<.25)return
  const dx=(ty-y)*r/L,dy=(x-tx)*r/L
  g.beginPath();g.moveTo(x+dx,y+dy);g.lineTo(tx,ty);g.lineTo(x-dx,y-dy);g.closePath()
  g.globalAlpha=alpha;g.fillStyle=col;g.fill()
 }
 // A compressed ink wedge opens into a fine steel edge, then the light
 // goes out first. Only a few broken brush hairs linger in the cut.
 function cleave(x,y,s,angle,color,u,fade,rush){
  const r=min(s*(rush?2.04:1.18),w*(rush?.46:.32))
  const reach=reduce?.63:.61+.47*(1-(1-u)**4)
  const weight=max(1.4,min(h*.012,s*.046))*(1-.57*u)
  const light=reduce?.64:1-smooth((u-.08)/.54)
  g.save();g.translate(x,y);g.rotate(angle)
  // Both halves share one contour, avoiding a translucent seam exactly
  // where the blade meets the body.
  function cut(offset,width,length,col,alpha){
   const L=length*r*reach
   g.globalAlpha=alpha;g.fillStyle=col;g.beginPath();g.moveTo(-L*.74,0)
   g.lineTo(0,weight*(offset-width));g.lineTo(L*1.13,0)
   g.lineTo(0,weight*(offset+width));g.closePath();g.fill()
  }
  cut(0,1.46,1,'#22191c',.91*fade)
  cut(.26,.77,.97,'#ad3226',.94*fade)
  cut(-.22,.57,1,color,light*fade)
  cut(0,.32,1.04,'#fff9de',light*fade)
  if(!reduce)for(const sign of [-1,1]){
   const X=sign*r*reach*(sign===1?1.13:.74)
   for(let i=0;i<(v.low?2:5);i++){
    const seed=i+sign*13,offset=i%2?-1:1
    const side=offset*weight*(1.04+noise(seed)*2.35)*(1+u)
    const tail=X*(.12+noise(seed+2)*.62)
    streak(tail,side*.55,X*(.78+noise(seed+9)*.35),side,
     weight*(i%2?.10:.18),i===0?'#ffefd0':i%2?'#2b1b20':'#a93127',fade*.86)
   }
  }
  g.restore()
 }
 g.save()
 for(const a of m.pair){
  if(a.state!=='rush'||a.done)continue
  const [x,y,scale,depth]=P(a.x,a.z,.96),color=ink[a.id]
  if(depth<.45)continue
  const s=min(scale,h*.39)
  if(!a.whoosh){
   // Draw the anticipation glint at the cutting edge, clear of the torso.
   const blade=points?.[a.id]?.blade
   if(!blade)continue
   const [base,tip]=blade
   const q=smooth(a.t/a.wind),r=s*(.033+.102*q)*(reduce?.62:1)
   const X=base[0]+(tip[0]-base[0])*(.59+.36*q),Y=base[1]+(tip[1]-base[1])*(.59+.36*q)
   streak(X,Y,X-r*1.6,Y,.014*s,color,.95);streak(X,Y,X+r*1.6,Y,.012*s,'#ffffda',.95)
   continue
  }
  if(a.swept<=.3||m.cinema||m.winner!=null)continue
  // The air parts at the ankles, curls around the heel and thins away.
  // Distance (not frame number) drives the alternating footfall accents.
  const beat=sin(a.swept*2.16),rise=smooth((a.swept-.3)/.71)
  const short=reduce||v.low
  const body=points?.[a.id]
  g.save()
  if(body?.base&&body?.head){
   // Don't draw the wake across the model when viewed along the rush axis.
   const [bx,by]=body.base,[hx,hy]=body.head
   const cx=(bx+hx)*.5,cy=(by+hy)*.5
   const rx=.32*s+Math.abs(bx-hx)*.42,ry=.35*s+Math.abs(by-hy)*.5
   g.beginPath();g.rect(0,0,w,h)
   g.moveTo(cx+rx,cy);g.ellipse(cx,cy,rx,ry,0,0,2*PI)
   g.clip('evenodd')
  }
  for(const side of [-1,1]){
   const step=.5+side*.5*beat
   const len=min(a.swept,(reduce?1.24:2.14)+step*(reduce?.19:.68))
   const n=short?7:11,path=[]
   for(let i=0;i<=n;i++){
    const t=i/n
    const d=.26+(len-.26)*t
    const offset=side*(.28+.48*t+.19*sin(t*PI)+.07*step)
    const lift=.046+(.19+.11*step)*(1-t)**3+(.14+.23*step)*t*t*t
    const [X,Y,size,D]=P(a.x-a.ux*d-a.uz*offset,a.z-a.uz*d+a.ux*offset,lift)
    if(D<.56||Math.hypot(X-x,Y-y)>min(h*.69,w*.68))break
    path.push({x:X,y:Y,r:min(size,s*1.24)*(.033+.026*step)})
   }
   const N=path.length
   if(N<3)continue
   for(let i=0;i<N;i++){
    const p=path[i],b=path[max(0,i-1)],f=path[min(N-1,i+1)]
    // Re-taper after near-plane shortening so the tail never ends flat.
    const q=i/(N-1)
    const r=p.r*sin(q*PI)*(1.5-q)/max(.01,Math.hypot(f.x-b.x,f.y-b.y))
    p.dx=(f.y-b.y)*r;p.dy=(b.x-f.x)*r
   }
   const alpha=rise*(reduce?.28:.48+.34*step)
   function sweep(left,right,col,strength){
    g.beginPath()
    for(let i=0;i<N;i++){
     const p=path[i]
     g.lineTo(p.x+p.dx*left,p.y+p.dy*left)
    }
    for(let i=N-1;i>=0;i--){
     const p=path[i]
     g.lineTo(p.x+p.dx*right,p.y+p.dy*right)
    }
    g.closePath();g.globalAlpha=alpha*strength;g.fillStyle=col;g.fill()
   }
   sweep(-1.14,1.23,'#1b112c',.78)
   sweep(-.89,.77,color,.92)
   if(!reduce)sweep(.19,.58,'#fffcde',.92)
   if(!short&&step>.2)sweep(-1.81,-1.63,color,.51*step)
  }
  g.restore()
 }
 // Ranged hits carry their own burst. A close cut needs its own contact,
 // including frame zero while hit-stop holds the losing actor upright.
 const receipt=m.lastFinish
 const mark=contacts.get(m)??(receipt?.contact?{...receipt.contact,origin:receipt.origin}:null)
 if(m.winner!=null&&!m.pass&&m.end<.28&&mark?.origin!=='projectile'&&!m.shows?.some(e=>e.style==='hit')){
  const id=m.winner,b=m.pair[1-id],u=m.end/.28
  const [x,y,s,d]=mark?P(mark.x,mark.z,mark.h):P(b.x,b.z,1.02)
  if(!(d<.45)){
   // Store the angle at contact so the cut does not rotate with recovery.
   let angle=finishAngle.get(b)
   if(angle==null){
    const blade=mark?.sweep?.map(p=>P(...p))??points?.[id]?.blade
    angle=id?.48:-.48
    if(blade){
     const dx=blade[1][0]-blade[0][0],dy=blade[1][1]-blade[0][1]
     if(Math.hypot(dx,dy)>.06*s)angle=Math.atan2(dy,dx)
    }
    finishAngle.set(b,angle)
   }
   cleave(x,y,min(s,.32*h),angle,ink[id],u,1-smooth(u),false)
  }
 }
 const k=m.cinema
 if(k&&k.t<.44&&(m.winner==null||m.pass)){
  const u=k.t/.44,fade=1-smooth(u)
  const pt=contacts.get(k)??k
  const [x,y,scale,d]=P(pt.x,pt.z,pt.h??.97)
  if(d<.45){g.restore();return}
  const s=min(scale,.34*h)
  if(!reduce&&!v.low&&!k.block){
   const shade=g.createRadialGradient(x,y,0,x,y,w*.65)
   shade.addColorStop(0,'#12091900');shade.addColorStop(1,'#050316')
   g.fillStyle=shade;g.globalAlpha=fade*.28;g.fillRect(0,0,w,h)
  }
  if(k.block){
   // Steel stops the rush. Two narrow opposing fans flare along the
   // meeting blades. The contact ink pass defers to this one on rushes.
   const parry=pt.kind==='parry',broken=pt.kind==='shatter'
   const light=parry?'#d8f5ff':broken?'#ff9c55':'#ffd898'
   const count=reduce?2:v.low?5:9,spread=reduce?.44:.27+.73*Math.sqrt(u)
   for(const sign of [-1,1]){
    for(let i=0;i<count;i++){
     const seed=i+sign*11,angle=(noise(seed+17)-.5)*1.33-.46
     const l=s*(.34+noise(seed+88)*1.09)*spread
     const dx=sign*cos(angle)*l,dy=(broken?Math.abs(sin(angle)):sin(angle))*l+(reduce?0:s*u*u*.63)
     const tail=.1+.69*spread,size=max(.78,s*(.005+noise(seed)*.012))*(1-.6*u)
     streak(x+dx*tail,y+dy*tail,x+dx,y+dy,size,i%3?light:'#fffbe0',fade)
    }
    const core=1-smooth(u/.37)
    if(core>0){
     streak(x,y,x+sign*s*.39,y-sign*s*.24,s*.036,light,core)
     streak(x,y,x+sign*s*.13,y+sign*s*.27,s*.019,'#fffdeb',core)
    }
   }
  }else{
   // The camera can sweep through the rush axis. A fixed handedness avoids
   // snapping to the opposite diagonal in the middle of a slow motion cut.
   cleave(x,y,s,k.id?.24:-.24,ink[k.id],u,fade,true)
  }
 }
 g.restore()
}
