"""Blender 4.3+; blender -b -t 1 -P character-art/build-yen.py -- dist/yen.glb dist/yen-v33.glb.
Model in the original glTF bind space, then append the Blender mesh buffers without
re-exporting or resampling the original animation. Original garment patterns and hair.
"""
import bpy,sys,struct,json,math,collections
import numpy as np
from math import sin,cos,pi
from mathutils import Vector
from pathlib import Path

args=sys.argv[sys.argv.index('--')+1:];src,dst=map(Path,args[:2]);f=src.open('rb');f.seek(12);n,_=struct.unpack('<II',f.read(8));D=json.loads(f.read(n));n,_=struct.unpack('<II',f.read(8));B=bytearray(f.read(n))
N=D['nodes'];J=D['skins'][0]['joints'];index={N[node]['name'].replace('mixamorig:',''):j for j,node in enumerate(J)}
def lin(x):
 x=int(x,16)/255; return x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4
def mat(name,h,r=.78,metal=0):
 name='Y33 '+name
 D['materials'].append({'name':name,'doubleSided':True,'pbrMetallicRoughness':{'baseColorFactor':[lin(h[i:i+2]) for i in (0,2,4)]+[1.0],'roughnessFactor':r,'metallicFactor':metal}})
 return len(D['materials'])-1
PINE=mat('Aizome','3c686c');SHADOW=mat('Yomogi','2b4a54');TEAL=mat('Ura','73969a');BLACK=mat('Sumi drape','424c59');FOLD=mat('Hida','313746');DARK=mat('Kage','202431');RED=mat('Shu','984b40');SILK=mat('Kinari','dcc9a1',.65);GOLD=mat('Kinkei','b7a376',.42,.24)
HAIR=mat('Nureba','222934',.73);LOCK=mat('Kuroai','303947',.70);LIGHT=mat('Seiran','374351',.70);ARM=mat('Tekko','454656',.48,.18);STRAP=mat('Kawa','705849',.67)
# Original painted, grayscale fabric art. The ink is multiplied by the garment dye
# (the same cloth pattern can belong to a different fighter). No external images.
from PIL import Image,ImageDraw,ImageFilter
import io,zlib
def embed(name,image,midx):
 dst=io.BytesIO();image.convert('RGB').save(dst,format='PNG',optimize=True)
 raw=dst.getvalue();B.extend(b'\0'*((-len(B))%4));v=len(D['bufferViews']);D['bufferViews'].append({'buffer':0,'byteOffset':len(B),'byteLength':len(raw)});B.extend(raw)
 im=len(D.setdefault('images',[]));D['images'].append({'name':name,'bufferView':v,'mimeType':'image/png'})
 tx=len(D.setdefault('textures',[]));D['textures'].append({'source':im});D['materials'][midx]['pbrMetallicRoughness']['baseColorTexture']={'index':tx}
sz=512;py,px=np.mgrid[0:sz,0:sz];u=px/sz;v=py/sz
# Two yarn directions at different frequencies; keep amplitudes below eight sRGB levels.
weave=2.1*np.sin(px*2*pi/5)*np.cos(py*2*pi/8)+1.7*np.sin(py*2*pi/6)+.9*np.cos((py+px)*2*pi/11)
# Cloth slubs and widely spaced breaks follow the form. They must never become
# regularly striped legs. The second group of broad folds appears only near the knee.
# Matte folds rendered through a neutral dye texture: broad soft faces, deeper
# creases, no parallel narrow highlights or painted metal stripes.
tone=np.full((sz,sz),245.)+weave
for loc,depth,span,start,end,slant in [(.07,59,.043,.00,.88,.085),(.236,68,.042,.12,1.14,-.026),(.474,50,.057,.18,.91,.078),(.715,64,.038,.41,1.14,-.048),(.905,34,.058,.00,.68,-.058)]:
 center=loc+slant*v+.035*np.sin(v*5+loc*8)
 env=np.clip((v-start)/.18,.10,1)*np.clip((end-v)/.22,0,1)
 wa=(u-center+.5)%1-.5
 tone-=depth*np.exp(-((wa/(span*np.where(wa<0,.72,1.18)))**2))*env
 # A broad chalky fabric plane adjacent to the seam, never white/piqued ridges.
 tone+=4*np.exp(-((wa-.074)/.064)**2)*env
tone-=12*np.exp(-((v-(.53+.042*np.sin(8*u)))/.035)**2)*(.5+.4*np.cos(2*pi*u))
im=Image.fromarray(np.clip(tone,0,255).astype('uint8'));embed('Undyed hakama, broad falling creases',im,BLACK)
# Handmade offset resist-dyed reed/water motif on the cuffs. The centre stays
# mostly quiet, in contrast with the carved hem. Motifs have unequal scale.
sleeveMat=mat('Kasuri','3c686c');tone=249.+weave+2.2*np.sin(u*2*pi*3+.6)*np.cos(v*3.1);img=Image.fromarray(np.clip(tone,0,255).astype('uint8'));d=ImageDraw.Draw(img)
def curve(ps):
 a,b,c,e=[np.array(q) for q in ps];return [tuple(np.rint((1-t)**3*a+3*(1-t)**2*t*b+3*(1-t)*t*t*c+t**3*e).astype(int)) for t in np.linspace(0,1,28)]
