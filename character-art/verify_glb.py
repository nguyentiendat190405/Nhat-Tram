"""Verify actual GLB container and binary skin/animation compatibility, not file naming."""
import sys,struct,json,hashlib
from pathlib import Path
import numpy as np
def parse(path):
 b=Path(path).read_bytes();magic,ver,size=struct.unpack_from('<4sII',b);assert(magic,ver,size)==(b'glTF',2,len(b))
 n,t=struct.unpack_from('<II',b,12);assert t==0x4e4f534a;d=json.loads(b[20:20+n]);length,t=struct.unpack_from('<II',b,20+n);assert t==0x004e4942 and 28+n+length==len(b);return d,b[28+n:],hashlib.sha256(b).hexdigest()
A,a,_=parse(sys.argv[1]);D,b,h= parse(sys.argv[2])
def arr(doc,buf,i):
 info=doc['accessors'][i];v=doc['bufferViews'][info['bufferView']];ty={5126:'<f4',5125:'<u4',5123:'<u2',5121:'u1',5122:'<i2',5120:'i1'}[info['componentType']];cols={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[info['type']];sz=np.dtype(ty).itemsize;offset=v.get('byteOffset',0)+info.get('byteOffset',0);assert v['byteOffset']+v['byteLength']<=len(buf)
 return np.ndarray((info['count'],cols),dtype=ty,buffer=buf,offset=offset,strides=(v.get('byteStride',cols*sz),sz))
assert [n['name'] for n in D['nodes'][:len(A['nodes'])]]==[n['name'] for n in A['nodes']]
assert A['skins'][0]['joints']==D['skins'][0]['joints']
def valuesame(i,j):assert np.array_equal(arr(A,a,i),arr(D,b,j))
valuesame(A['skins'][0]['inverseBindMatrices'],D['skins'][0]['inverseBindMatrices'])
bones=set(A['skins'][0]['joints']); markers=[i for i,n in enumerate(A['nodes']) if n['name'] in ('Socket_Katana','Katana','Edge_Start','Edge_End')]
for i in bones|set(markers):
 assert A['nodes'][i]==D['nodes'][i],A['nodes'][i]['name']
assert len(A['animations'])==len(D['animations'])
clips=[]
for old,new in zip(A['animations'],D['animations']):
 assert old['name']==new['name'] and old['channels']==new['channels']
 for x,y in zip(old['samplers'],new['samplers']):
  assert x.get('interpolation','LINEAR')==y.get('interpolation','LINEAR');valuesame(x['input'],y['input']);valuesame(x['output'],y['output'])
 clips.append([new['name'],len(new['channels'])])
added=[n for n in D['nodes'] if n.get('extras',{}).get('authoredGarment') and 'mesh' in n];worst=0;tri=vert=0
for n in added:
 for p in D['meshes'][n['mesh']]['primitives']:
  pts=arr(D,b,p['attributes']['POSITION']);norm=arr(D,b,p['attributes']['NORMAL']);wt=arr(D,b,p['attributes']['WEIGHTS_0']);ix=arr(D,b,p['attributes']['JOINTS_0']);f=arr(D,b,p['indices']).ravel()
  assert np.isfinite(pts).all() and np.isfinite(norm).all() and np.isfinite(wt).all() and wt.min()>=0 and ix.max()<len(bones)
  worst=max(worst,float(np.max(np.abs(wt.sum(axis=1)-1))));assert worst<1e-5,(n['name'],worst)
  assert len(f)%3==0 and f.max()<len(pts)
  tri+=len(f)//3;vert+=len(pts)
isv34=bool(D['nodes'][77].get('extras',{}).get('materialEdition'))
expected_names=['34 hakama, dyed fold interior and hem','34 cuff - folds, reeds and sewn ledge','Hand-dyed haori back; three reed mon'] if isv34 else ['Undyed hakama, broad falling creases','Kasuri cuff, original reed and stream painting','Hand-dyed haori back; three reed mon']
ims=[im['name'] for im in D['images'] if im.get('name','') in expected_names]
assert len(ims)==3;assert all('uri' not in i for i in D['images'])
print(json.dumps({'sha256':h,'bytes':Path(sys.argv[2]).stat().st_size,'compatible_joint_nodes':len(bones),'marker_nodes_unchanged':len(markers),'original_animations_bitwise_unchanged':clips,'new_clothing_vertices':vert,'new_clothing_triangles':tri,'max_skin_weight_error':worst,'embedded_original_textiles':ims},indent=2,ensure_ascii=False))
