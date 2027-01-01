// Framing information for the five owner-supplied PNGs, in native image space.
// Clip only source margins, never stretch the prints or recompress them.
// The horizon fraction meets the physical stage; feet still stand on a 3D floor.
export const prints=[
 {key:'dojo',w:1199,h:899,top:.105,bottom:1,horizon:.715,focus:.50},
 {key:'bamboo',w:1199,h:672,top:.065,bottom:.95,horizon:.695,focus:.50},
 {key:'lake',w:858,h:905,top:0,bottom:1,horizon:.705,focus:.50},
 {key:'bell',w:1199,h:473,top:0,bottom:1,horizon:.78,focus:.50},
 {key:'veranda',w:1200,h:675,top:0,bottom:1,horizon:.735,focus:.54},
];
export const printURL=i=>'print-'+prints[i].key+'.png'; // byte-identical archival source
export const displayURL=i=>'print-'+prints[i].key+'-hd.webp'; // same composition, display master
// Apply the same source crop as the 3D camera, in CSS viewport units. The
// native bitmap never passes through either adaptive gameplay framebuffer.
export function positionPrint(image,uv){
 const rect=[-uv.left*100/uv.width,-uv.top*100/uv.height,100/uv.width,100/uv.height].map(v=>v.toFixed(5)+'%')
 const stamp=rect.join(' ')
 if(image._printRect===stamp)return
 image._printRect=stamp
 const s=image.style
 ;[s.left,s.top,s.width,s.height]=rect
}
export function cameraCrop(id,v){
 const dx=v.tx-v.cx,dz=v.tz-v.cz
 return backcloth(id,v.w/v.h,v.fov,Math.atan2(v.cy-v.ty,Math.hypot(dx,dz)),Math.atan2(dz,dx))
}
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
// A uniformly scaled backcloth with a small amount of look-room when rotating.
// pitch is measured down from horizontal. Never paste the lower painted floor
// onto the real arena floor: foreground, parallax and reflections are live.
export function backcloth(id,aspect,fov,pitch,yaw=0){
 const a=prints[id],horizon=clamp(.5-Math.tan(pitch)*.5/Math.tan(fov*Math.PI/360),.10,.98);
 const width=Math.max(.07,aspect),visible=horizon+.055;
 const scale=Math.max(width/a.w,visible/((a.horizon-a.top)*a.h));
 const fx=clamp(a.focus+.09*Math.sin(yaw),.12,.88);
 const widthN=width/(a.w*scale),heightN=1/(a.h*scale);
 const left=clamp((1-widthN)*fx,0,1-widthN),top=Math.max(a.top,a.horizon-visible*heightN);
 return {left,top,width:widthN,height:heightN};
}
