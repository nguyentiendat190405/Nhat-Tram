"""Original procedural fluid study: buoyant billow, folded wash, copper cinder, dry sumi strike.
No source images or trained models. Fully transparent at every cell boundary."""
import numpy as np
from PIL import Image
import math
N=96
rows=[['#313943','#8e9b9f','#e5e4d6'],['#243e3a','#66856f','#e4e7bc'],['#29394f','#7597a8','#dde2d4'],['#612c36','#ad5c55','#ffce98'],['#714228','#c58c50','#ffe5ac'],['#44364b','#96819c','#eddae0'],['#422e31','#ab6343','#ffcc88'],['#304652','#8baab3','#eff2df']]
yy,xx=np.mgrid[0:N,0:N];x=(xx+.5)/N*2-1; y=(yy+.5)/N*2-1
def noise(x,y,n,s):
 rng=np.random.default_rng(s);g=rng.random((n+1,n+1));X=np.mod(x*n,n);Y=np.mod(y*n,n);a=X.astype(int);b=Y.astype(int);f=X-a;h=Y-b;f=f*f*(3-2*f);h=h*h*(3-2*h);return ((1-f)*g[b,a]+f*g[b,a+1])*(1-h)+((1-f)*g[b+1,a]+f*g[b+1,a+1])*h
def sm(a,b,x):
 t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def blend(cols,v):
 c=np.array([[int(s[1+i:3+i],16) for i in (0,2,4)] for s in cols])
 return ((1-np.minimum(1,2*v))[...,None]*c[0]+(1-np.abs(2*v-1))[...,None]*c[1]+np.maximum(0,2*v-1)[...,None]*c[2])
atlas=Image.new('RGBA',(N*8,N*8))
for j in range(8):
 s=441+j*29;phase=j*.86
 X=x*.60+.50;Y=y*.58+.5
 wind=noise(X,Y,3,s); lift=noise(X,Y,3,s+1)
 X=X+.07*np.sin(3*y+phase)+.15*(wind-.5);Y=Y+.13*(lift-.5)+.06*np.sin(3*x-phase)
 fb=lambda xx,yy: .52*noise(xx,yy,4,s+3)+.26*noise(xx,yy,8,s+4)+.135*noise(xx,yy,16,s+5)+.085*noise(xx,yy,32,s+6)
 d=fb(X,Y);R=np.hypot(x,y);slope=fb(X+.009,Y+.015)-fb(X-.009,Y-.015)
 # local curls roll under themselves, giving irregular shell-like light and shadow.
 a=(.80+.22*np.sin(3*np.arctan2(y,x)+phase)*sm(.16,.62,R)-R)*1.12+.54*(d-.54)
 alpha=sm(.02,.47,a)*sm(.01,.34,d)*sm(1,.84,np.max(np.abs([x,y]),axis=0))
 fleck=noise(X,Y,32,s+8);alpha*=.67+.33*fleck
 light=np.clip(.45+1.55*(d-.5)-2.7*slope-.18*y+.12*np.cos(2.2*x+4.8*y+phase),0,1)
 for i,row in enumerate(rows):
  ar=np.dstack((blend(row,light),alpha*255)).astype('uint8');atlas.paste(Image.fromarray(ar),(N*j,N*i))
atlas.save('dist/ink-billows.webp',quality=78,method=6)
