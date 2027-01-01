// Non-musical foley, generated once. All timestamps are measured from contact.
export const sr=44100;
export function effect(type,power=1,idx=0){
 if(["clash","deflect","shatter","pierce","denied"].includes(type))return contact(type)
 let r=7691+idx*671+Math.round(power*1000), rand=()=>((r=Math.imul(r,1664525)+1013904223>>>0)/2**31-1)
 const out=new Float32Array(Math.floor(.95*sr)),pi2=2*Math.PI
 const metal=type==='guard',kick=type==='kick',land=type==='step'
 let low=0,band=0,low2=0,prev=0
 for(let i=0;i<out.length;i++){
  const t=i/sr-.18,n=rand(),v=Math.exp(-((t+.029)**2)/.0024),fast=.087+v*.44
  low+=.027*(n-low);low2+=.017*(low-low2);band+=(n-band)*fast
  let sample=land?0:v*(.92*(low-low2)+.207*(band-low))*(metal?.53:1)
  if(t>=0){
   let snap=(n-prev)*.191*Math.exp(-t*103),thump=.51*Math.sin(pi2*((land?52:kick?57:metal?89:64)*t+(1-Math.exp(-47*t))*2))*Math.exp(-t*(land?38:24))
   sample+=thump+snap
   sample+=.91*(low-low2)*Math.exp(-t*21)+.29*(band-low)*Math.exp(-t*55)
   if(!land&&!kick){
    const partials=metal?[1021,2387,3529,4558,6801]:[721,1538,3641,5227]
    for(let j=0;j<partials.length;j++)sample+=(metal?.158:.067)/(1+j*.39)*Math.sin(pi2*partials[j]*t*(1+idx*.031)*(.99-.056*(power-1)))*Math.exp(-t*(metal?6+1.2*j:19+4*j))
    for(let off of [.018,.029,.047,.069,.081])sample+=Math.exp(-Math.abs(t-off)*470)*(.16*n+.51*low)
   }
  }
  out[i]=.86*Math.tanh(sample*1.53*power**.64);prev=n
 }
 return out
}

// Impact envelopes share the renderer's 180ms pre-roll. Use an opposed
// double crack for cancellation and a short rising ricochet for reflection.
function contact(type){
 const out=new Float32Array(Math.floor(.66*sr))
 let seed=2467,lo=0,prev=0
 const deflect=type==='deflect',pierce=type==='pierce',denied=type==='denied'
 const shatter=type==='shatter'
 for(let i=Math.round(.18*sr);i<out.length;i++){
  const t=i/sr-.18
  const n=(seed=Math.imul(seed,1664525)+1013904223>>>0)/2147483648-1
  lo+=.083*(n-lo)
  const edge=n-prev;prev=n
  const ring=(freq,decay,k=0)=>Math.sin(6.2831853*t*(freq+k*t))*Math.exp(-t*decay)
  const snap=(delay,rate)=>t<delay?0:Math.exp((delay-t)*rate)
  let x=.19*edge*snap(0,180)
  if(deflect)x+=.34*ring(1450,15,2950)+.21*ring(2883,17,3400)+.24*ring(242,28)+.13*n*snap(.037,42)
  else if(pierce)x+=.61*ring(129,14,-119)+.34*ring(730,19,-1530)+1.7*lo*snap(.024,15)+.1*edge*snap(.065,50)
  else if(denied)x+=.45*ring(225,29,-315)+.23*ring(497,22)+.32*n*snap(0,49)
  else if(shatter)x+=.57*ring(91,13,-89)+.73*lo*snap(0,12)+.32*n*(snap(0,42)+snap(.052,55)+snap(.107,66))+.17*ring(2192,12)
  else x+=.44*ring(164,29,-330)+.38*n*(snap(0,43)+snap(.033,61))+.14*edge*snap(.058,65)+1.1*lo*snap(.022,21)
  out[i]=.84*Math.tanh(1.65*x)
 }
 return out
}

// The arena bank is built off-thread. Every waveform below is original,
// procedural, mono and non-musical. The public effect() used by the two
// opening choreographies above retains its old 180 ms pre-roll contract.
export const sounds=[['air',1],['air',.6],['guard',1],['step',.18],['step',.12],
 ['kick',1.2],['kick',1.24],['guard',1.6],['guard',1.1],['guard',1.36],
 ['evade',1],['finish',1.55],['clash',1],['deflect',1],['shatter',1],['pierce',1],['denied',1],
 ['charge',1],['release',1],['chargeCancel',1],['chargeReady',1],['parry',1],['guardLow',.8]]
