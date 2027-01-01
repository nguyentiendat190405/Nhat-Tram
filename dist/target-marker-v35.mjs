// The locked opponent is a fighter identity, not the person on a particular
// side of the frame. Follow the animated neck (a stable bone through a roll)
// and put the pip above the topknot, never across the face.
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n))
export function targetMarker(v,match,fighter,points){
 if(match.duo||match.winner!=null||fighter.id!==1||v.locked===false||Number.isFinite(match.openingTime))return null
 const foot=v.project(fighter.x,fighter.z,0)
 let p
 const head=points?.headWorld
 if(head?.length>=3&&head.every(Number.isFinite)){p=v.project(head[0],head[1],head[2]+.43)}
 else{
  p=v.project(fighter.x,fighter.z,1.98)
  if(points?.head?.length>=2&&points.head.every(Number.isFinite)&&foot[3]>.16)p=[points.head[0],points.head[1]-.43*p[2],p[2],p[3]]
 }
 const [x,y,scale,depth]=p,{w,h}=v
 if(![x,y,scale,depth,w,h].every(Number.isFinite)||Math.min(w,h)<40)return null
 const unit=clamp(Math.min(w,h)/520,.72,1.8),size=unit*clamp(.074*scale/unit,4.8,8.3)
 const cx=w/2,cy=h/2,pad=Math.max(13,14*unit),top=Math.max(19*unit,h*.095),bottom=h-Math.max(17*unit,h*.09)
 if(depth>.12&&x>=pad&&x<=w-pad&&y>=top&&y<=bottom)return {x,y,size,angle:Math.PI/2,edge:false}
 // project() deliberately clamps negative depths; horizontal side is still
 // correct behind the lens. Map a centred target behind the camera to the
 // lower edge instead of arbitrarily flipping between left and right.
 let dx=x-cx,dy=y-cy
 if(depth<=.12)dy=Math.max(Math.abs(dy),Math.hypot(fighter.x-v.cx,fighter.z-v.cz)*Math.abs(scale)*.28||1)
 if(Math.hypot(dx,dy)<.001)dy=1
 const gain=Math.min((w/2-pad)/Math.max(.001,Math.abs(dx)),(dy<0?cy-top:bottom-cy)/Math.max(.001,Math.abs(dy)))
 return {x:cx+dx*gain,y:cy+dy*gain,size:size*.96,angle:Math.atan2(dy,dx),edge:true}
}
export function paintTarget(c,k){
 if(!k)return
 c.save();c.translate(k.x,k.y);c.rotate(k.angle);const l=k.size
 c.lineJoin='round';c.fillStyle='#f6c677';c.strokeStyle='#362820';c.lineWidth=Math.max(1.35,l*.245)
 c.beginPath();c.moveTo(0,0);c.lineTo(-l*1.02,l*.77);c.lineTo(-l*.69,0);c.lineTo(-l*1.02,-l*.77);c.closePath()
 c.stroke();c.fill();c.restore()
}
