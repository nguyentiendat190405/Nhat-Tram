import {recordFront} from './flight-record.mjs'
import {bodyTouch,details,feel,actorTime,finishReceipt,guardLoad} from './contact-response.mjs'
import {chapterFootwork,chapterRebound} from './opponent-schools.mjs'
import {defendFlight} from './range-defense.mjs'
import {tuneWave} from './skill-flight.mjs'
import {arts,artOf,launch,recharge,riposteAdvance} from './school.mjs'
import {flash,travel,contest,recoil,breaking,bodyReach,trainingTarget} from './waves.mjs'
import {axis,range,bounds,planRoll,arm,startRush,resolveRush,carry,aligned,rebound} from './rush.mjs'
import {sweptBody,edgeBind,bootContact,CUT,evades} from './blade-contact.mjs'
import {KI,gain,primed} from './charge-law.mjs'
import {advanceFeet} from './steps.mjs'
// Metres, seconds. One simulation shared by the GL rig and the baked fallback.
export const sat=x=>Math.max(0,Math.min(1,x))
export const smooth=x=>sat(x)**2*(3-2*sat(x))
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const free=a=>['idle','guard'].includes(a.state)
// A spent dash cannot displace an existing buffer, even at melee range.
const cooldown=(a,key)=>key==='dash'?a.dashCD:key==='f'?a.fc:key==='g'?a.gc:a.cd['qer'.indexOf(key)]||0
const wantsGuard=(a,input,clock)=>input?.guard||a.guardUntil>clock
function change(a,state,duration=Infinity){
 Object.assign(a,{state,t:0,duration,done:false,walk:0})
}
function fighter(id,weapon){
 const a={id,weapon,ki:0,poise:100,swingId:0,fc:0,gc:0,dashCD:0,x:id?3.35:-3.35,z:0,dir:id?-1:1,cd:[0,0,0],step:0,gait:0,vx:0,vz:0,chain:0,parry:0,pressure:0,vertical:true,stagger:0}
 change(a,'idle')
 return a
}
export const radii=[15,17,20,18,16]
export const ranges=[10,12,14,12,15,16,15,18]
export const widths=[.62,.76,.64,.7,1,.78,1.06,.85]
// The lane follows the moving launch point. Do not count travelled
// metres twice when the player steps into the cast or pulls it back.
const stride=[.21,.34,.94,.38,.46,1.05,.55,.97],followStep=.28
const retreat=weapon=>weapon===5?.46:0
const swingTravel=(a,t)=>a.travel*smooth((t/a.hit-.46)/.54)-
 (a.state==='skill'?(artOf(a)?.back??retreat(a.weapon))*smooth(t/a.hit*2):0)
