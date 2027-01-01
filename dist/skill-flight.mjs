import {recordFront} from './flight-record.mjs'
// Combat-space choreography for the eight schools. Metres and seconds.
// Renderers may sample previewFlight; travel always resolves the same swept
// chords. A change to colour or particles never changes the physical result.
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v))
const smooth=x=>(x=clamp(x,0,1),x*x*(3-2*x))
const beat=(x,start,end)=>x<=start||x>=end?0:Math.sin(Math.PI*(x-start)/(end-start))**2
const PI=Math.PI
// All released moves retain a counter. The rare blades do not auto-aim
// except the limited middle segment of Tử Long. Distances below are forward
// metres; the renderer uses the moving x/z for the actual nose of each wave.
export const schools=[
 ['Xuyên Tâm','Ngân Long','Trực Trảm'],
 ['Diệp Thoái','Trúc Long','Hồi Trúc'],
 ['Yến Kích','Lam Long','Phi Yến'],
 ['Song Liên','Huyết Long','Liên Hoàn'],
 ['Tán Vũ','Kim Long','Phượng Vũ'],
 ['Hồi Nguyệt','Tử Long','Khuyết Nguyệt'],
 ['Liệt Giáp','Viêm Long','Phá Trận'],
 ['Nghịch Lân','Bạch Long','Bạch Long Xuất Hải']
]
export function previewFlight(k,form='',distance=0,chain=0,baseWidth=1){
 const f=form||'r',d=Math.max(0,distance),hand=chain?-1:1
 let offset=0,width=baseWidth,gap=0
 if(f==='f'){
  if(k===1)offset=.47*beat(d,.7,6.5)
  if(k===2)offset=-.52*beat(d,.3,4.9)
  if(k===3)offset=hand*.82*beat(d,.45,7.1)
  if(k===5)width*=1+.32*beat(d,1.4,7.7)
  if(k===7)offset=hand*.58*beat(d,.5,6.4)
 }else if(f==='g'){
  if(k===1)offset=.94*beat(d,.7,8.6)
  if(k===2)width*=1-.23*beat(d,1,14)
  if(k===3)offset=.30*Math.sin(PI*2*d/7.4)*beat(d,.7,12)
  if(k===4)offset=-1.12*beat(d,.7,9.1)
  if(k===6)width*=1+.49*beat(d,1.4,15)
  if(k===7)offset=.42*beat(d,.7,6)
 }else{
  if(k===1)offset=.46*beat(d,.65,6.6)
  if(k===2)offset=-.46*beat(d,.4,6.9)
  if(k===3)offset=.7*hand*beat(d,.4,6.9)
  if(k===4)width*=1+.48*beat(d,1.15,6.8)
  if(k===5)gap=.43*beat(d,2,6.2)
  if(k===6)width*=1+.26*beat(d,1.1,6.8)
  if(k===7)offset=.54*hand*beat(d,.6,6.6)
 }
 return {offset,width,gap}
}
function rateFactor(k,f,d){
 if(f==='f'&&k===0)return 1+.12*smooth((d-.7)/1.6)
 if(f==='g'){
  if(k===0)return 1+.25*smooth((d-.8)/2)
  if(k===2)return 1+.15*smooth((d-1)/3)
  if(k===3)return 1-.27*beat(d,.7,4)+.31*beat(d,4.1,11)
  if(k===6)return 1-.20*beat(d,1,7.3)
  if(k===7)return 1+.24*beat(d,1.6,9.4)
 }else if(f==='r'){
  if(k===0)return 1+.27*smooth(d/3.8)
  if(k===2)return 1+.23*beat(d,2.2,11)
  if(k===3)return 1+.15*beat(d,1,9)
  if(k===6)return 1-.18*beat(d,.9,7)
 }
 return 1
}
// Only genuine casts get choreography. Synthetic linear sweep/ricochet
// objects and legacy fixtures without a flight descriptor remain linear.
export function tuneWave(w){
 w.flight={span:w.left,ux:w.ux,uz:w.uz,speed:w.speed,width:w.width,returning:false}
 w.rate=w.speed;w.gap=0;recordFront(w)
 return w
}
export function prepareFlight(m,w,dt){
 const spec=w.flight
 if(!spec||w.left<=0)return
 if(w.returned){w.flight=null;w.rate=w.speed;w.gap=0;return}
 const k=w.weapon,f=w.form||'r',d=Math.max(0,spec.span-w.left),forward=spec.speed*rateFactor(k,f,d)
 const travel=Math.min(w.left,forward*dt)
 if(travel<=0)return
 let ax=spec.ux,az=spec.uz
 const a=previewFlight(k,f,d,w.chain,spec.width),b=previewFlight(k,f,d+travel,w.chain,spec.width)
 if(f==='g'&&k===5&&d>2.3&&d<8.4){
  // A capped turn, not a guaranteed hit. Breaking to either flank after
  // the tracking interval escapes it; never turns back to a target behind.
  const foe=m.pair[1-w.id],dx=foe.x-w.x,dz=foe.z-w.z
  if(dx*ax+dz*az>1.3){
   const wanted=Math.atan2(ax*dz-az*dx,ax*dx+az*dz)
   spec.yaw=clamp((spec.yaw||0)+clamp(wanted-(spec.yaw||0),-dt*.44,dt*.44),-.2,.2)
  }
 }
 const yaw=spec.yaw||0,cs=Math.cos(yaw),sn=Math.sin(yaw)
 const ux=ax*cs-az*sn,uz=az*cs+ax*sn
 const lateral=spec.returning?0:(b.offset-a.offset)/travel,hyp=Math.hypot(1,lateral)
 w.ux=(ux-uz*lateral)/hyp;w.uz=(uz+ux*lateral)/hyp
 w.rate=forward;w.speed=forward*hyp
 w.width=(a.width+b.width)*.5;w.gap=(a.gap+b.gap)*.5
}
// Called only on natural range expiry, never after a hit, clash or parry.
export function recoverLeaf(w){
 const spec=w.flight
 if(!spec||w.returned||spec.returning||w.weapon!==1||w.form)return false
 spec.returning=true;spec.ux=-spec.ux;spec.uz=-spec.uz
 spec.span*=.5;spec.speed*=1.31;spec.width*=.72
 w.ux=spec.ux;w.uz=spec.uz;w.left=spec.span;w.rate=w.speed=spec.speed;w.width=spec.width
 w.backstroke=true
 return true
}
export const insideLane=(w,side)=>side<=w.width&&(!(w.gap>0)||side>=w.gap)
// Contact recoil in metres; the defender can still keep, release or flick guard.
const pressure=[[.24,.43,.38],[.36,.51,.41],[.6,.48,.63],[.28,.37,.5],[.31,.64,.72],[.49,.39,.5],[.90,.88,1.04],[.52,.55,.94]]
export function blockPush(w){
 const f=w.form
 if(f==='g')return 1.35+pressure[w.weapon][1]
 return pressure[w.weapon][f==='f'?0:2]
}
// Compact hints for combat HUD and practice descriptions, not mock abilities.
export const ultimateHints=[
 'Một nhát thẳng, càng đi xa càng nhanh; lách khỏi đường kiếm hẹp.',
 'Qua hết tầm mà chưa chạm, lưỡi khí quay lại nửa quãng đường.',
 'Lướt tới, phóng đường chéo rồi tăng tốc. Né qua phía đối diện.',
 'Hai nhát lệch hai bên đường ngắm; đừng bỏ thủ sau nhát đầu.',
 'Đường quét mở rộng ở giữa tầm. Lùi xa hoặc tránh vào trong trước khi sóng tới.',
 'Hai mũi trăng tách ở giữa đường, để hở một khe ngay chính tâm; về cuối chúng khép lại.',
 'Đòn nặng nở rộng, chậm ở giữa đường; thủ thường bị phá, đá đúng nhịp để triệt.',
 'Hai lần rồng xuất kích khác nhịp. Chặn được nhưng không gạt ngược như kiếm khí thường.'
]
