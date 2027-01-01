// Lacquer, temper line, collar. The spline follows a third point on the
// actual curved blade. Screen-space strokes are scaled to the local rig.
const finish=[
 ['#424453','#c9d1d8','#cc9051'],['#0c4946','#84ffbd','#e4c575'],
 ['#253778','#83baff','#e4f3ff'],['#74172c','#ff4857','#ffc683'],
 ['#a54418','#ffa22d','#fff094'],['#462b90','#b085ff','#ffd496'],
 ['#951527','#ff5016','#ffe587'],['#005b70','#27f6db','#ffda79']
]
function star(c,x,y,r,color){
 c.fillStyle=color;c.beginPath()
 c.moveTo(x-r,y);c.lineTo(x-r*.15,y-r*.15);c.lineTo(x,y-1.56*r)
 c.lineTo(x+.15*r,y-.15*r);c.lineTo(x+r,y);c.lineTo(x+.15*r,y+.15*r)
 c.lineTo(x,y+1.56*r);c.lineTo(x-.15*r,y+.15*r);c.closePath();c.fill()
}
export function forge(c,v,game,p,spot,S){
 const k=p.weapon,[[x,y],[X,Y]]=spot.blade,dx=X-x,dy=Y-y,L=Math.hypot(dx,dy)
 if(!finish[k]||L<Math.max(4,.095*S)||L>1.45*S||p.state==='fall')return
 const [metal,edge,gold]=finish[k]
 const mid=spot.bladeMid,bow=mid?Math.max(-.028*S,Math.min(.028*S,((mid[1]-y)*dx-(mid[0]-x)*dy)/L)):0
 const at=u=>4*bow*u*(1-u)
 // On the full rig this is a moving reflection. Preserve the physical
 // blade bevel and the openwork guard even in the shoulder camera.
 const forged=!!spot.bladeWorld
 const r=Math.min(.044*L,Math.max(.59,S*(forged?.0078+k*.00059:.0105+k*.00094)))
 const attack=p.state==='skill'||p.state==='cut'||p.state==='rush'
 const time=v.reduce?0:game.clock
 c.save()
 // Keep the nearer torso and head in front when a blade crosses behind them.
 if(spot.bladeWorld){
  const [A,B]=spot.bladeWorld
  const m=v.project((A[0]+B[0])/2,(A[1]+B[1])/2,(A[2]+B[2])/2)
  for(const f of game.pair){
   const [tx,ty,s,d]=v.project(f.x,f.z,.97)
   if(m[3]<d+.1||Math.abs(m[0]-tx)>.5*L+.34*s||Math.abs(m[1]-ty)>.5*L+.69*s)continue
   c.beginPath();c.rect(0,0,v.w,v.h);c.ellipse(tx,ty,.20*s,.62*s,0,0,Math.PI*2)
   c.clip('evenodd')
  }
 }
 c.translate(x,y);c.rotate(Math.atan2(dy,dx))
 function ribbon(w,top,bottom,ink){
  c.beginPath();c.moveTo(0,top*r)
  c.quadraticCurveTo(.54*L,2*bow+(top-w)*r,L,0)
  c.quadraticCurveTo(.52*L,2*bow+(bottom+w)*r,0,bottom*r)
  c.closePath();c.fillStyle=ink;c.fill()
 }
 if(k>0){
  c.globalAlpha=(attack?.29:.16)*(v.reduce?.46:1)
  ribbon(k>=6?4.6:2,-1.4,1.4,edge)
  if(k>=4&&!v.low)ribbon(k===7?9:6,-1.5,1.5,edge+'69')
  c.globalAlpha=1
 }
 const grad=c.createLinearGradient(0,0,L,0)
 grad.addColorStop(0,metal);grad.addColorStop(.16,edge);grad.addColorStop(.59,k===7?'#78feff':metal)
 grad.addColorStop(.89,k===7?'#c9acff':edge);grad.addColorStop(1,'white')
 if(forged)c.globalAlpha=attack?.36:.17
 ribbon(.37,-1.05,1.08,grad)
 c.globalAlpha=forged?(attack?.45:.25):1
 ribbon(.04,.29,1.03,k===0?'#e6ebf3':'#fffdeb')
 c.globalAlpha=1
 // Fine inlay along the spine. Split bamboo, moon, petals, fire and scales.
 if(k&&L>19){
  const n=[0,2,1,3,4,3,6,8][k]
  c.fillStyle=k===2?'#ffffff':gold
  for(let i=0;i<n;i++){
   const u=.135+i*(k>5?.084:.099),a=L*u,b=at(u)-r*.44
   c.beginPath();c.moveTo(a-r,b);c.lineTo(a+r*.4,b-r*(k===4?2.2:1.05))
   c.lineTo(a+r*1.9,b);c.lineTo(a+r*.24,b+r*.48);c.fill()
  }
 }
 if(k>=4&&L>18){
  const u=.38,crest=at(u)
  if(k===7){
   // One gold and one jade tendril wind around a pearl. Both terminate
   // short of the tip, even in a foreshortened shoulder view.
   for(const side of [-1,1]){
    c.beginPath();c.moveTo(.08*L,at(.08))
    c.bezierCurveTo(.30*L,at(.30)+side*r*6,.48*L,at(.48)-side*r*6,.76*L,at(.76))
    c.quadraticCurveTo(.55*L,at(.55)-side*r*4.1,.44*L,at(.44))
    c.quadraticCurveTo(.26*L,at(.26)+side*r*3.2,.08*L,at(.08))
    c.fillStyle=side>0?'#84faff':gold;c.fill()
   }
   c.beginPath();c.arc(L*.76,at(.76),r*1.26,0,Math.PI*2);c.fillStyle='#f8ffff';c.fill()
  }
  if(k===5){
   c.beginPath();c.arc(L*u,crest,r*2.9,.21,Math.PI*1.37)
   c.quadraticCurveTo(L*u-1.6*r,crest+2*r,L*u+r*2.9,crest+.5*r);c.fillStyle=gold;c.fill()
  }
  if(!v.reduce){
   const n=v.low?1:k===7?(attack?5:2):k===6?(attack?3:1):1
   for(let i=0;i<n;i++){
    const q=(time*(k===7?.81:.61)+.42+i*.382)%1,t=.05+.91*q
    const y=at(t)+(i%2?1:-1)*r*(i?2+i*.53:0)
    const sz=r*(k===7?2.25:1.59)*Math.sin(q*Math.PI)**2
    star(c,t*L,y,sz,i%2?gold:'#ffffff')
   }
  }
 }
 // Do not widen the point or extend the reach. Ornament lives on the hilt.
 if(!forged&&L>14){
  c.fillStyle=metal;c.fillRect(-r,-r*1.4,r*3.8,r*2.8)
  c.fillStyle=gold;c.fillRect(r*.25,-r*1.24,r*1.3,r*2.48)
  if(k>=3){
   const span=r*(k===7?4:3)
   c.beginPath();c.moveTo(-1.82*r,0);c.lineTo(-r,-span);c.lineTo(r*1.82,0);c.lineTo(-r,span);c.closePath();c.fill()
   star(c,0,0,1.17*r,metal)
  }
 }
 c.restore()
}
