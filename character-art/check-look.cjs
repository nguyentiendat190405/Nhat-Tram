// Internal close lookdev fixture (NOT marketed as a gameplay screenshot). Same production
// makeActor(), GLB loader, rig sampling, PBR materials and shaders, real WebGL2 rasterization.
const {chromium}=require('playwright'),fs=require('fs'),http=require('http'),path=require('path');
const root=path.resolve(process.argv[2]||'dist'),qa=path.resolve(process.argv[3]||'lookdev');fs.mkdirSync(qa,{recursive:true})
const type={'.mjs':'application/javascript','.js':'application/javascript','.webp':'image/webp','.glb':'model/gltf-binary','.json':'application/json'}
const server=http.createServer((rq,rs)=>{let url=new URL(rq.url,'http://127.0.0.1').pathname;if(url==='/'){rs.setHeader('Content-Type','text/html');return rs.end('<body style="margin:0"><canvas id="c"></canvas>')}let pa=path.resolve(root,'.'+url);if(!pa.startsWith(root+'/')||!fs.existsSync(pa))return rs.writeHead(404).end();rs.writeHead(200,{'Content-Type':type[path.extname(pa)]||'application/octet-stream'});fs.createReadStream(pa).pipe(rs)})
;(async()=>{await new Promise(ok=>server.listen(0,'127.0.0.1',ok));let b;try{b=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--disable-background-networking','--no-sandbox']});const pg=await b.newPage({viewport:{width:580,height:560},deviceScaleFactor:1});pg.on('pageerror',x=>console.error(x));await pg.goto('http://127.0.0.1:'+server.address().port);await pg.evaluate(async()=>{
 const T=await import('/rig.mjs'),{makeActor}=await import('/actors.mjs'),{Match}=await import('/combat.mjs')
 const W=580,H=560,s=new T.Scene(),r=new T.WebGLRenderer({canvas:document.querySelector('canvas'),antialias:true,preserveDrawingBuffer:true}),c=new T.PerspectiveCamera(35,W/H,.02,150);r.setSize(W,H);r.setClearColor(0x454b52)
 s.add(new T.HemisphereLight(0xfff6e8,0xa7bfd1,1.24))
 for(const [x,y,z,n,col] of [[-3,4,-3,1.95,0xfff6da],[-2,1,4,1.14,0xf1faff],[2,3,0,.49,0xfff4ca]]){const l=new T.DirectionalLight(col,n);l.position.set(x,y,z);s.add(l)}
 const ks=(await (await fetch('/wardrobe.json')).json()).katana
 const assets={};for(const name of ['yen','yen-v33'])assets[name]=await new T.GLTFLoader().loadAsync('/'+name+'.glb')
 window.renderFrame=(asset,slot,az,zoom,action)=>{
  let scene=new T.Scene();scene.add(...s.children.filter(q=>q.isLight).map(q=>q.clone()));let draw=makeActor(assets[asset],scene,slot,ks[2].color),model=scene.children.at(-1),match=new Match(ks).open(2,true),a=match.pair[0]
  Object.assign(a,{x:0,z:0,aim:0,ux:1,uz:0,state:action,t:.38,ki:70,walk:0,gait:0,run:0,duration:action==='cut'?.7:Infinity,chain:0,wind:.19,hit:.32,form:'',vertical:true,stagger:0});match.pair[1].x=2;match.pair[1].z=0;match.clock=.55;for(let i=0;i<24;i++)draw(a,match,1/60,p=>p)
  const h=model.getObjectByName('mixamorigHead').getWorldPosition(new T.Vector3()),hip=model.getObjectByName('mixamorigHips').getWorldPosition(new T.Vector3())
  const point=zoom==='portrait'?h.clone().lerp(hip,.16):h.clone().lerp(hip,.86);point.y+=zoom==='portrait'?.02:-.11
  const dist=zoom==='portrait'?1.04:2.95; c.position.copy(point).add(new T.Vector3(Math.sin(az)*dist,zoom==='portrait'?.06:.30,Math.cos(az)*dist));c.lookAt(point);c.updateMatrixWorld();r.render(scene,c)
  return document.querySelector('canvas').toDataURL('image/png').split(',')[1]
 }
 })
 for(const [a,slot] of [['yen',0],['yen-v33',0],['yen-v33',4]])for(const [az,tag] of [[.63,'a'],[2.05,'b'],[-1.9,'c']])for(const z of ['portrait','full']){const v=await pg.evaluate(params=>window.renderFrame(...params),[a,slot,az,z,'guard']);fs.writeFileSync(path.resolve(qa,a+'-'+slot+'-'+tag+'-'+z+'.png'),Buffer.from(v,'base64'))}
}finally{await b?.close();server.close()}})().catch(e=>{console.error(e);process.exitCode=1})
