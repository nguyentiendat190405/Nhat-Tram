// Fixtures for projectile/animation tests which start at the point of release.
// Intentionally NOT part of the shipped game. Full control flow is in charge-law-check.
import assert from 'node:assert/strict'
export function readyCast(m,move={},id=0){
 const a=m.pair[id];m.input('r',move,id)
 assert.equal(a.state,'charge','fixture must start from valid initial charge')
 a.ki=100;a.t=.46
 assert.equal(m.release('r',move,id),true,'release must pass live casting rules')
}
