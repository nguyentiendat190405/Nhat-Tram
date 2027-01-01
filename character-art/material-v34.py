"""Material-only Aizome dye pass. Input: unchanged V33 GLB; all pose/weight arrays
remain byte-identical. PNGs are original painted surfaces in the existing UV islands.
Run python character-art/material-v34.py base.glb result.glb [texture-preview-dir].
"""
import sys,struct,json,io,math,copy
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
src,dst=map(Path,sys.argv[1:3]);P=Path(sys.argv[3]) if len(sys.argv)>3 else None
if P:P.mkdir(parents=True,exist_ok=True)
f=src.open('rb');f.seek(12);n,_=struct.unpack('<II',f.read(8));D=json.loads(f.read(n));n,_=struct.unpack('<II',f.read(8));B=bytearray(f.read(n))
M=D['materials'];by={m['name']:i for i,m in enumerate(M)}
N=D['nodes'];Meshes=D['meshes']
def buf(raw,target=0):
 B.extend(b'\0'*((-len(B))%4));v=len(D['bufferViews']);D['bufferViews'].append({'buffer':0,'byteOffset':len(B),'byteLength':len(raw),**({'target':target} if target else {})});B.extend(raw);return v
def tex(name,data):
 im=Image.fromarray(np.clip(data,0,255).astype(np.uint8)) if isinstance(data,np.ndarray) else data
 im=im.convert('RGB');z=io.BytesIO();im.save(z,format='PNG',optimize=True)
 v=buf(z.getvalue());i=len(D['images']);D['images'].append({'name':name,'bufferView':v,'mimeType':'image/png'});t=len(D['textures']);D['textures'].append({'source':i})
 if P:im.save(P/(name.replace('/','-')+'.png'))
 return t
def linear(h):
 def x(n):
  n=int(n,16)/255
  return n/12.92 if n<=.04045 else ((n+.055)/1.055)**2.4
 return [x(h[i:i+2]) for i in (0,2,4)]+[1.]
def update(mat,base=None,rough=None,metal=None,texture=None):
 d=M[mat]['pbrMetallicRoughness']
 if base is not None:d['baseColorFactor']=linear(base)
 if rough is not None:d['roughnessFactor']=rough
 if metal is not None:d['metallicFactor']=metal
 if texture is not None:d['baseColorTexture']={'index':texture}
def source(n,mi):
 p=N[n];return next(x for x in Meshes[p['mesh']]['primitives'] if x['material']==mi)
def unique(n,old,new,texture,rough=.84,base=None):
 orig=by[old];x=source(n,orig);m=copy.deepcopy(M[orig]);m['name']=new;M.append(m);idx=len(M)-1;x['material']=idx;update(idx,base=base,rough=rough,metal=0,texture=texture)
 return idx
S=512;y,x=np.mgrid[0:S,0:S];u=x/(S-1);v=y/(S-1)
# Good dyed silk does not need visible stochastic speckles; threads remain tightly packed,
# with broad worn folds and curved seams dominating at arena scale.
weave=1.45*np.sin(x*2*np.pi/7)*np.sin(y*2*np.pi/8)+2*np.sin(y*2*np.pi/5)+1.3*np.cos((x+y)*2*np.pi/11)
pi=np.pi
def band(a,b,w):return np.exp(-((a-b)/w)**2)
def wrap(a,b):return (a-b+.5)%1-.5
def edgeBand(a,b,w):return np.exp(-(wrap(a,b)/w)**2)
def taper(t,a,b,fade=.12):return np.clip((t-a)/fade,0,1)*np.clip((b-t)/fade,0,1)
def fold(arr,axis,center,width,depth,env=1):
 # A cloth fold is not a narrow stripe: its leading edge is soft on one side
 # and its shadow breaks before the next crease. Light occupies the whole facet.
 d=wrap(axis,center);arr-=depth*np.exp(-(d/(np.where(d<0,.62,1.3)*width))**2)*env
 arr+=8*np.exp(-((d+.072)/(.055+width*.30))**2)*env
 return arr
# Chest - low collar shade, oblique overlap, heavier fold where waist draws together.
# Coordinates are the original cylinder: V=0 at waist, V=1 at neckline;
# U=.25 faces opponent, U=.75 faces behind.
chest=244.+weave
chest-=22*band(v,.85,.16)
chest-=20*band(v,.04,.16)
for center,bend,start,end,depth,wid in [(.195,-.09,.05,.59,41,.04),(.38,.14,.13,.83,38,.033),(.64,-.065,.12,.77,29,.039),(.86,.07,.16,.64,24,.046)]:
 fold(chest,u,center+bend*v+.025*np.sin(v*5+center*6),wid,depth,taper(v,start,end,.19))
