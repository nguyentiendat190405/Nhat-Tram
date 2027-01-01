// A bounded metre-space wake. No changes to wave identity or collision data.
// Sample after swept contacts, not in requestAnimationFrame. Splits, returns
// and a reflected spell each have a separate stream.
const history=new WeakMap(),N=40
export function recordFront(w){
 const turn=!!(w.returned||w.backstroke)
 let h=history.get(w)
 if(!h||turn!==h.turn){
  h={turn,n:0,head:-1,p:new Float32Array(N*4)}
  history.set(w,h)
 }
 const k=((h.head+1)%N);h.head=k
 h.n=Math.min(N,h.n+1)
 const p=h.p,i=k*4
 p[i]=w.x;p[i+1]=w.z;p[i+2]=w.ux;p[i+3]=w.uz
}
export function wakeOf(w){return history.get(w)}
export function wakeAt(h,t,side,y,v){
 const u=Math.min(1,Math.max(0,t))*(h.n-1),j=Math.floor(u),a=(N+h.head-j)%N*4,b=(a+4*N-4)%(4*N)
 const p=h.p,f=u-j
 const x=p[a]+(p[b]-p[a])*f,z=p[a+1]+(p[b+1]-p[a+1])*f
 const dx=p[a+2]+(p[b+2]-p[a+2])*f,dz=p[a+3]+(p[b+3]-p[a+3])*f
 return v.project(x-side*dz,z+side*dx,y)
}
