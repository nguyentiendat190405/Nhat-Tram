// Arena events are in metres (x/z on the floor, h vertical). Stops belong to the
// bodies which FEEL the impact, not to the renderer, projectiles, or match clock.
const table={
 block:[.038,.047,.18,.28],parry:[.079,.050,.22,.32],
 kick:[.049,.068,.20,.34],shatter:[.05,.077,.21,.40],
 finish:[.087,.095,.22,.40],bind:[.058,.058,.18,.18],
 cross:[.048,.048,.21,.21],deflect:[0,.047,.17,.24],
 break:[.032,.04,.16,.22],pierce:[0,.043,.18,.27],clash:[.043,.043,.21,.21]
};
export function bodyTouch(src,b,height=1.06,part='body'){
 const dx=b.x-src.x,dz=b.z-src.z,d=Math.hypot(dx,dz)||1;
 // Front skin of the simulation's target capsule, not centre of arena/defender.
 return {x:b.x-.24*dx/d,z:b.z-.24*dz/d,h:height,part};
}
export function details(src,b,impact,point,power=1){
 return {impact,origin:src.speed!=null?'projectile':src.state==='rush'?'rush':'melee',sourceId:src.id,targetId:b?.id??null,ux:src.ux??0,uz:src.uz??0,power,
  contact:{...point}};
}
export function feel(m,src,b,kind,point,opts={}){
 const power=opts.power??1, r=table[kind]||table.block;
 const detail=details(src,b,kind,point,power);
 if(!m.radius)return detail;
 for(const [a,role,stop,duration] of [[m.pair[src.id],'deliver',r[0],r[2]],[b,'receive',r[1],r[3]]]){
  if(!a||role==='deliver'&&opts.remote||role==='receive'&&opts.noTarget)continue;
  a.hitStop=Math.max(a.hitStop||0,stop);
  a.reaction={kind,role,t:0,duration,power,ux:detail.ux,uz:detail.uz,h:point.h,part:point.part};
 }
 return detail;
}
export function actorTime(a,dt){
 const pause=Math.min(a.hitStop||0,dt);a.hitStop=Math.max(0,(a.hitStop||0)-pause);
 // Action-buffer windows are actor-time, not wall-clock deadlines: an input
 // already queued BEFORE a hit must survive a freeze that starts AFTER it.
 if(pause){if(a.queue)a.queue.expire+=pause;if(a.guardUntil>0)a.guardUntil+=pause}
 const live=dt-pause;
 if(a.reaction&&(a.reaction.t+=live)>=a.reaction.duration)a.reaction=null;
 return live;
}

// Keep a small immutable receipt so the result screen doesn't guess from a
// fighter whose windup/aim/state may already have changed after launch.
export function finishReceipt(m,src,b,pt,oldState=b.state){
 const original=m.pair[src.id],origin=src.speed!=null?'projectile':src.state==='rush'?'rush':'melee'
 m.lastFinish={sourceId:src.id,targetId:b.id,weapon:src.weapon,form:src.form||(origin==='projectile'||src.state==='skill'?'r':src.state),
 kind:src.returned?'reflect':origin==='projectile'||src.state==='skill'?'skill':src.state,origin,
 distance:Math.hypot(original.x-b.x,original.z-b.z),defenderState:oldState,clock:m.clock,contact:{...pt},returned:!!src.returned}
}
// Separate body pressure from ki. A parry takes the force off the blade;
// a real block costs balance, both at a distance and at point-blank range.
export function guardLoad(m,b,load,parry=false){
 if(!m.radius||m.practice&&m.demo===1)return false
 b.lastGuard=b.lastCatch=m.clock
 if(parry){b.poise=Math.min(100,b.poise+12);return false}
 b.poise-=load
 if(b.poise>0)return false
 b.poise=32;return true
}
