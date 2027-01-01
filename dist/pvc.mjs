import {OpeningRitual} from './opening-ritual.mjs'
import {RitualHUD} from './ritual-hud.mjs'
import {score} from './blade-art.mjs'
import {ultimateHints} from './skill-flight.mjs'
import {arts} from './school.mjs'
import {KI,primed} from './charge-law.mjs'
import {season} from "./season.mjs"
import {impactKind,playback,panAt} from './duel-beats.mjs'
import {swordImpact,rememberImpact} from './stage.mjs'
import {swordEffects} from './sword-fx.mjs'
import {Orbit,motion,delta,angle} from './view.mjs'
import {forge} from './katana-detail.mjs'
import {rangeFX} from './range.mjs'
import {Match,sat,smooth} from './combat.mjs'
import {renderer} from './actors.mjs'
import {cameraCrop,positionPrint} from './arena-art.mjs'
import {clip,sr,makeFoleyGate} from './foley.mjs'
import {arenaLook} from './arena-environment.mjs'
import {contactShadows} from './fight-stage-art.mjs'
import {key,count,read,state,params,duo,chapter,arenaIndex,arena} from './arena-entry.mjs'
const $=id=>document.getElementById(id)
function save(data){
 try{localStorage.setItem(key,JSON.stringify({...read(),...data}));return true}catch{return false}
}
function equipped(data){
 const i=count(data.equipped)
 const owned=Array.isArray(data.count)&&count(data.count[i])>0
 const acquired=Array.isArray(data.history)&&data.history.filter(n=>Number.isInteger(n)&&n>=0&&n<weapons.length).slice(0,100).includes(i)
 return i<weapons.length&&(owned||acquired)?i:0
}
const keys=new Set(),buttons=new Map(),fx=$('fx').getContext('2d'),ground=$('ground').getContext('2d')
const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches
const stages=['Mộc An','Phi Yến','Tử Vân','Hồng Liên','Bạch Long']
const chapterHints=[
 'Mộc An giữ kiếm và lùi sau khi đỡ. Chờ đối thủ hạ thế, áp sát đúng cự ly đá hoặc chém vào lúc hồi.',
 'Phi Yến bước chéo sau va kiếm. Bám góc người, đừng lao thẳng theo nhịp cũ.',
 'Tử Vân giữ tầm trung và lùi khi ra Hồi Nguyệt. Nhìn khe giữa cánh trăng, ép cự ly khi đối thủ hồi.',
 'Hồng Liên đổi đòn một nhịp và hai nhịp. Không rời thế đỡ ngay sau nhát đầu, chờ nhịp cuối rồi phản.',
 'Bạch Long trừng phạt lao chém lặp. Dụ đối thủ tung chiêu, tránh mũi đòn và đánh trả lúc hồi.'
]
const scores=[0,0],opening=new OpeningRitual()
let hasOpened=false,resultSince=-Infinity
let shownCue=null
function showCue(cue){
 if(shownCue===cue)return
 shownCue=cue
 if(cue===null)RitualHUD.hide()
 else RitualHUD.show(cue)
}
const meters=Array.from({length:2},(_,i)=>({root:$('ki'+i),fill:$('kiFill'+i),label:$('kiLabel'+i),poise:$('poise'+i),poiseFill:$('poiseFill'+i),last:'',guard:-1}))
const duoLegend=$('duoLegend'),duoTags=Array.from(duoLegend.querySelectorAll('[data-tech]'))
const cue=$('combatCue')
let cueUntil=0,cueStrength=0
function battleCue(e){
 const n=e.kind==='burst'?e.style:e.impact??e.kind
 const riposte=n==='parry'&&e.origin==='melee'&&game.pair[0].state==='lift'&&!duo
 const label=({cross:'Giao kiếm',parry:riposte?'Phản trảm':'Gạt kiếm',clash:'Đối chiêu',deflect:'Phản kiếm',shatter:'Phá thế thủ',break:'Phá chiêu',pierce:'Xuyên phá',kick:'Phá thế',bind:'Tì kiếm'})[n]??(n==='block'&&e.chain>0?'Liên trảm '+(e.chain+1)+'/3':null)
 if(!label)return
 const force=['parry','clash','shatter','pierce'].includes(n)?2:1
 if(now<cueUntil&&cueStrength>force)return
 cueStrength=force;cueUntil=now+.64;cue.textContent=label;cue.hidden=false
}
function updateCue(){
 const remaining=cueUntil-now
 cue.hidden=remaining<=0||mode!=='run'
 if(remaining>0)cue.style.setProperty('--cue-alpha',String(reduce?1:Math.min(1,remaining/.16)))
}

const pad2Actions=Array.from($('pad2').querySelectorAll('[data-key]'))
let bonus=0
const look=arenaLook[arena]
const weather=season(arenaIndex)

