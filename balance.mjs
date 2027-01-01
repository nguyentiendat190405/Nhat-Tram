import {Match} from './dist/combat.mjs';import fs from 'fs';const w=JSON.parse(fs.readFileSync('wardrobe.json')).katana
let seed=5489;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
for(const strategy of ['idle','mash','held','timed'])for(let l=0;l<3;l++){
 let win=0,loss=0,bind=0,wait=0
 for(let j=0;j<80;j++){
 let m=new Match(w,0,l,rand)
 for(let i=0;i<1800&&m.winner===null;i++){
 if((strategy==='mash'||strategy==='held')&&i%30===0)m.input('cut')
 const [p,b]=m.pair
 if(strategy==='timed'){
 if(!m.bind&&b.state==='stun'&&p.state==='guard')m.input('cut')
 if(!m.bind&&b.state==='guard'&&!p.cd[1]&&p.state==='guard')m.input('e')
 if(b.hit-b.t<.128&&b.hit-b.t>.02&&!b.done&&b.state==='cut')m.flick(true)
 }
 m.step(1/120,{guard:strategy==='timed',held:strategy==='timed'||strategy==='held'})
 if(m.bind&&m.bind.t===1/120)bind++
 }
 if(m.winner===0)win++;else if(m.winner===1)loss++;else wait++
 }console.log(strategy,l,win,loss,wait,bind)
}
