// Match.end and cinema.t are seconds of simulation time, including the
// physical actor stop. Never stretch that first stop into a frozen screen.
const ease=x=>{const u=Math.max(0,Math.min(1,x));return u*u*(3-2*u)}
export function playback(match,reduce){
 if(reduce)return 1
 if(match.winner!=null){
  const t=match.end,pass=match.pass
  const enter=ease((t-.075)/.04),exit=ease((t-(pass?.19:.156))/(pass?.19:.14))
  return 1-(pass?.71:.59)*enter*(1-exit)
 }
 const c=match.cinema
 if(!c?.block)return 1
 return 1-.47*ease((c.t-.038)/.028)*(1-ease((c.t-.089)/.112))
}

// One report per physical impact. Strike is only a motion sample. A melee
// parry emits both a parry and a guard. A wave hit also emits a finish.
export function impactKind(e,batch){
 if(e.kind==='strike'||e.kind==='miss')return null
 if(e.kind==='burst')return (e.style==='hit'||e.style==='evade')?null:e.denied?'denied':e.style
 if(e.kind==='guard'&&e.impact==='parry'&&batch.some(o=>o.kind==='parry'&&o.sourceId===e.sourceId&&o.targetId===e.targetId))return null
 // A rush may also exhaust the last guard point on exactly this touch.
 if(e.kind==='guard'&&e.impact==='block'&&e.contact&&batch.some(o=>
  o.kind==='shatter'&&o.sourceId===e.sourceId&&o.targetId===e.targetId&&
  o.contact?.x===e.contact.x&&o.contact?.z===e.contact.z&&o.contact?.h===e.contact.h))return null
 const kind=e.impact??e.kind
 return kind==='bind'||kind==='cross'?'clash':kind
}
export function panAt(e,view,points){
 const p=e.contact
 const x=p&&Number.isFinite(p.x+p.z+p.h)?view.project(p.x,p.z,p.h)[0]:points[e.id]?.base?.[0]
 return Number.isFinite(x)&&view.w?Math.max(-.65,Math.min(.65,(x/view.w-.5)*1.4)):0
}