# Short diagonal folds pinch toward the obi, not generic close stripes.
chest-=22*band(v,.18+.16*np.sin(2*pi*(u-.1))**2,.042)*edgeBand(u,.27,.145)
chest-=15*band(v,.37-.10*np.sin(4*pi*u),.045)*edgeBand(u,.25,.12)
texChest=tex('34 torso - hidden lap and folds',chest)
idx=by['Y33 Aizome'];update(idx,base='476d72',rough=.87,texture=texChest)
# Outer skirt and its seam; separate UV island from torso. V=0 waistband; V=1 hem.
skirt=246+weave-15*band(v,.0,.19)-18*band(v,.88,.09)
for center,slant,depth,width in [(.19,.09,46,.045),(.51,-.15,50,.052),(.77,.09,31,.036)]:
 fold(skirt,u,center+slant*v+.035*np.sin(v*3+center*4),width,depth,taper(v,.05,1.15,.25))
skirt-=30*band(u,.03,.045)+23*band(u,.97,.043)
skirt-=17*band(v,.78+.055*np.sin(2*pi*u),.018)
skirt+=9*band(v,.75+.055*np.sin(2*pi*u),.015)
unique(131,'Y33 Aizome','Y33 Aizome skirt',tex('34 tail hem, open wrap cloth',skirt))
# Indigo mantle: broad ink-black side and a sewn boundary; the dark back crest
# remains recognisable, never floating. Boundary stitches are intentionally sparse.
mantle=238.+weave-18*band(v,.17,.18)-20*band(v,.74,.22)
fold(mantle,u,.32+.15*v+.04*np.sin(v*6),.055,43,taper(v,.05,.95,.18));fold(mantle,u,.78-.13*v,.045,28,taper(v,.1,1.10,.17))
mantle-=35*band(u,.025,.028)+20*band(u,.985,.026);mantle+=11*band(u,.063,.027)
unique(140,'Y33 Aizome','Y33 Aizome mantle',tex('34 shoulder bias weave',mantle),base='476d72')
# Shared dark lining is deliberately solid overall, but slight selvedge and
# local fold shadows are much better than a black triangle where collars overlap.
lining=249.+weave-13*band(u,.02,.05)-14*band(u,.98,.04)-12*band(v,1,.14)
for idx in [by['Y33 Yomogi']]:update(idx,rough=.88,texture=tex('34 indigo lining',lining))
# Costume sleeves: the visible surface stops at V=.68 before the dark cuff,
# so the entire dye design is in [0.40,0.63], not hidden inside the cuff.
sleeve=246.+weave
sleeve-=30*band(v,.07,.09)+18*band(v,.60,.09)
sleeve-=17*edgeBand(u,.68,.17)
for center,lean,env,dep,wid in [(.10,.16,taper(v,.04,.7,.17),50,.046),(.40,-.18,taper(v,.07,.67,.16),37,.054),(.61,.13,taper(v,.13,.74,.16),42,.056),(.92,-.11,taper(v,.12,.63,.18),43,.04)]:
 fold(sleeve,u,center+lean*v+.035*np.sin(v*6+center*5),wid,dep,env)
# One beaten diagonal bunch at the elbow; dark on the underarm, not bright lines.
sleeve-=33*band(v,.45-.085*np.cos(2*pi*(u-.12)),.034)*(.36+.64*edgeBand(u,.0,.24))
# Folded sleeve hem, hand whip stitch, broad wave crest and reed silhouette
# rendered in a lower absorption than the shadowed cloth, not a decal colour.
dv=.594+.018*np.sin(2*pi*(u+.13))
sleeve-=24*band(v,dv,.016);sleeve+=10*band(v,dv-.019,.015)
im=Image.fromarray(np.clip(sleeve,0,255).astype(np.uint8));dd=ImageDraw.Draw(im)
def cubic(A,B,C,E):
 a,b,c,e=[np.array(p,dtype=float) for p in (A,B,C,E)]
 return [tuple(np.rint((1-t)**3*a+3*(1-t)**2*t*b+3*(1-t)*t*t*c+t**3*e).astype(int)) for t in np.linspace(0,1,28)]
def reed(cx,base,scale,lean,ink):
 d=dd
 def p(x,y):return (round(cx+(x+lean*(-y)/74)*scale),round(base+y*scale))
 d.line(cubic(p(-5,5),p(3,-10),p(13,-44),p(15,-80)),fill=ink,width=max(2,round(3.3*scale)))
 for x,y,endx,endy in [(0,-15,-20,-41),(6,-28,32,-44),(11,-40,-13,-63),(14,-55,34,-71),(15,-65,4,-83)]:
  z=p(x,y);z1=p(endx,endy);a=p((x+endx)*.51,(y+endy)*.51+5);b=p((x+endx)*.47,(y+endy)*.47-2)
  d.polygon([z,a,z1,b],fill=ink+2)