let surfaceRings=[],surfaceContacts=[]
let mode='load',level=[0,1,2].includes(state.level)?state.level:0,game,render,colors,ink,blade,weapons,prev=0,acc=0,advanced=0
let zoom=0,impact=0,now=0,points=[],sparks=[],ac,audio=state.audio!==false
const bank={},vfx=swordEffects()
const selected=params.get('thu')
const practice=!duo&&chapter<0&&/^[0-7]$/.test(selected||'')
if(chapter>=0)level=[0,0,1,1,2][chapter]
let rate=1,autoCast=false,slowFrames=0,low=false,compact=false
let realCooldown=practice&&params.get('hoi')==='that'
const distances=[8.8,3,6];let distanceIndex=Math.max(0,distances.indexOf(Number(params.get('cuLy'))))
function showDistance(){const b=$('distance'),label=distances[distanceIndex].toFixed(1).replace('.',',')+' m';b.textContent=label;b.setAttribute('aria-label','Cự ly tập '+label+'; nhấn để đổi')}
function showPracticeCooldown(){const b=$('realCooldown');b.setAttribute('aria-pressed',String(realCooldown));b.textContent='Hồi thật: '+(realCooldown?'Bật':'Tắt')}
function showBlade(){
 const {f,g}=game.techniques()
 if(practice)for(const [key,label] of [['f',f.name],['g',g.name],['r',weapons[blade].skill]]){
  const el=$('art'+key.toUpperCase())
  el.setAttribute('aria-pressed',String(practiceForm()===key))
  el.title=key.toUpperCase()+'  '+label
  el.setAttribute('aria-label',el.title)
 }
 $('signature').textContent=f.name
 $('dragon').textContent=g.name
 $('skill').textContent=weapons[blade].skill
 $('skillText').textContent=weapons[blade].name+' dùng '+weapons[blade].skill+'. '+ultimateHints[blade]+' Giữ R đến khi Kiếm Ý đầy, thả để thi triển.'
 $('player').textContent=(practice?weapons[blade].rank+' ':'Bạn\u2002')+weapons[blade].name
 $('foe').textContent=practice?(game.demo?weapons[game.pair[1].weapon].rank+' '+weapons[game.pair[1].weapon].name:'Luyện kiếm'):'Máy\u2002'+weapons[game.pair[1].weapon].name
 $('skillText').textContent+=' F ('+f.name+'). '+f.info+' G ('+g.name+'). '+g.info
}
function captions(){
 if(duo){$('player').textContent='Người 1\u2003'+scores[0];$('foe').textContent=scores[1]+'\u2003Người 2'}
 if(chapter>=0){$('player').textContent=weapons[blade].name+'\u2003'+scores[0];$('foe').textContent=scores[1]+'\u2003'+stages[chapter]}
}
function switchBlade(offset){
 if(!practice||mode!=='run')return
 autoCast=false
 blade=(blade+offset+8)%8
 const demo=game.demo
 if(!demo)practiceURL()
 if(demo){rehearse(demo);return}
 clear();reset();if(blade===7)render?.warm?.();showBlade();practiceCast()
}
$('prev').onclick=()=>switchBlade(-1)
$('next').onclick=()=>switchBlade(1)
function practiceURL(kind=0){
 params.set('san',arenaIndex);params.set('thu',blade)
 if(kind)params.set('doiChieu',kind);else params.delete('doiChieu')
 if(realCooldown)params.set('hoi','that');else params.delete('hoi')
 if(distanceIndex)params.set('cuLy',distances[distanceIndex]);else params.delete('cuLy')
 const url='?'+params
 if(location.search!==url)try{history.replaceState(null,'',url)}catch{}
}
function takeControl(){
 if(!practice)return
 autoCast=false
 if(game.practiceRelease){game.cancelCharge(game.practiceRelease.id);game.practiceRelease=null}
 if(!game.demo)return
 game.kickDemo=false
 for(const action of game.casts)if(!action.p.id&&!action.played){action.played=true;if(action.started)game.cancelCharge(action.p.id)}
}
const practiceForm=()=>['f','g'].includes(params.get('art'))?params.get('art'):'r'
function practiceCast(){
 if(mode!=='run'||!practice)return
 const form=practiceForm(),p=game.pair[0],wait=form==='r'?p.cd[2]:p[form+'c']
 // Never award energy or clear a timer for a rejected press.
 const busy=game.bind||game.freeze>0||p.hitStop>0||!['idle','guard'].includes(p.state)
 if(busy||realCooldown&&wait>0){
  cue.textContent=busy?'Đang ra chiêu':'Hồi chiêu '+wait.toFixed(1).replace('.',',')+' s'
  cue.hidden=false;cueStrength=1;cueUntil=now+.75;return
 }
 const aim=view.lock?angle(...game.pair):view.yaw
 if(form==='r'){
  p.cd[2]=0;p.ki=KI.cap
  game.input('r',{aim},0)
  if(p.state==='charge')game.practiceRelease={id:0,at:game.clock+KI.telegraph+.01,aim}
 }else{
  p[form+'c']=0
  game.input(form,{aim})
 }
}
for(const k of ['f','g','r']){
 $('art'+k.toUpperCase()).onclick=()=>{
  if(mode!=='run'||!practice)return
  if(k==='r')params.delete('art');else params.set('art',k)
  autoCast=false;practiceURL(game.demo||0);showBlade()
 }
}
function rehearse(kind){
 if(!practice||mode!=='run')return
 autoCast=false;clear();reset();game.demo=kind;practiceURL(kind);view.yaw=0;camera(true)
 const [a,b]=game.pair
 b.weapon=kind===2||kind===3?blade:blade===7?6:blade
 ink[1]=weapons[b.weapon].color
 $('foe').style.setProperty('--tint',ink[1]);showBlade()
 const max=Math.max(weapons[a.weapon].hits[0],weapons[b.weapon].hits[0])
 game.casts=(kind===2||kind===3?[b]:[a,b]).map(p=>({p,at:game.clock+.18+max-weapons[p.weapon].hits[0]}))
 game.kickDemo=kind===2
}
function scriptTraining(){
 if(game.practiceRelease){
  const q=game.practiceRelease
  if(game.clock>=q.at){game.practiceRelease=null;game.release('r',{aim:q.aim},q.id)}
 }
 if(!game.demo)return
 for(const c of game.casts){
  if(!c.started&&!c.played&&game.clock>=c.at){
   c.p.ki=100;c.p.cd[2]=0;game.input('r',{},c.p.id)
   c.started=true;c.releaseAt=game.clock+.46
  }
  if(c.started&&!c.played&&game.clock>=c.releaseAt){game.release('r',{},c.p.id);c.played=true}
 }
 if(game.kickDemo&&game.waves.some(w=>w.id&&Math.hypot(w.x-game.pair[0].x,w.z-game.pair[0].z)<=w.speed*.2+1.32)){
  game.kickDemo=false;game.input('e')
 }
}
$('clash').onclick=()=>{unlock();rehearse(1)}
$('break').onclick=()=>{unlock();rehearse(2)}
$('defend').onclick=()=>{unlock();rehearse(3)}
$('distance').onclick=()=>{if(!practice||mode!=='run')return;autoCast=false;distanceIndex=(distanceIndex+1)%distances.length;const demo=game.demo||0;showDistance();if(demo)rehearse(demo);else{clear();reset();showBlade();practiceURL()}}
$('realCooldown').onclick=()=>{
 if(!practice||mode!=='run')return
 autoCast=false
 const demo=game.demo||0;realCooldown=!realCooldown;showPracticeCooldown()
 // Switching time rules restarts the visible drill. Never reinterpret an
 // already shortened timer as a real cooldown.
 if(demo)rehearse(demo);else{clear();reset();showBlade();practiceURL()}
 cue.textContent='Đổi thời gian hồi, làm lại bài tập';cue.hidden=false;cueStrength=1;cueUntil=now+1.4
}
$('cast').onclick=()=>{
 if(mode!=='run'||!practice)return
 unlock();autoCast=false
 if(game.demo||!realCooldown){clear();reset();practiceURL();showBlade()}
 practiceCast()
}
$('speed').onclick=()=>{rate=rate===1?.5:rate===.5?.25:1;$('speed').textContent=rate+'×'}

