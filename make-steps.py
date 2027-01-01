from motion import *
import sys
from pathlib import Path
out=Path(sys.argv[1])
table={}
keep=[0,1,2,3,4,5,7,8,9,10,36,37,38,39,31,32,33,34,60,61,62,63,85]
def motion(name,f=0,lat=0):
 frames=[]
 step=name.startswith('go')
 for i in range(24 if step else 40):
  u=i/(24 if step else 40)
  b=2*pi*u
  air=sin(b);rise=-cos(b*2)
  if step:
   height=.679-.006*abs(lat)+.011*rise
   body=[0,height,0,39-4*cos(b)+3*lat,31+f*6+1.5*rise,-24+6*cos(b)-5*lat,-4*lat,
    -.16+.025*sin(b)+lat*.056,.218-.008*rise+.013*cos(b),.472+.017*cos(b)-.035*f,
    67+f*4+sin(b-.83)*3,9+2*sin(b+.6)-lat*4,5+cos(b)*3,0,-7-2*f,.4*sin(b)]
  else:
   v=1 if name=='rest' else -1
   height=.705+.011*air-.002*cos(2*b)
   body=[0,height,0,40+2*cos(b),30-1.18*air+v*1.5,-23-1.7*cos(b),-2+v,
    -.157+.012*cos(b)-.012*v,.222+.007*sin(b-.4)+v*.017,.464+.011*sin(b+1.1)+v*.015,
    67+v*4-1.76*sin(b-.45),9+1.35*cos(b)+v*1.7,4.6+1.8*cos(b),0,-7+sin(b)*.6,-1.5]
  ft=[]
  for j,d in enumerate([[.147,.101,-.414,37,0,0],[-.137,.101,.342,-5,0,0]]):
   lift=0
   if step:
    q=(u+.5*j)%1
    # first half of the cycle supports the body while the other foot recovers
    swing=max(0,2*q-1)
    lift=sin(pi*swing)**2
    pitch=sin(pi*2*swing)*lift
    stride=.312-.072*abs(lat)
    off=stride*(.5-q*2+2*(swing-sin(2*pi*swing)/(2*pi)))
    d[2]+=off*f
    d[0]+=off*lat
    d[1]+=.067*lift
    d[4]+=pitch*13*f
    d[3]+=lift*(4*lat-3*f)
   if j==0:
    d[1]+=.022
    d[4]+=8
   ft.append(d)
  k=key(body,*ft)
  loc=solve(k,name,u)
  frames.append([height]+[round(float(x),6) for j in keep for x in R.from_matrix(loc[j]).as_quat()])
 table[name]=frames
motion('rest');motion('watch')
for i in range(8):motion('go'+str(i),cos(i*pi/4),sin(i*pi/4))
names=[nodes[i]['name'].replace(':','') for i in keep]
print(dict(errs),dict(gaps))
out.write_text('export const joints='+json.dumps(names)+', cycles='+json.dumps(table,separators=(',',':'))+'\n')
