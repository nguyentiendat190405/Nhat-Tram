import {execFileSync as run} from 'node:child_process'
import fs from 'node:fs'
const metadata={}
for(let page=0;page<8;page++){
 const name='steps'+page,n=536,src=JSON.parse(fs.readFileSync('/tmp/'+name+'.json'))
 const buf=run('ffmpeg',['-v','error','-i','/tmp/'+name+'.webp','-f','rawvideo','-pix_fmt','rgba','pipe:1'],{maxBuffer:64*1024*1024})
 const entries=[]
 let row=0,x=0,height=0,width=0
 for(const [index,rec] of src.entries()){
  const start=(index%6)*n+Math.floor(index/6)*n*n*6
  let l=n,r=0,t=n,b=0
  for(let y=0;y<n;y++)for(let a=0;a<n;a++){
   if(!buf[(start+y*n*6+a)*4+3])continue
   l=Math.min(l,a);r=Math.max(r,a+1);t=Math.min(t,y);b=Math.max(b,y+1)
  }
  const w=r-l,h=b-t
  if(x+w>2816){row=height+3;x=0}
  entries.push({offset:start+t*n*6+l,row,x,w,h,rec:[x,row,w,h,rec[0]+l/228,rec[1]-t/228,...rec.slice(2)].map(v=>+v.toFixed(6))})
  x+=w+3;width=Math.max(width,x);height=Math.max(height,row+h)
 }
 const out=Buffer.alloc(width*height*4)
 for(const {offset,x,row,w,h} of entries){
  for(let j=0;j<h;j++){
   const z=(offset+j*n*6)*4
   buf.copy(out,((row+j)*width+x)*4,z,z+w*4)
  }
 }
 metadata[name]=entries.map(e=>e.rec)
 const path='dist/'+name+'.webp'
 const flag=['-v','error']
 run('ffmpeg',[...flag,'-y','-f','rawvideo','-pix_fmt','rgba','-s:v',width+'x'+height,'-i','pipe:0','-frames:v','1','-c:v','libwebp','-lossless','1','-quality','78','-compression_level','2',path],{input:out})
 const decoded=run('ffmpeg',[...flag,'-i',path,'-f','rawvideo','-pix_fmt','rgba','pipe:1'],{maxBuffer:64*1024*1024})
 for(let j=0;j<out.length;j+=4)if((out[j+3]&&out.readUInt32LE(j)!==decoded.readUInt32LE(j))||out[j+3]!==decoded[j+3])throw Error('Dye mask changed '+name+' '+j)
 console.log(name,width,height)
}
fs.writeFileSync('dist/step-atlas.mjs','export default '+JSON.stringify(metadata)+'\n')