const bankLengths={air:.209,evade:.265,step:.157,guard:.405,kick:.235,finish:.735,
 charge:.415,release:.375,chargeCancel:.152,chargeReady:.236,parry:.44,guardLow:.105}
const tau=2*Math.PI
const env=(t,onset,decay)=>t<onset?0:(1-Math.exp(-(t-onset)*1700))*Math.exp(-(t-onset)*decay)
const bell=(t,center,width)=>{const x=(t-center)/width;return Math.exp(-x*x)}
export function clip(kind,power=1){
 const seconds=bankLengths[kind]
 if(!seconds){
  const legacy=effect(kind,power).subarray(Math.round(.176*sr))
  // Transfer only audible PCM, not a parent array containing silent pre-roll.
  return legacy.slice()
 }
 const out=new Float32Array(Math.round(sr*seconds)),tone=kind==='guard'||kind==='finish'||kind==='release'
 const heavy=power>1.17,heel=kind==='step'&&power>=.16
 // Independent seeds make evasion, release and missed blade motion visibly
 // and audibly different, rather than one whoosh replayed at different gains.
 let seed=41873+Math.round(power*12391)
 for(let i=0;i<kind.length;i++)seed=Math.imul(seed,33)^kind.charCodeAt(i)
 let lo=0,body=0,edge=0,grain=0,old=0
 const drive=Math.min(1.25,Math.max(.72,power))
 for(let i=0;i<out.length;i++){
  const t=i/sr,u=t/seconds
  const noise=(seed=Math.imul(seed,1664525)+1013904223>>>0)/2147483648-1
  lo+=.012*(noise-lo);body+=.046*(noise-body)
  // Passbands follow the air displaced by the blade. Filter movement
  // creates direction without relying on stereo panning or copied samples.
  const fc=kind==='charge'?(.065+.41*u*u):kind==='evade'?.13:kind==='air'?.10+.46*bell(t,.087,.046):.39
  edge+=fc*(noise-edge);grain+=.59*(noise-grain)
  const mids=body-lo,brush=edge-body,bite=grain-edge
  let x=0
  if(kind==='step'){
   // Sole plants, sole flexes; a quiet fabric scuff follows the weight.
   const k=heel?1:.88
   x=.53*env(t,.004,38)*Math.sin(tau*(k*78*t+.72*(1-Math.exp(-47*t))))+
     1.30*mids*env(t,.004,55)+.42*brush*bell(t,.034,.027)+.52*bite*bell(t,.061,.033)
  }else if(kind==='air'){
   x=(2.23*mids+1.40*brush)*bell(t,.075,.044)+(.70*brush+.52*bite)*bell(t,.116,.040)
   if(power<.8)x*=.72
  }else if(kind==='evade'){
   x=3.00*mids*bell(t,.078,.044)+1.25*brush*bell(t,.13,.060)+.82*bite*bell(t,.190,.030)
  }else if(kind==='guard'){
   const t0=.003,contact=t-t0
   // The primary click marks actual contact; the steel rings only after.
   x=.62*(noise-old)*env(t,t0,370)+1.85*mids*env(t,t0,28)+.40*brush*bell(t,.025,.017)
   if(contact>=0){
    const spread=heavy?.94:1.05
    x+=.29*Math.sin(tau*1093*spread*contact)*env(t,t0,19)+.18*Math.sin(tau*2381*spread*contact)*env(t,t0,24)+.11*Math.sin(tau*3809*spread*contact)*env(t,t0,37)
    x+=.35*Math.sin(tau*(111*contact+.63*(1-Math.exp(-55*contact))))*env(t,t0,32)
   }
  }else if(kind==='kick'||kind==='finish'){
   const t0=.004
   x=.45*(noise-old)*env(t,t0,145)+2.14*mids*env(t,t0,20)+.87*brush*env(t,.019,47)
   x+=.71*Math.sin(tau*(t*(kind==='kick'?55:77)+.93*(1-Math.exp(-62*t))))*env(t,t0,kind==='kick'?28:18)
   if(kind==='finish'){
    // The initial notch is followed by air leaving the far side of the
    // blade. The low tail is short enough to leave silence before the result.
    x+=.42*Math.sin(tau*(74*t+.58*(1-Math.exp(-63*t))))*env(t,.006,16)
    x+=.24*Math.sin(tau*(1478*t-408*t*t))*env(t,.009,32)
    x+=.82*brush*bell(t,.046,.017)+.39*bite*bell(t,.075,.023)
    x+=(2.62*mids+.42*brush)*bell(t,.171,.045)
    x+=.13*Math.sin(tau*818*t)*env(t,.154,8.6)+.058*Math.sin(tau*1931*t)*env(t,.157,12)
    x+=.38*mids*bell(t,.32,.086)
   }
  }else if(kind==='charge'){
   // Air folds inward, then wood and cloth settle at the grip. This is a
   // short intake cue, not a looping musical or pitched charge alarm.
   x=2.75*mids*bell(t,.16,.095)+1.15*brush*bell(t,.24,.081)+.42*bite*bell(t,.292,.034)
   x+=.24*Math.sin(tau*(102*t-46*t*t))*env(t,.311,48)+.57*brush*env(t,.308,128)
  }else if(kind==='guardLow'){
   // One muffled wooden throat-click, below the steel band. Not an alarm.
   const p=t-.009
   x=.47*mids*env(t,.009,73)+.14*brush*env(t,.014,110)
   if(p>=0)x+=.27*Math.sin(tau*(147*p-95*p*p))*env(t,.009,56)
  }else if(kind==='chargeReady'||kind==='parry'){
   // A quick bright double transient marks readiness. The longer parry
   // ricochet has a falling scrape and a heavy contact, not an alarm tone.
   const snap=kind==='parry'?.35:.16
   x=.75*(grain-old)*env(t,.004,210)+snap*Math.sin(tau*1721*t)*env(t,.006,25)
   x+=.12*Math.sin(tau*3064*t)*env(t,.028,33)+.72*brush*env(t,.029,94)
   if(kind==='parry'){
    x+=1.8*mids*env(t,.003,33)+.4*Math.sin(tau*(233-.49*t)*t)*env(t,.009,32)+.72*bite*bell(t,.077,.031)
    // Distinct upward skating steel cue under the reversal window.
    x+=.24*Math.sin(tau*(1100*t+2830*t*t))*bell(t,.045,.024)
    x+=.125*Math.sin(tau*2123*t)*env(t,.046,10.8)+.064*Math.sin(tau*2135*t)*env(t,.046,11.2)
   }
  }else if(kind==='release'){
   x=2.16*mids*env(t,.003,17)+.58*(noise-old)*env(t,.006,112)+1.12*brush*bell(t,.061,.038)+1.01*bite*bell(t,.107,.041)
   x+=.59*Math.sin(tau*(63*t+1.31*(1-Math.exp(-48*t))))*env(t,.004,19)+.23*Math.sin(tau*1295*t)*env(t,.008,22)
  }else{
   x=.77*brush*bell(t,.031,.018)+1.48*mids*bell(t,.075,.039)+.16*Math.sin(tau*127*t)*env(t,.074,55)
  }
  const end=Math.min(1,(out.length-i-1)/(sr*.012))
  out[i]=Math.tanh(x*drive)*(tone?.83:.79)*end
  old=noise
 }
 return out
}

