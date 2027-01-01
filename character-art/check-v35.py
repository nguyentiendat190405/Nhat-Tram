"""Check actual shipped character: a closed, weighted shoulder seam (not just a rest-pose overlap).
Use alongside verify_glb.py for immutable clip channels and weapon markers.
"""
import sys,struct,json
import numpy as np
from pathlib import Path
p=Path(sys.argv[1] if len(sys.argv)>1 else 'dist/yen-v33.glb');b=p.read_bytes();n=struct.unpack_from('<I',b,12)[0];D=json.loads(b[20:20+n]);B=b[28+n:];N=D['nodes']
def arr(i):
 a=D['accessors'][i];v=D['bufferViews'][a['bufferView']];t={5123:'<u2',5126:'<f4',5125:'<u4',5121:'u1'}[a['componentType']];k={'VEC3':3,'VEC4':4,'SCALAR':1}[a['type']];item=np.dtype(t).itemsize
 return np.ndarray((a['count'],k),t,B,v.get('byteOffset',0)+a.get('byteOffset',0),(v.get('byteStride',k*item),item))
def shared(nd):
 result={}
 for p in D['meshes'][N[nd]['mesh']]['primitives']:
  a=p['attributes'];q,w,j,m=[arr(a[k]) for k in ['POSITION','WEIGHTS_0','JOINTS_0','NORMAL']]
  for i,v in enumerate(q):result[tuple(v)]=(w[i].tobytes(),j[i].tobytes(),m[i].tobytes())
 return result
assert 'V35' in N[77]['extras']['tailoringEdition']
a,c=shared(108),shared(106);seam=set(a)&set(c)
assert len(seam)==92,len(seam)
assert all(a[v]==c[v] for v in seam),'a sewn vertex is detached under animation or has a discontinuous normal'
assert all(sum(v[0]*s>0 for v in seam)==46 for s in (-1,1))
print('92/92 shoulder stitches share exact position, skin joint indices, weights and smooth normals; 46 each side.')