function strideFor(a,dt){
   if(a.state!=='skill'&&a.state!=='cut'&&a.state!=='kick')return 0
   if(a.done)return a.state==='skill'&&!artOf(a)&&a.weapon===1?-dt*1.55:0
   return swingTravel(a,a.t)-swingTravel(a,a.t-dt)
}
function applyStrides(p,b,ta,tb){
  const dp=ta?strideFor(p,ta):0,db=tb?strideFor(b,tb):0
  if(dp||db){
   const d=dist(p,b),guarded=p.state==='guard'&&b.state==='cut'||b.state==='guard'&&p.state==='cut'
   // A boot lands closer than a katana. The previous blade-length brake kept the toe floating in air.
   const kicking=p.state==='kick'||b.state==='kick'
   const space=Math.max(0,d-(kicking?1.07:guarded?1.66:1.39)),sum=Math.max(0,dp)+Math.max(0,db)
   const ratio=sum>space?space/sum:1
   if(dp){const k=dp>0?dp*ratio:dp;p.x+=p.ux*k;p.z+=p.uz*k}
   if(db){const k=db>0?db*ratio:db;b.x+=b.ux*k;b.z+=b.uz*k}
  }
}
export function castAdvance(a){
 return a.state==='skill'&&!a.done?swingTravel(a,a.hit)-swingTravel(a,a.t):stride[a.weapon]-retreat(a.weapon)
}
export function castLane(a){
 const k=a.weapon,casting=a.state==='skill'&&!a.done
 const step=castAdvance(a)
 const tech=casting?artOf(a):null
 if(tech){
  const first=tech.range+step+bodyReach
  return {first,last:first+(tech.second&&!a.chain?(k===7?.84:followStep):0)}
 }
 const first=ranges[k]+step+bodyReach
 return {first,last:first+((k===3||k===7)&&!(casting&&a.chain)?followStep:0)}
}
export class Match{
 techniques(id=0){
  const a=this.pair[id],{f,g}=arts[a.weapon]
  return {f,g,fc:recharge(a,'f',this.practice&&!this.realCooldown),gc:recharge(a,'g',this.practice&&!this.realCooldown)}
 }
 // Accessible to the HUD and the training tools; never grants resources.
 cancelCharge(id=0,reason='cancel'){
  const a=this.pair[id]
  if(a.queue?.key==='r')a.queue=null
  if(a.state!=='charge')return false
  if(reason==='disrupt')gain(a,-KI.interrupt)
  this.event('chargeCancel',a)
  change(a,'idle');a.chargeAim=null
  return true
 }
 release(key,move={},id=0){
  const a=this.pair[id]
  if(key!=='r'||!this.radius)return false
  if(a.queue?.key==='r')a.queue=null
  if(a.state!=='charge')return false
  const ok=primed(a)&&!a.cd[2]&&!this.bind&&this.winner===null
  if(!ok){this.cancelCharge(id);return false}
  const aim=move.aim??a.chargeAim??Math.atan2(a.uz,a.ux)
  change(a,'idle')
  // Private release token is scoped to this synchronous transition.
  a.chargeAim=null;a.releaseNow=true
  let fired=false
  try{fired=this.act(a,'r',{...move,aim})}finally{a.releaseNow=false}
  if(fired){a.ki=0;this.event('release',a);return true}
  return false
 }
 open(index,duo=false){
  this.radius=radii[index];this.duo=duo;this.cpu=!duo;this.waves=[]
  for(const a of this.pair){a.radius=this.radius;a.x=a.id?4.4:-4.4;a.ux=a.dir;a.uz=0}
  return this
 }
 boundary(){
  for(let i=0;i<4;i++){
   const [a,b]=this.pair,d=dist(a,b),push=Math.max(0,(1.06-d)*.5)
   if(push){
    const x=d?(b.x-a.x)/d:1,z=d?(b.z-a.z)/d:0
    a.x-=push*x;a.z-=push*z;b.x+=push*x;b.z+=push*z
   }
   for(const p of this.pair){
    const t=Math.max(1,Math.hypot(p.x,p.z)/this.radius)
    p.x/=t;p.z/=t
   }
  }
 }
 travel(dt){travel(this,dt,change);for(const w of this.waves)recordFront(w)}
 constructor(weapons,blade=0,level=0,random=Math.random){
  this.weapons=weapons;this.level=level;this.rng=random
  this.pair=[fighter(0,blade),fighter(1,[1,3,6][level])]
  this.winner=null;this.clock=0;this.freeze=0;this.shows=[];this.events=[];this.think=.88+.32*this.rng();this.react=0
  this.cinema=null;this.pass=false;this.practice=false;this.counter=0;this.cpu=true;this.wait=0;this.bind=null;this.end=0
 }
 event(kind,a,power=1,extra=null){
  this.events.push({kind,id:a.id,power,state:a.state,chain:a.chain,weapon:a.weapon,reach:a.reach,form:a.form,attackId:a.swingId,...(this._contact?{contact:{...this._contact}}:{}),...extra})
 }
 input(key,move={},id=0){
  const a=this.pair[id]
  if(this.winner!==null)return
  if(this.radius&&a.state==='charge'){
   if(key==='q'||key==='guard')this.cancelCharge(id)
   else return
  }
  if(this.radius&&key==='r'&&(!free(a)||this.freeze>0||a.hitStop>0||a.cd[2]>0))return
  if(this.bind){
   if(key==='cut')this.bind.power+=(id?-1:1)*.19
   return
  }
  // A special accepts a press in the final 90 ms of cooldown.
  // Reject a spent dash before it can replace another buffered action.
  const cd=cooldown(a,key)
  if(cd>.09||(key==='dash'&&cd>0&&a.queue))return
  if(a.state==='rush'&&key==='cut'){arm(this,a);return}
  if(a.state==='rush'&&(key==='guard'||key==='q'&&!a.cd[0])&&(a.t<a.wind+.09||!a.armed))change(a,'idle')
  if(key==='guard'){
   // This is a new press. A held guard in control() must leave newer
   // commands alone. An active swing still has to reach its recovery.
   a.queue=null;a.next=a.third=false;a.follow=null
   if(this.radius&&a.done&&((a.state==='cut'&&a.t-a.hit>.029)||(a.state==='skill'&&a.t-a.hit>.065)))change(a,'idle')
   // A short press during the last frames of recovery should not vanish.
   a.guardUntil=this.clock+.079
   if(a.state==='idle')change(a,'guard')
   return
  }
  if(key==='cut'&&a.state==='cut'&&a.chain<2){
   if(this.radius){
    // Each swing owns ONE link. Double-tapping during the first windup cannot
    // preload the entire three-cut string. Accept a new press around each cut.
    if(a.t<a.hit-.070)return
    if(a.t>a.hit+.16){
     // Too late for a link. Use the regular recovery buffer to start a
     // new string from neutral, without extending the three-cut chain.
     a.queue={key,expire:this.clock+CUT.chainBuffer,move}
     return
    }
    a.queue=null
   }else if(a.next&&a.chain===0)a.third=true
   a.next=true;return
  }
  if(key==='cut'&&a.state==='kick'&&this.radius&&!a.kickConfirmed)return
  if(key==='cut'&&['flip','slip','kick','lift'].includes(a.state)){
   if(this.radius)a.queue=null
   a.follow=a.state;return
  }
  if(this.radius&&a.state==='skill'&&a.done&&a.t-a.hit>.043&&['e','q'].includes(key)&&!a.cd[key==='q'?0:1])change(a,'idle')
  if(!free(a)||this.freeze>0||a.hitStop>0||cd>0){
   // The latest legal input owns the next action. Keep the active
   // swing intact, including its contact test and recovery.
   if(this.radius&&a.state==='cut'&&key!=='cut')a.next=a.third=false
   let buffer=this.radius?CUT.chainBuffer:.22
   // A cut pressed on the very first frame of a confirmed rush block
   // survives the entire recoil. The attacker gets no such extension.
   if(key==='cut'&&a.state==='recoil'&&a.reaction?.rushGuard){
    buffer=Math.max(buffer,a.duration-a.t+.025)
   }
   a.queue={key,expire:this.clock+buffer,move};return
  }
  if(this.act(a,key,move))a.queue=null
 }
 flick(vertical,id=0){
  const a=this.pair[id]
  if(this.winner!==null)return
  if(free(a)&&!this.bind&&!a.flickLock){
   a.vertical=vertical;a.parry=this.radius?.13:.235;a.flickLock=.38
   // A released double tap still covers the full flick interval.
   if(this.radius&&a.state==='guard')a.guardUntil=Math.max(a.guardUntil||0,this.clock+a.parry)
  }
 }
 act(a,key,move={}){
  if(!free(a)||cooldown(a,key)>0)return false
  const {level}=this,other=this.pair[1-a.id],w=this.weapons[a.weapon]
  const {x=0,z=0}=move
  const d=dist(a,other)
  if(key==='dash'){if(d>=1.85)return startRush(this,a,true);key='cut'}
  const [ux,uz]=axis(a,other)
  if((!a.id||this.duo)&&key==='cut'&&d>2.55&&x*ux+z*uz>.29&&!a.dashCD)return startRush(this,a,true)
  a.ux=ux;a.uz=uz
  if(['r','f','g'].includes(key)&&move.aim!=null){a.ux=Math.cos(move.aim);a.uz=Math.sin(move.aim)}
  if(this.radius&&key==='r'&&!a.releaseNow){
   if(a.cd[2]||this.bind||this.winner!==null)return false
   change(a,'charge');a.form='';a.chain=0;a.guardUntil=0;a.chargeAim=move.aim??Math.atan2(a.uz,a.ux)
   a.vx=a.vz=0;a.queue=null;a.next=a.third=false;a.follow=null;a.parry=0;a.chargeReady=false
   this.event('charge',a);return true
  }
  a.answered=false;a.fanLooked=false;a.next=false;a.third=false;a.follow=null;a.form='';a.seen=false;a.chain=0;a.parry=0;a.heavy=false
  const delay=a.id&&!this.duo&&!this.practice?[.22,.115,.045][level]:0
  if(key==='q'&&!a.cd[0]){
   const roll=!!(x||z);a.cd[0]=.84
   change(a,roll?'flip':'slip',roll?.505:.336)
   const k=2.72/(Math.hypot(x,z)||1)
   a.dx=roll?x*k:-ux*.28;a.dz=roll?z*k:-uz*.28
   if(roll)planRoll(a,other)
   this.event('air',a,.6)
  }else if(key==='e'&&!a.cd[1]){
   a.kickConfirmed=false;a.cd[1]=1.35;this.swing(a,'kick',(this.radius?.235:.206)+delay,this.radius?.285:.207,1.67,.64)
  }else if(this.radius&&(key==='f'||key==='g')){
   const art=arts[a.weapon][key]
   a.form=key;a[key+'c']=recharge(a,key,this.practice&&!this.realCooldown)
   a.heavy=a.weapon===6
   this.swing(a,'skill',art.hit+delay-riposteAdvance(this,a,key),key==='g'?.38:.19,art.reach,art.step)
  }else if(key==='r'&&!a.cd[2]){
   a.cd[2]=this.practice&&!this.realCooldown?w.hits.at(-1)+.44:w.cooldown;a.heavy=a.weapon===6
   if(this.radius){
   this.swing(a,'skill',w.hits[0]+delay,.29,w.reach,stride[a.weapon])
   }else{
   const reach=range[a.weapon]
   const lunge=[.25,.45,1.76,.94,1.05,1.42,1.31,2.27][a.weapon]
   this.swing(a,'skill',w.hits[0]*.79+delay,.225,reach-lunge,lunge+(a.weapon===5?.46:0))
   }
  }else if(key==='cut')this.swing(a,'cut',this.radius?CUT.startup+(a.id&&!this.duo?[.067,.035,.016][level]:0):(a.id&&!this.duo)?.255+delay:.145,(a.id&&!this.duo)?.241:this.radius?CUT.recover:.166,1.76,.52)
  else return false
  return true
 }
 swing(a,state,hit,rest,reach,travel){
  change(a,state,hit+rest)
  Object.assign(a,{swingId:(a.swingId||0)+1,hit,reach,travel,whoosh:false,lane:state==='skill'&&this.radius?(artOf(a)?.width??widths[a.weapon]):state==='kick'?.53:.68})
 }
 avoidPierce(p,b,d){
  // Dodge perpendicular to the locked cast rather than running toward
  // the caster. At the wall choose the freer side or brace for both beats.
  const span=this.weapons[p.weapon].hits
  const eta=p.hit-p.t+(p.chain?0:span.at(-1)-span[0])+d/(11+.54*p.weapon)
  if(!b.cd[0]&&this.rng()<.56){
   const sign=this.rng()<.5?-1:1,x=-sign*p.uz,z=sign*p.ux
   for(const side of [1,-1]){
    if(Math.hypot(b.x+side*x*2.72,b.z+side*z*2.72)>this.radius-.1)continue
    this.act(b,'q',{x:x*side,z:z*side})
    this.think=.56
    return
   }
  }
  change(b,'guard');b.vx=b.vz=0
  this.wait=eta+.1;this.think=this.wait+.09
 }
 ai(dt){
  const [p,b]=this.pair,d=dist(p,b),n=this.level
  this.think-=dt;this.wait-=dt
  if(b.state==='charge'){
   // Read telegraphed enemy state after an actual reaction delay. No access to human input.
   if(primed(b)){this.release('r',{},1);this.think=.72;return}
   if(b.t>.17&&((p.state==='cut'||p.state==='rush')&&d<2.6||this.waves?.some(w=>!w.id&&Math.hypot(w.x-b.x,w.z-b.z)<1.7))){
    this.cancelCharge(1);change(b,'guard');this.wait=.31;this.think=.42
   }
   return
  }
  if(this.radius&&b.evadeKickId&&['flip','slip'].includes(b.state)&&!b.follow&&b.t>=b.duration-.18&&
     p.state==='kick'&&p.swingId===b.evadeKickId&&p.done&&!p.kickConfirmed&&d<3.5){
   // Use the existing human roll→J route once the visible toe missed. It costs
   // the same committed follow-through and can itself be guarded or avoided.
   this.input('cut',{},1);b.evadeKickId=null
  }
  if(!free(b))return
  // If the dodge cleared the lane, keep the flank as the second wave
  // passes. Rushing the caster down the centre would undo the evasion.
  const threat=this.radius&&n===2&&b.weapon!==7&&(
   p.state==='skill'&&p.weapon===7?p:
   this.waves.find(w=>!w.id&&w.weapon===7&&(b.x-w.x)*w.ux+(b.z-w.z)*w.uz> -bodyReach))
  if(threat&&d>2.15&&this.wait<=0){
   const side=(b.x-threat.x)*threat.uz-(b.z-threat.z)*threat.ux
   if(Math.abs(side)>widths[7]+.25&&(b.x-p.x)*threat.ux+(b.z-p.z)*threat.uz>1.65){
    this.move(b,-threat.ux,-threat.uz,dt,4.19);return
   }
  }
  if(defendFlight(this,p,b,d))return
  if(this.radius&&d>3&&this.wait<=0){
   if(p.state==='skill'&&!p.done&&!p.answered&&p.t>.105){
    p.answered=true
    const eta=p.hit-p.t+(d-1.7)/(11+.54*p.weapon)
    const counterWind=this.weapons[b.weapon].hits[0]+[.22,.115,.045][n]
    if(!b.cd[2]&&d<ranges[b.weapon]&&eta>counterWind&&this.rng()<[.24,.46,.66][n]){
     if(n===2&&p.weapon===7&&b.weapon!==7){
      const dx=b.x-p.x,dz=b.z-p.z
      if(dx*p.ux+dz*p.uz>0&&Math.abs(dx*p.uz-dz*p.ux)<=widths[7]){
       this.avoidPierce(p,b,d);return
      }
     }
     if(eta>Math.max(KI.telegraph,(100-b.ki)*KI.seconds/100)+counterWind){this.act(b,'r');return}
    }
   }
   for(const w of this.waves){
    if(w.id||w.read)continue
    const x=b.x-w.x,z=b.z-w.z,eta=(x*w.ux+z*w.uz-1.25)/w.speed
    if(eta<0||eta>.205+[.22,.115,.045][n]||Math.abs(x*w.uz-z*w.ux)>w.width)continue
    w.read=true
    if(!b.cd[1]&&this.rng()<[.08,.26,.44][n]){this.act(b,'e');return}
   }
  }
  // Read a rush from visible travel and facing, not the player's keyboard.
  // Only the first observation consumes randomness. The defender braces or
  // times one flank/deflection to the moving blade; a committed move cannot cancel.
  if(this.radius&&p.state==='rush'&&p.armed&&b.state!=='stun'){
   const along=(b.x-p.x)*p.ux+(b.z-p.z)*p.uz
   const lateral=(b.z-p.z)*p.ux-(b.x-p.x)*p.uz
   if(!p.rushRead&&p.t>=[.175,.14,.102][n]&&along>-.06&&Math.abs(lateral)<1.09){
    const learned=(b.readAt??-10)>this.clock-3.1
    b.readAt=this.clock
    const r=this.rng(),respond=Math.min(.98,[.48,.70,.87][n]+(learned?[.07,.12,.10][n]:0)+(this.chapter===4?.055:0))
    p.rushRead={kind:r>=respond?'miss':r<respond*(this.chapter===4?.19:learned?.43:.29)&&!b.cd[0]?'side':'brace',
     parry:n>0&&r<respond*(learned?.89:.59),used:false}
   }
   const read=p.rushRead,eta=Math.max(0,p.wind-p.t)+Math.max(0,along-p.reach)/21.3
   if(read&&read.kind!=='miss'&&along>-.06&&Math.abs(lateral)<1.09){
    if(read.kind==='side'&&eta<.136&&!b.cd[0]){
     const choose=(s)=>Math.hypot(b.x-p.uz*s*2.72,b.z+p.ux*s*2.72)
     const sign=Math.abs(lateral)>.05?Math.sign(lateral):Math.sin(b.readAt*13.7)>.0?1:-1
     const side=choose(sign)<=this.radius-.1?sign:-sign
     if(choose(side)<this.radius){this.act(b,'q',{x:-p.uz*side,z:p.ux*side});this.think=.18;return}
     read.kind='brace'
    }
    if(read.kind==='brace'){
     if(b.state!=='guard')change(b,'guard')
     b.vx=b.vz=0;this.wait=Math.max(this.wait,eta+.045)
     if(!read.used&&read.parry&&eta<.078){this.flick(true,1);read.used=true}
    }else this.move(b,0,0,dt,0)
    return
   }
  }else if(!this.radius&&p.state==='rush'&&!p.seenRush&&p.t>[.145,.113,.081][n]&&d<8.5){
   p.seenRush=true;const roll=this.rng()
   if(roll<[.31,.46,.59][n]){change(b,'guard');this.wait=.49;this.think=.6;return}
   if(roll>.89&&!b.cd[0]){this.act(b,'q',{x:-(p.z-b.z)/d,z:(p.x-b.x)/d});return}
   if(d>3.12&&!b.dashCD){startRush(this,b,true);return}
  }
  // Confirm an actual blade on guard before punishing. The attacker can still
  // roll or defend after an ordinary block, but re-mashing Space loses initiative.
  if(this.radius&&b.rushOpportunity){
   const until=b.rushOpportunity;b.rushOpportunity=0
   if(this.clock<until&&chapterRebound(this,b,p)){this.wait=0;this.think=.55;return}
   if(this.clock<until&&p.state==='recoil'&&d<2.38){
    this.act(b,'cut');this.think=b.duration+.22;this.wait=0;return
   }
  }
  if(this.counter>0){
   this.counter-=dt
   if(this.counter<=0){
    this.act(b,'cut');this.think=b.duration+.32
   }
   return
  }
  const danger=['cut','skill','kick'].includes(p.state)&&!p.done
  // AI reads the start of the tick. A 116 ms cut lands on tick 14,
  // before Easy's 114 ms threshold is otherwise sampled on tick 15.
  const canReact=p.t+dt>=[.114,.09,.063][n]
  if(this.radius&&p.state==='kick'&&!p.done&&!p.seen&&p.t>=[.14,.113,.09][n]&&d<2.69){
   p.seen=true
   // React to the visible chamber, not the button. Time a back/side step
   // for the impact window and actually leave the line instead of slipping early.
   if(!b.cd[0]&&this.rng()<[.40,.65,.82][n]){
    const lateral=(b.x*p.uz-b.z*p.ux)>0?-1:1
    let x=-p.uz*lateral+.25*p.ux,z=p.ux*lateral+.25*p.uz
    if(Math.hypot(b.x+x*2.72,b.z+z*2.72)>this.radius){x=p.uz*lateral;z=-p.ux*lateral}
    b.evadeKickId=p.swingId;this.act(b,'q',{x,z});this.think=.19;return
   }
  }
  if(danger&&canReact&&!p.seen&&(!this.radius||p.state!=='kick')&&d<p.reach+.56){
   p.seen=true
   const roll=this.rng()
   const repeatCut=this.chapter===4&&p.state==='cut'&&this.clock-(b.observedCut??-3)<1.18
   if(p.state==='cut')b.observedCut=this.clock
   if(repeatCut&&b.state!=='stun'&&d<2.12&&p.hit-p.t<.13){
    change(b,'guard');this.flick(p.chain!==2,1);b.tactic='doc-nhip';this.wait=.21;this.think=.30;return
   }
   if(roll<[.5,.73,.86][n]){
    if((p.state==='kick'||roll<.09*n)&&!b.cd[0]){
     this.act(b,'q',p.state==='skill'?{x:1}:{})
     this.think=.09;return
    }
    if(p.state!=='kick'){
     change(b,'guard');b.vertical=p.chain!==2
     if((b.pressure||p.chain)&&this.rng()<[.08,.27,.52][n])b.parry=this.radius?.13:.24
     this.wait=p.hit-p.t+.18;this.think=this.wait+.08
    }
   }
  }
  if(b.waitGuard>this.clock&&p.state!=='kick'){
   if(b.state!=='guard')change(b,'guard')
   if(b.resetFootwork>this.clock)chapterFootwork(this,p,b,d,dt)
   return
  }
  if(this.wait>0)return
  if(this.radius&&n>0&&p.state==='charge'&&p.t>[0,.30,.22][n]&&d>2.15&&d<9.5&&this.think<=.28){
   if(!b.dashCD&&d>3.2){if(startRush(this,b,true)){this.think=.64;return}}
   const dx=(p.x-b.x)/d,dz=(p.z-b.z)/d
   this.move(b,dx,dz,dt,n===2?4.55:3.25);return
  }
  if(b.state==='guard')change(b,'idle')
  if(chapterFootwork(this,p,b,d,dt))return
  if((!this.radius||d<8&&this.think<=0&&(!b.cd[2]?this.rng()<.27:true))&&d>3.7&&!danger&&p.state!=='rush'&&!b.dashCD&&this.think<.54){
   if(startRush(this,b,true))return
  }
  if(this.radius&&d>2.15){
   const dx=(p.x-b.x)/d,dz=(p.z-b.z)/d
   if(!threat&&this.think<=0&&this.clock>2.7&&!danger&&n>0){
    const {f,g}=arts[b.weapon]
    if(!b.gc&&d>7&&d<g.range-1){this.act(b,'g');this.think=b.duration+.62;return}
    if(!b.fc&&b.cd[2]>0&&d>3&&d<f.range-.3){this.act(b,'f');this.think=b.duration+.42;return}
   }
   // Charging is a commitment. A visible live wave or current telegraph must
   // not be ignored by the generic 'start ultimate' branch just after declining an impossible counter.
   const incomingWave=this.waves.some(w=>{if(w.id===b.id)return false
    const dx=b.x-w.x,dz=b.z-w.z,along=dx*w.ux+dz*w.uz
    return along>=-bodyReach&&along<=w.left+bodyReach&&Math.abs(dx*w.uz-dz*w.ux)<=w.width+bodyReach})
   if(!threat&&!danger&&!incomingWave&&p.state!=='rush'&&!b.cd[2]&&this.think<=0&&d<ranges[b.weapon]-.45&&d>4.3){
    this.act(b,'r');this.think=(Number.isFinite(b.duration)?b.duration:KI.seconds)+.52;return
   }
   if(!b.cd[0]&&p.state==='skill'&&!p.seen&&!(p.form==='f'&&p.weapon===4)&&p.t>p.hit*.58){
    p.seen=true
    if(this.rng()<[.04,.25,.49][n]){
     const sign=this.rng()<.5?-1:1
     this.act(b,'q',{x:sign*dz,z:-sign*dx});return
    }
   }
   const arc=.27*Math.sin(this.clock*1.86)*sat((d-2)/3)
   this.move(b,dx+arc*dz,dz-arc*dx,dt,[2.25,3.16,4.19][n]);return
  }
  if(d>1.78){
   const speed=d>3.3?(this.think>.54?1.32:4.45):[2.1,2.65,3.25][n],z=(p.z-b.z)/d
   this.move(b,(p.x-b.x)/d,z,dt,speed)
   if(d>1.96||this.think>0)return
   if(danger&&(p.chain||p.t>.06))return
  }else this.move(b,0,0,dt,0)
  if(danger&&(p.chain||p.t>.06)&&!canReact)return
  if(this.think<=0){
   const r=this.rng()
   if(p.state==='cut'&&p.done&&d<1.94&&r<[.19,.39,.59][n]){
    change(b,'guard');this.wait=.39;this.think=.46;return
   }
   if(p.state==='guard'&&!b.cd[1]&&r<.51)this.act(b,'e')
   else if(!b.cd[2]&&r>.74&&(!this.radius||b.ki>=90&&p.state==='stun'&&p.duration-p.t>.52))this.act(b,'r')
   else if(r<.13&&d<1.57&&!b.cd[1])this.act(b,'e')
   else {this.act(b,'cut');b.next=this.rng()<[.28,.57,.8][n]}
   this.think=(Number.isFinite(b.duration)?b.duration:KI.seconds)+[.54,.31,.16][n]+this.rng()*.41
  }
 }
 move(a,x,z,dt,speed){
  const norm=Math.max(1,Math.hypot(x,z)),gain=Math.min(1,dt*(x||z?92:104))
  a.vx+=(speed*x/norm-a.vx)*gain;a.vz+=(speed*z/norm-a.vz)*gain
  if(Math.abs(a.vx)<.025)a.vx=0
  if(Math.abs(a.vz)<.025)a.vz=0
  a.x+=dt*a.vx;a.z+=dt*a.vz
 }
 bound(){bounds(this)}
 lock(){
  this.bind={t:0,power:0,axis:axis(...this.pair),src:this.pair.map(a=>[a.x,a.z])}
  for(const a of this.pair){change(a,'bind');a.pressure=0;a.queue=null;a.impulse=null}
  if(this.radius)for(const a of this.pair)gain(a,KI.clash)
  const [src,target]=this.pair,pt=this._contact||{x:(src.x+target.x)/2,z:(src.z+target.z)/2,h:1.09,part:'edge'}
  const e=feel(this,src,target,'bind',pt,{power:1.36});if(!this.radius)this.freeze=.07
  this.event('guard',src,1.36,e)
 }
 push(dt,held){
  const k=this.bind;k.t+=dt
  const [p,b]=this.pair
  k.power=Math.max(-1,Math.min(1,k.power+dt*((held?1.39:0)-(this.duo?(this.held2?1.39:0):[.48,.65,.82][this.level]))))
  const x=(k.src[0][0]+k.src[1][0])*.5,z=(k.src[0][1]+k.src[1][1])*.5
  for(const a of this.pair){
   const [sx,sz]=k.src[a.id],u=smooth(k.t/.35)
   const offset=(a.id?.55:-.55)+k.power*.24
   a.x=sx+(x+k.axis[0]*offset-sx)*u;a.z=sz+(z+k.axis[1]*offset-sz)*u
  }
  if(k.t>(this.radius?1.12:1.47)||(k.t>.81&&Math.abs(k.power)>.94)){
   this.bind=null
   if(this.duo&&Math.abs(k.power)<=.02){rebound(this);return}
   const win=k.power>.02?p:b
   this.disarm(win,this.pair[1-win.id])
  }
 }
 disarm(a,b,context=null){
  change(a,'lift',.34);change(b,'stun',.91)
  const e=context||feel(this,a,b,'parry',this._contact||bodyTouch(a,b,1.08,'edge'),{power:1.6})
  this.event('guard',a,1.6,{...e,power:1.6});if(!this.radius)this.freeze=.065;this.think=.22;this.wait=0;this.counter=a.id?[.21,.13,.065][this.level]:0
  b.queue=null
 }
 contact(a,b,point=null,dt=1/120){
  a.done=true
  this.event('strike',a)
  const stroke=this.events.at(-1);stroke.ux=a.ux;stroke.uz=a.uz
  const d=dist(a,b),side=Math.abs((b.x-a.x)*a.uz-(b.z-a.z)*a.ux)
  const oldState=b.state
  const kick=a.state==='kick'
  const missKick=()=>{if(this.radius&&kick&&!a.kickConfirmed){a.duration=Math.max(a.duration,a.hit+.43);stroke.missed=true;this.event('miss',a)}}
  const skill=a.state==='skill',tech=skill&&artOf(a)
  // Where only one blade reaches, the other cast still fires a wave.
  // Resolve both lanes together before melee can bind or finish the caster.
  if(this.radius&&skill&&b.state==='skill'&&!b.done&&Math.abs(b.hit-b.t)<.09&&d<=Math.max(a.reach,b.reach)&&aligned(a,b)&&aligned(b,a)){
   b.done=true;contest(this,a,b,change,true);return
  }
  if(this.radius&&(skill||kick))flash(this,a,kick?'heel':'cast')
  if(this.radius&&skill&&(d>a.reach||side>a.lane||(b.x-a.x)*a.ux+(b.z-a.z)*a.uz<=0)){
   if(tech){launch(this,a,tech);return}
   const speed=11+a.weapon*.54
   this.waves.push(tuneWave({id:a.id,x:a.x,z:a.z,ux:a.ux,uz:a.uz,weapon:a.weapon,chain:a.chain,left:ranges[a.weapon],width:widths[a.weapon],speed,born:this.clock}))
   return
  }
  const engaged=kick&&['kick','skill'].includes(b.state)&&!b.done&&aligned(b,a)
  // An opposing extended foot/forearm can be checked farther out than the torso.
  // Keep wave-breaking reach in waves.mjs; it is not unarmed body reach.
  const groundedReach=this.radius&&kick&&!engaged?(b.state==='guard'?1.37:1.23):a.reach
  if(this.radius&&kick){
   const boot=bootContact(a,b,dt)
   if(boot)point=boot
   else if(!engaged&&b.state!=='guard'){missKick();return}
  }
  if(!point&&(d>groundedReach||side>(kick?.53:tech?tech.width:skill?[.63,.98,1.15,1.28,1.73,1.4,1.32,1.55][a.weapon]:.68))){missKick();return}
  if((b.x-a.x)*a.ux+(b.z-a.z)*a.uz<-.05){missKick();return}
  if(this.radius?evades(b):((b.state==='flip'&&b.t>.015&&b.t<.41)||(b.state==='slip'&&b.t>.01&&b.t<.26))){
   if(this.radius)gain(b,KI.evade)
   missKick();this.event('evade',b);return
  }
  if(skill){
   const e=this.events.at(-1)
   e.span=Math.max(1.8,d+.22)
  }
  if(this.radius&&skill&&breaking(b)&&(a.x-b.x)*b.ux+(a.z-b.z)*b.uz>0){
   flash(this,a,'break',(a.x+b.x)/2,(a.z+b.z)/2,b.weapon);return
  }
  if(kick&&b.state==='kick'&&!b.done&&b.t>=b.hit&&Math.abs((a.t-a.hit)-(b.t-b.hit))<1e-6&&
   d<=b.reach&&aligned(b,a)){
   if(this.radius)flash(this,b,'heel')
   rebound(this);return
  }
  if(this.radius&&kick&&b.state==='skill'&&!b.done){
   flash(this,a,'break',b.x,b.z,b.weapon)
   b.impulse={x:a.ux*.84,z:a.uz*.84,t:0}
  }
  const pt=point||bodyTouch(a,b,kick?1.24:1.08,kick?'body':b.state==='guard'?'edge':'body')
  const react=(k,pow=1)=>feel(this,a,b,k,pt,{power:pow})
  if(this.radius&&b.state==='charge')this.cancelCharge(b.id,'disrupt')
  if(trainingTarget(this,b)){
   if(kick){a.kickConfirmed=true;change(b,'stun',.52);this.event('kick',a,1.24,react('kick',1.24))}
   else{
    const broken=guardLoad(this,b,a.heavy?42:skill?27:19)
    if(broken){change(b,'stun',.40);this.event('shatter',b,1.3,react('shatter',1.3))}
    else{change(b,'guard');b.vertical=a.chain!==2;b.stagger=.133;this.event('guard',a,1.1,react('block',1.1))}
   }
   if(!this.radius)this.freeze=.032;return
  }
  if(kick){
   a.kickConfirmed=true;change(b,'stun',this.radius?.415:.71);this.wait=0
   if(this.radius){b.impulse??={x:a.ux*.65,z:a.uz*.65,t:0};b.vx=b.vz=0}else this.freeze=.066
   this.event('kick',a,1.2,react('kick',1.2))
   this.think=.19;return
  }
  if(!(this.radius&&a.state==='cut'&&b.state==='cut')&&['cut','skill'].includes(b.state)&&!b.done&&Math.abs(b.hit-b.t)<.109&&d<=b.reach+.11&&aligned(b,a)){
   this.lock();return
  }
  if(b.state==='guard'){
   if(b.parry>0&&(!this.radius||b.vertical===(a.chain!==2))){
    let response
    if(this.radius){guardLoad(this,b,0,true);gain(b,KI.parry)
     response=react('parry',1.35);this.event('parry',b,1.35,response)
     a.impulse={x:-a.ux*.35,z:-a.uz*.35,t:0};b.impulse={x:a.ux*.085,z:a.uz*.085,t:0}}
    this.disarm(b,a,response);return
   }
   if(this.radius){
    gain(b,KI.guard);const broken=guardLoad(this,b,a.heavy?42:skill?27:19);
    b.impulse={x:a.ux*(skill?.31:.21),z:a.uz*(skill?.31:.21),t:0}
    if(broken){change(b,'stun',.40);this.event('shatter',b,1.3,react('shatter',1.3));return}
   }
   b.vertical=a.chain!==2;b.stagger=.135
   if(skill&&a.form==='g'){
    b.impulse={x:a.ux*1.78,z:a.uz*1.78,t:0}
    if(!a.heavy){flash(this,a,'block',pt.x,pt.z,b.weapon,false,b,false,pt);return}
   }
   if(a.heavy){
    change(b,'stun',.69);this.wait=0
    if(this.radius){flash(this,a,'shatter',pt.x,pt.z,b.weapon,false,b,false,pt);return}
   }
   else if(!this.radius&&d<2.12&&((b.pressure>0&&a.state!=='cut')||a.chain===2||(b.pressure>0&&a.chain===0))){this.lock();return}
   else b.pressure=1.32
   this.event('guard',a,1,react('block',1));if(!this.radius)this.freeze=.038;return
  }
  finishReceipt(this,a,b,pt,oldState);this.winner=a.id;if(!this.radius)this.freeze=.12
  if(this.radius)b.impulse={x:a.ux*(skill?.55:.38),z:a.uz*(skill?.55:.38),t:0}
  this.event('finish',a,1.55,react('finish',1.55));change(b,'fall');a.next=false;a.queue=b.queue=null
  if(this.waves)this.waves.length=0
 }
 // Apply the same buffering and recovery windows to both local players.
 control(a,dt,input,defer=false){
  const {x=0,z=0,run=false}=input,guard=wantsGuard(a,input,this.clock)
  if(a.queue?.expire<this.clock)a.queue=null
  const q=a.queue
  const ready=q&&!cooldown(a,q.key)
  if(a.state==='charge'){
   if(guard){this.cancelCharge(a.id);change(a,'guard')}
   else{
    const speed=1.98
    if(defer)return speed
    this.move(a,x,z,dt,speed);return
   }
  }
  if(a.state==='cut'&&a.done&&a.t-a.hit>.039&&!a.next){
   if(ready&&['r','e','q','dash','f','g'].includes(q.key))change(a,'idle')
   else if(guard&&!q)change(a,'guard')
  }
  if(this.radius&&a.state==='skill'&&a.done){
   if(a.t-a.hit>.043&&ready&&['q','e'].includes(q.key))change(a,'idle')
   else if(a.t-a.hit>.065&&guard&&!q)change(a,'guard')
  }
  if(ready&&free(a)){
   this.act(a,q.key,q.move||{x,z});a.queue=null
  }
  if(free(a)){
   const st=guard?'guard':'idle'
   if(a.state!==st)change(a,st)
   const speed=st==='guard'?1.24:this.radius?(run?7.65:4.95):1.96
   if(defer)return speed
   this.move(a,x,z,dt,speed)
  }
 }
 step(dt,input={}){
  if(this.cinema){
   this.cinema.t+=dt
   if(this.cinema.t>.57)this.cinema=null
  }
  if(this.freeze>0){this.freeze-=dt;return}
  this.clock+=dt
  if(this.winner!==null){
   this.end+=dt
   for(const a of this.pair){const live=actorTime(a,dt);if(!live)continue;carry(a,live);if(this.radius){recoil(a,live);const lim=Math.max(1,Math.hypot(a.x,a.z)/this.radius);a.x/=lim;a.z/=lim}a.t=Math.min(a.duration,a.t+live*(a.state==='fall'?1:.71))}
   return
  }
  if(this.bind){
   if(this.radius){this.travel(dt);if(this.winner!==null){this.bind=null;return}
    if(this.pair.some(p=>p.state!=='bind')){this.bind=null;for(const a of this.pair)if(a.state==='bind')change(a,'idle');return}}
   const live=Math.min(...this.pair.map(a=>actorTime(a,dt)))
   this.held2=input.two?.held;if(live)this.push(live,input.held)
   if(this.radius)this.boundary();return
  }
  const [p,b]=this.pair
  if(this.radius&&this.waves.length){
   // Sample the current input on the collision tick. Previously projectiles
   // observed the previous tick's guard, while melee read this tick's guard.
   for(const a of this.pair){
    if(!free(a)||a.hitStop>0||a.id&&!this.duo)continue
    const state=wantsGuard(a,a.id?input.two:input,this.clock)?'guard':'idle'
    if(a.state!==state)change(a,state)
   }
  }
  if(this.radius){this.travel(dt);if(this.winner!==null)return}
  for(const a of this.pair){a.tickX=a.x;a.tickZ=a.z}
  const px=p.x,pz=p.z,bx=b.x,bz=b.z
  // Both seats read the same separation when consuming buffered inputs.
  const live=this.pair.map(a=>actorTime(a,dt)),simultaneous=this.duo&&!this.practice
  const firstSpeed=live[0]&&this.control(p,live[0],input,simultaneous)
  if(this.practice){
   if(free(b)&&live[1]){
    if(b.state!=='guard')change(b,'guard')
    const d=dist(p,b)
    if(!this.radius&&d>1.68)this.move(b,(p.x-b.x)/d,(p.z-b.z)/d,dt,1.87)
    else this.move(b,0,0,dt,0)
   }
  }else if(this.duo){
   const two=input.two||{},secondSpeed=live[1]&&this.control(b,live[1],two,true)
   if(firstSpeed)this.move(p,input.x??0,input.z??0,live[0],firstSpeed)
   if(secondSpeed)this.move(b,two.x??0,two.z??0,live[1],secondSpeed)
  }else if(this.cpu&&live[1])this.ai(live[1])
  const incoming=[]
  for(const a of this.pair){
   const dt=live[a.id];if(!dt)continue
   const prev=a.t
   a.t+=dt
   if(a.state==='charge'){
    gain(a,dt*100/KI.seconds)
    if(primed(a)&&!a.chargeReady){a.chargeReady=true;this.event('chargeReady',a)}
   }
   if(this.radius&&this.clock-(a.lastGuard??-10)>.8&&a.state!=='guard')a.poise=Math.min(100,a.poise+dt*24)
   recoil(a,dt)
   a.fc=Math.max(0,a.fc-dt);a.gc=Math.max(0,a.gc-dt)
   a.dashCD=Math.max(0,a.dashCD-dt)
   if(a.state==='recoil')carry(a,dt)
   for(let j=0;j<3;j++)a.cd[j]=Math.max(0,a.cd[j]-dt)
   for(const k of ['parry','pressure','stagger','flickLock'])a[k]=Math.max(0,(a[k]||0)-dt)
   if(a.state==='flip'||a.state==='slip'){
    const amount=smooth(a.t/a.duration)-smooth(prev/a.duration)
    a.x+=amount*a.dx;a.z+=amount*a.dz
   }
  }
  // Finish both evasions before clamping lunges. Split the last bit of
  // available space proportionally, instead of awarding it to the first seat.
  if(p.state==='stun'||b.state==='stun'||p.stagger||b.stagger){
   const [nx,nz]=axis(p,b)
   for(const a of this.pair)if(a.state==='stun'||a.stagger){
    const other=this.pair[1-a.id],k=(a.id?live[1]:-live[0])*(a.stagger?.82:other.heavy?1.16:.31)
    a.x+=nx*k;a.z+=nz*k
   }
  }
  applyStrides(p,b,...live)
  for(const a of this.pair){
   if(!live[a.id])continue
   const other=this.pair[1-a.id]
   if(['skill','cut','kick'].includes(a.state)){
    const w=this.weapons[a.weapon],s=a.state==='skill'
    if(!a.done){
     if(a.t>=a.hit-.139&&!a.whoosh){this.event('air',a);a.whoosh=true}
     if(a.t>=(this.radius&&a.state==='cut'?a.hit-.025:a.hit))incoming.push(a)
    }
    const tech=s&&artOf(a)
    const link=((a.id&&!this.duo)||s) ? .101 : .045
    if(a.done&&a.t>=a.hit+link&&((a.next&&a.chain<2)||(s&&(tech?tech.second:w.hits.length>1)&&!a.chain))){
     a.chain++;a.next=!!(a.third&&a.chain===1);a.seen=false;if(!tech)a.form=''
     if(!s)[a.ux,a.uz]=axis(a,other)
     if(a.id&&!this.duo&&!s&&a.chain===1&&this.level===2)a.next=true
     const hit=tech?tech.second-link:s?w.hits[1]-w.hits[0]-link:a.id&&!this.duo?(a.chain===1?.20:.295):(a.chain===1?.115:.162)
     this.swing(a,a.state,hit,a.id&&!this.duo?.29:.224,1.73,tech&&a.weapon===7?.84:followStep)
    }
   }
   if(a.follow===a.state&&a.t>=a.duration-({flip:.076,slip:.096,kick:.105,lift:this.radius?.17:.077}[a.state]||0)){
    const form=a.follow
    change(a,'idle');this.act(a,'cut')
    a.form=form
    // A confirmed disarm opens an earlier, bounded step-in. The blade
    // still sweeps through space and may miss if the target moves away.
    const riposte=this.radius&&form==='lift'
    const step=riposte?Math.min(1.16,Math.max(.72,dist(a,other)-1.36)):form==='flip'?1.35:.72
    this.swing(a,'cut',form==='flip'?.165:riposte?.108:.124,.186,1.8,step)
   }else if(a.t>=a.duration){
    change(a,'idle');a.heavy=false;a.seen=false;a.follow=null
   }
  }
  resolveRush(this,dt,live)
  this.bound()
  if(advanceFeet(p,b,dt,px,pz))this.event('step',p,.18)
  if(advanceFeet(b,p,dt,bx,bz))this.event('step',b,.12)
  // An exact kick/cast tie interrupts the windup. A stable array sort
  // would otherwise award the shove only when the kicker owns seat one.
  for(const a of incoming.sort((a,b)=>{
   const dt=(a.hit-a.t)-(b.hit-b.t)
   if(Math.abs(dt)>1e-9)return dt
   return (b.state==='kick')-(a.state==='kick')
  })){
   if(this.winner!==null||this.bind)break
   if(a.done||!['kick','cut','skill'].includes(a.state))continue
   const b=this.pair[1-a.id]
   if(this.radius&&a.state==='cut'){
    const lockAt=live[b.id]&&edgeBind(a,b,live[a.id])
    if(lockAt){this._contact=lockAt;this.lock();this._contact=null;break}
    const at=sweptBody(a,b,live[a.id])
    if(at){
     // Two body contacts in the same physics instant but the blades pass on opposite
     // sides: neither seat wins by array order, and there is no fake sword bind.
     const counter=live[b.id]&&b.state==='cut'&&sweptBody(b,a,live[b.id])
     if(counter&&Math.abs(at.phase-counter.phase)<.04){
      this._contact=at;this.event('cross',a,1.36,details(a,b,'cross',at,1.36));
      a.done=b.done=true;rebound(this);this._contact=null;break
     }
     if(counter&&counter.phase<at.phase){this._contact=counter;this.contact(b,a,counter);this._contact=null;continue}
     this._contact=at;this.contact(a,b,at);this._contact=null}
    else if(a.t>=a.hit+.039){a.done=true;this.event('strike',a);Object.assign(this.events.at(-1),{missed:true,ux:a.ux,uz:a.uz});this.event('miss',a)}
   }else this.contact(a,b,null,live[a.id])
  }
 }
}
