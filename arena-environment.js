// Pure visual layer for the five bounded 2.5D arenas. No gameplay state is changed.
const TAU=Math.PI*2;
const fract=x=>x-Math.floor(x);
const unit=(i,k)=>fract(Math.sin((i+1)*127.1+k*311.7)*43758.5453);
export const arenaLook={
  dojo:{kind:'dust',key:0xffe0ba,rim:0xb9b5ff,ground:0x727491},
  bamboo:{kind:'warm',key:0xffc69e,rim:0xff977c,ground:0x9c625e},
  lake:{kind:'sakura',key:0xffe2e0,rim:0xc9e8ff,ground:0x94b6c8,water:true},
  bell:{kind:'ember',key:0xffb3a0,rim:0xe88acb,ground:0x704459,wet:true},
  veranda:{kind:'petals',key:0xffdda3,rim:0xe6a1ad,ground:0x8b626b},
};
// Landmarks are measured on the five original prints, not the retired wide plates.
const sourceAspect={dojo:1199/899,bamboo:1199/672,lake:858/905,bell:1199/473,veranda:1200/675};
const lampPositions={dojo:[[.136,.59],[.868,.59],[.318,.548],[.672,.547]],bell:[[.155,.777],[.897,.768]],veranda:[[.029,.468],[.929,.468],[.170,.47],[.783,.466]]};
function coverPoint(map,x,y,w,h){
  const aspect=sourceAspect[map],aw=Math.max(w,h*aspect),ah=aw/aspect;
  return [x*aw+(w-aw)*.5,y*ah+(h-ah),ah];
}
function drawLocalLight(f,map,ts,w,h){
  // Position the tiny flicker on the depicted lamps, not in screen space.
  for(const [i,p] of (lampPositions[map]||[]).entries()){
    const [x,y,ah]=coverPoint(map,p[0],p[1],w,h),r=ah*.043;
    if(x<-r||x>w+r)continue;
    const intensity=.10+.034*Math.sin(ts*.0031+i*1.3)+.018*Math.sin(ts*.0092+i);
    const g=f.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,`rgba(255,190,100,${intensity})`);g.addColorStop(1,'rgba(255,145,66,0)');
    f.fillStyle=g;f.fillRect(x-r,y-r,2*r,2*r);
  }
  if(map==='lake'||map==='bell'){
    const y0=map==='lake'?.61:.81,y1=map==='lake'?.92:.94;
    f.save();f.lineWidth=.7;
    for(let i=0;i<18;i++){
      const x0=fract(unit(i,9)+ts*.000012*(i%2?1:-1));
      const yy=y0+(y1-y0)*unit(i,6);
      const [x,y,ah]=coverPoint(map,x0,yy,w,h);
      const len=ah*(.009+unit(i,4)*.027);
      const opacity=.11*(.5+.5*Math.sin(ts*.0018+i*3));
      f.strokeStyle=map==='bell'?`rgba(255,177,127,${opacity})`:`rgba(231,245,255,${opacity})`;
      f.beginPath();f.moveTo(x-len,y);f.lineTo(x+len,y);f.stroke();
    }
    f.restore();
  }
}
export function drawArenaAir(f,map,ts,w,h){
  const look=arenaLook[map];if(!look)return;
  drawLocalLight(f,map,ts,w,h);
  const petals=look.kind==='sakura'||look.kind==='petals'||look.kind==='warm';
  const n=petals?28:look.kind==='ember'?24:18;
  f.save();
  for(let i=0;i<n;i++){
    const a=unit(i,1),b=unit(i,2),c=unit(i,3);
    if(petals){
      const x=fract(a+ts*(.000015+.000018*c))*w+Math.sin(ts*.0009+i)*14;
      const y=fract(b+ts*(.000019+.000024*c))*h*.93;
      const s=.6+c*1.25;
      const flip=.34+.66*Math.abs(Math.cos(ts*.0037+i));
      f.save();f.translate(x,y);f.rotate(i*2.1+ts*.0013);f.scale(s,flip*s);
      f.globalAlpha=(.22+.35*c)*Math.min(1,y/(h*.09),(h-y)/(h*.13));
      f.fillStyle=look.kind==='warm'?(i%3===0?'#ffd3a0':'#ca664b'):(i%3===0?'#fff1eb':'#ed9dbb');
      f.beginPath();f.moveTo(-4,0);f.bezierCurveTo(-2,-3.3,2,-4,5,-1);f.bezierCurveTo(2,-.4,4,2,-.3,2.7);f.quadraticCurveTo(-2.5,2,-4,0);f.fill();
      f.restore();
    }else{
      const x=fract(a+ts*.000009*(.4+c))*w;
      const y=(1-fract(b+ts*.000015*(.3+c)))*h*.85;
      const opacity=(.12+.33*c)*(.5+.5*Math.sin(ts*.0018+i*2));
      f.globalAlpha=opacity;f.fillStyle=look.kind==='ember'?'#ffbe73':'#e9d1a5';
      f.beginPath();f.arc(x,y,.6+c*1.1,0,TAU);f.fill();
    }
  }
  f.restore();
}
const worldEffects=new WeakMap();
// Rings stay at the actual foot contact world coordinate as the fight camera tracks.
export function drawArenaWater(f, map, game, actors, sx, ground, scale, w,h){
  if(!(arenaLook[map]?.water||arenaLook[map]?.wet)||!game||!actors?.length)return;
  let state=worldEffects.get(game);
  if(!state){state={last:actors.map(a=>a.x),rings:[],lastTime:game.clock};worldEffects.set(game,state)}
  const t=game.clock;
  if(t!==state.lastTime){
    for(let i=0;i<actors.length;i++){
      const a=actors[i];
      if(Math.abs(a.x-state.last[i])>.12){
        state.rings.push({x:a.x,t,side:a.dir,slide:a.st==='slide'});state.last[i]=a.x;
      }
    }
    state.rings=state.rings.filter(r=>t-r.t<.86).slice(-20);state.lastTime=t;
  }
  f.save();f.lineWidth=Math.max(.65,scale*.009);const color=map==='bell'?'255,177,142':'209,238,250';
  for(const r of state.rings){
    const wet=arenaLook[map].wet;const u=Math.max(0,(t-r.t)/.86),x=sx(r.x),y=ground*h,rx=scale*(.11+.72*u)*(wet?.67:1),ry=rx*.22;
    f.strokeStyle=`rgba(${color},${(wet?.23:.45)*(1-u)*(1-u)})`;
    f.beginPath();f.ellipse(x,y,rx,ry,0,0,TAU);f.stroke();
    f.strokeStyle=`rgba(${color},${(wet?.1:.20)*(1-u)})`;
    f.beginPath();f.ellipse(x,y+.5,rx*.69,ry*.75,0,0,TAU);f.stroke();
    if(!wet&&r.slide&&u<.32){
      f.fillStyle=`rgba(${color},${.44*(1-u/.32)})`;
      for(let j=0;j<4;j++){
        const d=scale*(.10+j*.045)*u*5,dy=scale*(.13+j*.025)*Math.sin(Math.PI*u/.32);
        f.beginPath();f.arc(x+r.side*d,y-dy,Math.max(.6,scale*.018*(1-u)),0,TAU);f.fill();
      }
    }
  }
  f.restore();
}
