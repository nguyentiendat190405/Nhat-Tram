import {tuneWave} from './skill-flight.mjs'
// A short signature technique and a long-range Dragon art per katana.
// Times in seconds, all spatial data is in metres in the arena plane.
const data=[
 ['Xuyên Tâm','Ngân Long','Đâm thẳng, tung kiếm khí hẹp với tốc độ cao.', .145,.58, .00,1.82, .32,4.25,23,3.05, .46, .46,13.2,17],
 ['Diệp Thoái','Trúc Long','Rút người một bước rồi phóng lá trúc.', .26,.22, 1.19,1.69,.70,10.8,16,3.45, .56,.88,17,14],
 ['Yến Kích','Lam Long','Lướt áp sát theo đường chém chéo.', .32,2.92,0,1.81,.66,6.7,19,3.2, .47,.54,17,18],
 ['Song Liên','Huyết Long','Hai nhát ngược chiều, nhịp hai đến nhanh.', .19,.44,0,1.65,.56,8.7,16,3.7,.62,1.01,16,13],
 ['Tán Vũ','Kim Long','Tách kiếm khí thành ba hướng hình quạt.', .35,.32,0,1.79,.51,10.8,15,4.1,.62,1.22,14,12],
 ['Hồi Nguyệt','Tử Long','Lùi sâu rồi quét một đường trăng khuyết rộng.', .39,.3,1.72,1.78,1.27,10.4,11,4.3,.59,1.08,18,13],
 ['Liệt Giáp','Viêm Long','Bổ dọc phá thế đỡ, mở nhịp chém tiếp.', .38,1.06,0,1.95,.78,8,18,4.4,.69,.97,19,14],
 ['Nghịch Lân','Bạch Long','Hai nhịp chém ngược chiều. Sau khi đỡ trúng, bấm F trong 0,65 giây để nhát đầu ra nhanh hơn.', .225,1.21,0,1.73,.69,10,18,4.8,.63,.95,13.5,16]
]
const secondInfo=[
 'Ngân Long là một lưỡi khí thẳng và hẹp; càng xa bàn tay càng nhanh.',
 'Trúc Long lượn sang sườn rồi khép về đường ngắm. Né vào mép trong của vòng cung.',
 'Lam Long thu hẹp thân khí khi tăng tốc; hụt nếu đối thủ bước ngang.',
 'Huyết Long ghìm nhịp đầu rồi vọt tới. Đừng né sớm theo lúc phóng.',
 'Kim Long quét một vòng cung rộng rồi khép vào đường giữa.',
 'Tử Long chỉ bẻ hướng nhẹ ở giữa đường. Không quay đầu đuổi theo.',
 'Viêm Long rà sát đất, nở bề ngang và chậm đi ở giữa đường.',
 'Bạch Long lao vút đoạn ngắn rồi tan. Canh đá vào đầu rồng để phá.'
]
export const arts=data.map(([name,dragon,info,hit,step,back,reach,width,range,speed,cd,wind,girth,span,flight],i)=>({
 f:{name,info,hit,step,back,reach,width,range,speed,cd,fan:i===4,second:i===7?.31:i===3?.235:0},
 g:{name:dragon,info:secondInfo[i],hit:wind,step:.49,back:0,reach:1.48,width:girth,range:span,speed:flight,cd:[5.05,5.45,5.65,6.1,6.55,7.3,7.55,7.95][i]}
}))
export const artOf=a=>arts[a.weapon]?.[a.form]
export const recharge=(a,key,practice)=>practice?(key==='f'?.97:2.39):arts[a.weapon][key].cd
// Nghịch Lân is a stance reversal: a genuine guard/parry opens one
// short punish. Raising guard in empty space never sets lastCatch.
export function riposteAdvance(m,a,key){
 if(key!=='f'||a.weapon!==7||!Number.isFinite(a.lastCatch))return 0
 const age=m.clock-a.lastCatch
 return age>=0&&age<=.65?.08:0
}
export function launch(m,a,art){
 const angles=art?.fan?[0,-.32,.32]:[0]
 for(const theta of angles){
  const u=Math.cos(theta),s=Math.sin(theta)
  m.waves.push(tuneWave({id:a.id,x:a.x,z:a.z,ux:a.ux*u-a.uz*s,uz:a.uz*u+a.ux*s,
   weapon:a.weapon,form:a.form,chain:a.chain,left:art.range,width:art.width,speed:art.speed,born:m.clock,spread:theta}))
 }
}
