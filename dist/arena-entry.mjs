// Load only the selected original print, ahead of the rig and its dependencies.
const key='nt.swords.02'
const count=(n,fallback=0)=>Number.isSafeInteger(n)&&n>=0?n:fallback
function read(){
 try{
  const raw=JSON.parse(localStorage.getItem(key))
  if(raw&&typeof raw==='object'&&!Array.isArray(raw))return raw
 }catch{}
 return {}
}
const state=read()
const arenas=['dojo','bamboo','lake','bell','veranda']
const params=new URLSearchParams(location.search)
const duo=params.has('doi'),chapter=!duo&&/^[0-4]$/.test(params.get('ai'))&&Number(params.get('ai'))<=count(state.cleared)?Number(params.get('ai')):-1
const arenaIndex=chapter>=0?chapter:/^[0-4]$/.test(params.get('san'))?Number(params.get('san')):Number.isInteger(state.arena)&&state.arena>=0&&state.arena<arenas.length?state.arena:0
const arena=arenas[arenaIndex]
const vista=document.getElementById('vista')
vista.dataset.arena=arena
vista.addEventListener('error',()=>{vista.src='print-'+arena+'.png'},{once:true})
vista.src='print-'+arena+'-hd.webp'
export {key,count,read,state,params,duo,chapter,arenaIndex,arena}
