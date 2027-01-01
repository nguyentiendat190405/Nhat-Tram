import {finiteLighting} from './finite-lighting.mjs';
// Adapted from the project owner's Hoa-Long-Three.js. +X faces forward, +Y dorsal.
// Each rig owns its dynamic spine. Armour and barbs are drawn by instancing.
export function forgeDragon(THREE,tier=0,software=false,aspect='') {
const blood=aspect==='vu';
const fidelity=[1,.65,.41,.27][tier];
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z), Y=V(0,1,0), Z=V(0,0,1);
const {sin,cos,PI,pow,max,min,sqrt,abs}=Math, TAU=PI*2;
const clamp=t=>max(0,min(1,t)), mix=(a,b,t)=>a+(b-a)*t;
const smooth=t=>(t=clamp(t),t*t*(3-2*t)), sstep=(a,b,t)=>smooth((t-a)/(b-a));
const clr=h=>new THREE.Color(h);
const garnet=0x111622, dark=0x090a0f, scarlet=0x202537, charcoal=0x10111b;
const gold=0x956938, honey=0xd1b36c, amber=0xd39a37, pearl=0xf0deb9, ivory=0xffefc4;
const seam=0x080912, black=0x030308;
function ramp(...h){
  const c=h.map(clr);return t=>{
    const v=clamp(t)*(c.length-1),i=min(c.length-2,Math.floor(v));
    return c[i].clone().lerp(c[i+1],v-i);
  };
}
function mat(clock){
  if(software)return new THREE.MeshBasicMaterial({vertexColors:true,fog:false,side:THREE.DoubleSide});
  return new THREE.ShaderMaterial({
    side:THREE.DoubleSide,uniforms:{clock,soul:{value:new THREE.Color(0xffffff)},flash:{value:0},nacre:{value:aspect==='bach'?1:0}},vertexColors:true,
    vertexShader:`
    attribute vec3 finish;
    varying vec3 vN,vTint,vF,vLocal,vEye;
    void main(){
     vec3 p=position,n=normal;
     vTint=color;vF=finish;vLocal=p;
     #ifdef USE_INSTANCING
      mat3 basis=mat3(instanceMatrix);
      vec3 den=vec3(dot(basis[0],basis[0]),dot(basis[1],basis[1]),dot(basis[2],basis[2]));
      n=basis*(n/max(den,vec3(.000001)));
      p=(instanceMatrix*vec4(p,1.)).xyz;
     #endif
     #ifdef USE_INSTANCING_COLOR
      vTint*=instanceColor;
     #endif
     vec4 eye=modelViewMatrix*vec4(p,1.);
     vEye=-eye.xyz;
     vN=normalMatrix*n;
     gl_Position=projectionMatrix*eye;
    }`,
    fragmentShader:`
    ${finiteLighting}
    uniform float clock,flash,nacre;
    uniform vec3 soul;
    varying vec3 vN,vTint,vF,vLocal,vEye;
    void main(){
     vec3 V=tnUnit(vEye,vec3(0.,0.,1.)),N=tnUnit(vN,vec3(0.,1.,0.));
     if(dot(N,V)<0.)N=-N;
     vec3 L=normalize(vec3(-.51,.78,.38)),B=normalize(vec3(.76,.5,-.51));
     float key=max(dot(N,L),0.),bounce=max(dot(N,B),0.);
     float spec=pow(max(0.,dot(N,tnUnit(V+L,vec3(0.)))),35.+vF.y*60.);
     float back=pow(max(0.,dot(N,tnUnit(V+B,vec3(0.)))),17.+vF.y*55.);
     float rim=pow(clamp(1.-dot(N,V),0.,1.),3.);
     float fine=.95+.05*sin(vLocal.x*182.+sin(89.*vLocal.z)+114.*vLocal.y);
     float pulse=1.+.12*sin(5.6*clock+vLocal.x*2.);
     float g=vF.y;
     vec3 steel=vec3(.72,.79,.85),gold=vec3(1.,.64,.22);
     vec3 material=mix(vTint,pow(max(vTint,vec3(.001)),vec3(.70)),nacre);
     vec3 tint=material*(mix(vec3(.25,.29,.4),vec3(.37,.40,.49),nacre)+key*vec3(.96,.92,.81)+bounce*.5*steel)*fine;
     vec3 c=tint*vF.z+vF.x*pulse*vTint;
     c+=steel*(g*(.38*spec+.46*back)+rim*(.085+.21*g));
     c+=gold*(.36*spec*g+.14*bounce*rim);
     c+=flash*steel*(.61*rim+.26*spec+.28*key*key);
     c+=soul*(mix(.046+.64*rim,.026+.25*rim,nacre)+.32*vF.x+.15*spec)*pulse;
     gl_FragColor=vec4(c,1.);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
    }`
  });
}