def leaf(x,y,dx,dy,w,ink):
 axis=np.array([dx,dy]);side=np.array([-dy,dx])*w/np.linalg.norm(axis);o=np.array([x,y]);q=o+axis*.45
 d.polygon([tuple(o),tuple(q+side*.80),tuple(o+axis),tuple(q-side*.72)],fill=ink)
for ox,k,alpha in [(-58,.72,193),(84,1.02,186),(290,.78,201),(433,.76,189)]:
 y0=311
 C=lambda x,y:(round(ox+x*k),round(y0+y*k))
 d.line(curve([C(-12,0),C(13,-10),C(32,-58),C(32,-97)]),fill=alpha,width=max(1,round(3*k)))
 for x,y,dx,dy,w in [(8,-17,-19,-14,3),(16,-26,26,-9,3.4),(22,-39,-25,-20,4),(27,-54,25,-18,3.5),(30,-67,-15,-20,3),(30,-77,18,-17,3)]:
  a,b=C(x,y);leaf(a,b,dx*k,dy*k,w*k,alpha-4)
 for j in range(2):
  d.line(curve([C(-72,-4*j),C(-36,-20-j*7),C(-18,4-j*8),C(-4,-11-6*j)]),fill=alpha+8,width=2)
# Sparse woven selvedge dots, not a glowing line; fade the side edge of the tile.
for x in range(0,sz,11):d.line((x,317,x+4,317),fill=205,width=1)
embed('Kasuri cuff, original reed and stream painting',img,sleeveMat)

def acc(values,dtype,kind,target):
 ar=np.asarray(values,dtype=dtype);b=ar.tobytes();B.extend(b'\0'*((-len(B))%4));off=len(B);B.extend(b)
 v={'buffer':0,'byteOffset':off,'byteLength':len(b),'target':target};D['bufferViews'].append(v)
 a={'bufferView':len(D['bufferViews'])-1,'componentType':{'<f4':5126,'<u2':5123,'<u4':5125}[dtype],'count':len(ar),'type':kind}
 if kind=='VEC3':a.update(min=ar.min(axis=0).tolist(),max=ar.max(axis=0).tolist())
 D['accessors'].append(a);return len(D['accessors'])-1
def normw(raw):
 raw={k:w for k,w in raw.items() if w>1e-6};s=sum(raw.values());return {index[k]:w/s for k,w in sorted(raw.items(),key=lambda t:-t[1])[:4]}
def lerpw(a,b,t):
 t=max(0,min(t,1));return {k:a.get(k,0)*(1-t)+b.get(k,0)*t for k in sorted(set(a)|set(b))}
def sample(keys,x):
 if x<=keys[0][0]:return keys[0][1]
 for (a,p),(b,q) in zip(keys,keys[1:]):
  if x<b:return lerpw(p,q,(x-a)/(b-a))
 return keys[-1][1]
def torso(y):
 return sample([(.9,{'Hips':1}),(1.055,{'Hips':.35,'Spine':.65}),(1.12,{'Spine1':1}),(1.27,{'Spine2':.95,'Spine1':.05}),(1.46,{'Spine2':1})],y)
def legs(s,y):
 st='Left' if s==1 else 'Right';return sample([(.14,{st+'Leg':1}),(.47,{st+'Leg':1}),(.542,{st+'Leg':.51,st+'UpLeg':.49}),(.63,{st+'UpLeg':1}),(.8,{st+'UpLeg':.91,'Hips':.09}),(.93,{st+'UpLeg':.45,'Hips':.55}),(1.06,{'Hips':1})],y)
def arm(s,x):
 st='Left' if s==1 else 'Right';return sample([(.075,{'Spine2':.83,st+'Shoulder':.17}),(.148,{'Spine2':.14,st+'Shoulder':.24,st+'Arm':.62}),(.216,{st+'Arm':1}),(.351,{st+'Arm':1}),(.407,{st+'Arm':.41,st+'ForeArm':.59}),(.455,{st+'ForeArm':1}),(.612,{st+'ForeArm':1}),(.659,{st+'Hand':.86,st+'ForeArm':.14})],x)