// One collision can report multiple simulation events in the same paint.
// Reserve headroom for impacts: supersede simultaneous steps/intakes; never
// queue delayed sounds. No per-play arrays or growing collections.
const familyOf={air:0,evade:0,step:1,charge:2,chargeCancel:2,chargeReady:2,release:3,finish:4,guard:5,parry:5,clash:5,deflect:5,shatter:5,pierce:5,denied:5,break:5,block:5,kick:6,guardLow:7}
const gaps=[.045,.060,.030,.040,.045,.028,.035,.28]
export function makeFoleyGate(){
 const last=new Float64Array(gaps.length);last.fill(-Infinity)
 let next=0,light=0,lastSteel=0,lastStrong=-Infinity
 return (kind,now)=>{
  const group=familyOf[kind]
  if(group==null||!Number.isFinite(now))return false
  if(now<last[group]){last.fill(-Infinity);lastSteel=0;lastStrong=-Infinity}
  const priority=kind==='parry'||kind==='deflect'?3:kind==='shatter'||kind==='pierce'?2:1
  // An ordinary same-frame block must never suppress a confirmed parry.
  // Do not delay any stored cue; keep a brief clear space for that contact.
  if(now-last[group]<gaps[group]&&!(group===5&&priority>lastSteel))return false
  if((group<3||group===7)&&now-lastStrong<.09)return false
  if(group===5)lastSteel=priority
  if(group===5&&priority>=2)lastStrong=now
  if(now>=next||now<next-.12){next=now+.12;light=0}
  if(group<3&&light>=3)return false
  last[group]=now;if(group<3)light++
  return true
 }
}
