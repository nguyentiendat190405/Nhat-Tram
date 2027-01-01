"""Prove V34 is texture/material-only; all original mesh data (incl morph targets),
node transformations, skin and animation arrays byte identical except face UV.
"""
import sys,struct,json,hashlib
from pathlib import Path
import numpy as np
def read(p):
 b=Path(p).read_bytes();magic,ver,size=struct.unpack_from('<4sII',b);assert (magic,ver,size)==(b'glTF',2,len(b));i,t=struct.unpack_from('<II',b,12);d=json.loads(b[20:20+i]);n,t=struct.unpack_from('<II',b,20+i);assert t==0x004e4942;return d,b[28+i:28+i+n],hashlib.sha256(b).hexdigest()
A,a,_=read(sys.argv[1]);D,b,sha=read(sys.argv[2])
def accessor(d,blob,i):
 acc=d['accessors'][i];v=d['bufferViews'][acc['bufferView']];t={5126:'<f4',5125:'<u4',5123:'<u2',5121:'u1',5122:'<i2',5120:'i1'}[acc['componentType']];k={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[acc['type']];item=np.dtype(t).itemsize
 return np.ndarray((acc['count'],k),dtype=t,buffer=blob,offset=v.get('byteOffset',0)+acc.get('byteOffset',0),strides=(v.get('byteStride',k*item),item))
same=lambda i,j:np.array_equal(accessor(A,a,i),accessor(D,b,j))
assert len(A['nodes'])==len(D['nodes'])
for i,(x,y) in enumerate(zip(A['nodes'],D['nodes'])):
 x=x.copy();y=y.copy();x.pop('extras',None);y.pop('extras',None);assert x==y,(i,x,y)
assert A['skins']==D['skins'];assert same(A['skins'][0]['inverseBindMatrices'],D['skins'][0]['inverseBindMatrices'])
head=A['nodes'][78]['mesh'];counts={'triangles':0,'primitives':0,'accessors_identical':0,'uv_exceptions':0}
for i,(m,n) in enumerate(zip(A['meshes'],D['meshes'])):
 assert len(m['primitives'])==len(n['primitives'])
 for x,y in zip(m['primitives'],n['primitives']):
  assert same(x['indices'],y['indices']);counts['triangles']+=A['accessors'][x['indices']]['count']//3;counts['primitives']+=1
  assert set(x['attributes'])==set(y['attributes'])
  for k in x['attributes']:
   if k=='TEXCOORD_0' and i==head and A['materials'][x['material']]['name']=='skin':
    q=accessor(D,b,y['attributes'][k]);assert np.isfinite(q).all() and q.min()>=0 and q.max()<=1
    counts['uv_exceptions']+=1;continue
   assert same(x['attributes'][k],y['attributes'][k]),(i,k);counts['accessors_identical']+=1
  for a0,a1 in zip(x.get('targets',[]),y.get('targets',[])):
   assert a0.keys()==a1.keys()
   for k in a0:assert same(a0[k],a1[k]);counts['accessors_identical']+=1
assert counts['uv_exceptions']==1
assert A['animations']==D['animations']
for x in A['animations']:
 for s in x['samplers']:assert same(s['input'],s['input']) and same(s['output'],s['output'])
print(json.dumps({'sha256':sha,'bytes':Path(sys.argv[2]).stat().st_size,'nodes_unchanged':len(D['nodes']),'joints_unchanged':len(D['skins'][0]['joints']),'animation_channels_unchanged':sum(len(x['channels']) for x in D['animations']),'embedded_textures':len(D['images']),**counts},indent=2))