class Part:
 def __init__(self):self.v=[];self.w=[];self.uv=[];self.f=[];self.mi=[]
 def pt(self,pos,w,u=0,v=0):
  self.v.append(pos);self.w.append(normw(w));self.uv.append((u,v));return len(self.v)-1
 def face(self,ids,m):
  if len(ids)==4:self.face([ids[0],ids[1],ids[2]],m);self.face([ids[2],ids[3],ids[0]],m)
  else:self.f.append(ids);self.mi.append(m)
 def grid(self,rows,fn,wrap=True):
  for j in range(len(rows)-1):
   for k in range(len(rows[j]) if wrap else len(rows[j])-1):
    l=(k+1)%len(rows[j]);self.face([rows[j][k],rows[j+1][k],rows[j+1][l],rows[j][l]],fn(j,k) if callable(fn) else fn)
 def finish(self,name,replace=None):
  mesh=bpy.data.meshes.new(name);mesh.from_pydata(self.v,[],self.f);mesh.update();mesh.validate(verbose=False)
  normals=[tuple(v.normal) for v in mesh.vertices]
  ii=[];ww=[]
  for h in self.w:
   li=list(h.items());i=[x[0] for x in li];w=[x[1] for x in li];ii+=[i+[0]*(4-len(i))];ww+=[w+[0.]*(4-len(w))]
  # Each section has independent indexed attributes: GLTFLoader and our CPU fallback
  # can skip vertices belonging only to another material.
  prim=[];tri=collections.defaultdict(list)
  for ids,mi in zip(self.f,self.mi):tri[mi].extend(ids)
  for mi,ids in tri.items():
   used=list(dict.fromkeys(ids));remap={j:i for i,j in enumerate(used)}
   attrs={k:acc([arr[j] for j in used],ty,s,34962) for k,arr,ty,s in [('POSITION',self.v,'<f4','VEC3'),('NORMAL',normals,'<f4','VEC3'),('TEXCOORD_0',self.uv,'<f4','VEC2'),('JOINTS_0',ii,'<u2','VEC4'),('WEIGHTS_0',ww,'<f4','VEC4')]}
   prim.append({'attributes':attrs,'indices':acc([remap[j] for j in ids],'<u2','SCALAR',34963),'material':mi})
  if replace is not None and len(prim)>1:
   # Keep legacy named mesh .geometry accessible (not GLTFLoader's multi-material Group).
   main=max(prim,key=lambda pr:D['accessors'][pr['indices']]['count'])
   for h,other in enumerate(prim):
    if other is main:continue
    mid=len(D['meshes']);D['meshes'].append({'name':name+' panel '+str(h),'primitives':[other]})
    N[77]['children'].append(len(N));N.append({'name':name+' panel '+str(h),'mesh':mid,'skin':0,'extras':{'authoredGarment':True}})
   prim=[main]
  meshid=len(D['meshes']);D['meshes'].append({'name':name,'primitives':prim})
  if replace is None:
   D['nodes'][77]['children'].append(len(N));N.append({'name':name,'mesh':meshid,'skin':0,'extras':{'authoredGarment':True}})
  else:N[replace]['mesh']=meshid;N[replace].setdefault('extras',{})['authoredGarment']=True
  bpy.data.meshes.remove(mesh)
def upper(y,x):
 # Match shoulder skinning across the curved torso/sleeve seam. Otherwise the
 # far edge of a jacket becomes a hovering triangular flap when an arm lowers.
 u=max(0,min(1,(abs(x)-.085)/.105));v=max(0,min(1,(y-1.275)/.105))
 return lerpw(torso(y),arm(1 if x>0 else -1,abs(x)),.79*u*u*(3-2*u)*v)
def mix(a,b,t):return a+(b-a)*t
def ellipse(y,rx,rz,cz,phi):
 return [cos(phi)*rx,y,cz+sin(phi)*rz]
def cubepath(part,path,widths,materials,wfunc,kind='ribbon',thick=.006):
 rows=[]
 for j,p in enumerate(path):
  up=Vector(path[min(len(path)-1,j+1)])-Vector(path[max(0,j-1)]);up.normalize()
  front=Vector((0,0,1));cross=up.cross(front).normalized()
  if cross.length<.01:cross=Vector((1,0,0))
  if cross.x<0:cross=-cross
  n=cross.cross(up).normalized()
  if n.z<0:n=-n
  r=[]
  for side,h in [(-1,0),(-.26,thick),(.22,thick*.75),(1,0),(0,-thick*.35)]:
   pp=Vector(p)+cross*side*widths[j]+n*h;r.append(part.pt(list(pp),wfunc(j,pp),side*.5+.5,j/max(1,len(path)-1)))
  rows.append(r)
 part.grid(rows,lambda j,k:materials[k%len(materials)])
