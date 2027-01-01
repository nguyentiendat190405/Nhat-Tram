// Use the actual two renderer entry points, not the previous rig name. Classic
// Giao Đấu is a separate mode; do not repurpose its model as a fallback here.
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const rendererFile=new URL('./dist/actors.mjs',import.meta.url)
const actor=readFileSync(rendererFile,'utf8')
const models=Array.from(actor.matchAll(/GLTFLoader\(\)\.loadAsync\(['"]([^'"]+\.glb)['"]\)/g),m=>m[1])
assert(models.length>=2,'both WebGL and software must name an actual fighter')
assert.equal(new Set(models).size,1,'two production render paths must agree on the fighter under test')
export const productionFighter=new URL('./'+models[0],rendererFile)
