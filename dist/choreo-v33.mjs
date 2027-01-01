// Local staging coordinates, metres. Timings split at the simulation's actual contact,
// not a wall-clock cue. Gameplay never waits for these poses. Each line is a drawn
// pose: time, hilt X/Y/Z, yaw/elevation of the edge, hip yaw, shoulder yaw,
// body pitch, hip Y, forward weight travel, hilt roll.
const set=(...a)=>a
export const phrases=[
 [set(0,-.24,.91,.39, -.42,.20, .06,.14,.27,.70,0,-.08),
  set(.21,-.34,.91,.18, -1.50,.28, -.23,-.61,.32,.625,-.15,-.22),
  set(.35,-.37,.92,.15, -1.78,.25, -.19,-.79,.36,.60,-.16,-.29),
  set(.55,-.066,1.00,.68, -.10,.10, .23,.41,.39,.68,.082,.05),
  set(.72,.27,.92,.49, 1.14,-.14, .36,.85,.43,.635,.18,.16),
  set(.84,.34,.90,.34, 1.83,-.24, .32,.98,.36,.66,.132,.17),
  set(1,.28,.88,.30, 1.96,-.21, .23,.83,.26,.73,.066,.16)],
 [set(0,.28,.88,.30, 1.96,-.21,.23,.83,.26,.73,.066,.16),
  set(.23,.34,.85,.22, 2.12,-.39,.29,.99,.37,.62,-.085,.25),
  set(.34,.34,.82,.20, 2.19,-.44,.23,.94,.40,.60,-.11,.29),
  set(.55,.05,1.04,.68, .11,.19,-.21,-.24,.36,.69,.080,.1),
  set(.72,-.25,1.22,.48, -.93,.52,-.36,-.81,.30,.755,.155,-.08),
  set(.86,-.28,1.33,.28, -1.44,.89,-.33,-.91,.19,.78,.090,-.16),
  set(1,-.23,1.30,.28, -1.48,1.04,-.22,-.71,.16,.75,.03,-.15)],
 [set(0,-.23,1.30,.28,-1.48,1.04,-.22,-.71,.16,.75,.03,-.15),
  set(.22,-.20,1.49,.16,-.84,2.12,-.21,-.44,.10,.78,-.095,-.11),
  set(.38,-.16,1.56,.10,-.31,2.51,-.06,-.28,-.05,.815,-.145,-.04),
  set(.55,-.02,1.14,.67,-.01,.31,.25,.32,.44,.69,.089,.06),
  set(.72,.07,.84,.59,.14,-.47,.33,.57,.54,.58,.195,.12),
  set(.84,.12,.70,.49,.33,-.62,.29,.58,.48,.60,.149,.15),
  set(1,.08,.80,.37,.42,-.42,.17,.34,.31,.68,.038,.09)]
]
const cap=(t,a,b)=>Math.min(b,Math.max(a,t))
const cache=new WeakMap()
function slopes(keys){
 if(cache.has(keys))return cache.get(keys)
 const rows=keys.map((k,i)=>k.map((_,j)=>{
  if(!i||i===keys.length-1||!j)return 0
  const [a,b,c]=keys.slice(i-1,i+2),d0=(b[j]-a[j])/(b[0]-a[0]),d1=(c[j]-b[j])/(c[0]-b[0])
  return d0*d1<=0?0:2*d0*d1/(d0+d1)
 }))
 cache.set(keys,rows);return rows
}
export function beat(a){
 const h=Math.max(.001,a.hit),d=Math.max(.001,a.duration-h)
 return a.t<=h?.55*cap(a.t/h,0,1):.55+.45*cap((a.t-h)/d,0,1)
}
export function drawPose(k,t){
 return interpolateDrawings(phrases[k],t)
}
export function interpolateDrawings(table,t){
 const m=slopes(table)
 const i=table.findIndex((r,j)=>j<table.length-1&&t<=table[j+1][0]);const n=Math.max(0,i<0?table.length-2:i),a=table[n],b=table[n+1]
 const d=b[0]-a[0],u=cap((t-a[0])/d,0,1),u2=u*u,u3=u2*u
 return a.slice(1).map((v,j)=>(2*u3-3*u2+1)*v+(u3-2*u2+u)*d*m[n][j+1]+(-2*u3+3*u2)*b[j+1]+(u3-u2)*d*m[n+1][j+1])
}