# 01. The hakama is cut as two separately weighted trouser legs; true inset knife
# pleats travel from waistband into a planar hem, not two cylindrical tubes.
h=Part()
# Most of the cloth volume hangs below the knee: silhouette is broad at the hem,
# while the girth above the hip is kept small. The two legs can still separate.
rings=[(1.025,.085,.104,.005),(.983,.096,.126,.009),(.94,.105,.130,.015),(.89,.109,.139,.018),(.79,.116,.135,.024),(.69,.121,.138,.034),(.60,.126,.135,.038),(.55,.127,.140,.042),(.50,.141,.146,.044),(.44,.151,.142,.039),(.38,.165,.145,.046),(.30,.178,.140,.051),(.212,.189,.136,.054),(.175,.193,.13,.052),(.159,.193,.134,.050),(.169,.182,.123,.046)]
# Principal knife folds split below the belt: three heavy faces on the front,
# shadowed inner gusset, two softer rear folds. Each crease leans/tapers.
folds=[(.23,.26,.85,.08,-.19,.78),(.87,.28,1.15,.02,.18,1.05),(1.62,.25,1.05,.11,-.13,1.1),(2.38,.33,.82,.25,.18,1.12),(3.35,.46,.44,.03,.08,1.02),(4.19,.26,1.00,.17,-.19,1.13),(5.31,.34,.69,.0,.32,1.05)]
for s in [-1,1]:
 h=Part();rows=[];K=80
 for j,(y,rx,rz,dep) in enumerate(rings):
  t=max(0,min(1,(1.025-y)/.866));cx=s*(.075+.080*t);cz=.005-.054*t;r=[]
  for k in range(K):
   phase=k/K;ang=2*pi*phase;theta=ang if s==1 else (pi-ang)%(2*pi)
   phase2=theta+s*.054*sin(t*pi*.93)+.09*t*cos(2.8*theta+.4*s)
   inset=0
   for center,width,strength,start,lean,end in folds:
    wa=(phase2-center-lean*t+.035*sin(t*pi*2+center+s*.2)+pi)%(2*pi)-pi
    env=max(0,min(1,(t-start)/.18))*max(0,min(1,(end-t)/.22))
    inset+=strength*env*math.exp(-((wa/(width*(.52 if wa<0 else 1.12)))**2)*1.2)
   pleat=dep*min(1.35,inset);inner=max(0,-s*cos(ang));outer=max(0,s*cos(ang))
   # The knee breaks the vertical drape. The lobe under the kneecap recedes;
   # folds then sweep away towards separate hems, no sagging through the foot.
   breakfold=.022*sin(2*theta+.8)*math.exp(-((t-.57-.035*cos(theta))/.050)**2)*max(0,sin(theta+.5))
   wrinkle=.0045*sin(theta*2.3+8.7*t)*sin(pi*t)**1.4+(.0045*cos(theta*2.3+13*t) if t>.67 else 0)+breakfold
   radx=(rx-pleat+wrinkle)*(1-.19*inner+.032*outer)
   x=cx+radx*cos(ang);z=cz+(rz-pleat+wrinkle)*sin(ang)
   yy=y+(.022*sin(theta-.2)*cos(2*theta+.25*s)+.016*cos(3*theta+.33)+.018*s*cos(ang)+.028*inner)*max(0,(t-.68)/.32)
   r.append(h.pt((x,yy,z),legs(s,y),(theta/(2*pi))%1,t))
  rows.append(r)
 h.grid(rows,lambda j,k:DARK if j==14 else BLACK)
 h.finish('Hakama tailored '+('right' if s==1 else 'left'),104 if s==-1 else None)
# 02. Ink kosode. The jacket wraps behind the arm and opens toward the face,
# with shaped waist, natural shoulder slope and a wider lower hem.
c=Part();rows=[];section=[(1.034,.146,.112,-.01),(1.093,.15,.12,-.01),(1.155,.156,.128,-.012),(1.23,.172,.131,-.014),(1.302,.176,.129,-.017),(1.367,.181,.118,-.023),(1.394,.173,.110,-.026),(1.416,.083,.081,-.023),(1.432,.066,.066,-.019)]
for j,(y,rx,rz,cz) in enumerate(section):
 row=[]
 for k in range(48):
  theta=2*pi*k/48;fold=.004*(cos(5*theta+1+.8*j)+.5*cos(8*theta-j*.2));p=ellipse(y,rx+fold,rz+fold,cz,theta);p[1]+=.004*cos(theta*2+j*.27)
  row.append(c.pt(p,upper(y,p[0]),k/48,j/8))
 rows.append(row)
c.grid(rows,lambda j,k:PINE if j<7 else SHADOW);c.finish('Aizome kosode',108)
# 03. Actual tapered overlap and wide cotton edge above collar, converging at obi.
c=Part()
def lapel(path,width,matA,matB,offset=0):
 rows=[]
 for j,(x,y,z) in enumerate(path):
  r=[];t=j/(len(path)-1)
  for k,q in enumerate([-1,-.72,.64,1]):
   xx=x+width[j]*q;zz=z+.009*(1-q*q)+offset; r.append(c.pt((xx,y,zz),torso(y),k/3,t))
  rows.append(r)
 c.grid(rows,lambda j,k:matA if k<2 else matB,False)
lapel([(-.050,1.444,.036),(-.059,1.408,.080),(-.05,1.364,.111),(-.020,1.306,.127),(.014,1.25,.133),(.060,1.194,.119),(.095,1.141,.094)], [.006,.019,.025,.026,.028,.029,.025],SILK,SHADOW)
lapel([(.052,1.445,.036),(.063,1.402,.084),(.047,1.355,.116),(.016,1.301,.134),(-.018,1.245,.135),(-.059,1.19,.119),(-.102,1.135,.090)], [.007,.020,.026,.028,.030,.031,.031],SHADOW,SILK,.004)
c.finish('Eri double lapel')
# 04. Haori lower half has two open front flaps plus overlapping split at back.
p=Part()
for side in [-1,1]:
 rows=[]
 for j,(y,rx,rz,cz) in enumerate([(1.184,.153,.125,-.008),(1.095,.152,.124,-.009),(1.025,.177,.144,-.011),(.967,.194,.159,-.016),(.897,.204,.170,-.025),(.873,.208,.173,-.027),(.883,.203,.168,-.026)]):
  row=[];coeff=j/6
  for k in range(23):
   t=k/22;angle=mix(pi*.415,-pi*.55,t);xx=side*cos(angle)*rx;zz=sin(angle)*rz+cz;yy=y+coeff*(.032*cos(pi*t)**2+.013*sin(t*3*pi+side*.23));wm=lerpw(torso(y),legs(side,y),max(0,(1.09-y)*3)*(.4+.35*sin(pi*t)))
   row.append(p.pt((xx,yy,zz),wm,t,j/6))
  rows.append(row)
 p.grid(rows,lambda j,k:TEAL if j==5 else (SHADOW if k in (0,21) else PINE),False)
