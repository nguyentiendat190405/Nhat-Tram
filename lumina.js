// Four corners and the open centre are matte, not the white inlaid highlights.
const frames=new Map();
export function loadFrames(){
 if(frames.size)return;
 for(const [name,dark,rect] of [['09',false,[26,26,440]],['25',true,[0,0,736]],['38',false,[110,124,490]]]){
  const img=new Image();frames.set(name,img);
  img.onload=()=>{
   const dim=384,c=document.createElement('canvas');c.width=c.height=dim;
   const g=c.getContext('2d'),[x,y,w]=rect;
   g.drawImage(img,x,y,w,w,0,0,dim,dim);
   const pixels=g.getImageData(0,0,dim,dim),p=pixels.data,queue=new Int32Array(dim*dim),seen=new Uint8Array(dim*dim);
   let n=0;
   function visit(i){
    if(i<0||i>=seen.length||seen[i])return;
    seen[i]=1;const j=i*4;
    const dif=dark?Math.max(p[j],p[j+1],p[j+2]):255-Math.min(p[j],p[j+1],p[j+2]);
    if(dif>=(dark?32:49))return;
    p[j+3]=Math.max(0,(dif-(dark?9:15))*(dark?11:7.5));queue[n++]=i;
   }
   for(let i=0;i<dim;i++){visit(i);visit(i+dim*(dim-1));visit(dim*i);visit(dim*i+dim-1)}
   visit(dim*(dim/2)+dim/2);
   for(let k=0;k<n;k++){
    const i=queue[k];visit(i-dim);visit(i+dim);
    if(i%dim)visit(i-1);if((i+1)%dim)visit(i+1)
   }
   g.putImageData(pixels,0,0);
   document.documentElement.style.setProperty('--border'+name,'url('+c.toDataURL('image/png')+')')
  };
  img.src={'09':'border-09.webp','25':'border-25.webp','38':'border-38.webp'}[name]
 }
}
export function stars(){
 let dust='';
 for(let i=1;i<=64;i++){
  const a=i*2.39996,r=26+((i*53)%33);
  dust+='<i style="left:'+(50+r*Math.cos(a))+'%;top:'+(50+r*Math.sin(a))+'%;animation-delay:-'+(i*.327)+'s;--s:'+(1+i%4*.53)+'px"></i>';
 }
 return '<div class="celestial" aria-hidden="true"><div class="astrolabe"></div><div class="stardust">'+dust+'</div></div>'
}
// Project the spine and its travelling highlight with the same orthographic camera
// as the stand, including quantised views for the 48-frame software turntable.
export function polish(root){
 const canvas=document.createElement('canvas');canvas.className='glacier';
 canvas.width=1280;canvas.height=736;canvas.setAttribute('aria-hidden','true');root.append(canvas);
 const ctx=canvas.getContext('2d'),tau=Math.PI*2;
 function ray(x,y,size,tone){
  ctx.save();ctx.translate(x,y);
  const g=ctx.createRadialGradient(0,0,0,0,0,size*1.55);
  g.addColorStop(0,'white');g.addColorStop(.16,tone);g.addColorStop(1,tone+'00');
  ctx.fillStyle=g;ctx.fillRect(-2*size,-2*size,4*size,4*size);
  ctx.rotate(-.2);
  for(let i=0;i<3;i++){
   const l=size*(i?1:1.7);
   const s=ctx.createLinearGradient(0,-l,0,l);
   s.addColorStop(0,'#ffffff00');s.addColorStop(.5,'#fff');s.addColorStop(1,'#ffffff00');
   ctx.fillStyle=s;ctx.beginPath();ctx.moveTo(0,-l);ctx.lineTo(1.7,0);ctx.lineTo(0,l);ctx.lineTo(-1.7,0);ctx.fill();ctx.rotate(Math.PI/3)
  }
  ctx.restore()
 }
 return (time,angle)=>{
  const c=Math.cos(angle),s=Math.sin(angle);
  const pt=(x,y,z=0)=>[640+209.84*(x*c+z*s),368-209.84*(.9726*(y-1.14)-.2325*(x*s*-1+z*c))];
  const blade=u=>pt(-1.15+3.81*u,1.975-.086*u-.49*u*u);
  const sec=time*.001;
  ctx.clearRect(0,0,1280,736);ctx.globalCompositeOperation='lighter';
  ctx.save();ctx.globalAlpha=.24+.76*Math.abs(c);
  ctx.beginPath();for(let i=0;i<=40;i++)ctx.lineTo(...blade(i/40));
  ctx.shadowColor='#10efed';ctx.shadowBlur=24;ctx.strokeStyle='#13e9ff68';ctx.lineWidth=9;ctx.stroke();
  ctx.shadowBlur=9;ctx.strokeStyle='#a1fffcc2';ctx.lineWidth=2.6;ctx.stroke();
  ctx.shadowBlur=0;
  let u=(sec*.31)%1.4;
  if(u<1){
   ctx.beginPath();for(let j=0;j<=15;j++)ctx.lineTo(...blade(Math.max(0,u-j*.008)));
   ctx.strokeStyle='#f6ffff';ctx.lineWidth=3;ctx.stroke();
   ray(...blade(u),34*Math.sin(Math.PI*u)**.5,'#68ffff')
  }
  for(let j=0;j<8;j++){
   const z=(.5+.5*Math.cos(sec*3.5+j*2.37))**6;
   if(z>.03)ray(...blade(.02+.134*j),18*z,'#d6faff')
  }
  ctx.restore();
  for(const [x,y,z,j] of [[-1.32,1.98,0,0],[-2.78,1.92,0,2],[-.43,1.26,.1,4],[2.79,.72,.11,5]]){
   ray(...pt(x,y,z),6+20*(.5+.5*Math.cos(sec*2.8+j))**5,j<3?'#ffce68':'#86fff9')
  }
 }
}
