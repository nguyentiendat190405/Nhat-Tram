"""Yến V35: restitch the shoulder, collar & sleeve in one bind-space pattern.
Usage: python character-art/tailor-v35.py V34.glb output.glb ; no rig/animation rewrite.
Only the garment visual meshes are replaced. Topological seam rings are reused
across both the chest/sleeve and weave/material boundaries, with common normals.
"""
import numpy as np, math, struct,json,sys,collections,io
from PIL import Image,ImageDraw
from pathlib import Path
from math import sin,cos,pi,exp,sqrt
src,dst=map(Path,sys.argv[1:3]);base=src.read_bytes();L=struct.unpack_from('<I',base,12)[0];D=json.loads(base[20:20+L]);B=bytearray(base[28+L:]);N=D['nodes'];M=D['materials'];A=D['accessors'];V=D['bufferViews']
MI={m.get('name'):i for i,m in enumerate(M)};bones={N[j]['name'].replace('mixamorig:',''):i for i,j in enumerate(D['skins'][0]['joints'])}
clip=lambda t:min(1,max(0,t))
def ease(t):t=clip(t);return t*t*(3-2*t)
def blend(a,b,t):
 d={k:a.get(k,0)*(1-t)+b.get(k,0)*t for k in set(a)|set(b)};return {k:v for k,v in sorted(d.items(),key=lambda kv:(-kv[1],kv[0]))[:4] if v>1e-8}
def wsample(keys,x):
 if x<=keys[0][0]:return keys[0][1]
 for (a,p),(b,q) in zip(keys,keys[1:]):
  if x<b:return blend(p,q,(x-a)/(b-a))
 return keys[-1][1]
def torso(y):return wsample([(.9,{'Hips':1}),(1.055,{'Hips':.35,'Spine':.65}),(1.12,{'Spine1':1}),(1.27,{'Spine2':.95,'Spine1':.05}),(1.46,{'Spine2':1})],y)
def arm(s,x):
 n='Left' if s>0 else 'Right';return wsample([(.075,{'Spine2':.83,n+'Shoulder':.17}),(.148,{'Spine2':.14,n+'Shoulder':.24,n+'Arm':.62}),(.216,{n+'Arm':1}),(.351,{n+'Arm':1}),(.407,{n+'Arm':.41,n+'ForeArm':.59}),(.455,{n+'ForeArm':1})],x)
def shoulder(x,y):return blend(torso(y),arm(1 if x>=0 else -1,abs(x)),ease((abs(x)-.043)/.127)*(.12+.88*ease((y-1.15)/.13)))
def addview(arr):
 B.extend(b'\0'*((-len(B))%4));off=len(B);B.extend(arr);V.append({'buffer':0,'byteOffset':off,'byteLength':len(arr)});return len(V)-1
def acc(arr,t,kind):
 a=np.ascontiguousarray(arr,dtype=t);v=addview(a.tobytes());V[v]['target']=34963 if kind=='SCALAR' else 34962
 d={'bufferView':v,'componentType':{'<f4':5126,'<u2':5123}[t],'count':len(a),'type':kind}
 if kind=='VEC3':d.update(min=a.min(axis=0).tolist(),max=a.max(axis=0).tolist())
 A.append(d);return len(A)-1