p.finish('Haori split skirts')
# 05. A hanging haori sleeve is supported at the shoulder and falls BELOW the upper
# arm. Unlike a puffy shoulder plate it has a square underarm corner & hollow cuff.
sleeve=Part()
for s in (-1,1):
 rows=[];K=40
 sec=[(.110,1.384,-.033,.058,.069),(.159,1.369,-.036,.073,.084),(.228,1.351,-.044,.082,.091),(.31,1.334,-.047,.094,.096),(.393,1.315,-.045,.115,.100),(.445,1.312,-.043,.118,.101),(.459,1.312,-.043,.118,.100),(.451,1.312,-.043,.111,.097),(.428,1.315,-.043,.104,.091)]
 for ji in range(25):
  j=ji/3;lo=int(j);t=j-lo;b=min(8,lo+1);xx,cy,cz,height,depth=[mix(sec[lo][n],sec[b][n],t) for n in range(5)];row=[]
  for k in range(K):
   u=k/K;ang=2*pi*u;si=sin(ang);co=cos(ang);fl=.0055*cos(3*ang+j*.28)+.0035*cos(6*ang-j*.34); pin=.0045*math.exp(-((j-1.1)/.32)**2)*(1+.28*sin(ang));fl-=pin;y=cy+(height+fl)*math.copysign(abs(si)**.84,si);z=cz+(depth+fl)*math.copysign(abs(co)**.81,co);x=s*(xx+.023*si*(j/8))
   row.append(sleeve.pt((x,y,z),arm(s,xx),u,j/8))
  rows.append(row)
 sleeve.grid(rows,lambda j,k:(SHADOW if 18<=j<20 else TEAL if j==20 else DARK if j>=21 else (SHADOW if j==3 or 16<=j<18 or k in (22,23) and j>12 else sleeveMat)))
sleeve.finish('Two bell sleeves',106)
# 06. Replace sportlike wrist guard with a narrow indigo bracer, broken by three
# leather closures; old glove covers the palm and fingers retain individual joints.
p=Part()
for s in (-1,1):
 rows=[]
 for j,(x,r) in enumerate([(.446,.052),(.465,.056),(.479,.054),(.49,.052),(.536,.05),(.545,.049),(.553,.049),(.594,.045),(.602,.046),(.611,.044),(.645,.039)]):
  row=[]
  for k in range(20):
   th=2*pi*k/20;row.append(p.pt((s*x,1.371+sin(th)*r,-.04+cos(th)*r*(1.1-.1*j/10)),arm(s,x),k/20,j/10))
  rows.append(row)
 p.grid(rows,lambda j,k:STRAP if j in (1,4,8) else ARM)
p.finish('Tekko forearm guards')
# 07. Narrow red obi, folded silk edge + central woven sash. Old long tails and
# knot bones are retained. Height narrows while preserving the hip silhouette.
p=Part()
def obi_ring(rowspec,part,base):
 rows=[]
 for j,(y,rx,rz) in enumerate(rowspec):
  row=[]
  for k in range(48):
   t=k/48*2*pi;yy=y+.009*cos(t+.5);row.append(part.pt(ellipse(yy,rx,rz,-.008,t),torso(y),k/48,j/(len(rowspec)-1)))
  rows.append(row)
 part.grid(rows,lambda j,k:base[j%len(base)])
obi_ring([(1.047,.155,.127),(1.056,.158,.131),(1.081,.162,.132),(1.113,.159,.131),(1.132,.158,.129),(1.14,.155,.126)],p,[SHADOW,RED,RED,RED,DARK])
p.finish('Tailored obi',80)
p=Part();obi_ring([(1.083,.164,.136),(1.089,.166,.139),(1.095,.164,.136)],p,[GOLD,STRAP]);p.finish('Obijime silk cord')
# 08. Nape/temple undercut and hand-placed tapered locks. Multiple real
# triangular wedge planes preserve the swept silhouette at normal game distance.
p=Part();rows=[];K=44
for j in range(13):
 v=j/12;row=[]
 for k in range(K):
  a=k/K*2*pi;fro=max(0,sin(a));back=max(0,-sin(a))
  end=1.65-.56*fro+.53*back;ang=.05+v*(end-.05)
  x=.092*sin(ang)*cos(a);y=1.602+.124*cos(ang);z=-.003+.099*sin(ang)*sin(a)
  row.append(p.pt((x,y,z),{'Head':1},k/K,v))
 rows.append(row)
