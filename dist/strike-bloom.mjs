// Only read simulation state. A converging seal means "inside this lane now",
// never a target assist. Impact time and position come from the swept contact.
import {palette} from './blade-art.mjs'
import {lcg} from './eteru/src/core/rng.js'
import {inkCloud} from './pressure.mjs'
import {primed,KI} from './charge-law.mjs'
import {previewFlight,insideLane} from './skill-flight.mjs'
const {PI,min,max,sin,cos}=Math
export function lockSeal(c,v,m,a,ux,uz,advance,last,width){
 const charging=a.state==='charge',ready=primed(a)
 if(!(charging||a.state==='skill'&&!a.done)||a.t<.025||m.winner!=null||v.locked===false)return
 const b=m.pair[1-a.id]
 if(!b)return
 const dx=b.x-a.x-ux*advance,dz=b.z-a.z-uz*advance
 const angles=a.form==='f'&&a.weapon===4?[0,-.32,.32]:[0]
 if(!angles.some(theta=>{
  const rx=ux*cos(theta)-uz*sin(theta),rz=uz*cos(theta)+ux*sin(theta)
  const d=dx*rx+dz*rz
  if(d<0||d>last-advance)return false
  const shape=previewFlight(a.weapon,a.form,d,a.chain,width)
  return insideLane(shape,Math.abs(dz*rx-dx*rz-shape.offset))
 }))return
 const [x,y,s,z]=v.project(b.x,b.z,.97)
 if(z<.45||!(s>0&&s<1400))return
 const u=v.reduce?1:charging?min(1,a.t/KI.telegraph):min(1,a.t/max(.05,a.hit))
 const r=max(15,min((v.h||600)*.16,s*(.75+.64*(1-u)**2)))
 const [ink,hue,hot]=palette[a.weapon],co=a.id&&!m.duo?'#ff6945':hue
 c.save();c.translate(x,y);c.rotate(PI/4+(v.reduce?0:.72*(1-u)))
 const alpha=v.reduce?.58:ready||!charging?.99:.72
 for(let i=0;i<4;i++){
  c.rotate(PI/2)
  for(let pass=0;pass<2;pass++){
   c.globalAlpha=alpha;c.strokeStyle=pass?co:ink
   c.lineWidth=pass?max(1,r*.034):max(2.6,r*.067)
   c.beginPath();c.arc(0,0,r,-.47,.47);c.stroke()
   c.beginPath();c.moveTo(r*1.16,-r*.14);c.lineTo(r*.88,0);c.lineTo(r*1.16,r*.14);c.stroke()
  }
  c.fillStyle=hot;c.beginPath();c.moveTo(r*.8,0);c.lineTo(r*1.08,-r*.055)
  c.lineTo(r*1.28,0);c.lineTo(r*1.08,r*.055);c.fill()
  if(ready||!charging){
   c.strokeStyle=hot;c.lineWidth=max(.9,r*.017)
   c.beginPath();c.arc(0,0,r*1.09,.17,1.40);c.stroke()
  }
 }
 c.restore()
}
const force={block:.66,deflect:.92,break:1.03,hit:1.22,shatter:1.32,pierce:1.06,clash:1.18}
export function detonate(c,v,e,age){
 const power=force[e.style],life=.24+.23*power
 if(!power||age<0||age>=life||v.reduce)return
 const p=e.contact??e,h=p.h??1,[x,y,s,d]=v.project(p.x,p.z,h)
 if(d<.6||!(s>0&&s<1400))return
 const f=age/life,fade=(1-f)**1.5,front=1-(1-f)**4
 const i=e.style==='deflect'?2:e.style==='block'?4:e.weapon??0
 const [shade,hue,hot]=palette[i],other=palette[e.other]?.[1]??hot
 const scale=min((v.h||600)*.205,max(18,s))*power*(i>=6?1.17:1)
 const rnd=lcg(3602+123*i+Math.floor(e.born*1000))
 const tip=v.project(p.x+(e.ux??1)*.4,p.z+(e.uz??0)*.4,h)
 const aim=Math.atan2(tip[1]-y,tip[0]-x)
 // Broken pressure rim laid on the floor, projected through the current lens.
 if(e.style!=='clash'&&e.style!=='pierce'&&f<.79){
  const radius=(.25+front*1.68)*power
  c.save();c.globalAlpha=.78*(1-f/.79)
  for(let j=0;j<3;j++){
   c.beginPath()
   for(let n=0;n<=14;n++){
    const angle=2*PI*j/3+n*.114
    const [X,Y,,z]=v.project(p.x+radius*cos(angle),p.z+radius*sin(angle),.04)
    if(z<.5){c.beginPath();continue}
    c.lineTo(X,Y)
   }
   c.lineWidth=max(1.5,scale*.064*fade);c.strokeStyle=hue;c.stroke()
   c.lineWidth=max(.8,scale*.02*fade);c.strokeStyle=hot;c.stroke()
  }
  c.restore()
 }
 c.save();c.translate(x,y)
 for(let j=0;j<(v.low?4:9);j++){
  const angle=aim+2*PI*(j+rnd()*.7)/9+(v.low?j*.9:0),l=scale*(.5+.69*rnd())*front
  const r=scale*(.19+.31*rnd())*(.4+front)
  inkCloud(c,cos(angle)*l,sin(angle)*l*.78-scale*f*.29,r,r*.61,angle,.77*fade,i,j)
 }
 c.rotate(aim)
 // Hot shards leave the centre clear as soon as the initial compression ends.
 const n=v.low?12:i>=6?34:24
 c.globalAlpha=min(1,fade*1.6)
 // At most three fills for a complete fan, even where two fields meet.
 for(const layer of e.style==='clash'?[0,1,2]:[0,2]){
  const dart=lcg(779+i*109+Math.floor(e.born*1000))
  c.fillStyle=[hue,other,hot][layer];c.beginPath()
  for(let j=0;j<n;j++){
   const angle=(j+dart())*2*PI/n
   const length=scale*(.48+1.51*dart())*(.16+.84*front)
   const dx=cos(angle),dy=sin(angle)*.81,tail=length*(.1+.85*front*front)
   const b=scale*(.013+.063*dart())*fade*(layer===2?.33:1)
   if(layer<2&&e.style==='clash'&&j%2!==layer)continue
   c.moveTo(dx*tail,dy*tail)
   const mid=tail+.4*(length-tail)
   c.lineTo(dx*mid-dy*b,dy*mid+dx*b)
   c.lineTo(dx*length,dy*length)
   c.lineTo(dx*mid+dy*b,dy*mid-dx*b);c.closePath()
  }
  c.fill()
 }
 if(f<.52){
  const r=scale*(.68+.53*front),g=c.createRadialGradient(0,0,0,0,0,r)
  g.addColorStop(0,'#ffffff');g.addColorStop(.19,hot);g.addColorStop(.4,hue+'cd')
  g.addColorStop(.76,hue+'54');g.addColorStop(1,shade+'00')
  c.globalAlpha=1-f/.52;c.fillStyle=g;c.fillRect(-r,-r,2*r,2*r)
  c.scale(1.81,.078);c.fillRect(-r,-r,2*r,2*r)
 }
 c.restore()
}