// A single indexed surface per rigid part; most ornament is batched once here.
class Surface {
  p=[]; i=[]; c=[]; f=[];
  put(xyz,tint,em=0,gloss=.3,ao=1){
    const c=tint.isColor?tint:clr(tint);
    this.p.push(xyz.x,xyz.y,xyz.z); this.c.push(c.r,c.g,c.b); this.f.push(em,gloss,ao);
    return this.p.length/3-1;
  }
  grid(n,m,fn,wrap=false){
    const start=this.p.length/3, stride=m+(wrap?0:1);
    for(let a=0;a<=n;a++)for(let b=0;b<stride;b++)fn(a/n,b/m,a,b);
    for(let a=0;a<n;a++)for(let b=0;b<m;b++){
      const k=start+a*stride+b,k1=start+a*stride+(b+1)%stride;
      this.i.push(k,k1,k+stride,k1,k1+stride,k+stride);
    }
  }
  ell(center,dims,h,em=0,gloss=.3,rx=0,ry=0,rz=0,n=14,m=8) {
    const q=new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz));
    const c=V(...center),d=V(...dims);
    this.grid(max(3,Math.round(m*fidelity)),max(5,Math.round(n*fidelity)),(u,v)=>{
      const a=PI*(u-.5),b=v*TAU;
      const p=V(sin(a),cos(b)*cos(a),sin(b)*cos(a)).multiply(d).applyQuaternion(q).add(c);
      this.put(p,typeof h==='function'?h(u,v,p):h,em,gloss);
    },true);
  }
  // Swept, radius-varying spline. Parallel-transported frame avoids horn/whisker twists.
  sweep(pts,h,em=0,gloss=.3,n=14,m=7,flat=1){
    const path=new THREE.CatmullRomCurve3(pts.map(a=>V(...a)));
    let norm=Y.clone(),p,bin,r,col;
    this.grid(max(3,Math.round(n*fidelity)),max(3,Math.round(m*fidelity)),(u,v,i,j)=>{
      if(j===0){
        p=path.getPoint(u); const t=path.getTangent(u);
        norm.addScaledVector(t,-norm.dot(t));
        if(norm.lengthSq()<.001)norm.crossVectors(t,Z);
        norm.normalize(); bin=V().crossVectors(t,norm).normalize();
        const x=u*(pts.length-1),k=min(pts.length-2,Math.floor(x));
        r=mix(pts[k][3],pts[k+1][3],x-k);
        col=typeof h==='function'?h(u):h;
      }
      this.put(p.clone().addScaledVector(norm,r*flat*cos(TAU*v)).addScaledVector(bin,r*sin(TAU*v)),
        col,typeof em==='function'?em(u):em,gloss);
    },true);
  }
  mesh(g,material){
    const mesh=new THREE.Mesh(this.geo(),material); g.add(mesh);return mesh;
  }
  geo(){
    const b=new THREE.BufferGeometry();
    b.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));
    const tint=new THREE.Float32BufferAttribute(this.c,3);
    if(aspect)for(let j=0;j<tint.count;j++){
      const r=tint.getX(j),g=tint.getY(j),z=tint.getZ(j);
      if(z>=r&&r<.35){
        const p=.32*r+.28*g+.4*z;
        if(aspect==='bach'){
          const silk=Math.min(.85,.91*Math.pow(Math.max(0,p),.54))
          tint.setXYZ(j,.85*silk,1.04*silk,1.13*silk)
        }else if(blood)tint.setXYZ(j,4.7*p,.56*p,.86*p);
        else tint.setXYZ(j,1.53*p,2.19*p,2.87*p)
      }
    }
    b.setAttribute('color',tint);
    b.setAttribute('finish',new THREE.Float32BufferAttribute(this.f,3));
    b.setIndex(this.i); b.computeVertexNormals();
    if(software){
      const c=b.attributes.color,n=b.attributes.normal;
      for(let i=0;i<c.count;i++){
        const e=this.f[i*3],gl=this.f[i*3+1],k=abs(n.getY(i)*.72-n.getZ(i)*.49+n.getX(i)*.34);
        const rim=gl*(.24*k**9+.02*abs(n.getZ(i))**5);
        const light=.48+.84*k+e;
        c.setXYZ(i,c.getX(i)*light+rim*.59,c.getY(i)*light+rim*.75,c.getZ(i)*light+rim);
      }
    }
    return b;
  }
}
function add(g,x=0,y=0,z=0){
  const a=new THREE.Group(); g.add(a);a.position.set(x,y,z);return a;
}
const hornColor=ramp(0x14161b,0x262629,0x514b40,0x615843,0x948366,0xb5a282);
const basalt=ramp(0x10141a,0x293039,0x4d5050,0x1c2025);
const inlayColor=ramp(0x26262a,0x6a6251,0xaa9b7c);
const tooth=ramp(0x584537,0xb8a48b,0xe5ddc9);
const maneColor=ramp(0x111417,0x2b3034,0x181b20,0x383c40,0x4e5153),rimHair=ramp(0x181b21,0x45484b,0x787976);
const lacquer=ramp(0x0b0c12,0x0a0e1b,0x202738,0x786043);

// Loft from profiles (x, center y, vertical and lateral radii).
function loft(b,profile,h,n=32,m=26,ridge=.025){
  const spl=new THREE.CatmullRomCurve3(profile.map(a=>V(a[1],a[2],a[3])),false,'catmullrom',.37);
  const fn=(u,v)=>{
    const q=spl.getPoint(u),f=u*(profile.length-1),i=min(profile.length-2,Math.floor(f));
    const ang=TAU*v, cr=cos(ang),sr=sin(ang);
    return V(mix(profile[i][0],profile[i+1][0],f-i),q.x+cr*q.y+ridge*pow(max(cr,0),7),q.z*sr);
  };
  b.grid(max(16,Math.round(n*fidelity)),max(12,Math.round(m*fidelity)),(u,v)=>b.put(fn(u,v),typeof h==='function'?h(u,v):h,.025,.29),true);
  return fn;
}