p.grid(rows,lambda j,k:HAIR)
def lock(path,ws,highlight=False,jitter=0):
 # Cubic centreline + an oval cross-section: no kinks at the artist's control
 # points or boxy wedge faces. Hold orientation using the previous tangent.
 path=[Vector(p) for p in path]
 def cat(a,b,c,d,t):
  return .5*((b*2)+(c-a)*t+(a*2-b*5+c*4-d)*t*t+(-a+b*3-c*3+d)*t**3)
 dense=[];width=[]
 for j in range(len(path)-1):
  for i in range(4):
   t=i/4;ids=[max(0,j-1),j,j+1,min(len(path)-1,j+2)]
   dense.append(cat(*(path[a] for a in ids),t));width.append(max(.0006,cat(*(ws[a] for a in ids),t)))
 dense.append(path[-1]);width.append(ws[-1]);rows=[];old=None;K=10
 for j,pt in enumerate(dense):
  u=j/(len(dense)-1);tangent=(dense[min(j+1,len(dense)-1)]-dense[max(j-1,0)]).normalized()
  n=Vector((pt.x*.9,(pt.y-1.63)*.9,pt.z+.010)).normalized();cross=tangent.cross(n).normalized()
  if cross.length<.1:cross=old or Vector((1,0,0))
  if old is not None and cross.dot(old)<0:cross=-cross
  old=cross;n=cross.cross(tangent).normalized()
  radial=Vector((pt.x,(pt.y-1.65)*.3,pt.z+.01))
  if n.dot(radial)<0:n=-n
  rm=width[j]*(.85 if j else 1);weights={'Head':1}
  if pt.z<-.104:
   mixw=min(.26,max(0,(-pt.z-.104)*2.4))*u;weights={'Head':1-mixw,'Pony.00':mixw}
  row=[]
  for h in range(K):
   a=2*pi*h/K
   # Lens-shaped bundle, convex on the exterior. Hair is brushed from a
   # common crown but free at the ends; no polygons have a flat block end.
   q=pt+cross*(cos(a)*rm)+n*(sin(a)*rm*.37)
   row.append(p.pt(q,weights,h/K,u))
  rows.append(row)
 p.grid(rows,lambda j,k:LOCK if highlight and k in (1,2,3) else HAIR)
# The main part sweeps clockwise from the crown to left eye, leaving the right eye open.
for path,ws,hi in [
 ([(.044,1.715,-.025),(.029,1.719,.024),(.002,1.692,.075),(-.034,1.652,.097),(-.050,1.575,.094)],[.019,.030,.031,.022,.001],True),
 ([(.044,1.708,-.021),(.053,1.702,.036),(.040,1.676,.077),(.016,1.642,.098),(-.003,1.600,.099)],[.019,.029,.028,.02,.001],False),
 ([(.049,1.707,-.006),(.076,1.683,.034),(.079,1.652,.057),(.062,1.611,.083),(.057,1.573,.077)],[.022,.025,.022,.017,.001],True),
 ([(.030,1.719,-.024),(-.003,1.718,.027),(-.044,1.689,.064),(-.075,1.637,.068),(-.078,1.575,.076)],[.025,.027,.026,.017,.001],True),
 ([(.023,1.717,-.040),(-.029,1.706,-.009),(-.063,1.682,.037),(-.093,1.642,.046),(-.113,1.608,.048)],[.023,.03,.028,.018,.001],False),
 ([(.027,1.707,-.025),(.008,1.728,-.059),(-.017,1.738,-.080),(-.044,1.742,-.10)],[.016,.021,.016,.001],True),
 ([(.022,1.715,-.033),(.040,1.728,-.073),(.060,1.737,-.093)],[.018,.022,.001],False)
]:lock(path,ws,hi)
for s in [-1,1]:
 for j in range(6):
  z0=.03-j*.017;y0=1.69-j*.005;tipz=.048-j*.032
  lock([(s*(.041-j*.003),y0+.024,z0-.041),(s*.074,y0+.002,z0-.017),(s*(.091+j*.001),y0-.024,z0-.004),(s*(.104+.012*sin(j*1.2)),1.554+.020*j,tipz)], [.014,.025,.023,.001],j%3==1)
 for j in range(4):
  a=s*(.018+j*.017)
  lock([(a,1.689,-.069),(a+s*.012,1.659,-.092),(a+s*.012,1.624,-.109),(a+s*(.022+.007*j),1.557-.012*j,-.127+j*.007)],[.015,.025,.022,.001],j%2==0)