for i,(cx,sc,l) in enumerate([(8,.72,-5),(122,1.0,12),(249,.79,-13),(373,.88,9),(480,.73,4)]):
 yb=294+round(6*np.sin((cx/512+.13)*2*pi));reed(cx,yb,sc,l,182+(i%2)*8)
 dd.line(cubic((cx-45,yb-2),(cx-23,yb-20),(cx+6,yb+10),(cx+36,yb-4)),fill=206,width=2)
for k in range(0,512,14):
 yy=round((.594+.018*np.sin(2*pi*(k/511+.13)))*511);dd.line((k,yy,k+5,yy+1),fill=222,width=2)
update(by['Y33 Kasuri'],base='476d72',rough=.83,texture=tex('34 cuff - folds, reeds and sewn ledge',im))
# Back panel's old reed crest is geometry plus PNG. Dye material contrast along
# the seam, retaining the painted crest of the authored panel.
update(by['Y33 Haori back'],base='354e59',rough=.86)
# Hakama existing UV with lower valley masks matched to knife folds. Average
# luma remains dark as the screenshot references; brighter blue-grey lobe only
# on exposed faces. Broad diagonal break where knee fabric gathers.
pants=254.+weave
for center,dep,w,start,end,lean in [(.038,70,.046,.0,1.02,-.030),(.139,66,.042,.02,1.17,.025),(.259,61,.047,.10,1.17,-.055),(.379,54,.050,.22,1.14,.04),(.655,69,.048,.14,1.12,-.050),(.845,37,.035,.08,1.04,.052)]:
 fold(pants,u,center+lean*v+.028*np.sin(v*5.3+center*3),w,dep,taper(v,start,end,.19))
# A break at the kneecap rather than regular repeated parallel rails.
pants-=24*band(v,.52+.055*np.cos(2*pi*(u-.12)),.032)*(.31+.65*edgeBand(u,.23,.18))
pants-=17*band(v,.87-.035*np.cos(2*pi*u+.3),.040)*(.35+.65*edgeBand(u,.67,.23))
pants-=21*band(v,.04,.11)+15*band(v,.96,.031)
pants+=7*band(v,.935,.012)
update(by['Y33 Sumi drape'],base='414955',rough=.88,texture=tex('34 hakama, dyed fold interior and hem',pants))
# Forearm plate is leather-bound iron lacquer, matte rather than plastic shine.
# Original geometry already has three straps. Add irregular small seams at the
# physical edges and a blued iron gradient perpendicular to the strap folds.
tekko=219.+weave+27*np.sin(pi*u)**2+8*np.sin(pi*v)
tekko-=26*band(v,.11,.021)+14*band(v,.93,.03)+19*edgeBand(u,.72,.13)
update(by['Y33 Tekko'],base='535861',rough=.53,metal=.22,texture=tex('34 blued iron - bracers',tekko))
leather=222.+weave*1.8-24*band(u,.93,.055)-17*band(u,.03,.068)
leather+=12*np.cos(pi*v)**2
update(by['Y33 Kawa'],base='7b6460',rough=.72,metal=0,texture=tex('34 bound leather',leather))
obi=249.+weave-24*band(v,.06,.09)-22*band(v,.89,.081)
obi-=13*band(v,.52+.05*np.sin(2*pi*u+.4),.067)
obi+=10*band(v,.44+.044*np.sin(2*pi*u+.4),.043)
update(by['Y33 Shu'],rough=.73,texture=tex('34 woven red silk obi',obi))
# Hair bundles use U across a bundle and V from crown to tip. Individual texture
# strands vary low contrast; broader blue-black band reads at fighting distance.
hair=225.+11*np.cos(2*pi*(u-.19))**2+5*np.sin(2*pi*v+.4)+weave*.45
hair-=48*edgeBand(u,.72+.04*np.sin(v*5.8),.20)
hair-=24*band(v,.95,.17)+15*band(v,.07,.12)
for k in [.065,.34,.54,.78,.94]:
 hair-=9*edgeBand(u,k+.014*np.sin(v*7+k*13),.012)
update(by['Y33 Nureba'],base='303d50',rough=.71,texture=tex('34 ink blue hair fibers',hair))
update(by['Y33 Kuroai'],base='394a5d',rough=.69,texture=tex('34 broad hair gleam',245.-(255-hair)*.58))
# Respect original face geometry and morphs. Only UV assignment changes. A new
# cylindrical skin atlas is mapped in existing bind coordinates for skin (head);
# eyes, brows, lashes, hands and lips keep their original separate material.
def array(i):
 a=D['accessors'][i];b=D['bufferViews'][a['bufferView']];ty={5126:'<f4',5125:'<u4',5123:'<u2'}[a['componentType']];k={'VEC2':2,'VEC3':3,'VEC4':4,'SCALAR':1}[a['type']]
 return np.ndarray((a['count'],k),dtype=ty,buffer=B,offset=b.get('byteOffset',0)+a.get('byteOffset',0),strides=(b.get('byteStride',k*np.dtype(ty).itemsize),np.dtype(ty).itemsize)).copy()