const samples=new Map(),movingVoices=new Set()
let loading=false,mixer=null,allowFoley=null
function prepareAudio(){
 if(loading||typeof Worker==='undefined'||!audio)return
 loading=true
 try{
  const worker=new Worker('./foley-worker.mjs',{type:'module'})
  worker.onmessage=({data:{id,pcm}})=>{if(!bank[id])samples.set(id,pcm)}
  worker.onerror=()=>{worker.terminate();loading=false}
 }catch{loading=false}
}
function unlock(){
 if(!window.AudioContext||!audio)return
 try{
  if(!ac){
   ac=new AudioContext({latencyHint:'interactive'})
   mixer=ac.createGain()
   const bus=ac.createDynamicsCompressor?.()
   if(bus){bus.threshold.value=-15;bus.knee.value=14;bus.ratio.value=2.4;bus.attack.value=.004;bus.release.value=.105;mixer.connect(bus);bus.connect(ac.destination)}
   else mixer.connect(ac.destination)
   prepareAudio()
  }
  if(ac.state==='suspended')ac.resume().catch(()=>{})
 }catch{}
}
addEventListener('pointerdown',unlock,{once:true})
addEventListener('keydown',unlock,{once:true})
function audioData(kind,power){
 const id=kind+power
 if(!bank[id]){
  const data=samples.get(id)??clip(kind,power)
  bank[id]=ac.createBuffer(1,data.length,sr)
  bank[id].copyToChannel(data,0);samples.delete(id)
 }
 return bank[id]
}
function sound(kind,power,seat,position,chain=0){
 if(!audio||!mixer)return
 if(!allowFoley)allowFoley=makeFoleyGate()
 if(!allowFoley(kind,ac.currentTime))return
 // A hit may arrive under a long movement sample. Make room for the
 // impact, preserving the sound switch and subsequent taps.
 if(kind==='finish'||kind==='parry'||kind==='shatter'){
  for(const bed of movingVoices)bed.gain.setTargetAtTime(.008,ac.currentTime,.012)
 }
 const air=kind==='air'||kind==='evade'
 const s=ac.createBufferSource(),gain=ac.createGain()
 gain.gain.value=kind==='step'?.19:air?.57:kind==='charge'?.43:kind==='finish'?.86:['guard','clash','shatter','pierce','parry','kick'].includes(kind)?.73:.62
 s.buffer=audioData(kind,power)
 const drift=.979+Math.random()*.042
 s.playbackRate.value=drift*(kind==='air'?[1,1.11,.82][chain]||1:kind==='guard'&&power>1.25?.89:kind==='evade'?.92:1)
 if(air||kind==='step'||kind==='charge'||kind==='release')movingVoices.add(gain)
 s.connect(gain)
 const pan=ac.createStereoPanner?.()
 if(pan&&Number.isInteger(seat)&&points[seat]){
  const px=points[seat].base?.[0]??fx.canvas.width/2
  pan.pan.value=position??Math.max(-.54,Math.min(.54,(px/fx.canvas.width-.5)*1.25))
  gain.connect(pan);pan.connect(mixer)
  s.onended=()=>{movingVoices.delete(gain);s.disconnect();gain.disconnect();pan.disconnect()}
 }else{gain.connect(mixer);s.onended=()=>{movingVoices.delete(gain);s.disconnect();gain.disconnect()}}
 s.start()
}
function updateSound(){if(mixer)mixer.gain.setTargetAtTime(audio?1:0,ac.currentTime,.008);$('wave').setAttribute('d',audio?'M16 8q4 4 0 8M19 4q8 8 0 16':'M16 9l6 6m0-6-6 6');$('sound').ariaPressed=audio}
$('sound').onclick=()=>{audio=!audio;updateSound();save({audio});unlock()};updateSound()
// A held action can have several owners (keyboard, mouse and multi-touch).
const lastFlick=[null,null],lastGuard=[-Infinity,-Infinity]
const view=new Orbit(duo),stick={x:0,y:0},secondStick={x:0,y:0},targets=[null,null]
let drag=null,finger=null,finger2=null,mouseX=null
function aimVector(id){
 const q=targets[id]
 if(!q)return null
 return delta(q.angle)
}
const input=()=>{
 // When elevated, map the pad to the photographed floor. Keep aiming and
 // the close duel's approach/retreat separate from the camera bearing.
 const moveYaw=!duo&&view.lock&&view.preset!==0&&Number.isFinite(view.groundYaw)?view.groundYaw:view.yaw
 const p=motion(keys,moveYaw,stick,false,targets[0]?.strafe)
 if(duo)p.two=motion(keys,view.yaw,secondStick,true,targets[1]?.strafe)
 return p
}
function aimStart(id=0,e){
 if(game.pair[id].cd[2]>.09||targets[id])return
 const a=game.pair[id],b=game.pair[1-id]
 // Keep movement already held on entry. New lateral presses turn
 // the preview until release, independently of either touch stick.
 targets[id]={angle:!view.lock&&!duo?view.yaw:angle(a,b),x:e?.clientX,strafe:new Set(keys)}
 a.aim=targets[id].angle
 game.input('r',{...(id?input().two:input()),aim:delta(a.aim)},id)
 if(a.state!=='charge'){targets[id]=null;a.aim=null}
}
function release(id=0,cancel=false){
 const aim=aimVector(id)
 const hadAim=!!targets[id]
 targets[id]=null
 if(!game)return
 game.pair[id].aim=null
 if(cancel||mode!=='run')game.cancelCharge(id)
 else if(hadAim)game.release('r',{...(id?input().two:input()),aim},id)
}
function press(k,e,source){
 if(mode!=='run'||game.winner!==null||$('guide').open||buttons.has(source))return
 takeControl()
 if(['w','a','s','d','dash'].includes(k))params.delete('goc')
 buttons.set(source,k)
 if(k==='r'||k==='r2'){aimStart(+(k==='r2'),e);return}
 keys.add(k)
 const i=k.endsWith('2')?1:0,code=i?k.slice(0,-1):k
 if(game.pair[i].state==='charge'&&['cut','e','dash','f','g'].includes(code)){keys.delete(k);return}
 if(code==='f'||code==='g'){
  const aim=targets[i]?aimVector(i):(!duo&&!view.lock?view.yaw:angle(game.pair[i],game.pair[1-i]))
  release(i,true)
  game.input(code,{...(i?input().two:input()),aim},i)
  return
 }
 if(['guard','q'].includes(code)&&game.pair[i].state==='charge')release(i,true)
 if(['cut','guard','dash','q','e'].includes(code))game.input(code,i?input().two:input(),i)
 if(code==='guard'){
  lastFlick[i]=Number.isFinite(e.clientX)?[e.clientX,e.clientY,e.timeStamp]:null
  if(e.code==='KeyK'||e.code==='KeyI'){
   if(e.timeStamp-lastGuard[i]<=230)game.flick(game.pair[i].vertical,i)
   lastGuard[i]=e.timeStamp
  }
 }
}
function up(source,cancel=false){
 const k=buttons.get(source)
 if(!k)return
 buttons.delete(source)
 for(const held of buttons.values())if(held===k)return
 keys.delete(k)
 for(const q of targets)q?.strafe.delete(k)
 if(k==='r'||k==='r2')release(+(k==='r2'),cancel)
}
function clear(){
 keys.clear();buttons.clear();lastFlick.fill(null);lastGuard.fill(-Infinity)
 drag=finger=finger2=mouseX=null
 for(const pad of [stick,secondStick]){pad.x=pad.y=0;pad.run=false}
 for(const id of ['knob','knob2'])$(id).style.transform=''
 release(0,true);release(1,true)
 if(game)game.practiceRelease=null
}
function camera(lock){
 if(duo)return
 if(!lock)params.delete('goc')
 view.lock=lock;$('lock').ariaPressed=lock;$('lock').classList.toggle('free',!lock)
 if(lock){view.lift=0;view.zoom=1}
}
const lensKey=duo?'nt.camera.pair':'nt.camera.solo'
function lens(index,initial=false){
 if(!initial)params.delete('goc')
 view.setPreset(index,initial||reduce||mode==='pause'||mode==='result')
 const names=duo?['Toàn cảnh','Góc rộng','Trên cao']:['Sau vai','Góc rộng','Trên cao']
 const label='Đổi góc nhìn (B) '+names[view.preset]
 $('lens').title=label;$('lens').setAttribute('aria-label',label)
 $('lensMark').setAttribute('d','M5 15h2'+(view.preset>0?'M8 15h2':'')+(view.preset>1?'M11 15h1':''))
 if(!initial){
  try{localStorage.setItem(lensKey,String(view.preset))}catch{}
  sparks=[];repaint=true
 }
}
try{lens(Number(localStorage.getItem(lensKey)),true)}catch{lens(0,true)}
$('lens').onclick=()=>{if(!opening.locked)lens((view.preset+1)%3)}
$('lock').onclick=()=>{if(!opening.locked)camera(!view.lock)}
addEventListener('wheel',e=>{if(mode==='run'&&!duo&&!$('guide').open)view.zoom=Math.max(.75,Math.min(1.25,view.zoom+Math.sign(e.deltaY)*.08))},{passive:true})
function adjust(dt){
 for(const [i,q] of targets.entries())if(q){
  if(game.pair[i].state!=='charge'){targets[i]=null;game.pair[i].aim=null;continue}
  const turn=k=>keys.has(k)&&!q.strafe.has(k)
  const l=turn(i?'arrowleft':'a'),r=turn(i?'arrowright':'d')
  q.angle+=((+l)-(+r))*dt*2.07
  game.pair[i].aim=q.angle
 }
 if(!duo&&!view.lock&&!targets[0]){
  view.yaw+=(+keys.has('arrowleft')-keys.has('arrowright'))*dt*2.1
  view.lift=Math.max(-.88,Math.min(3,view.lift+(+keys.has('arrowup')-keys.has('arrowdown'))*dt*2.6))
 }
}
function panel(next){
 clear();mode=next;advanced=acc=0
 if(next==='result')resultSince=now
 const playing=next==='run'||next==='opening'
 prev=playing?(window.performance?.now()??0):0
 $('go').disabled=contextLost;$('panel').hidden=playing
 $('pause').hidden=!playing;$('hud').hidden=mode!=='run'
 // The selected lens is preserved; the ceremonial lens owns these few seconds.
 $('lens').disabled=$('lock').disabled=opening.locked
 showCue(playing?opening.cue:null)
 $('pad2').hidden=!duo||mode!=='run'
 duoLegend.hidden=!duo||mode!=='run'
 cue.hidden=true;cueUntil=0
 $('title').hidden=mode!=='result'
 $('title').textContent=game.winner===0?'Thắng':'Bại'
 $('go').textContent=mode==='result'?'Đấu lại':mode==='pause'?'Tiếp tục':'Khai đấu'
 $('levels').hidden=practice||mode==='pause'||playing
 $('try').hidden=practice||playing||mode==='pause'
 $('practice').hidden=!practice||mode!=='run'
 $('press').hidden=true
 const result=mode==='result',rounds=duo||chapter>=0,more=rounds&&Math.max(...scores)<2
 if(rounds){
  $('try').hidden=$('levels').hidden=true
  if(result){
   $('title').textContent=duo?'Người '+(game.winner+1)+' thắng':game.winner===0?'Thắng':'Bại'
   $('go').textContent=more?'Hiệp '+(1+scores[0]+scores[1]):'Đấu lại'
  }
 }
 if(result&&bonus){
  const icon=document.createElement('img')
  icon.className='linhqua-icon';icon.src='linh-qua.webp';icon.alt='Linh Quả';icon.width=24;icon.height=24;icon.style.cssText='display:inline-block;vertical-align:-.15em;margin-inline:.25em;object-fit:contain'
  $('title').append('\u2003+'+bonus+' ',icon)
 }
 const detail=$('resultDetail'),last=game.lastFinish
 detail.hidden=!result||!last
 if(result&&last){
  const form=last.form,weapon=weapons[last.weapon]
  const label=form==='r'?weapon?.skill:form==='f'||form==='g'?arts[last.weapon]?.[form]?.name:form==='rush'?'Lao chém':form==='kick'?'Chém bồi sau đá':null
  const action=(last.returned?'Gạt trả: ':'')+(label??(last.origin==='projectile'?'Kiếm khí':last.origin==='rush'?'Lao chém':'Chém'))
  const stateLabel=({idle:'đang tự do',guard:'đang đỡ',cut:'đang chém',rush:'đang lao',skill:'đang thi triển',kick:'đang đá',slip:'đang né',flip:'đang lộn',evade:'đang né',roll:'đang lộn',stun:'mất thế',charge:'đang tụ lực',recoil:'đang bật lùi'})[last.defenderState]
  detail.textContent=action+(Number.isFinite(last.distance)?', '+last.distance.toFixed(1).replace('.',',')+' m':'')+(stateLabel?', '+(duo?'Người '+(last.targetId+1):last.targetId===0?'Bạn':'Đối thủ')+' '+stateLabel:'')
 }
 $('continue').hidden=!(chapter>=0&&chapter<4&&scores[0]===2&&result)
 $('continue').href='?ai='+(chapter+1)
 $('lock').hidden=duo
 captions()
}
function reset(){
 opening.reset();showCue(null)
 game=new Match(weapons,blade,level).open(arenaIndex,duo);game.chapter=chapter
 game.openingTime=null;game.openingReduced=reduce
 bonus=0
 if(duo)game.pair[1].weapon=blade
 if(chapter>=0)game.pair[1].weapon=[0,2,5,3,7][chapter]
 vfx.clear()
 if(practice){
  game.practice=true;game.realCooldown=realCooldown;game.cpu=false
  game.pair[0].x=-distances[distanceIndex]/2;game.pair[1].x=distances[distanceIndex]/2
  game.pair[1].state='guard'
 }
 sparks=[];zoom=impact=0;surfaceRings=[];surfaceContacts=[]
 Array.from($('levels').children).forEach((b,i)=>b.classList.toggle('on',i===level))
 $('foe').textContent='Máy\u2002'+weapons[game.pair[1].weapon].name
 ink=[weapons[blade].color,weapons[game.pair[1].weapon].color]
 $('player').style.setProperty('--tint',ink[0]);$('foe').style.setProperty('--tint',ink[1])
}
// A lost GL context must not leave an invisible duel running in the background.
let contextLost=false
function watchGPU(canvas){
 canvas.addEventListener('webglcontextlost',e=>{
  e.preventDefault()
  contextLost=true;pause();$('go').disabled=true
 })
 canvas.addEventListener('webglcontextrestored',()=>{
  contextLost=false;repaint=true;advanced=acc=prev=0
  $('go').disabled=false
 })
}
function run(){
 if(contextLost||document.hidden||mode==='run'||mode==='opening'||mode==='load'||$('guide').open)return
 if(mode==='result'){
  if(Math.max(...scores)>=2)scores.fill(0)
  reset();view.yaw=duo?Math.PI/2:0;camera(true)
 }
 // Weapon showroom / tutorial demonstrations stay instant. A real round
 // (including every rematch and campaign/PvP round) always starts with a bow.
 if(!practice&&(mode==='ready'||mode==='result')){
  opening.begin(hasOpened);hasOpened=true;game.openingTime=opening.elapsed
 }
 unlock();panel(opening.locked?'opening':'run');$('go').blur()
}
function pause(){
 if((mode!=='run'&&mode!=='opening')||game.winner!==null)return
 if(mode==='run')for(const a of game.pair){a.queue=null;a.guardUntil=0}
 panel('pause')
}
$('pause').onclick=pause;$('go').onclick=run
$('help').onclick=()=>{pause();$('guide').showModal()}
$('close').onclick=()=>$('guide').close()
$('guide').addEventListener('click',e=>{
 if(e.target!==$('guide'))return
 const r=e.target.getBoundingClientRect()
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close()
})
Array.from($('levels').children).forEach((b,i)=>b.onclick=()=>{level=i;save({level});reset();panel('ready')})
addEventListener('blur',()=>{clear();pause()})
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
addEventListener('contextmenu',e=>e.preventDefault())
// Resolve elapsed combat ticks under the old controls before mutating them.
// Pointer and RAF timestamps share the document timeline, even on slow frames.
function syncInput(e){
 if(mode!=='run'||!prev||game.winner!==null||e.repeat||!Number.isFinite(e.timeStamp))return
 const elapsed=Math.min(.12,(e.timeStamp-prev)/1000)
 if(elapsed<=advanced)return
 const dt=(elapsed-advanced)*timeScale()
 advanced=elapsed
 advanceMatch(dt)
 now+=dt
}
for(const ev of ['keydown','keyup','pointerdown','pointerup','pointercancel','lostpointercapture','mousedown','mouseup'])
 addEventListener(ev,syncInput,true)