for path,ws,hi in [
 ([(-.010,1.715,-.012),(-.034,1.704,.031),(-.076,1.680,.057),(-.104,1.658,.071),(-.116,1.650,.08)],[.014,.017,.016,.009,.001],True),
 ([(.021,1.710,-.02),(.003,1.722,-.060),(-.039,1.730,-.088),(-.073,1.714,-.113)],[.014,.023,.019,.001],False),
 ([(-.022,1.690,-.048),(-.060,1.682,-.080),(-.084,1.669,-.110),(-.099,1.670,-.127)],[.015,.018,.015,.001],True),
 ([(.056,1.688,-.048),(.078,1.684,-.070),(.088,1.693,-.103)],[.012,.016,.001],False),
 ([(.023,1.702,.043),(-.003,1.679,.074),(-.020,1.652,.097),(-.019,1.627,.105)],[.012,.014,.009,.0008],True)
]:lock(path,ws,hi)
# Two asymmetrical longer sideburns, framing the jaw without a mask.
for s in (-1,1):
 lock([(s*.073,1.655,.040),(s*.091,1.628,.041),(s*.094,1.590,.034),(s*.092,1.548,.051),(s*.106,1.512+(.016 if s>0 else 0),.036)],[.20e-1,.020,.018,.013,.001],True)
p.finish('Tetsu swept hair',100)
# Asymmetric half-haori: dark wool shoulder, three restrained rust bars, and fold
# seams. Bias-cut on the right, open on the left to show the inner kosode/obi.
p=Part()
for side in [-1,1]:
 rows=[]
 for j,(y,rx,rz,cz) in enumerate(section[1:-1]):
  row=[];t=j/6
  for k in range(30):
   u=k/29
   frontEdge=(.11+.19*t) if side==-1 else (.22+.11*t)
   a=mix(pi*frontEdge,-pi*.51,u)
   lift=.004*cos(3*a-.3*j)
   x=side*(rx+.010+lift)*cos(a);z=cz+(rz+.012+lift)*sin(a);yy=y+.006*sin(2*a)
   row.append(p.pt((x,yy,z),upper(y,x),u,t))
  rows.append(row)
 # One garment side is below the other visually; a thin warm welt follows the open edge
 # and the adjoining lapel remains a darker base, fading into indigo under the arm.
 p.grid(rows,lambda j,k: (SHADOW if k==0 else (SHADOW if side==-1 or k<6 or k>22 else PINE)),False)
p.finish('Asymmetric haori mantle')
# Wrap the inner collar all the way around the neck, forming a nape and not a
# black ring with two floating flat strips. The upper front dips in a fabric V.
p=Part();rows=[]
for i,(y,rx,rz) in enumerate([(1.396,.102,.093),(1.426,.074,.072),(1.450,.062,.060),(1.468,.055,.050),(1.474,.052,.048),(1.467,.047,.043)]):
 row=[]
 for j in range(48):
  th=2*pi*j/48;drop=.045*max(0,sin(th))**3*(i/5);yy=y-drop;row.append(p.pt((rx*cos(th),yy,-.020+rz*sin(th)),torso(yy),j/48,i/5))
 rows.append(row)
p.grid(rows,lambda i,j:SHADOW if i<3 else (SILK if i==3 else DARK));p.finish('Nape folded collar')
# Dark bias-cut back panel. The crest and the bevel along the crossing shoulder
# seam live on THIS UV island: no pin or embroidered line floats over the chest.
panelmat=mat('Haori back','314651')
bg=Image.fromarray(np.clip(244+weave*.72+5*np.sin(2*pi*u)**2,0,255).astype('uint8'));dr=ImageDraw.Draw(bg)
# Original negative-space three reeds within a broken circle. Main cloth remains
# indigo. A lighter hand-dyed stencil is encoded as less absorption than the field.
bg=Image.fromarray(np.clip(206+weave*.62+8*np.sin(u*pi)-4*v,0,255).astype('uint8'));dr=ImageDraw.Draw(bg)
dr.arc((195,258,289,342),32,156,fill=245,width=3);dr.arc((195,258,289,342),210,318,fill=239,width=3)
def bladeleaf(cx,cy,dx,dy,w,col):
 A=np.array([cx,cy]);V=np.array([dx,dy]);O=np.array([-dy,dx])*w/np.linalg.norm(V);q=A+V*.5
 dr.polygon([tuple(A),tuple(q+O),tuple(A+V),tuple(q-O*.64)],fill=col)
for x,y,dx,dy,w in [(225,330,-5,-50,4),(227,327,18,-58,4.1),(229,325,29,-38,4.1),(225,312,-14,-13,2.2),(231,301,16,-12,2.1)]:bladeleaf(x,y,dx,dy,w,247)
for j in range(22,470,13):dr.line((j,18,j+5,18),fill=234,width=2)
embed('Hand-dyed haori back; three reed mon',bg,panelmat)
def dims(y):
 if y>=section[-1][0]:return section[-1][1:]
 if y<=section[0][0]:return section[0][1:]
 for i in range(len(section)-1):
  a,b=section[i:i+2]
  if a[0]<=y<=b[0]:
   v=(y-a[0])/(b[0]-a[0]);return tuple(mix(a[k],b[k],v) for k in range(1,4))
def clothback(x,y):
 rx,rz,cz=dims(y);nx=min(.991,abs(x)/(rx+.012))
 return cz-(rz+.022)*math.sqrt(1-nx**2)
