// Owner-provided map art must remain byte-identical across every staging path.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { prints, printURL, displayURL, cameraCrop, positionPrint, backcloth } from './dist/arena-art.mjs';
const hashes=[
 '3ab55a33f0f213135f2c3922ec44d526f3478c54aba4a906e1fb95bc43ad0516',
 '21b663d5fffd8dde5f16d3069f34850f021716cd7a3d2a0641f19a7d610969e9',
 'af666fe46eaf44efa581e6d570c5efe12a723381b3e6146802e13e5ee1cad333',
 '3e895a783af4613bb3d41d81980db109380ff7e1da473cb5162f496b5660b255',
 'c4f2cde63fc02112f99fbe5f99945a740cd8033c3edea233cc5eae0938ddefcf',
];
const dist=f=>readFileSync('dist/'+f,'utf8'), css=dist('style.css');
assert(dist('arena-entry.mjs').includes("vista.src='print-'+arena+'.png'"));
assert(dist('horizon.mjs').includes('load(displayURL(index))'));
assert(dist('arena-entry.mjs').includes("vista.src='print-'+arena+'-hd.webp'"));
assert(readFileSync('field.js','utf8').includes('loader.loadAsync(displayURL(id))'));
assert(!dist('horizon.mjs').includes("load('arena-'"));
assert(dist('giao-dau.html').includes('url(print-bamboo-hd.webp)'));
let n=0;
for(let i=0;i<prints.length;i++){
 const {key,w,h,top}=prints[i], file=printURL(i), src=readFileSync('dist/'+file);
 assert.equal(createHash('sha256').update(src).digest('hex'),hashes[i]);
 assert.deepEqual([src.readUInt32BE(16),src.readUInt32BE(20)],[w,h]);
 const plate=displayURL(i), bytes=readFileSync('dist/'+plate);
 assert.equal(bytes.toString('ascii',8,12),'WEBP');
 assert.equal(bytes.toString('ascii',12,16),'VP8 ');
 assert.deepEqual([bytes.readUInt16LE(26)&16383,bytes.readUInt16LE(28)&16383],[2*w,2*h]);
 assert(css.includes('[data-map="'+key+'"] #scenery{background-image:url('+plate+')}'));
 assert(css.includes('#stage.journey[data-map="'+key+'"]{--print:url('+plate+')}'));
 assert(css.includes('--print:url('+file+')'));
 for(const [vx,vy] of [[360,800],[1365,768],[1920,1080],[2560,1080],[1024,1024]])
 for(const pitch of [-1.2,-.3,0,.4,.85,1.25])
 for(const fov of [36,46,57,76])for(const yaw of [-Math.PI,-.5,0,1,Math.PI]){
  const a=backcloth(i,vx/vy,fov,pitch,yaw);
  assert(a.top>=top && a.top<=1 && a.left>=-1e-9 && a.left+a.width<=1.000001);
  assert(Math.abs((vx/(a.width*w))/(vy/(a.height*h))-1)<1e-9,'isotropic map pixels');
  const dom={style:{}},v={w:vx,h:vy,tx:Math.cos(yaw),tz:Math.sin(yaw),cx:0,cz:0,ty:0,cy:Math.tan(pitch),fov};
  const crop=cameraCrop(i,v);
  positionPrint(dom,crop);
  const x=parseFloat(dom.style.left)/100,y=parseFloat(dom.style.top)/100;
  const ww=parseFloat(dom.style.width)/100,hh=parseFloat(dom.style.height)/100;
  // CSS image-space projection must agree with the GPU crop even if the
  // foreground canvas adapts to 75%, 50%, or 35% display resolution.
  for(const ratio of [1,.75,.5,.35]){
   v.w=vx*ratio;v.h=vy*ratio;
   positionPrint(dom,cameraCrop(i,v));
   assert(Math.abs(x+a.left*ww)<1e-6 && Math.abs(y+a.top*hh)<1e-6);
   assert(Math.abs(ww*a.width-1)<1e-6 && Math.abs(hh*a.height-1)<1e-6);
   assert(Math.abs(parseFloat(dom.style.width)/100-ww)<1e-6);
  }
  n++;
 }
}
console.log('PASS: original SHA + 2x proportional display masters, fallback paths on 5 arenas; '+n+' aspect/pitch/yaw cases keep native and reflection framing in sync across 4 quality budgets.');
