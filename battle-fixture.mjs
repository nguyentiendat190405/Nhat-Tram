import {playback} from './dist/duel-beats.mjs'
// Exercise the shipped handlers with the actual Match and Orbit, without a DOM or a GPU.
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {Match,sat,smooth} from './dist/combat.mjs'
import {Orbit,motion,angle,delta} from './dist/view.mjs'
import {OpeningRitual} from './dist/opening-ritual.mjs'
import {ultimateHints} from './dist/skill-flight.mjs'
import {arts} from './dist/school.mjs'
import {KI,primed} from './dist/charge-law.mjs'
import {makeFoleyGate} from './dist/foley.mjs'

const wardrobe=JSON.parse(readFileSync('dist/wardrobe.json'))
const html=readFileSync('dist/dau-may.html','utf8')
const entry=readFileSync('dist/arena-entry.mjs','utf8').replace(/^export .*$/gm,'')
const source=entry+readFileSync('dist/pvc.mjs','utf8').replace(/^import .*$/gm,'').split('init().catch(')[0]
// Each fixture is an isolated session. Strict opening tests drive RAF themselves;
// legacy combat tests start the same real ceremony but advance its frames before inputs.
export async function fixture(search='',stored={},startTime,options={}){
 const docListeners={}
 const signals=[],hud={value:''}
 // Paint is covered independently by ritual-hud-check and the managed browser.
 // Observe actual show/hide requests from the controller in this test clock.
 const hudProbe={show(c){const v=String(c);if(v!==hud.value)signals.push({v,at:clock});hud.value=v},hide(){if(hud.value)signals.push({v:'',at:clock});hud.value=''}}
 let clock=startTime
 const all={},listeners={},location={search}
 function element(id,action){
  return {
   id,dataset:{key:action},children:[],classList:{add(){},remove(){},toggle(){}},style:{setProperty(){},removeProperty(){}},
   removeAttribute(k){delete this[k]},
   append(...nodes){this.parts=nodes},getContext(){},setAttribute(){},setPointerCapture(){},blur(){},addEventListener(k,fn){this[k]=fn},insertAdjacentHTML(){},
   click(){this.onclick()},showModal(){this.open=true},close(){this.open=false},querySelectorAll(){return []},
   closest(selector){return selector.split(',').some(s=>s==='#'+id||s==='button'&&action)?this:null},
   getBoundingClientRect(){return {width:100,height:100,left:0,top:0}}
  }
 }
 for(const [,id] of html.matchAll(/id="(.*?)"/g))all[id]=element(id)
 all.levels.children=['easy','normal','hard'].map(id=>element(id))
 const document={createElement:id=>element(id),body:element('body'),getElementById:id=>all[id],querySelector:()=>element('anchor'),addEventListener(k,fn){(docListeners[k]??=[]).push(fn)}}
 const api=await runInNewContext(source+`
 ;(async()=>{
  await init()
  paint=()=>{}
  return {input,run,pause,recordRound,tick,view,scores,updateKi,
    rebaseTestFrame(ms){prev=ms??0}, // timestamps only: preserve combat state, actions, scores.
    get game(){return game},get mode(){return mode},get blade(){return blade}}
 })()`,{
  playback,OpeningRitual,RitualHUD:hudProbe,ultimateHints,arts,KI,primed,makeFoleyGate,document,location,URLSearchParams,Match,sat,smooth,Orbit,motion,angle,delta,window:{performance:{now:()=>clock}},
  history:{replaceState(a,b,url){location.search=url}},
  localStorage:{getItem(key){return key==='nt.swords.02'?JSON.stringify(stored):null},setItem(k,v){stored=JSON.parse(v)}},
  matchMedia:q=>({matches:!!options.reduce&&q.includes('reduced-motion')}),renderer:async()=>({}),fetch:async()=>({json:async()=>wardrobe}),
  innerWidth:1000,innerHeight:640,season(){},score(){},swordEffects:()=>({clear(){}}),arenaLook:{},
  requestAnimationFrame(){},addEventListener(type,fn){(listeners[type]??=[]).push(fn)}
 })
 const rawRun=api.run
 function finishLegacyOpening(){
  if(api.mode!=='opening')return
  // Give a full real sequence before the legacy suite's combat-relative t=0.
  // Rebase only the fake RAF clock, never Match state or real input handlers.
  const savedClock=clock
  let frames=0
  while(api.mode==='opening'&&frames++<720){clock=(clock??0)+1000/60;api.tick(clock)}
  if(api.mode!=='run')throw Error('Opening did not hand over combat in the test fixture')
  clock=savedClock;api.rebaseTestFrame(savedClock)
 }
 if(!options.rawOpening){
  api.run=()=>{rawRun();finishLegacyOpening()}
  const click=all.go.click.bind(all.go)
  all.go.click=()=>{click();finishLegacyOpening()}
 }
 const send=(type,data={})=>{
  for(const fn of listeners[type]||[])fn({type,target:document.body,timeStamp:0,button:0,preventDefault(){},...data})
 }
 const setTime=t=>clock=t
 const visible=show=>{document.hidden=!show;for(const fn of docListeners.visibilitychange||[])fn({type:'visibilitychange'})}
 const touch=(type,id,target,x,y)=>send(type,{pointerType:'touch',pointerId:id,target,clientX:x,clientY:y})
 const down=(code,timeStamp=0)=>send('keydown',{code,timeStamp}),up=code=>send('keyup',{code})
 const win=id=>{api.game.winner=id;api.game.end=1;api.tick(100);api.recordRound()}
 return {api,send,touch,down,up,win,all,element,location,visible,setTime,hud,signals,read:()=>stored}
}
