import {applyCostumePalette,atlasDyes} from './costume-palette.mjs'
import {openingActor} from './ritual-choreo.mjs'
import {refineArena,contactShadows} from './fight-stage-art.mjs'
import {beat as phraseBeat} from './choreo-v33.mjs'
import {bladeDance} from './school-forms-v34.mjs'
import {tailor,bodyPhrase,strokeTiming,clothMotion} from './weight-shift.mjs'
import {preparePearl} from './pearl-cpu.mjs'
import {dragonStage,drawDragons} from './long-stage.mjs'
import {outfit} from './tsuba.mjs'
import {runStride} from './steps.mjs'
import {carriage} from './kamae.mjs'
import {setup} from './blade-art.mjs'
import {swordStance,support,heading,breath,strideLength} from './stance.mjs'
import * as T from './rig.mjs'
import {sat,smooth} from './combat.mjs'
const vec=(...v)=>new T.Vector3(...v),mix=(a,b,k)=>a+(b-a)*sat(k)
const bladePaths=[T.paths.Vermilion,T.paths.Jade]
function pose(a,match){
 const {state:s,t,chain:c}=a
 const idle=.225-.214*Math.cos(match.clock*3.22+a.id)
 const swing=(side,start,hit,stop)=>{const phase=strokeTiming(t,a.hit,a.duration);return [side,t<=a.hit?mix(start,hit,phase.before):mix(hit,stop,phase.after)]}
 switch(s){
 case 'charge':return [1,1+.045*smooth(t/.48)]
 case 'rush':{
  if(a.done)return [0,1+smooth(a.t/.29)*.25]
  const b=match.pair[1-a.id]
  // The cut should arrive when the leading edge can hit, not when the
  // runner reaches their final position on the far side of the opponent.
  const gap=(b.x-a.x)*a.ux+(b.z-a.z)*a.uz-a.reach
  const remaining=gap+Math.max(0,a.wind-t)*(a.id&&!match.duo?17.6:21.3)
  const closure=b.state==='rush'?4.7:2.62
  return [0,.58+.16*smooth(t/a.wind)+.26*sat(1-remaining/closure)]
 }
 case 'recoil':return [1,5.31+.59*smooth(t/a.duration)]
 case 'cut':
  if(a.form==='flip')return swing(0,7.39,7.755,8.04)
  if(a.form==='kick'||a.form==='lift')return swing(0,1.76,2.167,2.47)
  if(a.form==='slip')return swing(1,6.25,6.66,7.08)
  return swing(0,...[[.59,1,1.205],[1.205,1.5,1.76],[1.76,2.16667,2.43]][c])
 // Both parries use the same two-hand grip. Rotate it as a single unit.
 case 'guard':return [1,1+.083*Math.sin(a.stagger/.135*Math.PI)]
 case 'slip':return [0,6.36+.69*t/a.duration]
 case 'flip':return [0,10.41+1.22*t/a.duration]
 case 'kick':return swing(0,8.25,9,9.66)
 case 'skill':{
  if(a.form==='g')return swing(1,9.7,10.98,11.58)
  if(a.form==='f')return a.chain?swing(0,1.205,1.5,1.76):swing(...[[0,.59,1,1.20],[1,6.25,6.66,7.08],[0,1.76,2.167,2.47],[0,.59,1,1.2],[0,1.19,1.5,1.78],[1,6.25,6.66,7.08],[0,7.37,7.755,8.13],[0,1.76,2.167,2.47]][a.weapon])
  if(c)return a.weapon===7?swing(0,7.37,7.755,8.13):swing(0,1.18,1.5,1.79)
  const stroke=[[0,.61,1,1.23],[0,1.16,1.5,1.79],[1,6.24,6.66,7.06],[0,.54,1,1.2],[1,9.77,10.98,11.55],[0,1.19,1.5,1.82],[0,7.25,7.755,8.18],[1,9.7,10.98,11.58]][a.weapon]
  return swing(...stroke)
 }
 case 'bind':return [a.id,3.625+1.58*sat(match.bind.t/1.47)]
 case 'lift':return [0,5.22+.56*t/a.duration]
 case 'stun':return [1,5.26+.8*t/a.duration]
 case 'fall':return [1,9.0+.34*smooth(t/.48)]
 default:return [a.id,idle]
 }
}
function sample(side,t){
 const r=bladePaths[side],u=Math.max(0,t)*48,k=Math.floor(u),f=i=>mix(r[k][i],r[k+1][i],u-k)
 return [1,4].map(i=>({x:f(i),y:f(i+1),z:f(i+2)}))
}
function anchor(a,match){
 if(!match.bind)return [a.x,a.z]
 const [,t]=pose(a,match),n=Math.round(t*24)
 const [p,b]=match.pair,r=T.frames['y'+a.id+Math.floor(n/48)][n%48]
 const [ux,uz]=match.bind.axis
 return [(p.x+b.x)/2+r[14]*ux,(p.z+b.z)*.5+r[14]*uz]
}
function dye(model,color){
 const edgeMats=[],map=new Map(),[,cloth,belt]=T.clothes[color]
 model.traverse(o=>{
  if(!o.isMesh)return
  o.frustumCulled=false
  const base=o.material
  if(map.has(base)){o.material=map.get(base);return}
  const m=o.material=base.clone();map.set(base,m)
  if(m.map)m.map.anisotropy=4
  const intensity={Kosode:1.14,Greaves:.25,Tabi:.14,Kote:.31,Sode:.71,Hakama:.59,Obi:1.03,Cowl:.81}[m.name]
  if(intensity){
   const dye=new T.Color(m.name==='Obi'?belt:cloth).multiplyScalar(intensity*(color===0?1.62:1))
   m.onBeforeCompile=shader=>{
    shader.uniforms.dye={value:dye}
    shader.fragmentShader='uniform vec3 dye;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
    float v=dot(diffuseColor.rgb,vec3(.32,.52,.16));
    float k=clamp((sqrt(v)-.042)*3.87,.062,1.4);
    diffuseColor.rgb=dye*k+vec3(.005,.004,.008)+diffuseColor.rgb*vec3(.125,.127,.19);`)
   }
  }
  if(['sash','sash_dark'].includes(m.name))m.color.set(belt).multiplyScalar(m.name==='sash'?.93:.54)
  if(['Inlay','Hamon','Yakiba','Tamahagane'].includes(m.name)){
   edgeMats.push(m)
  }
 })
 return tint=>{
  for(const m of edgeMats){
   m.color.set(tint).lerp(new T.Color('white'),.54)
   m.emissive.set(tint).multiplyScalar(m.name==='Hamon'?.86:.24)
  }
 }
}
const position=o=>o.getWorldPosition(vec())
function rotateLimb(o,from,to){
 const parent=o.parent.getWorldQuaternion(o.quaternion.clone())
 const q=o.quaternion.clone().setFromUnitVectors(from.normalize(),to.normalize())
 o.quaternion.premultiply(parent.clone().invert().multiply(q).multiply(parent))
 o.updateWorldMatrix(false,false)
}
function soleHeight(foot){
 // Local support hull measured on Yến's heel, ball and articulated toes.
 // Use the vertical row only. A pitched sandal needs more clearance than
 // a flat one, even when both ankles are at exactly the same height.
 const toe=foot.children[0]
 toe.updateWorldMatrix(true,false)
 const f=foot.matrixWorld.elements,t=toe.matrixWorld.elements
 return .001+Math.max(
  .099*f[5]+.036*Math.abs(f[1])+.056*f[9],
  .105*f[5]+.034*Math.abs(f[1])-.086*f[9],
  f[13]-t[13]+.029*t[5]+.056*Math.abs(t[1])+Math.max(-.098*t[9],.04*t[9]))
}
const up=vec(0,1,0)
function restFoot(i,floor,yaw,base){
 return vec(i?-.14:.15,floor,i?.34:-.41).applyAxisAngle(up,yaw).add(base)
}
const wrap=r=>Math.atan2(Math.sin(r),Math.cos(r))
// Two-bone solve with the authored bend plane or an explicit running pole.
function plant(foot,delta,pole){
 const shin=foot.parent,thigh=shin.parent,h=position(thigh),k=position(shin),f=position(foot)
 const qa=foot.getWorldQuaternion(foot.quaternion.clone())
 const l1=h.distanceTo(k),l2=k.distanceTo(f),axis=f.clone().add(delta).sub(h)
 const d=Math.max(.26,Math.min(l1+l2-.003,axis.length()))
 axis.normalize()
 const along=(l1*l1-l2*l2+d*d)/(2*d),normal=pole||k.clone().sub(h)
 normal.addScaledVector(axis,-normal.dot(axis)).normalize()
 const knee=axis.clone().multiplyScalar(along).addScaledVector(normal,Math.sqrt(Math.max(0,l1*l1-along*along)))
 rotateLimb(thigh,k.clone().sub(h),knee.clone())
 rotateLimb(shin,position(foot).sub(position(shin)),axis.multiplyScalar(d).sub(knee))
 foot.quaternion.copy(shin.getWorldQuaternion(qa.clone()).invert().multiply(qa))
}
// A lunge can consume more space than the full leg can span. Reach the
// floor first, then release the trailing foot along the direction of travel.
function groundTarget(foot,raw,goal){
 const knee=position(foot.parent),thigh=position(foot.parent.parent)
 const length=thigh.distanceTo(knee)+knee.distanceTo(raw)-.006,dy=goal.y-thigh.y
 const room=Math.sqrt(Math.max(.0001,length*length-dy*dy))
 const flat=Math.hypot(goal.x-thigh.x,goal.z-thigh.z)
 if(flat>room){
  const f=room/flat
  goal.x=thigh.x+f*(goal.x-thigh.x)
  goal.z=thigh.z+f*(goal.z-thigh.z)
 }
}
export function makeActor(gl,scene,color,edge){
 const model=T.clone(gl.scene),bone=n=>model.getObjectByName('mixamorig'+n)
 tailor(model);const cloth=clothMotion(model)
 scene.add(model);const tint=dye(model,color);tint(edge);applyCostumePalette(model,color)
 const equip=outfit(model)
 const mixer=new T.AnimationMixer(model)
 const clips=gl.animations.map(clip=>{
  const c=mixer.clipAction(clip);c.setLoop(T.LoopOnce,1).play();c.paused=true;c.clampWhenFinished=true;return c
 })
 const hips=bone('Hips'),feet=[bone('LeftFoot'),bone('RightFoot')],spine=bone('Spine'),head=bone('Neck')
 const toes=[bone('LeftToeBase'),bone('RightToeBase')]
 const edges=['Edge_Start','Edge_End'].map(n=>model.getObjectByName(n))
 const {carry,capture,bridge,charge,phrase,school,calibrate,accent,respond,salute,softenElbows,rollForm,defeat,catchFall}=carriage(model),stance=swordStance(model),locks=[null,null]
 let fixed=[null,null],activeFoot=-1,stepFrom=null,stepTo=null,stepStamp=0
 let guardSwap=false,startFeet=null,roll=null,fromRun=false,fromRoll=false,cutStep=null
 let schoolStep=null,oldTransfer=0,afterSchool=false,afterCut=false
 let fallHands=null,savedGrip=null,facing=null,strideYaw=0,actor=null,lastTravel=0,lastGait=-1,prior='',fade=1,oldHip=0
 const bones=[];model.traverse(o=>{if(o.isBone||o.name==='Socket_Katana')bones.push(o)})
 const clean=bones.map(o=>o.quaternion.clone()),root=hips.position.clone()
 const previous=clean.map(q=>q.clone())
 clips.forEach((c,i)=>{c.time=1;c.weight=i});mixer.update(0);calibrate()
 bones.forEach((b,i)=>clean[i].copy(b.quaternion));root.copy(hips.position)
 function markers(x,z,project){
  return {base:project(vec(z,0,x)),feet:feet.map(f=>project(position(f))),bladeMid:project(edges[0].parent.localToWorld(vec(0,.476,-.010))),blade:edges.map(e=>project(position(e))),feetWorld:feet.map(o=>{const p=position(o);return [p.z,p.x,p.y]}),bladeWorld:edges.map(e=>{const p=position(e);return [p.z,p.x,p.y]}),headWorld:(p=>[p.z,p.x,p.y])(position(head)),head:project(position(head))}
 }
 let held=null
 return (a,match,dt,project)=>{
  // The rig is shared by rematches and practice resets, foot locks are not.
  if(actor!==a){
   actor=a;held=null;fixed=[null,null];activeFoot=-1;facing=savedGrip=null;lastGait=-1;prior='';locks.fill(null);startFeet=null;roll=null
  }
  // During contact stop the recipient stays in the last live pose. Solve
  // the attacker's contact once, then reproject both skins as the lens moves.
  // A wall-clock crossfade here used to lift the victim's sword mid-freeze.
  if(a.hitStop>0&&a.reaction&&prior){
   if(held===a.reaction||a.reaction.role==='receive')return markers(a.x,a.z,project)
   held=a.reaction
  }else held=null
  a=openingActor(match,a)
  const next=match.weapons?.[a.weapon]?.color
  if(next&&next!==edge){edge=next;tint(edge)}
  const opponent=match.pair[1-a.id]
  // Keep the tip on line inside immediate striking distance. At longer
  // measure the hands can relax into gedan without losing sight of the rival.
  const distance=Math.hypot(opponent.x-a.x,opponent.z-a.z)
  const pressure=a.reiCarry?0:smooth((4.4-distance)/2.0)
  const settled=!pressure&&!a.reiCarry&&a.state==='idle'&&a.walk<.10&&a.t>1.15&&Math.hypot(a.stepX||0,a.stepZ||0)<.10
  const dance=bladeDance(a,match)
  const [side,time]=settled||dance?[1,1]:pose(a,match),[x,z]=anchor(a,match),op=opponent
  const walking=a.state==='idle'||a.state==='guard'
  const vx=a.stepX??a.vx,vz=a.stepZ??a.vz,speed=Math.hypot(vx,vz)
  const running=walking&&a.state==='idle'&&a.run>.18&&speed>.12&&a.walk>.12
  const bearing=a.aim??(a.state==='charge'?a.chargeAim:null)??heading(a,op),travelYaw=Math.atan2(vz,vx)
  // Turn the body without delaying the sword's active hit frame.
  const targetYaw=match.bind?Math.atan2(match.bind.axis[1],match.bind.axis[0])+a.id*Math.PI:
    match.pass||['rush','skill','kick','cut'].includes(a.state)?Math.atan2(a.uz,a.ux):bearing
  const turnRate=walking?15:a.state==='cut'||a.state==='rush'?38:22
  if(facing===null||match.bind)facing=targetYaw
  else facing+=Math.max(-turnRate*dt,Math.min(turnRate*dt,wrap(targetYaw-facing)))
  let turn=wrap(travelYaw-facing)
  const label=settled?'gedan':running?'run'+(Math.abs(turn)>2.71?'back':''):walking?a.state+(a.state==='guard'?a.vertical:'')+a.gait:dance?'art:'+dance.name+':'+(a.swingId||0):a.state+a.chain
  if(running&&prior===label&&label==='run')turn=strideYaw+Math.max(-14*dt,Math.min(14*dt,turn-strideYaw))
  strideYaw=turn
  const charging=a.state==='charge',flipping=a.state==='flip',falling=a.state==='fall'
  const phrased=a.state==='cut'||a.state==='skill'||a.state==='kick'
  const weight=phrased?bodyPhrase(a):null
  // Strafe gait bins change as the opponent moves. Restart a run blend
  // only on a real change of course, preserving planted contacts.
  if(prior!==label||(running&&Math.abs(wrap(travelYaw-lastTravel))>.55)){
   startFeet=prior?feet.map(position):null
   cutStep=null;schoolStep=null;oldTransfer=hips.position.z;afterSchool=prior.startsWith('art:');afterCut=prior.startsWith('cut')
   // Capture the grip before blending arms to keep the edge close to its path.
   const twoHands=!!dance||charging||a.state==='cut'&&!a.form||afterCut||afterSchool||prior.startsWith('charge')||settled||prior==='gedan'
   const draw=twoHands||prior.startsWith('flip')||running||prior.startsWith('run')||a.state==='guard'||prior.startsWith('guard')
   savedGrip=prior&&draw&&(walking||!!dance||charging||a.state==='cut'||a.state==='rush')?capture():null
   // The belt's forward travel is blended below, outside local grip space.
   if(savedGrip)savedGrip.hold.z-=oldTransfer
   fallHands=falling&&prior?catchFall():null
   guardSwap=prior.startsWith('guard')&&a.state==='guard'
   fromRun=prior.startsWith('run');fromRoll=prior.startsWith('flip')
   locks.fill(null);fixed=[null,null];activeFoot=-1
   if(flipping){
    // The authored clip is a back somersault. Play it forwards on retreat
    // and backwards on advance. Never rotate the rig to face backwards.
    const start=prior?model.rotation.y:bearing
    const travel=wrap(Math.atan2(a.dz,a.dx)-start)
    roll={start,forward:Math.cos(travel)>.001,turn:Math.asin(Math.sin(travel))*Math.sign(Math.cos(travel)||1)}
   }
   bones.forEach((o,i)=>previous[i].copy(o.quaternion));oldHip=hips.position.y
   fade=prior?0:1;prior=label
  }
  // Allow the forward somersault the same compression time on landing as
  // the backward one. Keep the clip's rotation intact through the apex.
  const u=a.t/a.duration
  const retime=smooth((u-.25)/.48)*(1-smooth((u-.81)/.19))
  const frame=flipping?10.41+1.22*(roll.forward?1-u-.041*retime:u+.035*retime):time
  clips.forEach((c,i)=>{c.time=frame;c.weight=i?side:1-side})
  bones.forEach((o,i)=>o.quaternion.copy(clean[i]));hips.position.copy(root)
  mixer.update(0)
  bones.forEach((o,i)=>clean[i].copy(o.quaternion));root.copy(hips.position)
  const braking=fromRun&&a.state==='idle'&&!running&&speed<.12
  if(settled)charge(a,match.clock,true)
  if(walking&&!settled){
   stance(a.id,match.clock,a.gait,a.step,running||braking?0:a.walk,a.state==='guard',0)
   carry(a,match.clock,turn,running,pressure)
   if(a.reiCarry>0)salute(a.reiCarry,a.reiBow)
  }
  if(charging)charge(a,match.clock)
  const drawn=a.state==='cut'&&!a.form?Math.max(0,Math.min(2,a.chain|0)):-1
  const drawnShift=dance?school(a,dance):drawn>=0?phrase(a,drawn):null
  if(weight&&drawn<0&&!dance){
   hips.position.y-=weight.drop;spine.rotation.x+=weight.lean;spine.rotation.y+=weight.twist;head.rotation.y-=weight.twist*.48
  }
  if(!dance)accent(a,match)
  if(flipping)rollForm(a)
  const gathering=(afterSchool||afterCut)&&a.state==='idle'&&a.walk<.13&&speed<.1
  fade=sat(fade+dt/(falling?.143:dance?Math.min(.079,a.hit*.35):gathering?(afterSchool?.34:.232):settled?.32:guardSwap?.13:a.state==='guard'?.078:a.state==='bind'?.05:running?.132:braking?.292:walking&&fromRoll?.147:walking?.119:a.state==='cut'||a.state==='rush'?.064:a.state==='kick'?.069:flipping?.123:.09))
  if(fade<1){
   // Compress into the vault before bringing the blade overhead.
   const blend=smooth(flipping?fade**1.38:fade)
   // Blend in the incoming clip's local origin. After the arm solve the
   // simulation supplies the root transform and the belt transfer once.
   const wanted=savedGrip&&capture()
   if(wanted){wanted.hold.x-=hips.position.x;wanted.hold.z-=hips.position.z}
   bones.forEach((o,i)=>o.quaternion.slerp(previous[i],1-blend))
   hips.position.y=mix(oldHip,hips.position.y,blend)
   if(wanted){
    hips.position.x=hips.position.z=0
    bridge(savedGrip,wanted,blend,drawn>=0)
   }
  }
  if(!a.reiCarry&&(charging||walking&&!running))softenElbows(a.state,!settled&&a.walk>.1)
  respond(a,facing)
  const fall=falling?smooth((a.t-.04)/.65):0
  if(braking)hips.position.y-=.024*Math.sin(Math.PI*fade)
  let yaw=facing
  let landing
  if(flipping){
   // Aim at the opponent from the predicted landing, including a vault past
   // them. Complete the turn in flight, while both feet are free.
   const left=1-smooth(a.t/a.duration)
   landing=vec(z+left*a.dz,0,x+left*a.dx)
   landing.clampLength(0,a.radius||9)
   const finish=a.aim??Math.atan2(op.z-landing.x,op.x-landing.z)
   // Unwrap around the previous prediction so a vault across the target
   // cannot reverse its twist when the bearing crosses the +/- PI seam.
   const last=roll.twist??0
   const twist=roll.twist=last+wrap(finish-roll.start-last)
   const bank=roll.turn*.58*Math.sin(Math.PI*smooth(a.t/.41))
   yaw=roll.start+twist*smooth((a.t-.06)/.33)+bank
  }
  hips.position.x=0;hips.position.z=drawnShift??(weight?weight.shift:0)
  if((afterCut||afterSchool)&&fade<1)hips.position.z=mix(oldTransfer,hips.position.z,smooth(fade))
  hips.position.y-=.211*fall
  if(fall){
   spine.rotation.x+=fall*1.205;head.rotation.x+=fall*.28
   hips.rotation.x+=fall*.3
  }
  if(a.state==='fall')defeat(fall,fallHands,a.t)
  facing=yaw;model.rotation.y=yaw
  model.position.set(z,0,x)
  if(dance&&!schoolStep){
   const from=feet.map((f,i)=>(startFeet?.[i]||restFoot(i,soleHeight(f),yaw,model.position)).clone())
   schoolStep={from,base:model.position.clone()}
  }
  if(drawn>=0&&!cutStep){
   const stride=Math.max(0,Math.min(.48,a.travel||0,Math.hypot(op.x-a.x,op.z-a.z)-1.39))
   const from=feet.map((f,i)=>(startFeet?.[i]||restFoot(i,soleHeight(f),yaw,model.position)).clone())
   // The lead foot sets down first. The rear heel yields only once the upper
   // body has crossed, instead of the stock clip sliding both shoes on contact.
   const focus=drawn===1?.075:drawn===2?.19:.155
   const to=from.map((v,i)=>{
    const local=vec(i?-.16:.17,.10,i?.34+focus:-.39+(drawn===1?.09:-.07))
    return local.applyAxisAngle(up,yaw).add(model.position).add(vec(Math.sin(yaw)*stride,0,Math.cos(yaw)*stride))
   })
   cutStep={from,to,stride}
  }
  if(charging||settled){
   const desired=feet.map((f,i)=>restFoot(i,soleHeight(f),yaw,model.position))
   for(let i=0;i<2;i++)if(!fixed[i]){fixed[i]=(startFeet?.[i]||desired[i]).clone();fixed[i].y=desired[i].y}
   if(activeFoot<0){
    const miss=desired.map((g,i)=>Math.hypot(g.x-fixed[i].x,g.z-fixed[i].z))
    const n=miss[1]>miss[0]?1:0
    if(miss[n]>.115){activeFoot=n;stepStamp=a.t;stepFrom=fixed[n].clone();stepTo=desired[n].clone().lerp(fixed[n],-.22)}
   }
   if(activeFoot>=0){
    const u=sat((a.t-stepStamp)/.15);fixed[activeFoot].copy(stepFrom).lerp(stepTo,smooth(u));fixed[activeFoot].y=desired[activeFoot].y+.055*Math.sin(Math.PI*u)
    if(u===1)activeFoot=-1
   }
  }
  // World positions refresh only their ancestor chains until final skinning.
  // Correct remaining interpolation error on the support foot in world coordinates.
  for(let i=0;i<2;i++){
   const foot=feet[i],raw=position(foot)
   if(!running&&(lastGait!==a.gait||!walking||a.walk<.4))locks[i]=null
   if(a.state==='fall'){
    // The back knee takes the weight; the front sandal stays under the
    // chest. Target the sole surface, not the toe pivot (not the same plane).
    const u=smooth(a.t/.45),floor=soleHeight(foot)+.006
    const goal=vec(i?-.18:.20,floor,i?.32:-.54).applyAxisAngle(up,yaw).add(model.position)
    if(startFeet)goal.lerp(startFeet[i],1-u)
    goal.y=Math.max(floor,goal.y)
    const pole=vec(i?-.23:.33,i?.12:-1,i?1:.72).applyAxisAngle(up,yaw).normalize()
    plant(foot,goal.sub(raw),pole)
    continue
   }
   const floor=soleHeight(foot)
   if(flipping){
    // Take off from the rendered stride, then reach for fixed world-space
    // footholds during descent. Let the knee flex as the hips absorb impact.
    const goal=raw.clone()
    if(a.t<.105&&startFeet){
     goal.lerp(startFeet[i],1-smooth(a.t/.105))
    }else if(a.t>.327){
     const landingFoot=restFoot(i,floor,yaw,landing)
     const contact=smooth((a.t-.327)/.083)
     const height=goal.y
     goal.lerp(landingFoot,contact)
     goal.y=mix(height,floor,smooth((a.t-.368)/.042))
    }
    goal.y=Math.max(floor,goal.y)
    if(goal.distanceToSquared(raw)>1e-10)plant(foot,goal.sub(raw))
    continue
   }
   if(charging||settled){const g=fixed[i].clone();g.y=Math.max(floor,g.y);plant(foot,g.sub(raw));continue}
   if(a.state==='bind'&&match.bind){
    // Keep the clip's authored crossing of the steel exact. In close tie-up,
    // the knees must occupy different lanes: shorten and open the loaded lead
    // step, preserving the rear brace. The two forearms/shoulders remain on
    // their baked trajectories for reliable edge contacts.
    const u=smooth(match.bind.t/.17)*smooth(fade),body=position(hips)
    const local=raw.clone().sub(body).applyAxisAngle(up,-yaw)
    const centre=vec((match.bind.src[0][1]+match.bind.src[1][1])*.5,0,(match.bind.src[0][0]+match.bind.src[1][0])*.5)
    const clearance=centre.sub(body).applyAxisAngle(up,-yaw).z
    const lead=i===1,spread=lead?(a.id?.287:.355):.225
    const ahead=lead?Math.min(local.z+.04,.37,clearance-(a.id?.255:.300)):Math.min(local.z,-.33)
    const goal=body.clone().add(vec(lead?-spread:spread,0,ahead).applyAxisAngle(up,yaw))
    goal.y=floor
    goal.lerp(raw,1-u);goal.y=Math.max(goal.y,floor)
    const pole=vec(lead?(a.id?-1.25:-1.55):.64,0,lead?.80:.64).applyAxisAngle(up,yaw).normalize()
    const kneePole=position(foot.parent).sub(position(foot.parent.parent)).normalize().lerp(pole,u)
    plant(foot,goal.sub(raw),kneePole)
    continue
   }
   if(dance&&schoolStep){
    const t=phraseBeat(a),d=dance.feet
    const u=sat((t-(i?d[6]:d[8]))/(i?d[7]:d[9])),hop=Math.sin(Math.PI*u)
    const v=i?vec(-d[0],floor,d[2]):vec(d[1],floor,d[3])
    const goal=v.applyAxisAngle(up,yaw).add(schoolStep.base),before=schoolStep.from[i]
    const dir=vec(Math.sin(yaw),0,Math.cos(yaw))
    const actual=model.position.clone().sub(schoolStep.base).dot(dir)
    // Push off a real, fixed sandal; a 2.9m glide cannot be performed with a
    // bolted-down rear foot. When a dash outruns the planted leg, release it,
    // trail the pelvis while airborne and set both feet back at the real root.
    const swing=smooth(u),maxTrail=i?.27:.40
    const [min,max]=actual>0?[Math.max(0,actual-maxTrail),actual]:[actual,Math.min(0,actual+maxTrail)]
    const follow=Math.min(max,Math.max(min,actual*swing))
    goal.lerp(before,1-swing).addScaledVector(dir,follow)
    const flight=Math.max(0,Math.min(1,(Math.abs(actual)-.35)/.6))*Math.sin(Math.PI*sat((t-.25)/.31))
    const frontFirst=d[6]<d[8],frontOwn=t>=.55
    const supports=i===((frontFirst===frontOwn)?1:0)
    const dash=!!(a.form==='f'&&a.weapon===2&&!a.chain)
    const low=1-smooth((t-.72)/.17)
    // Land the leading foot just before Yến Kích releases, then let the
    // trailing foot close. The centre travels on the original combat path.
    const plantLead=dash&&i?1-smooth((t-.425)/.085):1
    goal.y=floor+((i?d[4]:d[5])*hop*(supports?.08:1)+(dash?.031*flight:0))*low*plantLead
    // Clamp on the horizontal plane, not along the complete hip-to-target ray:
    // an unreachable artistic foot mark must not lift both soles off the floor.
    groundTarget(foot,raw,goal)
    const knee=vec(i?-.26:.36,0,1).applyAxisAngle(up,yaw)
    plant(foot,goal.sub(raw),knee)
    continue
   }
   if(drawn>=0&&cutStep){
    const phase=phraseBeat(a),u=i?sat((phase-.095)/.382):sat((phase-.48)/.37)
    const goal=cutStep.from[i].clone().lerp(cutStep.to[i],smooth(u))
    const rise=i?(drawn===2?.136:.077)+.032*cutStep.stride:.047
    goal.y=floor+rise*Math.sin(Math.PI*u)**2
    groundTarget(foot,raw,goal)
    const knee=vec(i?-.21:.39,0,1).applyAxisAngle(up,yaw)
    plant(foot,goal.sub(raw),knee)
    continue
   }
   if(!walking){
    if((weight||a.reaction||a.state==='rush'||a.state==='slip')&&raw.y<floor)plant(foot,vec(0,floor-raw.y,0))
    if(fromRoll&&fade<1&&raw.y<floor)plant(foot,vec(0,floor-raw.y,0))
    continue
   }
   if(gathering&&fade<1&&startFeet){
    // Zanshin: let the front sandal carry the follow-through; gather the
    // rear one first, then reset the front. Ready input still takes priority.
    const u=i?sat((fade-.57)/.43):sat(fade/.53),goal=startFeet[i].clone().lerp(restFoot(i,floor,yaw,model.position),smooth(u))
    goal.y=floor+.050*Math.sin(Math.PI*u)**2
    groundTarget(foot,raw,goal)
    plant(foot,goal.sub(raw),vec(i?-.23:.30,0,1).applyAxisAngle(up,yaw));continue
   }
   if(running){
    const phase=(a.step+i*.5)%1,stance=.267
    const u=sat((phase-stance)/(1-stance)),length=runStride(speed)
    const q=phase<stance?(stance*.5-phase)*length:stance*.5*length*(2*smooth(u)-1)-.116*Math.sin(2*Math.PI*u)
    const lift=Math.abs(Math.sin(Math.PI*u))**1.65
    const side=i?-.096:.096,track=yaw+(Math.abs(turn)>2.71?0:turn)
    const target=vec(z+vz/speed*q+Math.cos(track)*side,.107+(.18+.082*sat((speed-4.95)/2.7))*lift,x+vx/speed*q-Math.sin(track)*side)
    if(phase>=stance)locks[i]=null
    else if(!locks[i]||locks[i].distanceTo(target)>.18)locks[i]=target.clone()
    const goal=(locks[i]||target).clone()
    if(startFeet&&fade<1)goal.lerp(startFeet[i],1-smooth(fade))
    goal.y=Math.max(floor,goal.y)
    // A pole derived from the direction of the sandal keeps the knee in
    // front of the shin throughout recovery, even under a high heel lift.
    const pole=vec(i?-.07:.07,0,1).applyQuaternion(foot.getWorldQuaternion(foot.quaternion.clone()))
    pole.y=0
    plant(foot,goal.sub(raw),pole)
    continue
   }
   if(startFeet&&fade<1&&braking){
    // Finish the airborne step first. Only then unload the supporting leg.
    const first=startFeet[0].y>startFeet[1].y?0:1
    const step=smooth(2*fade-(i===first?0:1))
    const goal=restFoot(i,floor,yaw,model.position)
    goal.lerp(startFeet[i],1-step)
    if(i!==first)goal.y=mix(startFeet[i].y,floor,smooth(fade/.17))
    goal.y=Math.max(floor,goal.y)+.054*Math.sin(step*Math.PI)
    plant(foot,goal.sub(raw))
    continue
   }
   if(startFeet&&fade<1&&(fromRun||fromRoll)){
    const join=smooth(fade)
    const goal=startFeet[i].clone().lerp(raw,join)
    goal.y=fromRoll?floor:Math.max(floor,goal.y)+.035*Math.sin(join*Math.PI)
    plant(foot,goal.sub(raw))
    continue
   }
   if(a.walk<.4){
    plant(foot,vec(0,floor-raw.y,0))
    continue
   }
   // Carriage lowers the pelvis. Preserve authored foot clearance before locking.
   const offset=a.state==='guard'?.055+.02*Math.sin(Math.min(1,a.stagger/.13)*Math.PI):.018
   plant(foot,vec(0,Math.max(floor-raw.y,offset),0));raw.copy(position(foot))
   const planted=support(a.step,i),swing=((a.step+i*.5)%1-.5)*2
   if(planted&&!locks[i])locks[i]=raw.clone()
   if(!locks[i])continue
   if(!planted&&swing>.27){locks[i]=null;continue}
   const delta=locks[i].clone().sub(raw)
   if(delta.length()>.18){locks[i]=planted?raw.clone():null;continue}
   if(!planted)delta.multiplyScalar(1-smooth(swing/.27))
   if(delta.lengthSq()>1e-10)plant(foot,delta)
  }
  for(let i=0;i<2;i++){
   const rise=.003-position(toes[i]).y
   if(rise>.001)plant(feet[i],vec(0,rise,0))
  }
  lastGait=a.gait;lastTravel=travelYaw
  cloth(a,match.clock,dt)
  equip(a.weapon)
  model.updateMatrixWorld(true)
  return markers(x,z,project)
 }
}
// Fit the rendering camera, not the simulation, to the finite depicted floor.
export function fitArenaDepth(v,pair,floor,portrait){
 const {h,depth}=v,spread=Math.abs(pair[0].z-pair[1].z),lo=h*(portrait?Math.max(.66,floor*.88+.026):Math.max(.71,floor+.024)),hi=h*(portrait?.83:.91)
 let distance=12+14*smooth((spread-.7)/5),tilt=v.tilt*(1-.42*smooth((spread-.8)/4.8)),scale=v.scale
 // Invert both WebGL perspective and the baked fallback projection for each
 // permissible base Y. Their intersection guarantees contacts on the same floor.
 function limits(){
  const c=Math.cos(tilt),s=Math.sin(tilt)
  let low=-Infinity,high=Infinity
  for(const p of pair){
   const dz=p.z-depth
   const gl=y=>{const u=(y-h*.5)/(distance*scale);return h*.5+scale*(u*(distance+dz*c)+dz*s)/(c-u*s)}
   const flat=y=>y+dz*tilt*scale*distance/(distance+dz)
   low=Math.max(low,gl(lo),flat(lo));high=Math.min(high,gl(hi),flat(hi))
  }
  return [low,high]
 }
 let [low,high]=limits()
 // The original scale is preserved at ordinary separation; narrow the camera
 // pitch and only slightly reduce magnification for unusually deep spreads.
 for(let j=0;low>high&&j<10;j++){distance+=1;tilt*=.9;scale*=.98;[low,high]=limits()}
 Object.assign(v,{distance,tilt,scale,baseline:Math.min(high,Math.max(low,v.baseline))})
 return v
}
export async function renderer(canvas,colors,edges,look,index,radius){
 if(canvas.getContext('webgl2',{alpha:true,antialias:true}))try{
  const r=new T.WebGLRenderer({canvas,alpha:true,antialias:true})
  const gl=await new T.GLTFLoader().loadAsync('yen-v33.glb')
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(46,1,.06,220)
  const field=await T.createField(scene,index,radius,true)
  const blades=setup(T,scene,r,cam)
  const dragons=dragonStage(scene,r,cam)
  const tint=(base,color,amount)=>new T.Color(base).lerp(new T.Color(color??base),amount)
  scene.add(new T.HemisphereLight(tint(0xfffbe8,look?.key,.28),tint(0xb7ccd8,look?.ground,.35),1.49))
  for(const [x,y,z,n,col] of [[-3,4,-3,1.83,0xfff6da],[-2,1,4,1.52,0xf1faff],[2,3,0,3,0xfff4ca]]){
   const light=new T.DirectionalLight(tint(col,z>0?look?.rim:look?.key,z>0?.43:.37),n);light.position.set(x,y,z);scene.add(light)
  }
  const stageLight=index!=null?refineArena(T,scene,index):null
  const draw=colors.map((c,i)=>makeActor(gl,scene,c,edges[i]))
  return (match,dt,v)=>{
   const {w,h,cx,cy,cz,tx,ty,tz}=v
   if(canvas.width!==w||canvas.height!==h)r.setSize(w,h,false)
   cam.aspect=w/h;cam.fov=v.fov
   cam.position.set(cz,cy,cx);cam.lookAt(tz,ty,tx);cam.updateProjectionMatrix();cam.updateMatrixWorld()
   const project=pt=>v.project(pt.z,pt.x,pt.y).slice(0,2)
   field(match,v.time,cam,v.low,v.reduce)
   blades(match,v)
   dragons(match,v)
   const spots=match.pair.map((a,i)=>draw[i](a,match,dt,project))
   if(stageLight){stageLight(match,spots);v.shadowsPainted=true}
   r.render(scene,cam);return spots
  }
 }catch(e){
  console.warn('WebGL',e)
  let old=canvas;canvas=old.cloneNode();old.replaceWith(canvas)
 }
 if(index!=null)try{
  const [{software},{fallback},gl]=await Promise.all([import('./skin-cpu.mjs'),import('./horizon.mjs'),new T.GLTFLoader().loadAsync('yen-v33.glb')])
  const scene=new T.Scene(),ctx=canvas.getContext('2d'),bg=await fallback(index,document.getElementById('arenaSet'))
  const draw=colors.map((c,i)=>makeActor(gl,scene,c,edges[i]))
  const raster=scene.children.map((m,i)=>software(m,colors[i]))
  const drawCPU=(match,dt,v)=>{
   if(canvas.width!==v.w||canvas.height!==v.h){canvas.width=v.w;canvas.height=v.h}
   const project=pt=>v.project(pt.z,pt.x,pt.y).slice(0,2)
   const spots=match.pair.map((a,i)=>draw[i](a,match,dt,project))
   ctx.clearRect(0,0,v.w,v.h)
   bg(ctx,v,match)
   contactShadows(ctx,v,match,spots,index);v.shadowsPainted=true
   // Keep the silhouette of the two swordsmen clear as the dragon emerges.
   drawDragons(ctx,v,match,edges)
   v.dragonPainted=true
   for(const a of match.pair.slice().sort((a,b)=>v.project(b.x,b.z)[3]-v.project(a.x,a.z)[3]))raster[a.id](ctx,v,a,match.weapons[a.weapon].color)
   return spots
  }
  drawCPU.warm=()=>preparePearl(ctx)
  drawCPU.cpu=true;return drawCPU
 }catch(e){console.warn('CPU rig',e)}
 return flat(canvas,colors,index)
}
async function flat(canvas,colors,index){
 const {fallback}=await import('./horizon.mjs');const bg=index==null?()=>{}:await fallback(index,document.getElementById('arenaSet'))
 const pages={},cx=canvas.getContext('2d')
 const {default:footage}=await import('./step-atlas.mjs')
 function stepFrame(a,m){
  const id=a.id
  if(a.state==='guard'){
   if(a.walk<.32)return null
   const cardinal=Math.round(a.gait/2)%4
   return [a.vertical?'steps6':'steps7',cardinal*12+Math.round(a.step*12)%12]
  }
  if(a.state!=='idle')return null
  if(a.walk>.32)return ['steps'+Math.floor(a.gait/2),a.gait%2*24+Math.round(a.step*24)%24]
  const idx=id*40+Math.floor(breath(m.clock,id)*40)%40
  return ['steps'+(4+Math.floor(idx/48)),idx%48]
 }
 const buffers=colors.map(c=>{
  const el=document.createElement('canvas');el.width=el.height=648
  return {el,tiles:new Map(),g:el.getContext('2d',{willReadFrequently:true}),rgb:atlasDyes(c).map(s=>s.slice(1).match(/../g).map(n=>parseInt(n,16)))}
 })
 const decode=async f=>{const pic=pages[f]=new Image();pic.src=f+'.webp';await pic.decode()}
 // Draw the opening stances first, without streaming combat frames mid-strike.
 await Promise.all(['steps4','steps5','y10'].map(decode))
 const queue=Object.keys({...T.frames,...footage}).filter(f=>!pages[f])
 const fill=async()=>{while(queue.length)await decode(queue.shift())}
 const ready=Promise.all(Array.from({length:5},fill))
 function prepare(i,side,n,step){
  const file=step?step[0]:'y'+side+Math.floor(n/48),rec=step?footage[file][step[1]]:T.frames[file][n%48],buf=buffers[i],{g,el,rgb}=buf
  if(buf.last===rec)return rec
  // Retain a small working set of already tinted frames per fighter.
  if(buf.tiles.has(rec)){
   buf.image=buf.tiles.get(rec);buf.last=rec
   buf.tiles.delete(rec);buf.tiles.set(rec,buf.image)
   return rec
  }
  const [x,y,w,h]=rec
  g.clearRect(0,0,648,648);g.drawImage(pages[file],x,y,w,h,0,0,w,h)
  const img=g.getImageData(0,0,w,h),p=img.data
  for(let j=0;j<p.length;j+=4){
   if(!p[j+3]||p[j])continue
   const fabric=p[j+1],col=rgb[fabric?0:1],v=fabric||p[j+2],f=v/(fabric?144:231),s=Math.max(0,v-164)*.75
   p[j]=col[0]*f+s+4;p[j+1]=col[1]*f+s+5;p[j+2]=col[2]*f+s+10
  }
  if(buf.tiles.size>=28)buf.tiles.delete(buf.tiles.keys().next().value)
  const tile=document.createElement('canvas')
  tile.width=w;tile.height=h
  tile.getContext('2d').putImageData(img,0,0)
  buf.tiles.set(rec,tile);buf.image=tile;buf.last=rec
  return rec
 }
 function draw(match,dt,v){
  const {w,h}=v
  if(!v.project)v.project=(x,z)=>[w/2+(x-v.mid)*v.scale,v.baseline-z*v.scale*v.tilt,v.scale,z+12]
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  cx.clearRect(0,0,w,h);bg(cx,v,match)
  const spots=[]
  for(const a of match.pair.map(p=>openingActor(match,p)).sort((a,b)=>v.project(b.x,b.z)[3]-v.project(a.x,a.z)[3])){
   const i=a.id,[side,t]=pose(a,match),[x,z]=anchor(a,match),n=Math.min(335,Math.round(t*24)),step=stepFrame(a,match),r=prepare(i,side,n,step)
   const dir=a.screen||a.dir,[,,sw,sh,u,y]=r,flip=dir*(!step&&side?-1:1),m=v.project(x,z,.7)[2]
   const count=a.state==='guard'?12:24
   const travel=step&&a.walk>.32?(a.step-Math.round(a.step*count)/count)*strideLength(a.gait):0
   const correction=travel*Math.cos(a.gait*Math.PI/4)*a.dir
   const [X,Y]=v.project(x,z)
   const fall=a.state==='fall'?smooth((a.t-.08)/.62):0
   cx.save();cx.translate(X,Y);cx.scale(m*flip,m);cx.rotate(-fall*1.38*flip*dir)
   const img=buffers[i].image,X0=u-r[14],Y0=-y
   if(a.reiBow>0){
    // Last-resort atlas: keep sandals and knees planted, bend the upper part
    // continuously about the waist. Both full rig paths use actual bones.
    const split=Math.max(1,Math.min(sh-1,Math.round((y-.80)*228))),waist=Y0+split/228
    cx.drawImage(img,0,split,sw,sh-split,X0,waist,sw/228,(sh-split)/228)
    cx.translate(0,waist);cx.transform(1,0,-.43*a.reiBow*dir/flip,1-.22*a.reiBow,0,0)
    cx.drawImage(img,0,0,sw,split,X0,-split/228,sw/228,split/228)
   }else if(a.reaction?.role==='receive'&&a.reaction.kind!=='bind'&&a.reaction.t>0&&typeof cx.transform==='function'){
    // On devices unable to parse either rig, the painted cel bends above
    // the belt instead of hopping as one card during a hit.
    const q=a.reaction,t=sat(q.t/q.duration),u=t<.24?Math.sin(t/.24*Math.PI*.5):(1-(t-.24)/.76)**2
    const hard=['kick','shatter','finish'].includes(q.kind),width=hard?.29:.13,dip=hard?.22:.073
    const [dx]=v.project(x+q.ux*width,z+q.uz*width,0),shear=sat(Math.abs((dx-X)/m))*Math.sign(dx-X)*u/flip
    const split=Math.max(1,Math.min(sh-1,Math.round((y-.74)*228))),waist=Y0+split/228
    cx.drawImage(img,0,split,sw,sh-split,X0,waist,sw/228,(sh-split)/228)
    cx.translate(0,waist);cx.transform(1,0,-shear,1-dip*u,0,0)
    cx.drawImage(img,0,0,sw,split,X0,-split/228,sw/228,split/228)
   }else cx.drawImage(img,0,0,sw,sh,X0,Y0,sw/228,sh/228)
   cx.restore()
   const blade=step?[16,19].map(j=>[X+r[j+2]*dir*m,Y-r[j+1]*m]):sample(side,r[15]).map(p=>[X+(p.z-1.02-(side?-1:1)*r[14])*dir*m,Y-p.y*m])
   spots[i]={base:[X,Y],blade,feet:[6,9].map(j=>[X+(r[j+2]-r[14])*flip*m,Y-r[j+1]*m]),head:[X,Y-m*1.44]}
  }
  return spots
 }
 draw.ready=ready;draw.flat=true
 return draw
}
