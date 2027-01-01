// Drive the actual keyboard listeners and simulation, measure displacement in
// the camera captured at input time, including on the opposite side of the stage.
import assert from 'node:assert/strict'
import {fixture} from './battle-fixture.mjs'
let count=0
for(let i=0;i<5;i++){
 const {api,down,up}=await fixture('?thu=7&san='+i,{},100)
 api.run()
 const m=api.game,cam=api.view,[a,b]=m.pair
 for(const lens of [1,2]){
  down('KeyB');up('KeyB')
  assert.equal(cam.preset,lens)
  for(const theta of [0,1.7,3.1,-1.5])for(const [code,dx,dy] of [['KeyW',0,-1],['KeyS',0,1],['KeyA',-1,0],['KeyD',1,0]]){
   a.x=-3*Math.cos(theta);a.z=-3*Math.sin(theta);b.x=-a.x;b.z=-a.z
   let frame
   for(let j=0;j<72;j++)frame=cam.frame(m,1/60,1365,640)
   const start=frame.project(a.x,a.z,0)
   down(code)
   for(let j=0;j<30;j++)m.step(1/120,api.input())
   up(code)
   const end=frame.project(a.x,a.z,0)
   assert((end[0]-start[0])*dx+(end[1]-start[1])*dy>3,[i,lens,theta,code])
   count++
  }
 }
}
console.log(count,'camera-relative keyboard movements')