p=Part();rows=[]
for j in range(29):
 v=j/28;row=[]
 for k in range(37):
  u=k/36;ybot=1.115+.16*(u**1.45);ytop=1.393+.013*(1-u)-.018*sin(pi*u)**2;y=mix(ybot,ytop,v)
  rx,rz,cz=dims(y);x=rx*mix(-.95,.92,u);z=clothback(x,y)-.003*sin(2*pi*u)*sin(pi*v)
  row.append(p.pt((x,y,z),upper(y,x),u,v))
 rows.append(row)
p.grid(rows,lambda j,k:TEAL if j==0 else panelmat,False);p.finish('Bias cut haori back panel')
# The crest is ink on the garment, with two small ivory stitch bars at the
# same skinned surface. Seen from behind in the shoulder camera at action scale.
p=Part()
for n,(x0,dx) in enumerate([(-.045,.025),(-.034,.041),(-.025,.052)]):
 rows=[]
 for j in range(10):
  t=j/9;y=1.264+.077*t;x=x0+dx*t*t;w=.003+.005*sin(pi*t);points=[]
  for a in [-1,1]:
   xx=x+a*w;points.append(p.pt((xx,y,clothback(xx,y)-.0032),upper(y,xx),a/2+.5,t))
  rows.append(points)
 p.grid(rows,SILK,False)
p.finish('Mon inlaid silk, back shoulder')

# 09. Signature painted three reeds: compact garment makings, not decorative UI.
# Original motif, modelled as tapered silk inlays on left breast + large rear shoulder.
p=Part()
def reed(cx,cy,cz,sz,front):
 for s,tilt in [(-1,-.54),(0,-.12),(1,.37)]:
  path=[];ws=[]
  for j in range(6):
   t=j/5;x=(s*.15+tilt*t*t)*sz;y=(-.42+t)*sz;z=.004*sin(pi*t)
   path.append((cx+x,cy+y,cz+front*z));ws.append((.005+.081*sin(pi*t)**.65)*sz)
  cubepath(p,path,ws,[SILK,SILK,GOLD,GOLD],lambda j,v:torso(v.y),thick=.0008)

# Remove mask, cowl and obsolete pony/cropped wardrobe *meshes* from scene, not
# skeleton transforms. Bone and weapon nodes are never renamed or renumbered.
for id in [103,107,121]:
 N[id].pop('mesh',None);N[id].pop('skin',None)
N[77]['extras']={**N[77].get('extras',{}),'costumeEdition':'V33-Aizome','designer':'Nhất Trảm; original reed crest, crossed kosode, split haori and swept hair'}
# Remove unreferenced old mesh buffer payloads; keep all animation, inverse binds,
# embedded textures and node indices. No external/runtime URL dependencies.
usedmesh=sorted({x['mesh'] for x in N if 'mesh'in x});remesh={x:i for i,x in enumerate(usedmesh)}
for node in N:
 if 'mesh'in node:node['mesh']=remesh[node['mesh']]
D['meshes']=[D['meshes'][j] for j in usedmesh]
usedacc=set()
for mesh in D['meshes']:
 for pr in mesh['primitives']:
  usedacc.update(pr['attributes'].values());usedacc.add(pr['indices'])
  for ts in pr.get('targets',[]):usedacc.update(ts.values())
for a in D.get('animations',[]):
 for sm in a['samplers']:usedacc.update([sm['input'],sm['output']])
for sk in D['skins']:usedacc.add(sk['inverseBindMatrices'])
usedacc=sorted(usedacc);remacc={j:i for i,j in enumerate(usedacc)};D['accessors']=[D['accessors'][j] for j in usedacc]
for mesh in D['meshes']:
 for pr in mesh['primitives']:
  pr['attributes']={k:remacc[v] for k,v in pr['attributes'].items()};pr['indices']=remacc[pr['indices']]
  for ts in pr.get('targets',[]):
   for k in ts:ts[k]=remacc[ts[k]]
for a in D.get('animations',[]):
 for sm in a['samplers']:
  for k in ['input','output']:sm[k]=remacc[sm[k]]
for sk in D['skins']:sk['inverseBindMatrices']=remacc[sk['inverseBindMatrices']]
views=sorted({a['bufferView'] for a in D['accessors']}|{i['bufferView'] for i in D.get('images',[]) if 'bufferView' in i});rem={j:i for i,j in enumerate(views)}
for a in D['accessors']:a['bufferView']=rem[a['bufferView']]
for im in D.get('images',[]):
 if 'bufferView'in im:im['bufferView']=rem[im['bufferView']]
out=bytearray(); new=[]
for j in views:
 v=D['bufferViews'][j].copy();off=v.get('byteOffset',0);out.extend(b'\0'*((-len(out))%4));v['byteOffset']=len(out);out.extend(B[off:off+v['byteLength']]);new.append(v)
D['bufferViews']=new;D['buffers'][0]['byteLength']=len(out);out.extend(b'\0'*((-len(out))%4));js=json.dumps(D,ensure_ascii=False,separators=(',',':')).encode();js+=b' '*((-len(js))%4)
dst.write_bytes(struct.pack('<4sII',b'glTF',2,28+len(js)+len(out))+struct.pack('<II',len(js),0x4e4f534a)+js+struct.pack('<II',len(out),0x004e4942)+out);print('AUTHORED',dst,dst.stat().st_size)