def vec2(arr):
 off=buf(np.asarray(arr,dtype='<f4').tobytes(),34962);i=len(D['accessors']);D['accessors'].append({'bufferView':off,'componentType':5126,'count':len(arr),'type':'VEC2'});return i
face=source(78,by['skin']);pos=array(face['attributes']['POSITION'])
theta=np.arctan2(pos[:,0],pos[:,2]+.006)
uv=np.column_stack(((theta/(2*pi)+.5)%1,np.clip((1.715-pos[:,1])/.31,0,1)))
face['attributes']['TEXCOORD_0']=vec2(uv)
# Warm blush is neither pink makeup nor human phototexture. Broad cool side
# planes, chin shadow, neck ambient occlusion and sun-warmed cheeks.
off=wrap(u,.5);side=np.clip(abs(off)/.25,0,1)
rgb=np.empty((S,S,3),float);rgb[:]=[239,196,165]
def skinshade(mask,color):
 global rgb
 rgb=rgb*(1-mask[:,:,None])+np.array(color)[None,None,:]*mask[:,:,None]
skinshade(.65*side**1.7,[195,151,129])
skinshade(.40*band(v,.64,.095)*edgeBand(u,.5,.20),[174,123,106]) # jaw/neck transition
skinshade(.34*band(v,.80,.16),[186,139,118]) # neck beneath collar
skinshade(.44*band(v,.17,.19)*edgeBand(u,.5,.21),[252,218,189]) # forehead/bridge
skinshade(.36*band(v,.45,.105)*(edgeBand(u,.423,.040)+edgeBand(u,.577,.040)).clip(0,1),[221,151,135])
skinshade(.24*band(v,.50,.11)*edgeBand(u,.5,.052),[247,209,180])
update(by['skin'],base='ffffff',rough=.72,texture=tex('34 face and neck dye study',rgb))
# Keep dark pupils, reduce copper saturation in the eye ring/liners; no duplicate
# drawn eyes. These materials are still linked to authored eye geometry.
for name,h in [('mouth_in','96584e'),('iris_ring','513526'),('iris_dark','71462f'),('iris_mid','986640'),('pupil','242734'),('blush','d8b4a3'),('lip_shadow','ad796d')]:
 update(by[name],base=h)
D['nodes'][77].setdefault('extras',{})['materialEdition']='Aizome V34 - hand-painted cloth, temperate matte surfaces and UV face tint'
# Purge orphaned V33 texture buffers superseded here while preserving all
# original geometry, skin, morph, animation/accessor references.
usedtex=set()
def used_material(m):
 for k,v in m.get('pbrMetallicRoughness',{}).items():
  if k.endswith('Texture'):usedtex.add(v['index'])
 for k in ('normalTexture','occlusionTexture','emissiveTexture'):
  if k in m:usedtex.add(m[k]['index'])
for m in M:used_material(m)
tused=sorted(usedtex);ti={a:i for i,a in enumerate(tused)};D['textures']=[D['textures'][i] for i in tused]
for m in M:
 for k,v in m.get('pbrMetallicRoughness',{}).items():
  if k.endswith('Texture'):v['index']=ti[v['index']]
 for k in ('normalTexture','occlusionTexture','emissiveTexture'):
  if k in m:m[k]['index']=ti[m[k]['index']]
itused=sorted({t['source'] for t in D['textures']});mp={a:i for i,a in enumerate(itused)};D['images']=[D['images'][i] for i in itused]
for t in D['textures']:t['source']=mp[t['source']]
views=sorted({a['bufferView'] for a in D['accessors']}|{i['bufferView'] for i in D['images']});mp={a:i for i,a in enumerate(views)};out=bytearray();nv=[]
for i in views:
 q=D['bufferViews'][i].copy();off=q.get('byteOffset',0);out.extend(b'\0'*((-len(out))%4));q['byteOffset']=len(out);out.extend(B[off:off+q['byteLength']]);nv.append(q)
for a in D['accessors']:a['bufferView']=mp[a['bufferView']]
for i in D['images']:i['bufferView']=mp[i['bufferView']]
D['bufferViews']=nv;D['buffers'][0]['byteLength']=len(out);out.extend(b'\0'*((-len(out))%4))
js=json.dumps(D,ensure_ascii=False,separators=(',',':')).encode();js+=b' '*((-len(js))%4)
dst.write_bytes(struct.pack('<4sII',b'glTF',2,28+len(js)+len(out))+struct.pack('<II',len(js),0x4e4f534a)+js+struct.pack('<II',len(out),0x004e4942)+out)
print('V34 material',dst,dst.stat().st_size,'original geometry untouched')
