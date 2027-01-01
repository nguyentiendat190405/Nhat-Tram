import {feel,details,finishReceipt,guardLoad} from './contact-response.mjs'
import {prepareFlight, recoverLeaf, insideLane, blockPush} from './skill-flight.mjs'
import {KI,gain} from './charge-law.mjs'
import {evades} from './blade-contact.mjs'
import {artOf} from './school.mjs'
import {rebound} from './rush.mjs'
// All coordinates are in arena metres. Contacts use simulation time, not paint frames.
export const bodyReach=.34
// During the kick lesson only the dummy has practice protection.
export const trainingTarget=(m,b)=>m.practice&&(b.id===1||m.demo===1)
export function flash(m,w,style,x=w.x,z=w.z,other=w.weapon,denied=false,target=null,remote=false,point=null){
 const fx={style,form:w.form,denied,chain:w.chain||0,id:w.id,weapon:w.weapon,other,x,z,ux:w.ux,uz:w.uz,born:m.clock}
 m.shows.push(fx)
 if(m.shows.length>16)m.shows.shift()
 if(style!=='cast'&&style!=='heel'){
  const pt=point||{x,z,h:style==='break'?.95:1.04,part:style==='clash'||style==='pierce'?'wave':style==='block'||style==='deflect'?'edge':'body'}
  const impact=style==='hit'?'finish':style,power=impact==='finish'?1.55:style==='pierce'||style==='shatter'?1.32:1
  const detail=target&&style!=='evade'?feel(m,w,target,impact,pt,{remote,power}):details(w,target,impact,pt,power)
  Object.assign(fx,detail,{x:pt.x,z:pt.z})
  m.events.push({...fx,kind:'burst'})
  if(!m.radius)m.freeze=Math.max(m.freeze,style==='pierce'?.052:style==='evade'?0:.036)
 }
}
function shove(a,w,distance){
 a.impulse={x:w.ux*distance,z:w.uz*distance,t:0}
}
export function recoil(a,dt){
 const k=a.impulse
 if(!k)return
 const prev=(1-k.t)**3
 k.t=Math.min(1,k.t+dt/.23)
 const d=prev-(1-k.t)**3
 a.x+=k.x*d;a.z+=k.z*d
 if(k.t===1)a.impulse=null
}
export const breaking=(a)=>a.state==='kick'&&a.t>=a.hit-.10&&a.t<=a.hit+.105
export function contest(m,a,b,change,close=false){
 const x=(a.x+b.x)/2,z=(a.z+b.z)/2
 const pa=m.pair[a.id],pb=m.pair[b.id]
 if((a.weapon===7)===(b.weapon===7)){
  if(!m.practice){gain(pa,KI.clash);gain(pb,KI.clash)}
  flash(m,a,'clash',x,z,b.weapon,false,close?pb:null,!close)
  if(close){
   for(const [p,w] of [[pa,b],[pb,a]]){change(p,'stun',.21);shove(p,w,.85)}
  }else {a.left=b.left=0;a.naturalEnd=b.naturalEnd=false}
  return
 }
 const [strong,weak]=a.weapon===7?[a,b]:[b,a],loser=m.pair[weak.id]
 if(!close){weak.left=0;weak.naturalEnd=false}
 
 // The clash is at the wave's location. Do not stun or move its caster
 // from across the arena unless they are physically in the impact.
 const near=close||Math.hypot(loser.x-x,loser.z-z)<1.22
 flash(m,strong,'pierce',x,z,weak.weapon,false,near?loser:null,!close)
 if(near)shove(loser,strong,1.55)
 if(near&&!['flip','slip'].includes(loser.state)){
  if(loser.state==='charge')m.cancelCharge(loser.id,'disrupt')
  change(loser,'stun',.145);loser.next=false;loser.follow=null
 }
 if(close){
  const {id,ux,uz,weapon}=strong,art=artOf(strong)
  m.waves.push({id,ux,uz,weapon,form:strong.form,born:m.clock,chain:strong.chain||0,x,z,width:art?.width??.85,left:(art?.range??18)-Math.hypot(strong.x-x,strong.z-z),speed:art?.speed??14.78})
 }
}
// First entry into an interval along a directed ray.
function entry(x,v,r,end){
 if(Math.abs(x)<=r)return 0
 if(x*v>=0)return Infinity
 const t=(Math.abs(x)-r)/Math.abs(v)
 return t<=end?t:Infinity
}
function intercept(a,b,end){
 const x=a.x-b.x,z=a.z-b.z,u=a.ux*a.speed-b.ux*b.speed,v=a.uz*a.speed-b.uz*b.speed
 const c=x*x+z*z-((a.width+b.width)*.55)**2
 if(c<=0)return 0
 const h=x*u+z*v,k=u*u+v*v,D=h*h-k*c
 if(h>=0||D<0)return Infinity
 const t=c/(-h+Math.sqrt(D))
 return t<=end?t:Infinity
}
function advance(w,t){
 const d=t*w.speed
 w.x+=d*w.ux;w.z+=d*w.uz;w.left-=t*(w.rate??w.speed)
 if(w.flight&&w.left<1e-8)w.naturalEnd=true
}
const evading=evades
const exposed=(m,b)=>!evading(b)&&b.state!=='guard'&&!trainingTarget(m,b)
function impact(m,w,b,change,kick){
 w.naturalEnd=false
 const a=m.pair[w.id]
 // The broad wave can graze a shoulder far off its centre line. Put the
 // spark on the struck part of its finite front, not at the decorative nose.
 const along=(b.x-w.x)*w.ux+(b.z-w.z)*w.uz
 const reach=kick?1.48:bodyReach,k=Math.max(-reach,Math.min(reach,along))
 const pt={x:b.x-w.ux*k,z:b.z-w.uz*k,h:kick?.86:b.state==='guard'?1.13:1.04,part:kick?'foot':b.state==='guard'?'edge':'body'}
 w.left=0
 if(kick){
  flash(m,w,'break',pt.x,pt.z,b.weapon,false,b,true,pt)
  b.kickConfirmed=true;if(m.radius)b.duration=b.hit+.285;b.follow=b.follow==='kick'?'kick':null
  b.cd[1]=Math.min(.68,b.cd[1])
  return
 }
 if(evading(b)){
  gain(b,KI.evade);m.event('evade',b);flash(m,w,'evade');return
 }
 if(b.state==='guard'&&b.parry>0&&!w.returned&&w.weapon!==7){
  guardLoad(m,b,0,true);gain(b,KI.parry);flash(m,w,'deflect',pt.x,pt.z,b.weapon,false,b,true,pt)
  const dx=a.x-pt.x,dz=a.z-pt.z,d=Math.hypot(dx,dz)||1
  m.waves.push({...w,id:b.id,x:pt.x,z:pt.z,ux:dx/d,uz:dz/d,left:Math.min(18,d+.5),flight:null,rate:w.speed,gap:0,naturalEnd:false,returned:true})
  b.parry=0;return
 }
 if(trainingTarget(m,b)||b.state==='guard'){
  const strain=b.state==='guard'&&guardLoad(m,b,w.weapon===6?32:w.form==='f'?15:w.form==='g'?23:21)
  if(b.state==='guard'&&!trainingTarget(m,b))gain(b,KI.guard)
  const shatter=strain||w.weapon===6&&!b.parry&&b.state==='guard'
  flash(m,w,shatter?'shatter':'block',w.x,w.z,b.weapon,w.weapon===7&&b.parry>0&&b.state==='guard',b,true,pt)
  b.stagger=.13
  if(shatter)change(b,'stun',.49)
  if(!m.practice||m.demo)shove(b,w,b.parry?.12:blockPush(w))
  return
 }
 finishReceipt(m,w,b,pt)
 if(b.state==='charge')m.cancelCharge(b.id,'disrupt')
 shove(b,w,w.weapon===7?1.58:w.weapon>=5?.94:.61)
 flash(m,w,'hit',pt.x,pt.z,b.weapon,false,b,true,pt)
 const strike=m.events.at(-1)
 m.winner=a.id;m.event('finish',a,1.55,details(w,b,'finish',strike.contact,1.55));change(b,'fall');if(!m.radius)m.freeze=.12;a.queue=b.queue=null;m.waves.length=0
}
export function travel(m,dt,change){
 while(m.shows.length&&m.clock-m.shows[0].born>.72)m.shows.shift()
 const waves=m.waves
 if(!waves.length)return
 // Recompute the earliest contact after each break, ricochet or penetration.
 for(const w of waves)prepareFlight(m,w,dt)
 let left=dt
 while(left>1e-9){
  let time=Infinity,first,second,target,tie,kick=false
  for(let i=0;i<waves.length;i++){
   const w=waves[i]
   if(w.left<=0)continue
   const end=Math.min(left,w.left/(w.rate??w.speed)),b=m.pair[1-w.id]
   const dx=b.x-w.x,dz=b.z-w.z,along=dx*w.ux+dz*w.uz,side=Math.abs(dx*w.uz-dz*w.ux)
   const foot=breaking(b)&&-dx*b.ux-dz*b.uz>0&&side<=Math.min(1.08,w.width+.22)
   if(foot||insideLane(w,side)){
    const t=entry(along,-w.speed,foot?1.48:bodyReach,end)
    // Independent lanes can land together without intersecting. An exact
    // double hit is neutral like a rush tie, independent of insertion order.
    if(t<Infinity&&!second&&first&&first.id!==w.id&&Math.abs(t-time)<1e-9&&
       !foot&&!kick&&exposed(m,b)&&exposed(m,target))tie=w
    else if(t<time){time=t;first=w;second=null;target=b;kick=foot;tie=null}
   }
   for(let j=0;j<i;j++){
    const u=waves[j]
    if(u.id===w.id||u.left<=0)continue
    const t=intercept(w,u,Math.min(end,u.left/(u.rate??u.speed)))
    if(t<Infinity&&t<=time){time=t;first=w;second=u;tie=null}
   }
  }
  const t=Math.min(time,left)
  for(const w of waves)if(w.left>0)advance(w,Math.min(t,w.left/(w.rate??w.speed)))
  if(!first)break
  if(second)contest(m,first,second,change)
  else if(tie){
   first.left=tie.left=0;first.naturalEnd=tie.naturalEnd=false
   flash(m,first,'clash',first.x,first.z,tie.weapon)
   flash(m,tie,'clash',tie.x,tie.z,first.weapon)
   rebound(m)
  }else impact(m,first,target,change,kick)
  if(m.winner!==null)return
  left-=t
 }
 for(let i=waves.length-1;i>=0;i--){
  const w=waves[i]
  if(Math.hypot(w.x,w.z)>m.radius+.5){waves.splice(i,1);continue}
  if(w.left>=1e-8)continue
  if(w.naturalEnd&&recoverLeaf(w)){w.naturalEnd=false;continue}
  waves.splice(i,1)
 }
}