def arr(i):
 a=A[i];v=V[a['bufferView']];nd={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']];t={5126:'<f4',5123:'<u2',5125:'<u4',5121:'u1'}[a['componentType']];b=np.dtype(t).itemsize
 return np.ndarray((a['count'],nd),dtype=t,buffer=B,offset=v.get('byteOffset',0)+a.get('byteOffset',0),strides=(v.get('byteStride',nd*b),b))
class Cloth:
 def __init__(me):me.v=[];me.w=[];me.tris=[]
 def vert(me,v,w):me.v.append(np.array(v,dtype=float));me.w.append(w);return len(me.v)-1
 def quad(me,key,ids,uv,inv=False):
  for a,b,c in ([(0,2,1),(2,0,3)] if inv else [(0,1,2),(2,3,0)]):me.tris.append((key,[(ids[n],uv[n]) for n in (a,b,c)]))
 def export(me):
  n=np.zeros((len(me.v),3));groups=collections.defaultdict(list)
  for k,tri in me.tris:
   a,b,c=[r[0] for r in tri];d=np.cross(me.v[b]-me.v[a],me.v[c]-me.v[a]);n[[a,b,c]]+=d;groups[k].extend(tri)
  for i in range(len(n)):n[i]/=max(1e-9,np.linalg.norm(n[i]))
  for (nod,mat),face in groups.items():
   unique=list(dict.fromkeys(face));used={p:i for i,p in enumerate(unique)};ids=[p[0] for p in unique];j=[];wt=[]
   for i in ids:
    d=me.w[i];s=sum(d.values());j.append(([bones[k] for k in d]+[0]*4)[:4]);wt.append(([v/s for v in d.values()]+[0]*4)[:4])
   at={k:acc(x,ty,kind) for k,x,ty,kind in [('POSITION',[me.v[i] for i in ids],'<f4','VEC3'),('NORMAL',n[ids],'<f4','VEC3'),('TEXCOORD_0',[u for i,u in unique],'<f4','VEC2'),('JOINTS_0',j,'<u2','VEC4'),('WEIGHTS_0',wt,'<f4','VEC4')]}
   if nod not in live:
    D['meshes'].append({'name':N[nod]['name']+' V35','primitives':[]});N[nod]['mesh']=len(D['meshes'])-1;N[nod]['skin']=0;N[nod].setdefault('extras',{})['authoredGarment']=True;live.add(nod)
   D['meshes'][N[nod]['mesh']]['primitives'].append({'attributes':at,'indices':acc([used[r] for r in face],'<u2','SCALAR'),'material':MI[mat]})
live=set()
def strip(n):
 N[n].pop('mesh',None);N[n].pop('skin',None)
for i in [129,130,132,133,134,140,141,142,143]:strip(i)
# Sides of the armhole have rounded corners and are sewn directly into sleeves.
# Darts push fabric toward the supporting side instead of two intersecting tubes.
T=Cloth();K=64
spec=[(1.034,.145,.110,-.011),(1.1,.152,.122,-.012),(1.17,.160,.127,-.014),(1.22,.170,.129,-.016),(1.26,.177,.128,-.017),(1.278,.179,.126,-.019),(1.307,.181,.124,-.021),(1.339,.183,.120,-.023),(1.368,.185,.116,-.024),(1.395,.179,.108,-.026),(1.412,.150,.096,-.024),(1.429,.104,.081,-.024),(1.445,.075,.069,-.019),(1.459,.053,.053,-.017)]
lo,hi,span=4,9,9
def geom(ri,angle):
 y,rx,rz,cz=spec[ri];cs,ss=cos(angle),sin(angle);th=math.acos(min(1,abs(cs)));q=clip(th/(span*2*pi/K))
 # A level changes near the armhole corners; round its vertical span without changing the stitching order.
 if lo<=ri<=hi:y+=.024*(q*q)*cos(pi*(ri-lo)/(hi-lo))
 if ri>hi:y-=.021*(ss if ss>0 else 0)**3*ease((ri-hi)/4)
 wrinkle=(.0043*sin(4*angle+(y-1.15)*12)+.0028*cos(7*angle-(y-1.16)*13))*ease((1.43-y)/.10)
 return np.array([(rx+wrinkle)*cs,y,cz+(rz+wrinkle)*ss])
rr=[]
for ri in range(len(spec)):
 rr.append([])
 for k in range(K):
  v=geom(ri,k*2*pi/K);rr[-1].append(T.vert(v,shoulder(v[0],v[1])))
def tuv(i,k):return (k/K,i/(len(spec)-1))
for i in range(len(rr)-1):
 for k in range(K):
  if lo<=i<hi and any(abs(((k+.5-c+K/2)%K)-K/2)<span for c in (0,K//2)):continue
  kn=(k+1)%K
  T.quad((108,'Y33 Aizome'),[rr[i][k],rr[i+1][k],rr[i+1][kn],rr[i][kn]],[tuv(i,k),tuv(i+1,k),tuv(i+1,k+1),tuv(i,k+1)])
# One sleeve surface continues off each shoulder. End rings fold back around the
# opening, so a hollow cuff has a true inner lip and lining, even under high guard.
for side,ctr in [(1,0),(-1,K//2)]:
 boundary=([(lo,k) for k in range(-span,span+1)]+[(j,span) for j in range(lo+1,hi+1)]+[(hi,k) for k in range(span-1,-span-1,-1)]+[(j,-span) for j in range(hi-1,lo,-1)])
 row=[rr[j][(ctr+k)%K] for j,k in boundary]
 ring=[T.v[i] for i in row];cen=np.mean(ring,axis=0)
 angles=[math.atan2((p[1]-cen[1])/.080,(p[2]-cen[2])/.100) for p in ring]
 rings=[row];levels=[(.18,1.348,.073,.092),(.199,1.350,.075,.094),(.232,1.347,.081,.092),(.273,1.338,.087,.093),(.318,1.333,.096,.094),(.357,1.326,.104,.094),(.389,1.319,.112,.096),(.428,1.316,.116,.098),(.453,1.312,.114,.097),(.457,1.312,.112,.095),(.451,1.312,.106,.090),(.428,1.315,.101,.085)]
 for h,(xx,cy,ry,rz) in enumerate(levels):
  ry*=.88+.065*(h/11);rz*=.84+.09*(h/11)
  row=[]
  for n,(pt,ang) in enumerate(zip(ring,angles)):
   a=sin(ang);b=cos(ang);f=.0035*sin(3*ang+h*.29)+.0017*cos(5*ang-h*.34)
   q=np.array([side*(xx+.014*a*(h/11)),cy+(ry+f)*math.copysign(abs(a)**.84,a),-.040+(rz+f)*math.copysign(abs(b)**.88,b)])
   g= [.27,.66,.93,1][min(h,3)]
   p=pt*(1-g)+q*g;w=blend(T.w[rings[0][n]],arm(side,abs(p[0])),max(g*.71,ease((abs(p[0])-.149)/.096)))
   row.append(T.vert(p,w))
  rings.append(row)
 for j,(r,ss) in enumerate(zip(rings,rings[1:])):
  for k in range(len(r)):
   l=(k+1)%len(r);a=angles[k]/(2*pi)%1;b=angles[l]/(2*pi)%1
   if b-a>.5:a+=1
   if a-b>.5:b+=1
   uv0=j/(len(rings)-1)*.8;uv1=(j+1)/(len(rings)-1)*.8
   mat='Y33 Kasuri' if j<8 else ('Y33 Yomogi' if j==8 else ('Y33 Ura' if j==9 else 'Y33 Kage'))
   node={'Y33 Kasuri':106,'Y33 Yomogi':132,'Y33 Ura':133,'Y33 Kage':134}[mat]
   T.quad((node,mat),[r[k],ss[k],ss[l],r[l]],[(a,uv0),(a,uv1),(b,uv1),(b,uv0)],False)
T.export()
# Locate a point on the new chest itself for both lapels. No parallel floating
# strips: the narrow underlap ends at the crossing; all visible fabric follows
# each local body tangent down to the waist. World +Z is the actor's front.
def front(x,y):
 i=next((i for i in range(len(spec)-1) if spec[i+1][0]>=y),len(spec)-2)
 t=clip((y-spec[i][0])/(spec[i+1][0]-spec[i][0]));r=(1-t)*spec[i][1]+t*spec[i+1][1]
 a=math.acos(max(-.995,min(.995,x/r)))
 p=geom(i,a)*(1-t)+geom(i+1,a)*t
 return [x,p[1],p[2]]
P=Cloth()
# The unlined tubular collar in the prior garment exposed a black cavity when
# seen from the side. Extend the actual neckline toward the neck as a close,
# turned-over ecru facing. It tapers away at the open front rather than
# forming an even gold ring or hiding the chin.
rings=[]
for j,(scale,dy) in enumerate([(1.,-.004),(1.025,.000),(1.004,.003),(.948,.004),(.87,.001),(.83,-.004)]):
 r=[]
 for i in range(K):
  a=i/K*2*pi;q=geom(len(spec)-1,a);f=1-.62*max(0,sin(a))**3
  q[0]*=scale;q[2]=-.017+(q[2]+.017)*scale;q[1]+=dy*f
  r.append(P.vert(q,shoulder(q[0],q[1])))
 rings.append(r)
for j in range(len(rings)-1):
 for i in range(K):
  l=(i+1)%K;mat='Y33 Kinari' if j in (1,2) else 'Y33 Yomogi'
  P.quad((141,mat),[rings[j][i],rings[j+1][i],rings[j+1][l],rings[j][l]],[(i/K,j/5),(i/K,(j+1)/5),((i+1)/K,(j+1)/5),((i+1)/K,j/5)])
# Crossed undershirt set under BOTH facings; skin must never show through the
# centre of the garment. The wedge is a cool, matte contrasting fabric, not
# a bright triangular plate; the contour is defined by the outer collar seam.
slopes=[]
for j in range(23):
 t=j/22;y=1.298+.153*t
 l=np.interp(y,[1.298,1.317,1.368,1.420,1.459],[.002,-.006,-.035,-.048,-.032])
 h=np.interp(y,[1.298,1.314,1.368,1.420,1.459],[.005,.016,.041,.055,.034]);r=[]
 for k in range(15):
  u=k/14;x=l+(h-l)*u;v=front(x,y);v[2]+=.0025;r.append(P.vert(v,shoulder(x,v[1])))
 slopes.append(r)
for j in range(22):
 for k in range(14):
  P.quad((130,'Y33 Ura'),[slopes[j][k],slopes[j][k+1],slopes[j+1][k+1],slopes[j+1][k]],[(k/14,j/22),((k+1)/14,j/22),((k+1)/14,(j+1)/22),(k/14,(j+1)/22)])
def collar(ys,xs,widths,under=False):
 rows=[]
 for j in range(41):
  t=j/40;y=np.interp(t,np.linspace(0,1,len(ys)),ys);cx=np.interp(t,np.linspace(0,1,len(xs)),xs);w=np.interp(t,np.linspace(0,1,len(widths)),widths)
  r=[]
  for u in [-1,-.86,-.73,-.62,.64,.89,1]:
   x=cx+w*u;p=front(x,y);p[2]+=(.003 if under else .005)+.0035*(1-u*u);r.append(P.vert(p,shoulder(x,p[1])))
  rows.append(r)
 for j in range(len(rows)-1):
  for k in range(6):
   mat='Y33 Yomogi' if k in (0,5) else ('Y33 Kinari' if k==1 else 'Y33 Ura' if k==2 else 'Y33 Haori back')
   P.quad((130,mat),[rows[j][k],rows[j][k+1],rows[j+1][k+1],rows[j+1][k]],[(k/6,j/40),((k+1)/6,j/40),((k+1)/6,(j+1)/40),(k/6,(j+1)/40)],True)
collar([1.459,1.420,1.368,1.317,1.285],[-.032,-.048,-.035,-.006,.015],[.006,.016,.020,.020,.011],True)
collar([1.459,1.42,1.368,1.314,1.258,1.19,1.137],[.034,.055,.041,.016,-.022,-.070,-.104],[.006,.017,.020,.024,.025,.026,.019])
P.export()
# Ink stencil on upper back, painted directly into the chest UV rather than
# another hovering triangle patch. A reserved satin seam leans into the waist.
m=M[MI['Y33 Aizome']]['pbrMetallicRoughness'];ti=D['textures'][m['baseColorTexture']['index']]['source'];v=V[D['images'][ti]['bufferView']];off=v.get('byteOffset',0)
im=Image.open(io.BytesIO(B[off:off+v['byteLength']])).convert('RGB')
# Asymmetric overdyed back yoke follows the sewn surface (no extra floating
# panel). The broken-circle reeds are much wider here to read from rear camera.
xy=np.asarray(im,dtype=float);py,px=np.mgrid[0:512,0:512];u=px/512;v=py/512
smooth=lambda t: np.clip(t,0,1)**2*(3-2*np.clip(t,0,1))
sides=smooth((u-.516)/.090)*smooth((.99-u)/.074)
bottom=.30+.37*(u-.52)+.033*np.cos((u-.60)*9)
cloth=smooth((v-bottom)/.035)*sides
xy*=1-cloth[:,:,None]*np.array([.24,.20,.14])
xy+=np.exp(-((v-bottom-.018)/.005)**2)[:,:,None]*sides[:,:,None]*7
im=Image.fromarray(np.uint8(np.clip(xy,0,255)));d=ImageDraw.Draw(im)
cx,cy=384,336
d.arc((cx-32,cy-32,cx+32,cy+32),25,156,fill=(235,242,237),width=3);d.arc((cx-32,cy-32,cx+32,cy+32),203,318,fill=(225,237,230),width=3)
for ax,ay,bx,by in [(cx-12,cy+23,cx-17,cy-11),(cx-9,cy+22,cx+7,cy-25),(cx-8,cy+18,cx+22,cy-9)]:
 d.polygon([(ax,ay),(int((ax+bx)/2-3),int((ay+by)/2)),(bx,by),(int((ax+bx)/2+2),int((ay+by)/2+3))],fill=(239,245,238))
buf=io.BytesIO();im.save(buf,'PNG',optimize=True);D['images'][ti]['bufferView']=addview(buf.getvalue())
# Tailored lees: take excess fullness out of the lower outside of each leg. The
# knee, foot, and cloth weights, tracks and skirt overlap are entirely retained.
for nd in [104,127,128]:
 for p in D['meshes'][N[nd]['mesh']]['primitives']:
  a=p['attributes']['POSITION'];q=arr(a);x,y,z=q.T.copy();s=1 if nd==128 else -1;t=np.clip((.64-y)/.48,0,1);cx=s*(.075+.080*np.clip((1.025-y)/.866,0,1));cz=.005-.054*np.clip((1.025-y)/.866,0,1)
  q[:,0]=cx+(x-cx)*(1-.21*t);q[:,2]=cz+(z-cz)*(1-.13*t)
  norm=arr(p['attributes']['NORMAL']);norm[:,0]/=(1-.21*t);norm[:,2]/=(1-.13*t);norm[:]/=np.maximum(1e-5,np.linalg.norm(norm,axis=1,keepdims=True))
  A[a].update(min=q.min(axis=0).tolist(),max=q.max(axis=0).tolist());del q,norm
# Collapse the two protruding crown spikes into a short swept bunch, below the
# tight loop. Other tapered locks and the facial envelope are preserved.
for nd in (100,139):
 for p in D['meshes'][N[nd]['mesh']]['primitives']:
  a=p['attributes']['POSITION'];q=arr(a);x,y,z=q.T.copy();t=np.clip((y-1.713)/.029,0,1)*np.clip((-z-.034)/.04,0,1)
  q[:,0]=x*(1-.51*t);q[:,2]=z+.018*t;q[:,1]=y-.013*t;A[a].update(min=q.min(axis=0).tolist(),max=q.max(axis=0).tolist());del q
# A tied, folded half-tail, not a sphere: swept fibre bundles converge under
# two thin red wraps at the nape then fold back toward the crown. Asymmetric
# silhouette readable in profile, the front face stays completely clear.
hairnode=len(N);N[77]['children'].append(hairnode);N.append({'name':'Chonmage bound half-tail'})
H=Cloth();Q=20
def tuft(path,w,depth,colour,back=False):
 rows=[];vec=np.array(path);tt=np.linspace(0,1,len(path))
 for j,t in enumerate(np.linspace(0,1,25)):
  v=np.array([np.interp(t,tt,vec[:,i]) for i in range(3)]);tangent=vec[min(len(vec)-1,np.searchsorted(tt,t,side='right'))]-vec[max(0,min(len(vec)-2,np.searchsorted(tt,t,side='right')-1))];tangent/=np.linalg.norm(tangent)+1e-9
  cross=np.cross(tangent,[1.,0,0]);cross/=np.linalg.norm(cross)+1e-9;wide=np.cross(cross,tangent);r=[]
  for k in range(Q):
   a=2*pi*k/Q;p=v+wide*(cos(a)*np.interp(t,tt,w))+cross*(sin(a)*np.interp(t,tt,depth));r.append(H.vert(p,{'Head':1}))
  rows.append(r)
 for j in range(len(rows)-1):
  for k in range(Q):
   l=(k+1)%Q;mat='Y33 Kuroai' if colour=='Y33 Nureba' and k in (3,4,8) else colour
   H.quad((hairnode,mat),[rows[j][k],rows[j+1][k],rows[j+1][l],rows[j][l]],[(k/Q,j/24),(k/Q,(j+1)/24),((k+1)/Q,(j+1)/24),((k+1)/Q,j/24)])
tuft([(0.,1.680,-.065),(0.,1.700,-.092),(.001,1.724,-.114),(.004,1.740,-.112),(.005,1.747,-.092),(.004,1.736,-.076),(.001,1.730,-.071)],[.022,.021,.029,.029,.024,.018,.005],[.019,.018,.022,.019,.016,.009,.003],'Y33 Nureba')
for j in (0,1):
 y=1.700+j*.006;z=-.092-j*.005;tuft([(0.,y-.0019,z+.002),(0.,y,z),(.0001,y+.0019,z-.002)],[.0245]*3,[.0225]*3,'Y33 Shu')
H.export();N[hairnode]['extras']['artSurface']='bound half-tail at crown'
N[77]['extras']['tailoringEdition']='V35 seamless yoke, inset wrap collar, folded hair and tailored gussets'
# Keep legacy node identities (including every bone, marker and animation);
# exclude unreferenced old visual meshes and texture payload via full repack.
meshes=sorted({n['mesh'] for n in N if 'mesh'in n});mi={v:i for i,v in enumerate(meshes)}
for n in N:
 if 'mesh'in n:n['mesh']=mi[n['mesh']]
D['meshes']=[D['meshes'][v] for v in meshes]
used={v for m in D['meshes'] for p in m['primitives'] for v in [p['indices'],*p['attributes'].values(),*(v for ts in p.get('targets',[]) for v in ts.values())]};used.update(v[k] for a in D['animations'] for v in a['samplers'] for k in ['input','output']);used.update(sk['inverseBindMatrices'] for sk in D['skins']);used=sorted(used);ix={v:i for i,v in enumerate(used)}
for m in D['meshes']:
 for p in m['primitives']:
  p['indices']=ix[p['indices']];p['attributes']={k:ix[v] for k,v in p['attributes'].items()}
  for t in p.get('targets',[]):
   for k in list(t):t[k]=ix[t[k]]
for a in D['animations']:
 for v in a['samplers']:
  for k in ['input','output']:v[k]=ix[v[k]]
for s in D['skins']:s['inverseBindMatrices']=ix[s['inverseBindMatrices']]
D['accessors']=[A[i] for i in used];usedv=sorted({a['bufferView'] for a in D['accessors']}|{im['bufferView'] for im in D['images']});ix={v:i for i,v in enumerate(usedv)};out=bytearray();views=[]
for i in usedv:
 v=dict(V[i]);off=v.get('byteOffset',0);out.extend(b'\0'*((-len(out))%4));v['byteOffset']=len(out);out.extend(B[off:off+v['byteLength']]);views.append(v)
for a in D['accessors']+D['images']:a['bufferView']=ix[a['bufferView']]
D['bufferViews']=views;D['buffers'][0]['byteLength']=len(out);out.extend(b'\0'*((-len(out))%4));js=json.dumps(D,ensure_ascii=False,separators=(',',':')).encode();js+=b' '*((-len(js))%4)
dst.write_bytes(struct.pack('<4sII',b'glTF',2,28+len(js)+len(out))+struct.pack('<II',len(js),0x4e4f534a)+js+struct.pack('<II',len(out),0x004e4942)+out);print(dst,len(out)+28+len(js))
