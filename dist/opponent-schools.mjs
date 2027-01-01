// Hints on the chapter cards describe actions actually used by the opponent.
// The same walk/aim/recovery/cooldowns as a human are used: no teleports or
// level-scaled protection. Outside story chapters none of these rules apply.
const mark=(b,tactic)=>{b.tactic=tactic}
function step(m,b,x,z,dt,speed){
 const r=Math.hypot(b.x,b.z)
 if(r>m.radius-1&&(x*b.x+z*b.z)>0){const h=Math.sign(x*(-b.z)+z*b.x)||1;x=-b.z/r*h;z=b.x/r*h}
 m.move(b,x,z,dt,speed)
}
export function chapterFootwork(m,p,b,d,dt){
 const c=m.chapter
 if(c==null||c<0||b.state!=='idle'&&b.state!=='guard'||!d)return false
 const dx=(p.x-b.x)/d,dz=(p.z-b.z)/d
 const safe=p.state!=='rush'&&(!['kick','cut','skill'].includes(p.state)||p.done)
 if(b.resetFootwork>m.clock&&safe){
  const s=b.stepSide||1,x=c===0?-dx:-dz*s,z=c===0?-dz:dx*s
  step(m,b,x,z,dt,c===0?2.15:3.5);return true
 }
 if(!safe||m.wait>0)return false
 // Phi Yến: an oblique entry rather than following the floor's central line.
 if(c===1&&d>2.5&&d<5.5&&!b.sideEntry){b.sideEntry=true;b.stepSide=m.rng()<.5?-1:1;b.resetFootwork=m.clock+.25;mark(b,'buoc-cheo');return true}
 // Tử Vân wants a band of space, but can be driven to the ring and interrupted.
 if(c===2&&d>2.05&&d<8.5&&b.fc<.01&&m.think<.28){
  mark(b,'hoi-nguyet');if(m.act(b,'f')){m.think=.76;return true}
 }
 if(c===2&&d>2.35&&d<5.15&&b.fc>.18){mark(b,'giu-tam');step(m,b,-dx+.18*dz,-dz-.18*dx,dt,2.55);return true}
 // Hồng Liên varies an unmistakable two-beat F and single G, never randomising
 // their telegraph, projectile speed or active frames. A whiff costs full cooldown.
 if(c===3&&d>2.9&&d<9.4&&m.think<.32){
  const form=(!b.fc&&(!b.twoBeat||b.gc>.01))?'f':!b.gc?'g':null
  if(form&&m.act(b,form)){b.twoBeat=form==='f';mark(b,form==='f'?'hai-nhip':'mot-nhip');m.think=.80;return true}
 }
 return false
}
export function chapterRebound(m,b,p){
 if(m.chapter!==0&&m.chapter!==1)return false
 if(!p||p.state!=='recoil')return false
 // A second observed charge is no longer a teaching reset. Taking initiative
 // on the punish prevents farming the same chapter with a rhythm key.
 if((b.teachingRecoil||0)>m.clock-4&&b.teachingRecoil)return false
 b.teachingRecoil=m.clock
 // Retreat/angle after an actual block, not because Space was pressed.
 b.stepSide=b.stepSide===1?-1:1;b.resetFootwork=m.clock+(m.chapter===0?.30:.31)
 b.rushOpportunity=0;mark(b,m.chapter===0?'thu-lui':'buoc-cheo')
 // Backstep resumes guard rather than exposing an idle chest to the next mash.
 b.waitGuard=m.clock+.58;return true
}
