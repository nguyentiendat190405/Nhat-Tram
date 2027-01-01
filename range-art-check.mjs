// Same anchor, palette, caster, target and instant. Only the outcome changes.
// Canvas is optional in the build pipeline. The command-stream fallback still
// compares each entire drawing, but does not claim pixel-level validation.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {rangeFX} from './dist/range.mjs'
import {widths} from './dist/combat.mjs'
const W=320,H=196,points=[]
let ctx
try{
 const {createCanvas}=createRequire(import.meta.url)('@napi-rs/canvas')
 ctx=createCanvas(W,H).getContext('2d')
}catch{
 ctx=new Proxy({createRadialGradient(){return {addColorStop(){}}}},{
  get:(o,k)=>o[k]||((...args)=>points.push([k,...args]))
 })
}
const draw=(weapon,angle,clock,style,chain=0)=>{
 const a={id:0,x:0,z:0,ux:1,uz:0,weapon,other:weapon,born:0,style,chain,width:widths[weapon]}
 const v={w:W,h:H,time:clock,project:(x,z,y)=>[W/2+77*(x*Math.sin(angle)-z*Math.cos(angle)),H/2-77*(y-.93)+24*(x*Math.cos(angle)+z*Math.sin(angle)),77,5]}
 points.length=0
 ctx.clearRect(0,0,W,H)
 rangeFX(ctx,v,{clock,pair:[],waves:style?[]:[a],shows:style?[a]:[],duo:true},[])
 if(!ctx.canvas?.width)return JSON.stringify(points)
 const px=ctx.getImageData(0,0,W,H).data
 assert(px.some(x=>x>10),'empty '+style+' @ '+clock)
 return Buffer.from(px.buffer).toString('base64')
}
let count=0
for(let i=0;i<7;i++)for(const angle of [.12,1.57])for(const clock of [.03,.105,.225,.35]){
 const pair=['block','deflect','clash'].map(style=>draw(i,angle,clock,style))
 assert.equal(new Set(pair).size,3)
 count++
}
for(const angle of [.12,1.57]){
 const shapes=widths.map((_,i)=>draw(i,angle,.29))
 assert.equal(new Set(shapes).size,8)
 for(const i of [3,7])assert.notEqual(shapes[i],draw(i,angle,.29,null,1))
}
console.log(count,'distinct block / deflect / clash triplets, 8 waves and 2 return strokes at two angles ('+(ctx.canvas?.width?'RGBA':'draw commands')+')')
