// Reads the currently visible fan/edge lanes. No input state, future aim,
// seeded-roll rerolls, or hidden projectile target interception.
export function defendFlight(m,p,b,d){
 const n=m.level
 if(!m.radius||d<=2.2||m.wait>0)return false
 const fan=p.state==='skill'&&p.form==='f'&&p.weapon===4&&!p.done
 // A common F telegraphs a three-way fan: running across its centre often
 // enters the neighbour lane. A skilled opponent plants instead. The
 // delayed threat decision cannot cancel any committed move.
 if(fan&&p.t>[.21,.16,.135][n]&&!p.fanLooked&&d<10.9){
  p.fanLooked=true
  const forward=(b.x-p.x)*p.ux+(b.z-p.z)*p.uz,side=Math.abs((b.x-p.x)*p.uz-(b.z-p.z)*p.ux)
  if(forward>0&&side<forward*.34+.55&&m.rng()<[.19,.40,.76][n]){
   b.state='guard';b.t=0;b.walk=0;b.vx=b.vz=0
   m.wait=Math.min(1.1,p.hit-p.t+Math.max(0,forward-.3)/15+.12)
   m.think=m.wait+.08;return true
  }
 }
 // Watch actual wave heads, not each button independently. Looking at a
 // multi-lane cast once prevents 3 arbitrary chances to read the same move.
 let threat=null
 for(const w of m.waves){
  if(w.id===b.id||w.seenDefense)continue
  const x=b.x-w.x,z=b.z-w.z,ahead=x*w.ux+z*w.uz,side=Math.abs(x*w.uz-z*w.ux)
  const eta=(ahead-.34)/w.speed
  if(eta<.016||eta>[.16,.21,.27][n]||ahead>w.left+.37||side>w.width+.24)continue
  if(!threat||eta<threat.eta)threat={w,eta}
 }
 if(!threat)return false
 const {w,eta}=threat
 const same=m.waves.filter(v=>v.id===w.id&&v.born===w.born&&v.form===w.form&&v.chain===w.chain)
 for(const v of same)v.seenDefense=true
 const r=m.rng(),bank=[.20,.46,.69][n]
 // Stay in guard through the visible two-beat signature. An ordinary
 // school can be flicked back only in its real parry window (never UR+).
 if(r>=bank)return false
 const two=(w.weapon===3||w.weapon===7)&&w.form!=='g'&&!w.chain
 b.state='guard';b.t=0;b.walk=0;b.vx=b.vz=0
 m.wait=eta+.095+(two?.40:0);m.think=m.wait+.075;return true
}
