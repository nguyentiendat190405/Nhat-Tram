// One on-press/on-release resource law for humans, CPU and local versus.
export const KI=Object.freeze({cap:100,seconds:2.2,telegraph:.45,interrupt:20,guard:8,parry:18,evade:10,clash:12})
export const gain=(a,d)=>{const n=(a.ki??0)+d;a.ki=n>=KI.cap-1e-8?KI.cap:Math.max(0,n)}
export const primed=a=>a.state==='charge'&&a.t+1e-9>=KI.telegraph&&a.ki>=KI.cap-1e-6