// Long tapered locks curve independently in three layers around each cheek.
function sail(b,kind){
 const tail=kind==='tail',n=(tail?15:32)-(tier>=2?5:0);
 for(let j=0;j<n;j++){
   const t=j/n,q=j*2.4,fan=1.8*t-.85;
   const length=(tail?2.20:1.74)+.39*cos(q*.59)+.62*sin(PI*t);
   const side=tail?.11+.27*sin(PI*t):.41+.43*sin(PI*t)+.146*cos(q);
   const root=tail?.12:.21;
   const h=.081+.029*cos(j*3)+.019*sin(PI*t);
   const pts=[[.02,root*fan,0,h*.44],[-.34,fan*.36,side*.26,h*.88],
    [-length*.34,.06+fan*.58+.07*sin(q),side*.63,h],
    [-length*.62,.12+fan*.91+.09*cos(q),side*.74,h*.65],
    [-length*.82,.3+fan*(tail?.54:1.13),side*.68+.14*sin(q),h*.33],
    [-length,.24+(tail?.63:1.29)*fan+.15*sin(q*.72),side*.77+.12*cos(q),.001]];
   b.sweep(pts,j%9===1?inlayColor:maneColor,j%9===1?.18:.018,.43,16,6,1.13);
   if(tier<3||j%2===0)b.sweep(pts.map(([x,y,z,w],k)=>[x,y+.14*w,z+w*.92,k===5?.001:.006+.003*cos(q)]),j%6?rimHair:inlayColor,.12,.64,13,3);
 }
}
function jawPiece(g,material){
  const b=new Surface();
  loft(b,[[-.19,-.09,.013,.02],[.01,-.127,.125,.34],[.26,-.159,.101,.341],[.56,-.175,.093,.299],
    [.95,-.193,.09,.276],[1.22,-.185,.102,.267],[1.39,-.15,.106,.21],[1.45,-.12,.016,.012]],
    (u,v)=>ramp(charcoal,garnet,0x292d39)(.9-.6*cos(TAU*v)),23,20,.004);
  b.ell([.717,-.082,0],[.687,.076,.281],0x250f16,.016,.13,0,0,-.03,23,11);
  b.ell([.65,-.038,0],[.535,.044,.168],0x4c2226,.016,.19,0,0,-.052);
  b.sweep([[.12,-.012,0,.007],[.44,.013,0,.011],[.88,.005,0,.013],[1.1,-.04,0,.002]],0x633738,.025,.21,12,5);
  for(const s of [-1,1]){
    b.sweep([[.01,-.01,.326*s,.022],[.34,-.098,.333*s,.029],[.85,-.125,.288*s,.025],[1.27,-.11,.258*s,.025],[1.438,-.104,0,.019]],inlayColor,.04,.7);
    for(let k=0;k<13;k++){
      const f=k/12,x=.204+f*1.114,y=-.07-.044*sin(PI*f),z=s*(.288-.074*f);
      const h=k===10?.147:.071+.025*cos(1.6*k);
      b.sweep([[x,y,z,.044],[x-.006,y+h*.56,z,.025],[x-.023,y+h,z-.012*s,.002]],tooth,0,.25,5,6);
    }
    for(let k=0;k<6;k++){
      const x=.4+k*.155;
      b.ell([x,-.188,.283*s],[.073,.057,.021],k%2?0x2b3036:0x363534,.022,.32,0,0,.39,8,5);
    }
    for(let k=0;k<5;k++){
      const z=s*(.03+k*.041);
      b.sweep([[1.21,-.238,z,.036],[1.08,-.39,z*1.19,.04],[.72,-.53+.033*k,z*1.35,.024],[.36+.05*k,-.43,z*1.45,.001]],k%2?maneColor:hornColor,.035,.28,11,5);
    }
  }
  b.mesh(g,material);
}
function skull(head,material){
  const b=new Surface();
  const snout=loft(b,[[-.89,-.083,.05,.05],[-.65,-.067,.418,.403],[-.36,.003,.519,.503],[-.087,.046,.469,.493],
    [.183,.067,.418,.458],[.405,.032,.273,.347],[.72,-.031,.185,.271],[.985,.012,.214,.266],
    [1.19,.009,.246,.331],[1.38,-.039,.165,.265],[1.456,-.066,.089,.154],[1.49,-.09,.007,.008]],
    (u,v)=>ramp(0x03050a,0x0a0e16,0x1c202d)(.53+.32*cos(TAU*v)+.12*sin(3.8*TAU*u)),44,36);
  // Imbricated plates follow the skull rather than a flat decal.
  for(let j=0;j<15;j++)for(let k=0;k<21;k++){
    if(tier===3&&(k+j)%2)continue;
    const a=.145+(j+(k%2)*.45)*.049,v=(k-10)*.031;
    if(a>.725&&abs(v)<.208||a<.37&&abs(v)>.162)continue;
    const c=clr(j%4===0?0x404759:0x30384d).multiplyScalar(.65+.28*sin(j*3.1+k*5.4));
    const cen=b.put(snout(a,v).add(V(0,.019*cos(TAU*v),.019*sin(TAU*v))),c,.017,.33);
    for(let p=0;p<6;p++){
      const x=cos(p*PI/3),z=sin(p*PI/3),vv=v+z*.017;
      const pos=snout(a+x*.032,vv).add(V(0,.005*cos(TAU*vv),.005*sin(TAU*vv)));
      b.put(pos,c.clone().multiplyScalar(.51+.34*x),.018,.22);
    }
    for(let p=0;p<6;p++)b.i.push(cen,cen+1+p,cen+1+(p+1)%6);
  }
  // Shallow interleaving ridges across the long nose. Unlike a painted dot grid,
  // each curved plate has a buried leading edge and a single irregular raised lip.
  const granule=clr(0x343940),edge=clr(0x535757),baseScale=clr(0x181c22);
  const grainRows=tier>=2?9:13,grainCols=tier>=2?10:15;
  for(let j=0;j<grainRows;j++)for(let k=0;k<grainCols;k++){
    const jitter=.5+.5*sin(7.71*j+11.53*k),u=.53+.38*(j+.48*(k%2)+.16*(jitter-.5))/grainRows;
    const v=(k+.5+.18*sin(j*.73+k*3.2)-grainCols*.5)*.58/grainCols,ang=v*TAU;
    if(u>.73&&abs(v)>.05&&abs(v)<.145)continue;
    const lip=.011+.009*jitter,du=.168/grainRows,dv=.255/grainCols;
    const bump=(a,vv,r,h)=>b.put(snout(a,vv).add(V(0,r*cos(vv*TAU),r*sin(vv*TAU))),h,.012,.29);
    const center=bump(u,v,lip,granule),tip=bump(u-du,v,lip*.79,edge),A=bump(u-.48*du,v-dv,lip*.49,granule),B=bump(u+.31*du,v-dv,.001,baseScale),C=bump(u+du,v,.001,baseScale),D=bump(u+.31*du,v+dv,.001,baseScale),E=bump(u-.48*du,v+dv,lip*.49,granule);
    b.i.push(center,tip,A,center,A,B,center,B,C,center,C,D,center,D,E,center,E,tip);
  }
  b.ell([.76,-.209,0],[.7,.078,.318],0x29141a,.006,.15,0,0,.031,22,9);
  b.ell([.035,-.194,0],[.318,.224,.373],0x35191d,.012,.16);
  // Raised keratin bridge, parted at the crown; no jewellery on the face.
  b.sweep([[1.465,-.103,0,.022],[1.39,.164,0,.028],[1.17,.306,0,.028],[.83,.24,0,.025],[.49,.31,0,.033],[.33,.44,0,.042],[.08,.52,0,.068],[-.29,.61,0,.043],[-.68,.72,0,.002]],basalt,.016,.35,29,7);
  for(const side of [-1,1])for(let i=0;i<4;i++){
    const k=i/3,z=side*(.075+.086*k),x=.39-.49*k;
    b.sweep([[x,.36+.13*k,z,.035],[x-.14,.455+.14*k,z*1.2,.057],
      [x-.35,.55+.19*k,z*1.39,.042],[x-.56,.635+.22*k,z*1.48,.016],
      [x-.68,.71+.2*k,z*1.56,.002]],basalt,.018,.32,12,5,.67);
  }
  const eyes=[],beards=[],fans=[];
  for(const s of [-1,1]){
    // Fleshy pinched nasal wings, dark nares.
    b.ell([1.19,.207,.177*s],[.147,.036,.104],0x2c3031,.012,.31,s*.45,0,-.135);
    b.ell([1.193,.222,.194*s],[.108,.028,.075],black,.002,.021,s*.46,0,-.14);
    b.sweep([[1.18,.251,.225*s,.004],[1.24,.245,.209*s,.011],[1.28,.240,.175*s,.001]],0x655d50,.08,.22,5,5);
    for(let i=0;i<3;i++){
      const x=.48+i*.153;
      b.sweep([[x+.163,.23,.06*s,.003],[x+.079,.19,.212*s,.026],[x+.056,.072,.312*s,.028],[x,.009,.333*s,.001]],i===0?inlayColor:lacquer,.057,.56,9,6);
    }
    b.sweep([[-.09,-.237,.378*s,.057],[.24,-.234,.39*s,.029],[.66,-.218,.327*s,.028],[1.13,-.202,.319*s,.026],[1.37,-.181,.24*s,.022],[1.477,-.15,0,.018]],inlayColor,.05,.64,22);
    // Upper canines and incisors
    for(let i=0;i<14;i++){
      const u=i/13, x=.21+u*1.161; const y=-.236+.046*u,z=(.276-.028*u)*s;
      const h=i===8?.299:i===9?.181:i>=12?.155:.092+.025*sin(i*13);
      const w=i===8?.063:.032;
      b.sweep([[x,y,z,w],[x+.01,y-h*.44,z+.013*s,w*.75],[x-.01,y-h*.8,z,w*.32],[x-.049,y-h,z-.007*s,.002]],tooth,.01,.34,6,6);
    }
    // Sloping malar arch, recessed eye beneath the orbital shelf.
    b.ell([-.122,-.123,.425*s],[.225,.251,.114],0x252936,.012,.25,0,0,-.51);
    b.ell([.017,.046,.48*s],[.243,.15,.091],0x050608,.004,.21,0,0,-.212);
    b.ell([.03,.061,.523*s],[.195,.104,.079],0x010105,0,.26,0,.09*s,-.19);
    const eye=add(head,.104,.063,.579*s),e=new Surface(); eyes.push(eye);
    eye.rotation.set(.055,s*.93,-.34,'YXZ');eye.scale.set(aspect?1.32:1.09,.57,1.02);
    e.ell([0,0,0],[.108,.103,.047],0x9e591c,.66,.23,0,.14*s,-.2);
    e.ell([.008,.003,.022*s],[.083,.087,.032],blood?0xff3314:aspect?0x82eeff:0xd89b3c,aspect?2.44:1.10,.14,0,.14*s,-.2);
    e.ell([.018,.004,.049*s],[.017,.089,.018],0x040204,0,.025,0,.1*s,-.1,10,7);
    e.ell([.052,.041,.054*s],[.022,.021,.016],0xfffdd5,2.45,.1,0,0,0,8,5);
    e.mesh(eye,material);
    b.sweep([[-.29,.226,s*.522,.003],[-.127,.184,.594*s,.043],[.012,.161,.607*s,.029],[.172,.117,.578*s,.021],[.258,.033,.469*s,.004]],basalt,.014,.38,15,6);
    b.sweep([[-.198,.016,.532*s,.005],[-.078,-.032,.59*s,.018],[.048,-.056,.596*s,.014],[.217,.01,.517*s,.004]],basalt,.020,.40,12,6);
    // Three oblique overlapping zygomatic scutes replace the row of metallic beads.
    for(let k=0;k<3;k++){
      const x=.12-k*.124,y=-.064-k*.047,zz=.511+.014*k;
      b.sweep([[x+.08,y,zz*s,.012],[x-.045,y-.004,(zz+.037)*s,.053],
        [x-.18,y+.028,(zz+.058)*s,.055],[x-.35,y+.083,(zz+.084)*s,.038],
        [x-.47,y+.14,(zz+.108)*s,.002]],basalt,.018,.37,11,5,.63);
    }
    b.sweep([[.35,.19,.308*s,.031],[.153,.165,.474*s,.082],[-.021,.218,.565*s,.103],
      [-.29,.356,.615*s,.115],[-.55,.593,.672*s,.063],[-.74,.786,.687*s,.002]],
      basalt,.022,.38,19,8,.83);
    // Antlers: roots, hooked tips, branches and inlaid ridges
    b.sweep([[.061,.313,.278*s,.11],[-.23,.495,.318*s,.14],[-.58,.868,.357*s,.115],[-.803,1.19,.455*s,.086],[-.99,1.47,.59*s,.046],[-1.28,1.64,.63*s,.001]],hornColor,.078,.52,24,10);
    b.sweep([[-.57,.85,.357*s,.065],[-.55,1.07,.365*s,.056],[-.565,1.26,.35*s,.038],[-.72,1.47,.306*s,.002]],hornColor,.072,.58,14);
    b.sweep([[-.76,1.13,.434*s,.070],[-.99,1.22,.578*s,.048],[-1.26,1.29,.719*s,.023],[-1.41,1.41,.752*s,.002]],hornColor,.033,.52);
    b.sweep([[.275,.414,.095*s,.034],[.024,.472,.256*s,.044],[-.407,.555,.44*s,.034],[-.779,.773,.5*s,.016],[-1.088,.933,.623*s,.002]],inlayColor,.095,.67);
    // Layered mane quills
    for(let i=0;i<13;i++){
      const h=i/12,x=-.092-.21*h,y=.201+.245*h,z=.461-.346*h;
      const len=1.25+.58*sin(h*PI)+.236*cos(6.2*i),side=.53+.38*cos(4.71*i);
      b.sweep([[x,y,s*z,.063],[x-.31,y+.133,s*(z+.099),.09],[x-.59*len,y+.326+.07*cos(i),s*(z+.328*side),.067],
        [x-.817*len,y+.344+.095*cos(2*i),s*(z+.625*side),.034],[x-len,y+.407+.188*sin(i*.915),s*(z+.776*side),.001]],
        i%9===2?inlayColor:maneColor,.06,.38,13,5,.74);
    }
    for(let i=0;i<7;i++){
      const h=i/6;
      b.sweep([[-.073,-.15-.126*h,.47*s,.037],[-.346,-.19-.193*h,.52*s,.045],[-.71,-.183-.216*h,.57*s,.028],[-1.117-.29*sin(i),-.101-.387*h,.641*s,.001]],i%3===0?inlayColor:maneColor,.07,.41,12,5);
    }
    const fan=add(head,-.244,.043,.487*s);fan.scale.z=s;
    const fb=new Surface();sail(fb,'cheek');fb.mesh(fan,material);fans.push(fan);
    // Canted cheek barbels mounted to the nose. Long sweeps are animated at the root.
    b.ell([1.066,.008,.33*s],[.103,.094,.061],basalt(.65),.02,.35);
    const whisk=add(head,1.066,.017,.348*s),w=new Surface();
    w.sweep([[0,0,0,.034],[.022,-.024,s*.222,.031],[-.236,-.195,.449*s,.027],[-.888,-.548,.637*s,.022],[-1.793,-.694,.748*s,.018],[-2.591,-.537,.883*s,.014],[-3.262,-.686,1.064*s,.008],[-3.927,-.501,1.134*s,.002]],
      ramp(0x2b2c2e,0x79796d,0xb5ae95),.061,.34,43,6);
    w.sweep([[-.04,-.02,0,.019],[-.179,-.148,.382*s,.015],[-.87,-.427,.521*s,.012],[-1.336,-.601,.73*s,.01],[-2.027,-.781,.874*s,.007],[-2.814,-.652,1.158*s,.001]],gold,.24,.43,29,5);
    w.mesh(whisk,material); beards.push(whisk);
  }
  if(aspect)for(const s of [-1,1]){
    // Orbital armour swept into the mane, with a bright broken crest along its rim.
    const rim=blood?0xffac68:0xb5deef,base=blood?0x862035:0x394f60;
    b.sweep([[.37,.059,.41*s,.016],[.174,.159,.535*s,.074],[-.17,.271,.63*s,.098],[-.48,.36,.72*s,.074],[-1.06,.62,.9*s,.001]],base,.08,.66,17,8);
    b.sweep([[.27,.1,.52*s,.004],[.11,.158,.61*s,.018],[-.26,.257,.72*s,.023],[-.51,.34,.81*s,.012],[-1.06,.62,.9*s,.001]],rim,.48,.48,16,5);
    for(let j=0;j<6;j++){
      const y=.23-.096*j,z=.53-.022*j,end=-1.14-.49*sin(j*.55);
      b.sweep([[-.18,y,z*s,.032],[-.48,y+.03,(z+.1)*s,.119],[-.87,y+.07,(z+.28)*s,.091],[end,y+.34-.11*j,(z+.48)*s,.003]],j%2?base:basalt,.07,.55,12,6);
      b.sweep([[-.35,y,(z+.18)*s,.002],[-.65,y,(z+.26)*s,.018],[-.92,y+.07,(z+.36)*s,.013],[end,y+.34-.11*j,(z+.48)*s,.001]],rim,.18,.52,10,4);
    }
    b.sweep([[-.39,.68,.34*s,.067],[-.87,1.21,.5*s,.081],[-1.23,1.57,.72*s,.05],[-1.7,1.82,.76*s,.002]],hornColor,.17,.61,17,8);
    b.sweep([[-.77,1.11,.47*s,.048],[-1,1.47,.37*s,.052],[-1.04,1.88,.42*s,.001]],rim,.14,.5,12,6);
    b.sweep([[1.21,.06,.27*s,.044],[1.31,.097,.52*s,.037],[1.11,-.11,.99*s,.024],[.12,-.47,1.39*s,.017],[-1.1,-.21,1.48*s,.009],[-1.78,.13,1.66*s,.001]],rim,.31,.44,27,5)
  }
  b.mesh(head,material);return {eyes,beards,fans};
}
function legPart(g,material,back){
  const a=new Surface(),f=back?-1:1;
  const patina=ramp(0x07101b,0x222639,0x293144,0x14151c);
  a.sweep([[.04,.04,.018,.122],[-.021,-.146,.094,.176],[-.214*f,-.318,.165,.128],[-.228*f,-.389,.246,.114],
    [.031*f,-.586,.41,.104],[.111*f,-.697,.437,.077]],patina,.023,.34,20,10);
  for(let i=0;i<6;i++){
    const u=i/5;
    a.sweep([[.015-u*.131*f,-.134-u*.27,.185+u*.116,.042],[-.094-u*.175*f,-.16-u*.25,.237+u*.119,.048],
      [-.334-u*.145*f,-.12-u*.288,.286+u*.102,.003]],i===2?inlayColor:maneColor,.067,.36,8,6);
  }
  for(let i=0;i<2;i++){
    const x=f*(.018+.067*i),y=-.576-.065*i,z=.392+.032*i;
    a.ell([x,y,z],[.122,.051,.115],i===0?0x352d26:gold,.069,.62,0,0,.79*f,12,6);
  }
  a.mesh(g,material);
  const paw=add(g,.111*f,-.697,.437),p=new Surface();
  p.ell([.046,-.061,0],[.176,.099,.173],0x1f2635,.012,.3,0,0,-.25);
  for(let i=0;i<4;i++){
    const d=(i-1.5)/1.5,z=d*.135,x=.174-.059*abs(d);
    p.sweep([[.026,-.076,.072*d,.052],[x*.84,-.067,z*.89,.065],[x+.071,-.099,z*1.17,.061],[x+.092,-.171,z*1.26,.045]],patina,.018,.34,9,7);
    p.sweep([[x+.082,-.157,z*1.26,.043],[x+.101,-.217,z*1.29,.034],[x+.08,-.278,z*1.31,.02],[x+.03,-.308,z*1.29,.002]],tooth,.037,.54,9,6);
    p.ell([x+.031,-.04,z*1.09],[.046,.016,.029],i%2?gold:0x353a48,.09,.47,0,0,-.43,9,5);
  }
  p.mesh(paw,material);return paw;
}