const keymap={KeyW:'w',KeyA:'a',KeyS:'s',KeyD:'d',KeyQ:'q',KeyE:'e',KeyR:'r',KeyF:'f',KeyG:'g',KeyJ:'cut',KeyK:'guard',KeyL:'r',ShiftLeft:'shift',ShiftRight:'shift',ArrowUp:'arrowup',ArrowLeft:'arrowleft',ArrowDown:'arrowdown',ArrowRight:'arrowright',...(duo?{KeyY:'dash2',KeyU:'cut2',KeyI:'guard2',KeyO:'r2',KeyN:'f2',KeyM:'g2',KeyP:'q2',BracketLeft:'e2',Enter:'enter'}:{})}
addEventListener('keydown',e=>{
 if($('guide').open||e.repeat||e.altKey||e.metaKey||e.ctrlKey)return
 if(mode==='opening'){
  if(e.key==='Escape'||e.code==='Escape'){e.preventDefault();pause()}
  else if(keymap[e.code]||['KeyB','KeyC','Space','Enter'].includes(e.code))e.preventDefault()
  return
 }
 if(e.code==='KeyB'&&!e.ctrlKey&&!e.altKey&&!e.metaKey){e.preventDefault();$('lens').click();return}
 if(practice&&view.lock&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();switchBlade(e.key==='ArrowLeft'?-1:1);return}
 if(e.key==='Escape'){mode==='pause'?run():pause();return}
 if(['Space','Enter'].includes(e.code)&&mode!=='run'){
  e.preventDefault()
  // Space is an attack. Repeated dash presses must never accept a result.
  if(mode==='result'){if(e.code==='Enter'&&now-resultSince>=.4)run();return}
  run();return
 }
 if(mode==='run'&&(e.code==='KeyH'||duo&&e.code==='KeyT')){
  e.preventDefault();const id=+(e.code==='KeyT'),actor=game.pair[id]
  if(actor.state==='guard'||actor.state==='idle')actor.vertical=!actor.vertical
  return
 }
 if(e.code==='KeyC'&&!opening.locked)camera(!view.lock)
 if(e.code==='Space'&&mode==='run'){e.preventDefault();press('dash',e,e.code);return}
 const k=keymap[e.code];if(k){e.preventDefault();press(k,e,e.code)}
})
addEventListener('keyup',e=>up(e.code))
function steer(e,second=false){
 const pad=second?secondStick:stick
 const b=$(second?'stick2':'stick').getBoundingClientRect(),x=e.clientX-b.left-b.width*.5,y=e.clientY-b.top-b.height*.5
 // A radial dead zone keeps a resting thumb neutral, even for Q.
 // Remap the usable range continuously and preserve the sprint rim.
 const d=Math.hypot(x,y),dead=b.width*.08
 const gain=d>dead?sat((d-dead)/(b.width*.36-dead))/d:0
 pad.x=x*gain;pad.y=-y*gain;pad.run=d>b.width*.43
 $(second?'knob2':'knob').style.transform='translate('+pad.x*b.width*.33+'px,'+(-pad.y*b.width*.33)+'px)'
}
function mouseDown(e){
 if(e.button===2)press('guard',e,'mouse2')
 else if(e.button===0)press('cut',e,'mouse0')
}
addEventListener('pointerdown',e=>{
 if(mode!=='run'||$('guide').open)return
 if(e.pointerType==='mouse')mouseX=e.clientX
 const b=e.target.closest('button,a'),id=e.pointerId
 if(b&&!b.dataset.key)return
 if(e.pointerType!=='mouse')e.preventDefault()
 const first=e.target.closest('#stick'),second=e.target.closest('#stick2')
 if(first||second){
  if(second?finger2!==null:finger!==null)return
  takeControl();params.delete('goc')
  if(second)finger2=id;else finger=id
  steer(e,!!second);(second||first).setPointerCapture(id);return
 }
 if(b){
  press(b.dataset.key,e,id);b.setPointerCapture(id);return
 }
 if(e.button===1||e.pointerType!=='mouse'||(!view.lock&&e.button===0&&!game.bind)){
  if(!duo&&!drag){
   drag={id,x:e.clientX,y:e.clientY,moved:0}
   e.target.setPointerCapture?.(id)
  }
  return
 }
 mouseDown(e)
})
function steerAim(e){
 const key=buttons.get(e.pointerId),mouse=e.pointerType==='mouse'
 if(!mouse&&key!=='r'&&key!=='r2')return false
 const seat=key==='r2'?1:0,aim=targets[seat]
 // Keep the mouse and the thumb in separate coordinate streams.
 const prev=mouse?mouseX:aim?.x
 if(mouse)mouseX=e.clientX
 if(!aim)return false
 if(!mouse)aim.x=e.clientX
 const dx=prev==null?(e.movementX||0):e.clientX-prev
 aim.angle-=dx*5/innerWidth
 game.pair[seat].aim=aim.angle
 return true
}
function guardSwipe(e){
 const key=buttons.get(e.pointerId),i=key==='guard2'?1:0
 if(!keys.has(i?'guard2':'guard')||(e.pointerType!=='mouse'&&key!=='guard'&&key!=='guard2'))return
 const last=lastFlick[i]??[e.clientX,e.clientY,e.timeStamp]
 const dx=e.clientX-last[0],dy=e.clientY-last[1],dt=e.timeStamp-last[2],d=Math.hypot(dx,dy)
 const vertical=Math.abs(dy)>Math.abs(dx)
 if(d>6)game.pair[i].vertical=vertical
 if((d>=21&&dt<=138)||Math.hypot(e.movementX,e.movementY)>17)game.flick(vertical,i)
 if(!lastFlick[i]||dt>138||d>=21)lastFlick[i]=[e.clientX,e.clientY,e.timeStamp]
}
function endPointer(e){
 const id=e.pointerId,cancel=e.type!=='pointerup'
 // A quick swipe may arrive as a down/up pair with no intervening move.
 if(!cancel&&e.pointerType!=='mouse'&&Number.isFinite(e.clientX)&&!steerAim(e))guardSwipe(e)
 if(id===finger2||id===finger){
  const second=id===finger2,pad=second?secondStick:stick
  if(second)finger2=null;else finger=null
  pad.x=pad.y=0;pad.run=false;$(second?'knob2':'knob').style.transform=''
 }else if(drag?.id===id){
  if(!cancel&&drag.moved<=5&&e.button===0){press('cut',e,id);up(id)}
  drag=null
 }else up(id,cancel)
 if(e.pointerType==='mouse'&&e.type!=='lostpointercapture'){
  up('mouse0',cancel);up('mouse2',cancel)
 }
}
for(const ev of ['pointercancel','pointerup','lostpointercapture'])addEventListener(ev,endPointer)
addEventListener('pointermove',e=>{
 if(mode!=='run')return
 if(finger2===e.pointerId||finger===e.pointerId||drag||targets[0]||targets[1]||keys.has('guard')||keys.has('guard2'))syncInput(e)
 if(finger2===e.pointerId){steer(e,true);return}
 if(finger===e.pointerId){steer(e);return}
 if(steerAim(e))return
 if(drag?.id===e.pointerId){
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y
  drag.x=e.clientX;drag.y=e.clientY;drag.moved+=Math.abs(dx)+Math.abs(dy)
  if(drag.moved>5){camera(false);view.yaw-=dx*5/innerWidth;view.lift=Math.max(-.88,Math.min(3,view.lift+dy*5/innerHeight))}
  return
 }
 guardSwipe(e)
})
// Pointer events suppress intermediate button transitions during a mouse chord.
addEventListener('mousedown',e=>{
 if(!drag&&!e.target.closest('button,a,#stick,#stick2')&&!e.sourceCapabilities?.firesTouchEvents)mouseDown(e)
})
addEventListener('mouseup',e=>{
 if(!(e.buttons&2))up('mouse2')
 if(!(e.buttons&1))up('mouse0')
})
const between=(a,b,f)=>[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f]
function crossing([a,b],[c,d]){
 const x=b[0]-a[0],y=b[1]-a[1],u=d[0]-c[0],v=d[1]-c[1],den=x*v-y*u
 const t=Math.abs(den)>1?((c[0]-a[0])*v-(c[1]-a[1])*u)/den:.55
 return between(a,b,sat(t))
}
function event(e,scale,batch,v){
 const {kind,id,power}=e,a=points[id],b=points[1-id]
 if(kind==='strike'){if(!['rush','skill','kick'].includes(e.state))vfx.strike(e,game.pair[id]);return}
 const physicalKind=impactKind(e,batch)
 if(!physicalKind)return
 rememberImpact(game,e)
 battleCue(e)
 const pan=panAt(e,v,points)
 if(['guard','block','kick','finish','parry','clash','deflect','shatter','pierce','break','denied'].includes(physicalKind))view.contact?.(physicalKind,power,e)
 if(kind==='burst'){
  impact=e.style==='pierce'?1.65:1.14
  if(physicalKind==='break'){
   if(!batch.some(k=>k.kind==='kick'&&k.id===e.id))sound('kick',1.24,id,pan)
  }else sound(physicalKind==='block'?'guard':physicalKind,1,id,pan)
  return
 }
 const cue=physicalKind==='block'?'guard':physicalKind
 const intensity=cue==='parry'||cue==='shatter'||cue==='clash'?1:power
 sound(cue,intensity,id,pan,e.chain)
 if(['air','evade','step','charge','release','chargeCancel','chargeReady'].includes(kind))return
 impact=power
 if(vfx.contact?.(e,game.pair[id],points[id],points[1-id]))return
 if(kind==='finish'||(game.cinema&&game.cinema.t<.06))return
 const [x,y]=kind==='guard'?crossing(a.blade,b.blade):between(b.head,b.base,kind==='kick'?.39:.22)
 const color=ink[id]
 for(let j=0;j<(reduce?7:35)*power;j++){
  const angle=Math.random()*6.283,speed=(.45+Math.random()**2*4.8)*scale
  sparks.push({x,y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,life:.16+Math.random()*.27,t:0,color:j%3?color:'#fff4cf'})
 }
 sparks.push({x,y,glow:true,life:.18,t:0,color})
}
// Count once per completed round, independently of paint, sound or replay.
function recordRound(){
 const id=game.winner
 if(id===null||practice||game.scored)return
 game.scored=true
 if(duo||chapter>=0){
  scores[id]++;captions()
  if(chapter>=0&&scores[0]===2){
   const saved=read()
   if(count(saved.cleared)===chapter){
    bonus=[15,20,25,30,50][chapter]
    if(!save({cleared:chapter+1,tickets:count(saved.tickets,50)+bonus,wins:count(saved.wins)+1}))bonus=0
   }
  }
 }else if(id===0){
  const stored=read()
  bonus=[10,15,20][level]
  if(!save({wins:count(stored.wins)+1,tickets:count(stored.tickets,50)+bonus}))bonus=0
 }
}
function line(c,a,b,w,color){
 c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(...a);c.lineTo(...b);c.stroke()
}
function spot(c,x,y,width,height,color){
 c.save();c.translate(x,y);c.scale(width,height)
 const g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00')
 c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
}
// World-space contact rings use the same projection as the rig and sprite fallback.
// These decorative ripples never change the match or its movement.
const circle=Array.from({length:25},(_,i)=>[Math.cos(i*Math.PI/12),Math.sin(i*Math.PI/12)])
const ringPoint=[]
function arenaRipples(v){
 if(reduce||!(look.water||look.wet)||!v.project)return
 const t=game.clock,wet=!!look.wet
 for(const p of game.pair){
  const last=surfaceContacts[p.id]
  if(!last){surfaceContacts[p.id]=[p.x,p.z];continue}
  if(Math.hypot(p.x-last[0],p.z-last[1])>.16){
   if(p.state!=='flip')surfaceRings.push({x:p.x,z:p.z,t})
   surfaceContacts[p.id]=[p.x,p.z]
  }
 }
 surfaceRings=surfaceRings.filter(r=>t-r.t<.76).slice(-20)
 const color=wet?'255,170,132':'215,244,255'
 ground.save();ground.lineWidth=Math.max(.65,v.scale*.009)
 for(const r of surfaceRings){
  const u=sat((t-r.t)/.76),radius=(.09+.60*u)*(wet?.62:1)
  v.project(r.x,r.z,0,ringPoint)
  const ext=ringPoint[2]*radius*1.35
  if(ringPoint[3]<radius||ringPoint[0]<-ext||ringPoint[0]>v.w+ext||ringPoint[1]<-ext||ringPoint[1]>v.h+ext)continue
  for(let n=0;n<(low?1:2);n++){
   ground.strokeStyle='rgba('+color+','+((wet?.21:.46)*(1-u)**2*(n?.43:1))+')'
   const rr=radius*(n?.72:1);ground.beginPath()
   for(let i=0;i<=24;i+=low?2:1){
    const pt=v.project(r.x+circle[i][0]*rr,r.z+circle[i][1]*rr,0,ringPoint)
    if(i)ground.lineTo(pt[0],pt[1]);else ground.moveTo(pt[0],pt[1])
   }
   ground.stroke()
  }
 }
 ground.restore()
}
function updateKi(){
 for(const p of game.pair){
  const m=meters[p.id],raw=sat((p.ki??0)/KI.cap)*KI.cap,ki=Math.floor(raw+1e-6)
  const guard=Math.max(0,Math.min(100,Math.floor(p.poise??100)))
  if(guard!==m.guard){
   const warning=m.guard>=20&&guard<20
   m.guard=guard;m.poiseFill.style.width=guard+'%';m.poise.setAttribute('aria-valuenow',String(guard));m.poise.classList.toggle('low',guard<35)
   m.poise.classList.toggle('critical',guard<20);m.poise.dataset.value='Thế '+guard+'%'
   if(warning&&mode==='run'){sound('guardLow',.80,p.id)}
  }
  const charging=p.state==='charge',ready=raw>=KI.cap-1e-6&&p.cd[2]<=0
  const label=charging?(primed(p)?'Thả để thi triển':'Đang tụ lực'):ready?'Giữ R để thi triển':'Kiếm Ý'
  const name=p.id===1&&!duo?'Kiếm Ý':p.id===1?label.replace('Giữ R','Giữ O'):duo?label.replace('Giữ R','Giữ L'):label
  const signature=ki+'|'+name+'|'+ready+'|'+charging
  if(m.last===signature)continue
  m.last=signature;m.fill.style.width=ki+'%';m.label.textContent=name+' '+ki+'%'
  m.root.classList.toggle('full',ready);m.root.classList.toggle('charging',charging)
  m.root.setAttribute('aria-valuenow',String(ki))
 }
}
function paint(dt){
 const ratio=Math.min(low?1:1.6,devicePixelRatio,Math.sqrt((render.cpu?(compact?895000:low?1120000:1540000):compact?945000:low?1280000:2200000)/(innerWidth*innerHeight)))
 const w=Math.max(1,Math.round(innerWidth*ratio)),h=Math.max(1,Math.round(innerHeight*ratio))
 if(fx.canvas.width!==w||fx.canvas.height!==h){
  // Preserve the origin and velocity of screen-space sparks through quality changes.
  const sx=w/(fx.canvas.width||w),sy=h/(fx.canvas.height||h)
  for(const p of sparks){p.x*=sx;p.y*=sy;p.vx*=sx;p.vy*=sy}
 }
 for(const c of [fx,ground]){
  if(c.canvas.width!==w||c.canvas.height!==h){c.canvas.width=w;c.canvas.height=h}
  c.clearRect(0,0,w,h)
 }
 const ending=game.winner!=null&&mode==='run'
 if(document.body.classList.contains('lastCut')!==ending)document.body.classList.toggle('lastCut',ending)
 updateKi();updateCue()
 for(const btn of duoTags){
  const id=Number(btn.closest('[data-seat]').dataset.seat),a=game.pair[id],code=btn.dataset.tech
  const wait=code==='f'?a.fc:code==='g'?a.gc:a.cd['qer'.indexOf(code)]
  const state=wait>0?'cool':code==='r'&&a.ki>=100?'ready':''
  btn.dataset.cd=wait>0?Math.ceil(wait*10)/10+'s':''
  if(btn.hudState!==state){btn.hudState=state;btn.classList.toggle('cool',state==='cool');btn.classList.toggle('ready',state==='ready')}
 }
 const [a,b]=game.pair,k=game.bind
 const close=reduce?0:game.cinema?.block ? .41*(1-smooth(game.cinema.t/.25)) : k?smooth(k.t/.37):game.winner!==null?.36:0
 zoom+=(close-zoom)*Math.min(1,dt*10)
 // Optional side view for the showroom links. Combat and free aim retain
 // the selected camera. Return to normal on the first manual movement.
 if(practice&&params.get('goc')==='ngang'&&view.lock&&!game.demo&&!reduce&&w>=h){
  view.showcase=true
 }
 view.reduce=reduce
 const v=view.frame(game,dt,w,h)
 view.showcase=false
 Object.assign(v,{locked:view.lock,freeze:game.freeze,time:now,low,compact,reduce,c:Math.sin(view.yaw),s:-Math.cos(view.yaw)})
 for(const p of game.pair){
  const b=game.pair[1-p.id]
  p.screen=v.project(p.x,p.z)[0]<v.project(b.x,b.z)[0]?1:-1
 }
 positionPrint($('vista'),cameraCrop(arenaIndex,v))
 points=render(game,dt,v)
 const scale=v.scale
 arenaRipples(v)
 weather(ground,v,game)
 if(!v.shadowsPainted)contactShadows(ground,v,game,points,arenaIndex)
 for(const p of game.pair){
  const scale=v.project(p.x,p.z,.8)[2]
  if(v.project(p.x,p.z)[3]<.4)continue
  const {base:[x,y],feet,blade,head}=points[p.id],tint=ink[p.id]
  const active=['cut','kick','skill','lift','rush'].includes(p.state)
  forge(fx,v,game,p,points[p.id],scale)
  if(p.state==='guard'&&p.parry>0)line(fx,...blade,.014*scale,'#faffff')
  if(active){
   const charge=p.hit-p.t
   if(!p.done&&charge>0&&p.state!=='lift'&&p.state!=='rush'){
    const u=sat(1-charge/p.hit),r=(.034+.066*u)*scale
    if(p.state!=='skill'&&p.state!=='kick'){spot(fx,...blade[1],r,r,tint+'ed');spot(fx,...blade[1],r*.32,r*.32,'#ffffff')}
    if((duo||p.id)&&charge<.31){
     const [x,y]=head
     line(fx,[x-.064*scale,y-.22*scale],[x+.064*scale,y-.22*scale],.017*scale,'#ffce89')
    }
   }
  }
 }
 const batch=game.events.splice(0)
 for(const e of batch)event(e,Math.min(scale,v.project(game.pair[e.id].x,game.pair[e.id].z)[2]),batch,v)
 rangeFX(fx,v,game,ink,points)
 vfx.draw(fx,ground,v,game.pair,points,dt,now,reduce,low)
 if(k){
  const [x,y]=crossing(points[0].blade,points[1].blade);spot(fx,x,y,.125*scale,.125*scale,'#ffffc5')
  if(Math.random()<dt*39)sparks.push({x,y,life:.23,t:0,color:'#ffd87a',vx:(Math.random()-.5)*scale*3,vy:-scale*Math.random()})
 }
 fx.globalCompositeOperation='lighter'
 for(const s of sparks){
  s.t+=dt;const u=sat(1-s.t/s.life);fx.globalAlpha=u
  if(s.glow){spot(fx,s.x,s.y,.45*scale,.36*scale,s.color);spot(fx,s.x,s.y,.82*scale,.048*scale,'#ffffff');continue}
  s.x+=dt*s.vx;s.y+=dt*s.vy;s.vy+=dt*scale*5
  line(fx,[s.x,s.y],[s.x-s.vx*.038*u,s.y-s.vy*.038*u],Math.max(1,.008*scale*u),s.color)
 }
 sparks=sparks.filter(s=>s.t<s.life);fx.globalAlpha=1;fx.globalCompositeOperation='source-over'
 swordImpact(fx,v,game,ink,reduce,points)
 impact*=Math.exp(-dt*23)
 $('press').hidden=mode!=='run'||!k
 if(k)$('press').querySelector('i').style.width=(50+50*k.power)+'%'
 $('dash').dataset.cd=a.dashCD>0?Math.ceil(a.dashCD*10)/10+'s':''
 $('dash').classList.toggle('cool',a.dashCD>0)
 if(duo)for(const button of pad2Actions){
  const action=button.dataset.key.slice(0,-1)
  const wait=action==='dash'?b.dashCD:action==='f'?b.fc:action==='g'?b.gc:b.cd['qer'.indexOf(action)]
  button.dataset.cd=wait>0?Math.ceil(wait*10)/10+'s':''
  button.classList.toggle('cool',wait>0)
 }
 const waits=[...a.cd,a.fc,a.gc],{fc,gc}=game.techniques()
 for(const [i,btn] of Array.from($('moves').children).entries()){
  const progress=1-waits[i]/[.84,1.35,practice&&!realCooldown?weapons[blade].hits.at(-1)+.44:weapons[blade].cooldown,fc,gc][i]
  if(btn.lastProgress!==progress){
   btn.lastProgress=progress
   btn.style.setProperty('--progress',progress)
  }
  btn.dataset.cd=waits[i]>0?Math.ceil(waits[i]*10)/10+'s':''
  btn.classList.toggle('cool',waits[i]>0)
  if(i===2)btn.classList.toggle('charged',(a.ki??0)>=100&&waits[i]<=0)
 }
}
let repaint=true,lastStill=0,stable=0,loadingPrint=$('vista')
const measureQA=params.get('qa')==='1',qaIntervals=[],qaPaints=[]
let qaLast=0,qaCount=0
function qaFrame(ms,paintMS){
 if(mode!=='run'){qaLast=0;return}
 if(qaLast&&ms-qaLast<1000){qaIntervals.push(ms-qaLast);qaPaints.push(paintMS)}
 qaLast=ms
 if(qaIntervals.length>240){qaIntervals.shift();qaPaints.shift()}
 if(++qaCount%30===0&&qaIntervals.length){
  const q=(items,f)=>[...items].sort((a,b)=>a-b)[Math.floor((items.length-1)*f)]
  document.body.dataset.qa=JSON.stringify({engine:document.body.dataset.engine,n:qaIntervals.length,frameP50:q(qaIntervals,.50),frameP95:q(qaIntervals,.95),paintP50:q(qaPaints,.50),paintP95:q(qaPaints,.95),low,compact,resolution:[fx.canvas.width,fx.canvas.height]})
 }
}
addEventListener('resize',()=>{repaint=true})
function advanceMatch(dt){
 if(mode!=='run'||opening.locked||dt<=0)return
 // Preview rotation uses the exact held time, even for a release that
 // falls between fixed simulation steps.
 adjust(dt)
 acc+=dt
 if(acc<1/120)return
 while(acc>=1/120){
  const before=game.cinema,alive=game.winner===null
  if(practice)scriptTraining()
  game.step(1/120,input());acc-=1/120
  // Submit a visible contact frame even on a slow device. Retain
  // the unconsumed fixed steps, so timing never depends on redraw speed.
  if(!reduce&&((!before&&game.cinema)||(alive&&game.winner!==null)))break
 }
}
function timeScale(){
 return rate*playback(game,reduce)
}
function tick(ms){
 if(contextLost){requestAnimationFrame(tick);return}
 // Combat debt stays bounded at 120ms. The presentation may follow a slower
 // device without losing an entire countdown numeral or swallowing START.
 const ceremonyDelta=prev?Math.max(0,Math.min(.4,(ms-prev)/1000)):.016
 const raw=prev?Math.max(advanced,Math.min(.12,(ms-prev)/1000)):.016
 prev=Math.max(ms,prev+advanced*1000)
 const factor=timeScale(),dt=raw*factor,remaining=(raw-advanced)*factor
 advanced=0
 if(mode==='run'||mode==='opening'||mode==='ready'){
  if(mode!=='ready'){
   slowFrames=Math.min(60,Math.max(0,slowFrames+(raw>.031?1:-.45)))
   stable=raw<.021?stable+raw:0
   if(stable>2.5&&slowFrames===0){
    if(compact)compact=false
    else low=false
    stable=0
   }
  }
  if(slowFrames>(render.cpu?3:8))low=true
  if(slowFrames>(render.cpu?10:23)&&raw>.044)compact=true
  if(autoCast&&mode==='run'){
   autoCast=false
   if(params.has('doiChieu'))rehearse(['2','3'].includes(params.get('doiChieu'))?Number(params.get('doiChieu')):1)
   else practiceCast()
  }
 }
 if(mode!=='pause')now+=remaining
 if(mode==='opening'){
  if(!document.hidden){
   opening.advance(ceremonyDelta)
   game.openingTime=opening.locked?opening.elapsed:null
   if(opening.locked)showCue(opening.cue)
   // Start on the new RAF boundary. No old key, pointer, accumulated tick,
   // queued action or AI reaction survives the lock even at a low frame rate.
   else panel('run')
  }
 }else if(mode==='run'){
  if(opening.elapsed!==null){opening.advance(ceremonyDelta);showCue(opening.cue)}
  advanceMatch(remaining)
  if(game.winner!==null){
   if(practice&&(game.demo===2||game.demo===3)){
    if(game.end>1.08){
     const wasDefense=game.demo===3,won=game.winner===0
     clear();reset();practiceURL();showBlade();acc=0
     if(wasDefense){cue.textContent=won?'Phản công thành công':'Chưa tránh được chiêu. Tập đỡ để thử lại';cue.hidden=false;cueStrength=2;cueUntil=now+2}
    }
   }else{recordRound();if(game.end>.79)panel('result')}
  }
 }
 if(!repaint&&(mode==='load'||mode==='ready')&&ms-lastStill<48){requestAnimationFrame(tick);return}
 lastStill=ms
 if(repaint||(mode!=='pause'&&(mode!=='result'||impact>.00001||sparks.length||Math.abs(zoom-(reduce?0:.36))>.001))) {
  const startQA=measureQA?performance.now():0
  paint(dt)
  if(measureQA)qaFrame(ms,performance.now()-startQA)
  if(loadingPrint){loadingPrint.dataset.layer='scenic';loadingPrint=null}
 }
 repaint=false
 requestAnimationFrame(tick)
}
async function init(){
 prepareAudio()
 const wardrobe=await (await fetch('wardrobe.json')).json()
 weapons=wardrobe.katana
 for(let i=0;i<10;i++)score(i)
 const skin=count(state.skin)<wardrobe.clothes.length?count(state.skin):0
 const opponent=chapter>=0?[2,5,3,4,1][chapter]:4
 colors=[skin,skin===opponent?(skin+1)%6:opponent];blade=practice?Number(selected):equipped(state)
 document.body.classList.toggle('practice',practice);showPracticeCooldown();showDistance()
 if(practice)document.title='Nhất Trảm (Thử kiếm)'
 $('try').href='?san='+arenaIndex+'&thu='+blade
 $('battle').href='?san='+arenaIndex
 reset()
 $('tone').textContent=wardrobe.clothes[skin][0]
 showBlade()
 if(duo){document.title='Nhất Trảm (Hai người)';document.body.classList.add('duo');$('manual').innerHTML='<dt>B</dt><dd>Đổi góc nhìn chung cho cả hai người.</dd><dt>Người 1</dt><dd>WASD di chuyển, Shift chạy nhanh, J chém, K đỡ, Q né, E đá, Space lao chém, Giữ L tụ lực, đủ Kiếm Ý thì thả. H đổi thế đỡ.</dd><dt>Người 2</dt><dd>Phím mũi tên di chuyển, Enter chạy nhanh, U chém, I đỡ, P né, [ đá, Y lao chém, Giữ O tụ lực, đủ Kiếm Ý thì thả. T đổi thế đỡ.</dd><dt>Đối đấu</dt><dd>Giữ L rồi nhấn A/D, hoặc giữ O rồi nhấn ←/→ để ngắm. Giữ hướng từ trước để vừa chạy vừa ngắm. Trên cảm ứng, kéo ngang nút chiêu. Thả khi đầy Kiếm Ý và đã tụ tối thiểu 0,45 giây để đánh; nhấn đỡ để hủy. Thắng hai hiệp để thắng trận.</dd>'}
 $('guideTitle').textContent=duo?'Hai người':chapter>=0?'Vượt ải':practice?'Thử kiếm':'Đấu máy'
 if(duo)$('rule').textContent='Người 1 mặc áo '+wardrobe.clothes[colors[0]][0]+', người 2 mặc áo '+wardrobe.clothes[colors[1]][0]+'. Một nhát kiếm trúng người kết thúc hiệp.'
 $('manual').insertAdjacentHTML('beforeend','<dt>'+(duo?'F / N':'F')+'</dt><dd>Kiếm thức riêng của từng thanh katana.</dd><dt>'+(duo?'G / M':'G')+'</dt><dd>Pháp khí theo đường bay riêng của từng kiếm; Long Ngâm gọi Bạch Long. Đỡ trúng có thể hao thế hoặc bị đẩy; chiêu nặng có thể phá thế. Có thể né, đối chiêu hoặc đá phá.</dd>')
 $('manual').insertAdjacentHTML('beforeend','<dt>Hất kiếm</dt><dd>Nhấn nhanh hai lần '+(duo?'K (người 1) hoặc I (người 2)':'K')+' ngay trước khi trúng đòn. Trên cảm ứng, giữ Đỡ rồi vuốt nhanh. Khi hất được kiếm, nhấn chém ngay để phản công.</dd>')
 $('manual').insertAdjacentHTML('beforeend','<dt>Đối chiêu</dt><dd>Hai luồng kiếm khí chạm nhau sẽ tan. Long Ngâm UR+ triệt luồng từ SSS trở xuống rồi bay tiếp; người ra chiêu chỉ bị đẩy nếu ở gần điểm va hoặc đang giao chiêu. Hai UR+ triệt nhau.</dd><dt>Phá chiêu</dt><dd>Nhấn '+(duo?'E hoặc [':'E')+' ngay trước khi kiếm khí đến để đá tan cả UR+. Đá trúng lúc đối thủ vận chiêu sẽ ngắt đòn. Gạt kiếm đúng nhịp khi đỡ để trả lại một lần kiếm khí từ SSS trở xuống.</dd>'+(practice?'<dt>Luyện tập</dt><dd>Đối chiêu cho hai bên cùng xuất chiêu. Đá phá chỉ chặn nhịp đầu. Với Xích Liên và Long Ngâm, giữ K sau cú đá để đỡ nhịp hai, hoặc chạy ngang né từ đầu. Tự nhấn phím để thay nhịp mẫu. Chọn F, G hoặc R rồi nhấn Thi triển. Khi tắt Hồi thật, mỗi lượt thử bắt đầu lại ở cự ly đã chọn. Dùng bàn phím hoặc các nút chiêu ở dưới để tự ngắm và đánh liên tục. Tập đỡ cho đối thủ xuất chiêu để bạn tự canh né, đỡ hoặc đá phá. Hồi thật dùng thời gian hồi như trong trận; đổi chế độ sẽ đặt lại bài tập.</dd>':''))
 if(chapter>=0){
  document.title='Nhất Trảm (Vượt ải)';document.querySelector('header a').href='./?vuot=1'
  $('manual').insertAdjacentHTML('afterbegin','<dt>Ải '+(chapter+1)+' - '+stages[chapter]+'</dt><dd>'+chapterHints[chapter]+'</dd>')
 }
 render=await renderer($('rig'),colors,ink,look,arenaIndex,game.radius)
 if(!render.cpu&&!render.flat)watchGPU($('rig'))
 document.body.dataset.build='nt-v39'
 document.body.dataset.engine=render.flat?'atlas':render.cpu?'software':'webgl'
 if(render.ready)await render.ready
 if(game.pair.some(a=>a.weapon===7))render.warm?.()
 captions()
 $('names').hidden=false;requestAnimationFrame(tick)
 if(practice){panel(document.hidden||$('guide').open?'pause':'run');autoCast=true}else panel('ready')
}
init().catch(e=>{console.error(e);$('go').disabled=false;$('go').textContent='Tải lại';$('go').onclick=()=>location.reload()})
