// Offline renderer texture bake; the five supplied paintings are immutable inputs.
// Rebuild: Node 18+, ImageMagick 7 with WebP. Not needed by the game at runtime.
import { readFileSync, statSync, renameSync, rmSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
const root=dirname(fileURLToPath(import.meta.url)), dir=join(root,'dist');
const maps=[
 ['dojo',1199,899,'3ab55a33f0f213135f2c3922ec44d526f3478c54aba4a906e1fb95bc43ad0516',0.61],
 ['bamboo',1199,672,'21b663d5fffd8dde5f16d3069f34850f021716cd7a3d2a0641f19a7d610969e9',0.60],
 ['lake',858,905,'af666fe46eaf44efa581e6d570c5efe12a723381b3e6146802e13e5ee1cad333',0.68],
 ['bell',1199,473,'3e895a783af4613bb3d41d81980db109380ff7e1da473cb5162f496b5660b255',0.66],
 ['veranda',1200,675,'c4f2cde63fc02112f99fbe5f99945a740cd8033c3edea233cc5eae0938ddefcf',0.63]
];
function image(args, input) {
 const p=spawnSync('magick',args,{input,maxBuffer:96*1024*1024});
 if(p.error || p.status!==0) throw Error(p.error?.message || p.stderr.toString());
 return p.stdout;
}
const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
// Gently recover local luma contrast BEFORE resampling. No texture synthesis;
// no crop, picture replacement or change to composition. Limit halo magnitude
// and only enhance transitions supported by the surrounding original pixels.
function clarity(rgb,w,h,strength) {
 const y=new Float32Array(w*h),out=Buffer.from(rgb);
 for(let i=0;i<y.length;i++) y[i]=.2126*rgb[3*i]+.7152*rgb[3*i+1]+.0722*rgb[3*i+2];
 for(let j=1;j<h-1;j++) for(let x=1;x<w-1;x++) {
  const i=j*w+x, center=y[i], a=y[i-w-1],b=y[i-w],c=y[i-w+1],d=y[i-1],e=y[i+1],f=y[i+w-1],g=y[i+w],k=y[i+w+1];
  const smooth=(a+c+f+k+2*(b+d+e+g)+4*center)/16,diff=center-smooth;
  const lo=Math.min(a,b,c,d,e,f,g,k,center),hi=Math.max(a,b,c,d,e,f,g,k,center);
  // A flat sky or smooth wash stays untouched. Dark line edges cannot sprout
  // light contours; local excursion is limited to <1/255 outside local range.
  const boost=Math.sign(diff)*Math.min(8,strength*Math.max(0,Math.abs(diff)-0.8));
  const delta=Math.round(clamp(center+boost,lo-.7,hi+.7)-center);
  for(let n=i*3;n<i*3+3;n++) out[n]=clamp(rgb[n]+delta,0,255);
 }
 return out;
}
for (const [key,w,h,checksum,amount] of maps) {
 const original=join(dir,'print-'+key+'.png'), target=join(dir,'print-'+key+'-hd.webp');
 const src=readFileSync(original), hash=createHash('sha256').update(src).digest('hex');
 if(hash!==checksum || src.readUInt32BE(16)!==w || src.readUInt32BE(20)!==h) throw Error('Unexpected source: '+key);
 if(!process.argv.includes('--check')){
  const raw=image([original,'-alpha','off','-colorspace','sRGB','-depth','8','rgb:-']);
  if(raw.length!==w*h*3) throw Error('Decode failed: '+key);
  const tmp=target.replace('.webp','.tmp.webp');
  try {
   // Two-lobe Lanczos prevents the prominent rings of a longer sinc near ink outlines.
   image(['-size',w+'x'+h,'-depth','8','rgb:-','-set','colorspace','sRGB','-filter','Lanczos','-define','filter:lobes=2',
    '-resize',(w*2)+'x'+(h*2)+'!','-strip','-quality','96','-define','webp:method=5','-define','webp:use-sharp-yuv=true',tmp],
    clarity(raw,w,h,amount));
   renameSync(tmp,target);
  } finally {rmSync(tmp,{force:true});}
 }
 const size=image(['identify','-ping','-format','%wx%h',target]).toString();
 if(size!==w*2+'x'+h*2) throw Error('Invalid output: '+key+' '+size);
 console.log(key+': '+w+'x'+h+' -> '+size+', '+statSync(target).size+' bytes');
}
