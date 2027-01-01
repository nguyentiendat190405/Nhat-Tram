// Root frame: +Z toward the opponent, -X sword arm. Pose before blending.
import {Vector3} from './rig.mjs'
import {beat,drawPose} from './choreo-v33.mjs'
import {sampleDance} from './school-forms-v34.mjs'
const vec=(...p)=>new Vector3(...p),up=vec(0,1,0)
const {sin,cos,PI}=Math
const point=o=>o.getWorldPosition(vec())
const orientation=o=>o.getWorldQuaternion(o.quaternion.clone())
function absolute(o,q){
 o.quaternion.copy(orientation(o.parent).invert().multiply(q))
 o.updateWorldMatrix(false,false)
}
function aim(o,along,to){
 const q=orientation(o)
 absolute(o,q.clone().setFromUnitVectors(along.normalize(),to.normalize()).multiply(q))
}
// Solve from the shoulder and authored segment lengths. A separate elbow pole
// prevents the two arms from bending into the rib cage on a direction change.
function arm(hand,wrist,pole,grip){
 const lower=hand.parent,upper=lower.parent,p=point(upper),u=point(lower).sub(p)
 const A=u.length(),B=hand.position.length(),axis=wrist.clone().sub(p)
 const d=Math.max(.11,Math.min(A+B-.005,axis.length()))
 axis.normalize()
 const x=(A*A-B*B+d*d)/(2*d)
 const elbow=pole.addScaledVector(axis,-pole.dot(axis)).normalize().multiplyScalar(Math.sqrt(Math.max(0,A*A-x*x))).addScaledVector(axis,x)
 aim(upper,u,elbow.clone())
 aim(lower,point(hand).sub(point(lower)),axis.multiplyScalar(d).sub(elbow))
 absolute(hand,grip)
}
export function carriage(model){
 const joint=name=>model.getObjectByName('mixamorig'+name)
 const [hip,spine,back,chest,neck,head,L,R]=['Hips','Spine','Spine1','Spine2','Neck','Head','LeftHand','RightHand'].map(joint)
 const collars=['Right','Left'].map(s=>joint(s+'Shoulder'))
 const knuckle=joint('LeftHandMiddle1'),frontKnuckle=joint('RightHandMiddle1')
 const fingers=['Index','Middle','Ring','Pinky'].map(n=>[1,2,3].map(i=>joint('LeftHand'+n+i)))
 // The free hand traces the space ahead, palm down with the fingertips
 // trailing the wrist as the elbow recovers. Its axes follow the arm.
 function reach(wrist,pole,yaw,curl,sweep){
  const orientation=angles(.09,yaw-1.77,-.08)
  arm(L,wrist,pole,orientation)
  const palm=point(L)
  const forearm=palm.clone().sub(point(L.parent)).normalize()
  const line=vec(-.21,-.16+sweep,1).applyAxisAngle(up,yaw).normalize()
  aim(L,point(knuckle).sub(palm),forearm.lerp(line,.35))
  for(let i=0;i<fingers.length;i++){
   const [base,joint2,tip]=fingers[i]
   base.rotation.y=(i-1.5)*.095
   base.rotation.z=-.03-.05*i-curl*.44
   joint2.rotation.z=-.08-.05*i-curl*.48
   tip.rotation.z=-.08-.04*i-curl*.32
  }
 }
 const legs=['Left','Right'].map(s=>['UpLeg','Leg','Foot','ToeBase'].map(n=>joint(s+n)))
 const hair=Array.from({length:8},(_,i)=>model.getObjectByName('Pony0'+i))
 const socket=model.getObjectByName('Socket_Katana'),tip=model.getObjectByName('Edge_End')
 const angles=(pitch,yaw,roll)=>hip.quaternion.clone().setFromEuler(hip.rotation.clone().set(pitch,yaw,roll,'YXZ'))
 function shoulders(){
  const axis=point(L.parent.parent).sub(point(R.parent.parent))
  return Math.atan2(-axis.z,axis.x)
 }
 function capture(){
  model.position.set(0,0,0);model.rotation.set(0,0,0)
  const hold=point(socket),line=point(tip).sub(hold).normalize(),rot=orientation(R)
  const local=rot.clone().invert(),left=point(L).sub(hold)
  return {hold,line,rot,yaw:shoulders(),
          rear:local.clone().multiply(orientation(L)),left:left.clone().applyQuaternion(local),grasp:left.length()<.255}
 }
 function bridge(from,to,u,stroke=false){
  // Keep draws relative to the chest, especially when reversing a sprint.
  const yaw=shoulders()
  const local=(frame)=>frame.hold.clone().applyAxisAngle(up,yaw-frame.yaw)
  const hold=local(from).lerp(local(to),u)
  if(!from.grasp||!to.grasp)hold.addScaledVector(vec(-cos(yaw),0,sin(yaw)),.43*u*(1-u))
  const rot=from.rot.clone().slerp(to.rot,u)
  // Preserve the tilt through a sideways draw. Interpolating the elbow and
  // wrist alone sometimes sends the point below the floor for a whole step.
  const inv=orientation(R).invert()
  const line=point(tip).sub(point(socket)).normalize().applyQuaternion(inv).applyQuaternion(rot)
  const slope=from.line.y+(to.line.y-from.line.y)*u
  const y=Math.max(-.98,Math.min(.98,slope)),r=Math.sqrt(1-y*y)
  const a=Math.atan2(from.line.x,from.line.z)
  const b=Math.atan2(to.line.x,to.line.z)-a
  // An almost-opposite draw has two plausible arcs. Stay on the side
  // selected at its start even if the moving target crosses the angle seam.
  const arc=from.arc??0
  from.arc=arc+Math.atan2(sin(b-arc),cos(b-arc))
  const turn=a+from.arc*u
  const axisGoal=stroke?from.line.clone().applyQuaternion(rot.clone().identity().slerp(rot.clone().setFromUnitVectors(from.line,to.line),u)):vec(sin(turn)*r,y,cos(turn)*r)
  rot.premultiply(rot.clone().setFromUnitVectors(line,axisGoal))
  const wrist=hold.clone().add(point(R).sub(point(socket)).applyQuaternion(inv).applyQuaternion(rot))
  arm(R,wrist,point(R.parent).sub(point(R.parent.parent)),rot)
  // Keep the rear fist on the tang during vertical/horizontal guard switches.
  if(from.grasp&&to.grasp){
   const target=point(socket).add(from.left.clone().lerp(to.left,u).applyQuaternion(rot))
   arm(L,target,point(L.parent).sub(point(L.parent.parent)),rot.clone().multiply(from.rear.clone().slerp(to.rear,u)))
  }
 }
 // Resolve the elbow around the shoulder–wrist axis; rotating a hand to
 // hide a kink would move the edge or pull the second hand off the grip.
 // The projected anti-metacarpal direction defines the least bent wrist
 // possible for a given grip and the rig's actual segment lengths.
 function softenElbows(state,moving){
  for(const [hand,mid] of [[R,frontKnuckle],[L,knuckle]]){
   const w=point(hand),base=point(hand.parent.parent),el=point(hand.parent),q=orientation(hand)
   const kn=point(mid).sub(w).normalize(),fore=w.clone().sub(el).normalize()
   const grounded=state==="idle"||state==="guard"||state==="charge"
   if(!grounded&&fore.dot(kn)>.78)continue
   const axis=w.clone().sub(base).normalize()
   const pole=el.clone().sub(base);pole.addScaledVector(axis,-pole.dot(axis)).normalize()
   const desired=kn.clone().negate().addScaledVector(axis,kn.dot(axis))
   if(desired.lengthSq()<.0004)continue
   desired.normalize();const u=Math.min(1,Math.max(0,(.78-fore.dot(kn))/.36))
   // Swing the elbow around the fixed grip, always to the outside
   // of the ribs. Bound the correction by the actual wrist deviation.
   const down=vec(hand===R?-.49:.49,-1,-.2)
   down.addScaledVector(axis,-axis.dot(down)).normalize()
   const align=pole.clone().lerp(desired,.86*u).normalize()
   const bias=state==='charge'?.48:state==='guard'?.35:moving?.39:.21
   pole.copy(align).lerp(down,bias).normalize()
   const len=el.distanceTo(base),span=w.distanceTo(base),armLen=w.distanceTo(el)
   const along=(len*len-armLen*armLen+span*span)/(2*Math.max(.01,span))
   const height=Math.sqrt(Math.max(0,len*len-along*along))
   const ray=axis.clone().multiplyScalar(span-along)
   const bound=Math.cos((state==='charge'?43:42)*Math.PI/180)*armLen
   const leverage=height*Math.sqrt(Math.max(0,1-kn.dot(axis)**2))
   if(leverage>.00001&&kn.dot(ray)-height*kn.dot(pole)<bound){
    const limit=Math.acos(Math.max(-1,Math.min(1,(bound-kn.dot(ray))/leverage)))
    const angle=Math.atan2(axis.dot(desired.clone().cross(pole)),desired.dot(pole))
    pole.copy(desired).applyAxisAngle(axis,Math.sign(angle)*Math.min(Math.abs(angle),limit))
   }
   arm(hand,w,pole,q)
  }
 }
 function carry(a,clock,turn,running,pressure=0){
  model.position.set(0,0,0);model.rotation.set(0,0,0)
  const t=a.step*PI*2,breathe=sin(clock*2.04+a.id),lift=cos(2*t-1.65),swing=cos(t-.52)
  const h=point(socket),dir=point(tip).sub(h).normalize()
  const rw=point(R).sub(h),lw=point(L).sub(h),rq=orientation(R),lq=orientation(L)
  if(!running){
   const guard=a.state==='guard',brace=guard?sin(Math.min(1,a.stagger/.13)*PI):0
   const catchBeat=guard?sin(PI*Math.min(1,(a.parry||0)/.13)):0
   const strain=guard?Math.max(0,Math.min(1,(20-(a.poise??100))/20)):0
   const wear=strain*strain*(3-2*strain), sway=.013*breathe
   // A spent guard gives at the belt first, then the forward shoulder and hands.
   // Blocking rules stay in the simulation; this posture mirrors actual poise.
   hip.position.y-=.089*wear
   hip.position.y-=guard?.055+.02*brace+.028*catchBeat:.018
   // Coil against the open hip. The left shoulder leads, the sword stays
   // outside the knee. Raise both hands to catch a blow without standing up.
   const twist=guard?.12+.13*catchBeat:-.29
   absolute(spine,angles(.33-.07*brace,.43,.023))
   absolute(back,angles(.46-.09*brace+.14*wear,.18+twist*.45+.07*wear,.02+.12*wear))
   absolute(chest,angles((guard?.54:.6)+sway-.19*brace+.18*wear,twist+.12*wear,.05+.16*wear))
   absolute(neck,angles(.32+sway,twist*.37,-.06))
   absolute(head,angles(.14+sway,-.04,-.04))
   if(!guard&&!a.reiCarry){
    const u=Math.min(1,Math.max(0,a.walk||0)),b=.008*breathe
    // Let the loaded side lower the belt, counter-turn the rib cage and
    // keep the eyes level. The hands absorb most of each passing step.
    const cross=u*sin(t),step=u*cos(2*t),set=pressure*(1-.6*u)
    const bend=.075*u+.126*set,bank=.051*cross-.034*u*sin(turn)
    hip.position.y=.807-.081*u-.079*set+b-.014*step
    absolute(spine,angles(.12+bend*.55,.28-.09*set,.022+bank*.6))
    absolute(back,angles(.17+bend*.8,.06-.047*cross,.033+bank))
    absolute(chest,angles(.22+bend,-.24-.15*set-.078*cross,.05+bank))
    absolute(neck,angles(.09+.034*set,-.06,-.025+bank*.31))
    absolute(head,angles(.05+.025*set,-.023,-.024))
    // Two knuckles on the same grip. Lead hand is near the guard, rear hand
    // closes at the butt; never point the free hand at the opponent in idle.
    placeHilt(-.085-.048*set-.023*cross,.973-.046*u-.093*set+b-.008*step,
      .476+.011*breathe+.036*set,-.16+.034*breathe+.081*set,.17+.035*breathe+.209*set,-.33-.055*set)
   }else if(guard){
    const where=a.vertical?vec(-.155,1.025+sway,.503-.102*brace):vec(-.08,1.345+sway,.428-.073*brace)
    where.y+=.054*catchBeat;where.z+=.097*catchBeat
    where.y-=wear*(a.vertical?.115:.164);where.z-=.06*wear
    const line=(a.vertical?vec(.43+.09*brace+.15*wear,.91-.11*wear,.34):vec(-1,.05+.032*breathe-.19*wear,.18)).normalize()
    const pivot=rq.clone().setFromUnitVectors(dir,line)
    pivot.premultiply(pivot.clone().setFromAxisAngle(line,a.vertical?-.56:1.50))
    arm(R,rw.applyQuaternion(pivot).add(where),a.vertical?vec(-.95,-.3,-1):vec(-.13,-1,-1.21),rq.premultiply(pivot))
    arm(L,lw.applyQuaternion(pivot).add(point(socket)),a.vertical?vec(.54,-1,-.32):vec(.42,-1,-1.03),lq.premultiply(pivot))
   }else{
    const where=vec(-.285,.792+sway+.021*a.walk,.353+.014*breathe)
    const line=vec(.41,.04+.044*breathe+.05*a.id,1).normalize()
    const pivot=rq.clone().setFromUnitVectors(dir,line)
    arm(R,rw.applyQuaternion(pivot).add(where),vec(-.87,-.48,-.95),rq.premultiply(pivot))
    reach(vec(.177,1.035+sway,.612),vec(.78,-.92,-.35),-.23,.04,.42)
   }
   return
  }
  const boost=Math.max(0,Math.min(1,(Math.hypot(a.stepX??a.vx,a.stepZ??a.vz)-4.9)/2.7))
  const away=Math.abs(turn)>2.71
  const yaw=away?0:turn,slant=away?.1:.81+.17*boost
  const twist=yaw*.86-.37+.18*swing,bank=-.125*sin(yaw)
  hip.position.y=.734-.039*lift+.024*boost
  absolute(hip,angles(.105,yaw+.113*swing,bank+.044*sin(t)))
  absolute(spine,angles(.11+.47*slant,yaw*.94,bank))
  absolute(back,angles(.13+.67*slant,twist+.1,bank))
  absolute(chest,angles(.12+.8*slant-.042*lift,twist,bank-.054*swing))
  const look=Math.sign(yaw)*Math.max(0,Math.abs(yaw)-1.47)
  absolute(neck,angles(.24+.17*slant,twist*.57+look*.43,bank*.6))
  absolute(head,angles(.15+.02*lift,look+.09*sin(yaw),bank*.25))
  const travel=v=>v.applyAxisAngle(up,yaw)
  // One-handed carry. The tang is fixed to the palm. Retreat keeps a low
  // point facing the enemy, sprint tucks the sword behind the right hip.
  const line=travel(away?vec(-.19,.29,1):vec(-.122,.15+.062*swing-.053*boost,-1)).normalize()
  const pivot=angles(0,away?0:yaw-PI,0)
  pivot.premultiply(rq.clone().setFromUnitVectors(dir.applyQuaternion(pivot),line))
  const handle=travel(away?vec(-.295,.81,.32):vec(-.292-.024*sin(t),hip.position.y-.028+.013*sin(t),-.115-.024*swing))
  arm(R,rw.applyQuaternion(pivot).add(handle),travel(away?vec(-.63,-.8,-.65):vec(-.55,-1,.36)),rq.premultiply(pivot))
  // Reach on the opposite foot. Keep the elbow below the shoulder
  // and release the knuckles near extension rather than running fists-up.
  const pump=(1-swing)*.5
  const lead=travel(vec(.291-.165*pump,hip.position.y+.17+.24*pump,.337+.39*pump))
  reach(lead,travel(vec(.75,-1,-.81)),yaw,.56-.47*pump,.23*pump)
  for(const [i,[thigh,shin,foot,toe]] of legs.entries()){
   const phase=(a.step+i*.5)%1,u=Math.max(0,(phase-.267)/.733)
   const lift=sin(PI*u)**2
   const kick=cos(phase*2*PI-.83)*(away?-1:1)
   absolute(thigh,angles(-.48-.4*kick-.22*lift,yaw,(i?-.06:.06)))
   absolute(shin,angles(.62-.38*kick+.35*lift,yaw,0))
   absolute(foot,angles(.022+lift*(.48+.36*cos(PI*u)),yaw+(i?-.065:.065),0))
   toe.rotation.x=-.06*lift
  }
  for(const [i,b] of hair.entries())if(b){
   b.rotation.x=.049+.05*sin(t*2-.62*i);b.rotation.y=.046*sin(t-.54*i)
   if(!i)b.rotation.y+=yaw-look-.09*sin(yaw)
  }
 }
 // Rhythm accents for the other action families stay on the torso and limb
 // hierarchy; never make blade-tip teleports or translate the whole mesh.
 function rollForm(a){
  // A checked roll folds the leading shoulder around the front knee. The
  // leading collar opens on a clear vault. Keep the clip's spinal rotation
  // (the body is upside down mid-flight); these are clip-relative offsets.
  const u=Math.min(1,a.t/a.duration),w=Math.sin(PI*u)**2
  const cross=a.vaultMix??(a.vault?1:0),s=w*(1-2*cross)
  chest.rotateX(.12*s);chest.rotateZ(-.23*s);collars[0].rotateZ(-.17*s)
  neck.rotateZ(.11*s);head.rotateX(-.06*s)
 }
 function accent(a,match){
  const tag=a.state
  if(!['slip','kick','rush','skill'].includes(tag))return
  model.position.set(0,0,0);model.rotation.set(0,0,0)
  const clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>(x=clamp(x))*x*(3-2*x)
  if(tag==='slip'){
   const u=clamp(a.t/a.duration),lean=Math.sin(Math.PI*smooth(u))**.82
   hip.position.y-=.090*lean
   absolute(spine,angles(-.10*lean,-.42*lean,.25*lean))
   absolute(chest,angles(-.30*lean,-.76*lean,.43*lean))
   absolute(neck,angles(-.14*lean,-.32*lean,.22*lean))
   absolute(head,angles(.03,-.09*lean,.11*lean))
  }else if(tag==='kick'){
   // Fold the ribs in before the leg extends. The shoulders recoil behind,
   // one hand opens to counterbalance the kicking leg rather than waving a prop.
   const t=beat(a),prep=Math.sin(Math.PI*clamp(t/.55)),out=Math.exp(-((t-.58)**2)/.016)
   const height=point(hip).y
   absolute(spine,angles(.13+.17*prep-.31*out,.15+.15*out,-.12*out))
   absolute(chest,angles(.21+.23*prep-.51*out,-.08-.45*out,-.33*out))
   absolute(head,angles(.04+.09*prep-.05*out,-.06*out,-.05*out))
   reach(vec(.31+.14*out,height+.32+.18*out,.27+.10*prep-.25*out),vec(.71,-.25,-1),-.38+.60*out,.17+.3*prep,.13)
  }else if(tag==='rush'){
   // The runner loads, folds to pass below the guard, then crosses the
   // opponent. Do not depend on elapsed distance alone: pause bends at contact.
   const op=match.pair[1-a.id],depth=(op.x-a.x)*a.ux+(op.z-a.z)*a.uz
   const drive=smooth(a.t/Math.max(.04,a.wind||.05))
   const slash=smooth(1-(depth-(a.reach||1.29))/2.2)
   const rise=a.done?smooth(a.t/.29):0,load=drive*(1-rise)
   const yaw=-.43+.68*slash,pitch=.26+.47*load-.27*slash
   hip.position.y-=.072*load
   absolute(spine,angles(.55*pitch,.25*yaw,.045*load))
   absolute(back,angles(.85*pitch,.67*yaw,.07*load))
   absolute(chest,angles(pitch,yaw,.09*load))
   absolute(neck,angles(pitch*.37,yaw*.32,-.02))
   absolute(head,angles(.09-.03*load,yaw*.12,-.02))
  }else if(a.form==='g'){
   const u=beat(a),load=Math.sin(Math.PI*clamp(u/.55)),release=Math.exp(-((u-.60)**2)/.023)
   spine.rotation.y-=.20*load-.15*release;back.rotation.x-=.12*load-.17*release;head.rotation.x+=.08*load-.08*release
  }
 }
 function respond(a,facing){
  const r=a.reaction
  if(!r||r.kind==='bind'||!r.duration||r.role!=='receive'&&!(r.role==='deliver'&&r.kind==='parry'))return
  // No displacement on the frozen contact frame. Torso buckles on the first
  // live frames and settles through the knees; head is later and smaller.
  const t=Math.min(1,Math.max(0,r.t/r.duration))
  const wave=(p,peak)=>p<peak?Math.sin(p/peak*Math.PI*.5):(1-(p-peak)/(1-peak))**2
  const steel=['parry','block','deflect','clash'].includes(r.kind),hard=['finish','shatter','kick'].includes(r.kind)
  const size=(hard?.66:steel?.26:.42)*Math.max(.72,Math.min(1.18,r.power||1)),sign=r.role==='deliver'?-1:1
  const front=(r.ux*Math.cos(facing)+r.uz*Math.sin(facing))*sign
  const side=(r.uz*Math.cos(facing)-r.ux*Math.sin(facing))*sign
  const impulse=wave(t,.24)*size,lag=wave(t,.36)*size
  // Parent and child angles sum: keep joint excursion moderate.
  spine.rotation.x+=front*impulse*.57;back.rotation.x+=front*impulse*.35
  spine.rotation.z-=side*impulse*.57;back.rotation.z-=side*impulse*.34
  back.rotation.y+=impulse*(a.id?-.19:.19)
  neck.rotation.x-=front*lag*.27;head.rotation.z+=side*lag*.14
  hip.position.y-=impulse*(steel?.08:.15)
 }
 // Capture the full palm frames once from an authored two-handed grip. Keep the
 // fingers closed on the *real* socket when moving the whole hilt to a new arc.
 let grasp=null
 function calibrate(){
  model.position.set(0,0,0);model.rotation.set(0,0,0)
  const o=point(socket),dir=point(tip).sub(o).normalize()
  const neutral=angles(0,0,0).setFromUnitVectors(dir,vec(0,0,1))
  grasp=[R,L].map(h=>({off:point(h).sub(o).applyQuaternion(neutral),q:neutral.clone().multiply(orientation(h)),knuckle:point(joint((h===R?'Right':'Left')+'HandMiddle1')).sub(point(h)).applyQuaternion(orientation(h).invert()).normalize(),fingers:(()=>{const bone=[];h.traverse(b=>{if(b!==h&&b.isBone)bone.push([b,b.quaternion.clone()])});return bone})()}))
 }
 function placeHilt(x,y,z,yaw,el,roll){
  const q=angles(-el,yaw,roll),at=vec(x,y,z)
  const pivot=point(socket),oldQ=orientation(R),oldInv=oldQ.clone().invert()
  const localEdge=point(tip).sub(pivot).normalize().applyQuaternion(oldInv)
  const rq=q.clone().multiply(grasp[0].q),expect=vec(0,0,1).applyQuaternion(q)
  rq.premultiply(oldQ.clone().setFromUnitVectors(localEdge.applyQuaternion(rq),expect))
  const wr=point(R).sub(pivot).applyQuaternion(oldInv).applyQuaternion(rq).add(at)
  const elbow=(hand,at,rot,g,bias)=>{
   const to=at.clone().sub(point(hand.parent.parent)).addScaledVector(g.knuckle.clone().applyQuaternion(rot),-hand.position.length())
   return to.normalize().multiplyScalar(.96).addScaledVector(bias.normalize(),.04)
  }
  arm(R,wr,elbow(R,wr,rq,grasp[0],vec(-.99,-.65,-.62)),rq)
  const lw=grasp[1].off.clone().applyQuaternion(q).add(point(socket)),lq=q.clone().multiply(grasp[1].q)
  arm(L,lw,elbow(L,lw,lq,grasp[1],vec(.96,-.75,-.56)),lq)
  for(const g of grasp)for(const [b,shape] of g.fingers)b.quaternion.copy(shape)
 }
 function phrase(a,index){
  model.position.set(0,0,0);model.rotation.set(0,0,0)
  const t=beat(a),[x,y,z,yaw,el,hipYaw,shoulder,pitch,height,travel,roll]=drawPose(index,t)
  // Shoulder turn is distal: the belt starts the change, the rib cage catches up;
  // neck keeps eye line on the rival; no head glued to a spinning chest.
  hip.position.y=height
  // The hips unwind first. Keep the hilt on its sampled contact arc;
  // the shoulders drive through after the feet brace. On the downstroke
  // this sequence is a forward hinge instead of a sideways turn.
  const window=(lo,hi)=>sin(PI*Math.max(0,Math.min(1,(t-lo)/(hi-lo))))**2
  const coil=window(.05,.43),drive=window(.255,.59),through=window(.51,.94)
  const turn=index===1?-1:index===2?.35:1
  const belt=hipYaw+turn*(.245*drive-.146*through)
  const ribs=shoulder+turn*(-.083*coil+.118*through)
  const side=turn*(.065*coil-.073*through+.021*drive)
  const lean=pitch+(index===2?-.065:.084)*coil+.096*through
  absolute(hip,angles(.03+pitch*.34+.075*drive,belt,side))
  absolute(spine,angles(lean*.60,belt*.61+ribs*.39,side*.65))
  absolute(back,angles(lean*.88,belt*.29+ribs*.71,-side))
  absolute(chest,angles(lean,ribs,-side*1.85))
  absolute(neck,angles(.07+lean*.34,ribs*.34,-side*.82))
  absolute(head,angles(.045+lean*.15,ribs*.14,-side*.28))
  // Telegraph with the near clavicle and the rib cage before the front
  // knuckles turn. Finish the shoulder gesture ahead of the live blade window.
  const prep=sin(PI*Math.min(1,t/.405))**2,contra=index===1?-1:1
  if(prep>.0001){
   chest.rotateY(-.20*contra*prep);chest.rotateZ((index===2?-.095:.065*contra)*prep)
   collars[0].rotateY(-.19*contra*prep);collars[0].rotateZ((index===2?.27:.14)*prep)
   collars[1].rotateY(.13*contra*prep);collars[1].rotateZ(-.09*prep)
  }
  placeHilt(x,y,z,yaw,el,roll)
  for(const [i,[,,foot,toe]] of legs.entries()){
   // Pivot the rear heel on push-off. A flat lead sandal receives
   // the weight before the back knee comes through.
   const lift=i?window(.095,.477):window(.27,.79)
   const toeOut=i?-.075:.43-.26*lift
   absolute(foot,angles(.02+(i?.139:.45)*lift,toeOut,0))
   toe.rotation.x=-lift*(i?.09:.28)
  }
  return travel
 }
 // Carry the actual steel through the school's windup, release and recovery.
 // The eight casts use the same physical blade as a normal cut; only poses differ.
 function school(a,seq){
  model.position.set(0,0,0);model.rotation.set(0,0,0)
  const t=beat(a),[x,y,z,yaw,el,belt,ribs,pitch,height,transfer,roll]=sampleDance(seq,a)
  const bank=Math.max(-.17,Math.min(.17,-.12*ribs+.055*Math.sin(Math.PI*t)))
  hip.position.y=height
  absolute(hip,angles(.03+pitch*.23,belt,bank*.49))
  absolute(spine,angles(pitch*.51,belt*.67+ribs*.33,bank*.72))
  absolute(back,angles(pitch*.79,belt*.31+ribs*.69,bank))
  absolute(chest,angles(pitch,ribs,bank*1.17))
  absolute(neck,angles(.05+pitch*.38,ribs*.36,bank*.40))
  absolute(head,angles(.035+pitch*.10,ribs*.11,bank*.19))
  placeHilt(x,y,z,yaw,el,roll)
  if(a.weapon===7&&a.form==='g'){
   // The off hand opens from its real grip, climbs just outside the cheek,
   // then returns before the release. No extra weapon, steering or "ranged hit".
   const curve=t=>Math.max(0,Math.min(1,t)),smooth=t=>(t=curve(t))*t*(3-2*t)
   const open=smooth(t/.16)*(1-smooth((t-.365)/.16))
   if(open>.00001){
    const g=capture(),target=point(L).lerp(vec(.30,1.51,.15+.09*t),open)
    reach(target,vec(.86,-.40,.05),.91,.10,.42)
    const line=vec(.015,.965,.13).normalize(),hand=point(L)
    const q=orientation(L),from=point(knuckle).sub(hand).normalize()
    absolute(L,q.clone().setFromUnitVectors(from,line).multiply(q))
    for(const [i,[base,middle,tip]] of fingers.entries()){
     base.rotation.z=i<2?-.10:-1.15;middle.rotation.z=i<2?-.05:-.98;tip.rotation.z=i<2?-.05:-.75
    }
    // Ease back into the grasp, including the delicate 2-finger opening.
    if(open<1){
     absolute(L,orientation(L).slerp(g.rot.clone().multiply(g.rear),1-open))
     for(const [j,[b,f]] of grasp[1].fingers.entries()) b.quaternion.slerp(f,1-open)
    }
   }
  }
  for(let i=0;i<2;i++){
   const [thigh,shin,foot,toe]=legs[i],d=seq.feet
   const u=Math.max(0,Math.min(1,(t-(i?d[6]:d[8]))/(i?d[7]:d[9]))),lift=Math.sin(Math.PI*u)**2
   const turn=i?-.055:.13
   absolute(thigh,angles(-.32+.06*lift,turn,(i?-.075:.075)))
   absolute(shin,angles(.45-.17*lift,turn,0))
   absolute(foot,angles(.03+lift*(i?.12:.39),turn,0))
   toe.rotation.x=-.20*lift
  }
  return transfer
 }
 // Once the back knee yields, the blade stops presenting an attack. Lower it
 // past the *outside* of the forward leg; the free palm supports the thigh.
 function catchFall(){
  model.position.set(0,0,0);model.rotation.set(0,0,0)
  const hold=point(socket),line=point(tip).sub(hold).normalize()
  return [R,L].map(h=>({at:point(h),q:orientation(h),pole:point(h.parent).sub(point(h.parent.parent)).normalize(),hold,line}))
 }
 function defeat(fall,caught,age){
  model.position.set(0,0,0);model.rotation.set(0,0,0)
  const weight=fall*fall*(3-2*fall),hipY=point(hip).y
  // Let the chin turn past the sleeve rather than disappearing into it.
  neck.rotation.x-=.26*weight;neck.rotation.y+=.25*weight;head.rotation.x-=.12*weight
  caught=caught??catchFall()
  placeHilt(-.32,hipY+.060,.42,-.83,-.32,-.30)
  // Use the authored forward knee space, not the preceding frame's world IK.
  reach(vec(-.01,hipY+.105,.40),vec(.64,-.82,-.35),-.42,.28,.08)
  // Fall from the incoming grip, not from the high guard of an unrelated
  // mocap clip. Keep the silhouette frozen on contact; let the blade settle.
  const u=Math.max(0,Math.min(1,(age-.025)/.56)),release=u*u*(3-2*u)
  for(const [i,h] of [R,L].entries()){
   const start=caught[i],rot=start.q.clone().slerp(orientation(h),release)
   const pole=start.pole.clone().lerp(point(h.parent).sub(point(h.parent.parent)).normalize(),release)
   let wrist=start.at.clone().lerp(point(h),release)
   if(i===0){
    const hold=point(socket),line=point(tip).sub(hold).normalize(),inv=orientation(h).invert()
    const aim=start.line.clone().applyQuaternion(rot.clone().identity().slerp(rot.clone().setFromUnitVectors(start.line,line),release))
    rot.premultiply(rot.clone().setFromUnitVectors(line.clone().applyQuaternion(inv).applyQuaternion(rot),aim))
    wrist=point(h).sub(hold).applyQuaternion(inv).applyQuaternion(rot).add(start.hold.clone().lerp(hold,release))
   }
   arm(h,wrist,pole,rot)
  }
 }
 function charge(a,clock,rest=false){
  // Low two-handed hassō preparation: weight beneath the hips, elbows out
  // of the rib cage. The blade sweeps up beside the cheek, not through it.
  model.position.set(0,0,0);model.rotation.set(0,0,0)
  const where=point(socket),line=point(tip).sub(where).normalize(),rq=orientation(R),lq=orientation(L)
  const right=point(R).sub(where),left=point(L).sub(where)
  const u=Math.max(0,Math.min(1,(a.ki??0)/100)),b=sin(clock*2.18)*.005
  if(rest)hip.position.y=.795+.005*sin(clock*1.85)
  else hip.position.y-=.047+.052*u
  absolute(spine,angles(rest?.07:.18,rest?.36:.30+.09*u,.035))
  absolute(back,angles(rest?.12:.27,rest?.19:.02-.11*u,.065))
  absolute(chest,angles((rest?.17:.32)+b,rest?-.12:-.28-.29*u,.085))
  absolute(neck,angles(.12,-.1,-.045));absolute(head,angles(.075,-.015,-.05))
  const goal=rest?vec(-.08,.895+b,.415):vec(-.19-.045*u,1.01+.15*u+b,.395-.047*u)
  const axis=(rest?vec(-.43,-.42+b,1):vec(-.28-.22*u,.46+.72*u,1-1.38*u)).normalize()
  const pivot=rq.clone().setFromUnitVectors(line,axis)
  pivot.premultiply(pivot.clone().setFromAxisAngle(axis,-.28-.32*u))
  arm(R,right.applyQuaternion(pivot).add(goal),vec(-.91,-.48,-.89),rq.premultiply(pivot))
  arm(L,left.applyQuaternion(pivot).add(point(socket)),vec(.68,-.97,-.22),lq.premultiply(pivot))
 }
 // Rei: an open palm to the chest, weapon lowered beside the hip. Bend
 // from the waist, not the planted sandals; keep the tip out of the floor.
 function salute(c,b){
  const bend=(node,pitch,yaw,roll,w)=>absolute(node,orientation(node).slerp(angles(pitch,yaw,roll),w))
  bend(spine,.145+.78*b,.12,0,c);bend(back,.13+.90*b,.06,0,c)
  bend(chest,.12+.97*b,-.035,0,c);bend(neck,.13+.97*b,-.015,0,c)
  bend(head,.11+1.07*b,0,0,c)
  const h=point(socket),rq=orientation(R),rw=point(R).sub(h),dir=point(tip).sub(h).normalize()
  const safe=vec(-.28,-.28,-.92).normalize(),pivot=rq.clone().setFromUnitVectors(dir,safe)
  const loc=h.clone().lerp(vec(-.39,.81-.07*b,.035+.10*b),c)
  const turn=rq.clone().identity().slerp(pivot,c)
  const pole=(hand,to,k)=>point(hand.parent).sub(point(hand.parent.parent)).normalize().lerp(to.normalize(),k)
  arm(R,rw.applyQuaternion(turn).add(loc),pole(R,vec(-.86,-.79,-.39),c),rq.premultiply(turn))
  const chestpoint=point(chest).add(vec(.028,.106-.07*b,.194))
  const wrist=point(L).lerp(chestpoint,c*(.22+.78*b))
  const lq=orientation(L);arm(L,wrist,pole(L,vec(.74,-.95,-.32),c*(.22+.78*b)),lq)
 }
 return {carry,capture,bridge,charge,phrase,school,calibrate,accent,respond,salute,softenElbows,rollForm,defeat,catchFall}
}