// A scale's local x is forward, y normal and z transverse. The trailing edge
// is suspended above the next plate, with a thin line of live fire underneath.
function scaleGeo(){
  const b=new Surface();
  if(aspect==='bach'){
    // Pearl is an overlapping convex scute, not a shiny diamond. Smooth
    // shared vertices create one curved enamel lobe with a seated shaded root.
    const ringCount=tier===3?8:10, rim=Array.from({length:ringCount},(_,k)=>{
      const t=k*TAU/ringCount,q=cos(t),s=sin(t)
      return [q*.54-.04,-.012+.057*(-q),s*(.37+.075*(1+q))]
    });
    const base=clr(0x798d92),enamel=clr(0xaec3c5),root=clr(0x4e6268),tip=clr(0xe6e0c7);
    for(const f of [1,.61]) for(const [x,y,z] of rim){
      const u=(x+.58)/1.12,deep=sstep(.42,.98,u);
      const color=(f===1?base.clone():enamel.clone()).lerp(root,deep*(f===1?.62:.30)).lerp(tip,sstep(.21,0,u)*(f===1?.20:.10))
      b.put(V(x*f-.07*(1-f),y+(1-f)*.27,z*f),color,.012,.28+.28*(1-f));
    }
    const centre=b.put(V(-.12,.17,0),0xbfd1d2,.01,.53);
    for(let j=0;j<ringCount;j++){const k=(j+1)%ringCount,n=ringCount;b.i.push(j,k,j+n,k,k+n,j+n,j+n,k+n,centre)}
    return b.geo();
  }
  const front=b.put(V(.5,-.12,0),0x51565b,0,.14);
  const apex=b.put(V(-.13,.145,0),0xb8c2df,.035,.41);
  const left=b.put(V(.13,-.007,.47),0x839094,.02,.23);
  const right=b.put(V(.13,-.007,-.47),0x848b90,.02,.23);
  const l=b.put(V(-.23,.036,.397),0x939d9e,.09,.4);
  const r=b.put(V(-.23,.036,-.397),0x939d9e,.09,.4);
  const end=b.put(V(-.613,.111,0),0xf4f6ff,aspect==='bach'?.045:.60,.6);
  b.i.push(front,left,apex,front,apex,right,apex,left,l,apex,r,right,apex,l,end,apex,end,r);
  const el=b.put(V(-.23,-.04,.397),0x535771,.18,.3);
  const er=b.put(V(-.23,-.04,-.397),0x535771,.18,.3);
  const ee=b.put(V(-.61,.023,0),0xb3bfd2,aspect==='bach'?.025:.64,.34);
  b.i.push(l,el,end,el,ee,end,r,end,er,er,end,ee);
  return b.geo();
}
function spineGeo(kind){
  const b=new Surface();
  if(kind===0){
    b.sweep([[.078,-.06,0,.066],[0,.104,0,.096],[-.207,.204,0,.062],[-.369,.279,0,.031],[-.451,.389,0,.002]],hornColor,u=>u*.28,.37,8,5,1.32);
    b.sweep([[.009,.046,0,.018],[-.12,.2,0,.021],[-.289,.258,0,.014],[-.444,.38,0,.001]],inlayColor,.27,.51,6,4);
  }else{
    b.sweep([[.086,-.043,0,.037],[-.024,.024,0,.069],[-.189,.107,0,.05],[-.371,.212,0,.002]],maneColor,u=>u*.35,.28,6,5,.84);
  }
  return b.geo();
}
// Cheap arc-length flexion: tabulate a moving centreline and tangent frame
// at 17 stations, then bind each original tuft vertex to its two neighbours.
// This runs on the actual CPU mesh as well as on WebGL (not shader-only).
function flexBrush(g){
  const pa=g.attributes.position,no=g.attributes.normal,base=pa.array.slice(),neutral=no.array.slice();
  const n=16,bin=new Uint8Array(pa.count),mixAt=new Float32Array(pa.count);
  const py=new Float32Array(n+1),pz=py.slice(),px=py.slice(),ca=py.slice(),sa=py.slice(),cb=py.slice(),sb=py.slice();
  let L=0;for(let i=0;i<base.length;i+=3)L=max(L,-base[i]);
  for(let i=0;i<pa.count;i++){const u=clamp(-base[3*i]/L)*n,j=min(n-1,Math.floor(u));bin[i]=j;mixAt[i]=u-j}
  pa.setUsage(THREE.DynamicDrawUsage);no.setUsage(THREE.DynamicDrawUsage);
  const step=L/n;
  return time=>{
    for(let j=0;j<=n;j++){
      const u=j/n,en=smooth(u),phase=time*2.05-11.9-3.4*u;
      const yaw=en*(.80*sin(phase)+.24*sin(1.37*phase-.8)),pitch=en*.51*sin(phase+1.16);
      ca[j]=cos(yaw);sa[j]=sin(yaw);cb[j]=cos(pitch);sb[j]=sin(pitch);
      if(j){px[j]=px[j-1]-.5*step*(ca[j]*cb[j]+ca[j-1]*cb[j-1]);
        py[j]=py[j-1]-.5*step*(sb[j]+sb[j-1]);pz[j]=pz[j-1]-.5*step*(sa[j]*cb[j]+sa[j-1]*cb[j-1]);}
    }
    for(let i=0,k=0;i<pa.count;i++,k+=3){const j=bin[i],f=mixAt[i],y=base[k+1],z=base[k+2];
      const c=mix(ca[j],ca[j+1],f),s=mix(sa[j],sa[j+1],f),d=mix(cb[j],cb[j+1],f),v=mix(sb[j],sb[j+1],f);
      const along=max(0,base[k]);pa.setXYZ(i,mix(px[j],px[j+1],f)+along*c*d-y*v*c-z*s,
        mix(py[j],py[j+1],f)+y*d+along*v,mix(pz[j],pz[j+1],f)+along*s*d-y*v*s+z*c);
      const a=neutral[k]*d-neutral[k+1]*v;no.setXYZ(i,c*a-s*neutral[k+2],v*neutral[k]+d*neutral[k+1],s*a+c*neutral[k+2]);
    }
    pa.needsUpdate=no.needsUpdate=true;
  };
}
const LENGTH=12.6,COUNT=[112,78,60,42][tier],RINGS=(aspect==='bach'?[22,18,16,12]:[20,14,12,9])[tier];
function createDragon(){
  const clock={value:0},material=mat(clock),group=new THREE.Group(),head=add(group),muzzle=add(head,1.39,-.32,0);
  const {eyes,beards,fans}=skull(head,material),mandible=add(head,-.026,-.222,0);
  jawPiece(mandible,material);
  const appendages=[],tail=new Surface();sail(tail,'tail');
  const tailGeometry=tail.geo();
  // Deform the entire brush at its extremity. Three variants of the tuft used to
  // rotate as a single rigid fin; this curve carries the wave past the last joint.
  const streamBrush=flexBrush(tailGeometry);
  for(const s of [-1,1]){


    const tailFrame=add(group), plume=add(tailFrame);
    plume.scale.z=s;if(aspect==='bach')plume.scale.set(.83,.78,.76*s);plume.add(new THREE.Mesh(tailGeometry,material));
    appendages.push({s,tailFrame,plume});
  }
  const legs=[];
  for(let i=0;i<4;i++){
    const side=i%2===0?-1:1,b=i>=2;
    const root=add(group),leg=add(root,0,-.108,.245*side);leg.scale.z=side;
    const foot=legPart(leg,material,b);
    legs.push({side,root,leg,foot,b});
  }
  const spine=Array.from({length:COUNT+1},()=>({p:V(),x:V(),y:V(),z:V(),r:0}));
  const body=new Surface();
  body.grid(COUNT,RINGS,(u,v,i,j)=>{
    const belly=sstep(.225,.454,min(v,1-v));
    const hot=(.5+.5*cos(5*TAU*v+1.06*sin(i*.52)));
    const col=clr(0x252b30).lerp(clr(0x4a4946),belly).multiplyScalar(.64+.13*(i%2)+.19*hot);
    // A recessed matrix between the raised pearl scales. Its warm ventral
    // shade and grey/cool dorsum match armour material on the skull.
    if(aspect==='bach')col.lerp(clr(0x3c4041),.25+.25*belly);
    body.put(V(-LENGTH*u,.3*cos(v*TAU),.3*sin(v*TAU)),col,aspect==='bach'?.012:.065+.28*hot,.22);
  },true);
  const skin=body.mesh(group,material);skin.frustumCulled=false;
  const pos=skin.geometry.attributes.position,nrm=skin.geometry.attributes.normal;
  pos.setUsage(THREE.DynamicDrawUsage);nrm.setUsage(THREE.DynamicDrawUsage);
  const inst=(geo,n)=>{
    const o=new THREE.InstancedMesh(geo,material,n);o.frustumCulled=false;
    o.instanceMatrix.setUsage(THREE.DynamicDrawUsage);group.add(o);return o;
  };
  const plates=inst(scaleGeo(),COUNT*RINGS),dorsal=inst(spineGeo(0),Math.ceil(COUNT/2));
  const barbs=inst(spineGeo(1),2*Math.ceil(COUNT/2)*2);
  let ix=0;
  for(let i=0;i<COUNT;i++)for(let j=0;j<RINGS;j++){
    const rnd=.5+.5*sin(251.7*i+976.21*j),a=TAU*(j+.5*(i%2))/RINGS;
    // Long narrow highlights across the shoulder of each row; keep the
    // deep ventral recesses, but do not lose the knotted body against storm ink.
    const shoulder=max(0,.78*cos(a)+.48*abs(sin(a)));
    let c=clr(0x384046).lerp(clr(software?0x8b9294:0x818788),.18+.29*rnd+.27*shoulder);
    if(cos(a)<-.62)c.lerp(clr(0x59554c),.46);
    else if((i+3*j)%47===0)c=clr(0x6a6250);
    else if((i+j*5)%4<2)c.lerp(clr(0x283039),.31);
    // The original dark armour multiplier made the pale dragon's skin muddy.
    // A thin nacreous coating leaves the recesses dark, even under bright skies.
    if(aspect==='bach')c=clr(0x9aa7a8).lerp(clr(0xe1dbca),.22*shoulder+.15*rnd)
      .lerp(clr(0x83918f),.30*(1-shoulder)).lerp(clr(0xd2d3c4),.32*max(0,-cos(a)));
    plates.setColorAt(ix++,c);
  }
  plates.instanceColor.needsUpdate=true;
  const sizeVec=V(),dir=V(),right=V(),up=V(),tmp=V(),local=V(),tangent=V(),q=new THREE.Matrix4();
  const pf=()=>({p:V(),y:V(),z:V(),x:V()});
  const raw=Array.from({length:COUNT+1},pf);
  const frame=(p,j)=>{const f=spine[j];p.position.copy(f.p);p.quaternion.setFromRotationMatrix(q.makeBasis(f.x,f.y,f.z));};
  const pointAt=(u,out=V())=>{
    const f=clamp(u)*COUNT,k=min(COUNT-1,Math.floor(f));
    return out.copy(spine[k].p).lerp(spine[k+1].p,f-k).multiplyScalar(group.scale.x).add(group.position);
  };
  function update(time,position,direction,jaw=.13,scale=1,curve){
    clock.value=time;group.position.copy(position);group.scale.setScalar(scale);
    dir.copy(direction).normalize();if(dir.lengthSq()<.8)dir.set(1,0,0);
    // Ribbon frame remains continuous when submerging nose first.
    right.crossVectors(dir,Y);
    if(right.lengthSq()<.004)right.crossVectors(dir,Z);
    right.normalize();up.crossVectors(right,dir).normalize();
    const step=LENGTH/COUNT;
    raw[0].p.set(0,0,0);
    for(let j=1;j<=COUNT;j++)curve(j*step,raw[j].p);
    for(let j=0;j<=COUNT;j++){
      const f=raw[j],p=spine[j].p,s=step*j,u=j/COUNT;
      f.x.subVectors(raw[max(0,j-1)].p,raw[min(COUNT,j+1)].p).normalize();
      if(!j)f.x.copy(dir);
      if(f.x.lengthSq()<.5)f.x.copy(dir);
      f.z.copy(j?raw[j-1].z:right);f.z.addScaledVector(f.x,-f.z.dot(f.x)).normalize();
      if(f.z.lengthSq()<.5)f.z.crossVectors(f.x,Y).normalize();
      f.y.crossVectors(f.z,f.x).normalize();
      // A travelling bend with a delayed secondary curl on the unsupported third.
      // Pinned neck, articulated last vertebra; the whole silhouette is not rotated as one rod.
      const tailFlex=sstep(.53,1,u),amp=sstep(.25,3.15,s)*(.068+.18*u+.48*tailFlex);
      p.copy(f.p).addScaledVector(f.z,amp*(sin(s*1.01-time*2.05)+.34*tailFlex*sin(s*1.62-time*2.66+.37)))
       .addScaledVector(f.y,amp*(.58*sin(s*.98-time*2.05+1.36)+.28*tailFlex*sin(s*1.55-time*2.66+1.42))-.079*sstep(.1,1.02,s));
    }
    // Integrate the tangent of the *unconstrained* centreline. Subtracting
    // the last corrected joint instead made a curved spine double back on itself.
    // Re-use the raw samples as scratch, no allocations during a breath.
    for(let j=0;j<=COUNT;j++)raw[j].p.copy(spine[j].p)
    tangent.copy(dir).negate()
    for(let j=1;j<=COUNT;j++){
      const diff=tmp.subVectors(raw[min(COUNT,j+1)].p,raw[max(0,j-2)].p)
      if(diff.lengthSq()>1e-8){
        diff.normalize()
        // Filter in arc length, independent of frame rate and LOD.
        const blend=min(1-Math.exp(-step/.40),.41)
        tangent.lerp(diff,blend).normalize()
      }
      const prev=spine[j-1].p
      if(aspect==='bach'&&position.y>0){
        const lower=(.24-position.y)/max(.001,scale)
        if(prev.y+tangent.y*step<lower){
          tangent.y=max(0,tangent.y);tangent.normalize()
        }
      }
      spine[j].p.copy(prev).addScaledVector(tangent,step)
    }
    for(let j=0;j<=COUNT;j++){
      const f=spine[j],u=j/COUNT,s=u*LENGTH;
      f.x.subVectors(spine[max(0,j-1)].p,spine[min(COUNT,j+1)].p).normalize();
      if(!j)f.x.copy(dir);
      if(f.x.lengthSq()<.5)f.x.copy(dir);
      f.z.copy(j?spine[j-1].z:right);f.z.addScaledVector(f.x,-f.z.dot(f.x)).normalize();
      f.y.crossVectors(f.z,f.x).normalize();
      f.r=(.434-.026*sin(s*1.6)-.048*sstep(3,8,s))*(1-.92*pow(u,3.38));
    }
    // Small roll is absolute (never accumulated over the length).
    for(let j=0;j<=COUNT;j++){
      const f=spine[j];const roll=.103*sin(time*1.52-j*.075);
      f.y.applyAxisAngle(f.x,roll);f.z.crossVectors(f.x,f.y);
    }
    frame(head,0);if(aspect==='bach')head.scale.set(.91,.89,.93);else if(aspect)head.scale.set(1.11,1.10,1.12);head.rotateZ(.021*sin(time*2.72)+.092*jaw);
    const open=clamp(jaw);
    mandible.rotation.z=-.027-.75*open;muzzle.position.set(1.39-.13*open,-.304-.414*open,0);
    const blink=pow(max(0,cos(1.53*time-1.12)),158)*(1-open);
    for(let i=0;i<2;i++){
      const s=2*i-1;
      eyes[i].scale.y=.58-.41*blink;
      beards[i].rotation.z=.073*sin(2.67*time+i*.43)-.039*open;
      beards[i].rotation.y=s*(.087*sin(2.05*time+i*.67)+.017);
      fans[i].rotation.y=s*(.051*sin(3.48*time+i*.33)+.093*open);
      fans[i].rotation.z=.037*sin(3.1*time+.5*i);
    }
    streamBrush(time);
    for(const {s,plume,tailFrame} of appendages){
      frame(tailFrame,Math.round(COUNT*.963));
      plume.rotation.x=s*(.19+.12*sin(time*1.84));
      plume.rotation.y=s*.075*sin(time*1.84-.4);
    }
    for(const {side,root,leg,foot,b} of legs){
      frame(root,Math.round(COUNT*(b?.68:.24)));
      const cycle=time*2.09+.7*side+(b?2.6:0);
      leg.rotation.z=(b?-.54:-.08)+.175*sin(cycle);
      leg.rotation.x=-side*(.079+.158*sin(cycle+.6));
      foot.rotation.z=.13+.205*sin(cycle-1.02);
    }
    let k=0,d=0,w=0;
    for(let j=0;j<=COUNT;j++){
      const f=spine[j],r=f.r;
      for(let a=0;a<RINGS;a++){
        const angle=TAU*a/RINGS;
        tmp.copy(f.y).multiplyScalar(cos(angle)).addScaledVector(f.z,sin(angle));
        local.copy(f.p).addScaledVector(tmp,r*.986);
        pos.setXYZ(k,local.x,local.y,local.z);nrm.setXYZ(k,tmp.x,tmp.y,tmp.z);
        if(j===COUNT){k++;continue;}
        const ang=angle+(j%2)*PI/RINGS;
        tmp.copy(f.y).multiplyScalar(cos(ang)).addScaledVector(f.z,sin(ang));
        tangent.crossVectors(f.x,tmp);
        local.copy(f.p).addScaledVector(tmp,r);
        q.makeBasis(f.x,tmp,tangent);q.scale(sizeVec.set(.169*120/COUNT,min(.188,r*.5),8.4*r/RINGS));q.setPosition(local);
        plates.setMatrixAt(k++,q);
      }
      if(j===COUNT||j%2)continue;
      let heat=.82+.19*sin(j*.57)+.081*sin(time*3.7-j*.21);
      const sc=min(1.21,2.91*r);
      local.copy(f.p).addScaledVector(f.y,r*.96);
      q.makeBasis(f.x,f.y,f.z).scale(sizeVec.set(sc,sc*heat,sc)).setPosition(local);dorsal.setMatrixAt(d++,q);
      for(const a of [-.77,.77,-2.07,2.07]){
        tmp.copy(f.y).multiplyScalar(cos(a)).addScaledVector(f.z,sin(a));
        tangent.crossVectors(f.x,tmp);
        local.copy(f.p).addScaledVector(tmp,r);
        const ss=abs(a)>1?.68:1;
        q.makeBasis(f.x,tmp,tangent).scale(sizeVec.set(sc*ss,sc*ss*heat,sc)).setPosition(local);barbs.setMatrixAt(w++,q);
      }
    }
    pos.needsUpdate=nrm.needsUpdate=true;
    plates.instanceMatrix.needsUpdate=dorsal.instanceMatrix.needsUpdate=barbs.instanceMatrix.needsUpdate=true;
  }
  group.name='Hắc Long'; skin.name='Cột sống';head.name='Long thủ';mandible.name='Hàm dưới';
  plates.name='Vảy huyền thiết';dorsal.name='Gai sống lưng';barbs.name='Vây sườn';
  return {group,head,muzzle,update,pointAt,material,spine,mandible,eyes,plates,plumes:appendages.map(a=>a.plume)};
}

return createDragon();
}
