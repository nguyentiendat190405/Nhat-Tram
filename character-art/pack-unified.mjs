// Usage: run bake-unified for each of the 22 pages into a scratch directory,
// then node character-art/pack-unified.mjs <scratch>. Rebundle rig and duel.
import {readFileSync,writeFileSync,copyFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import steps from '../dist/step-atlas.mjs'
const dir=process.argv[2],frames=JSON.parse(readFileSync('frames.json'))
const pages={...frames,...steps}
for(const [name,old] of Object.entries(pages)){
 const rows=JSON.parse(readFileSync(dir+'/'+name+'.json'))
 assert.equal(rows.length,old.length)
 assert(readFileSync(dir+'/'+name+'.webp').length>100000)
 for(const [i,rec] of rows.entries()){
  assert.deepEqual(rec.slice(6),old[i].slice(6))
  assert(rec[2]>0&&rec[3]>0&&rec[2]<=648&&rec[3]<=648)
 }
 const book=name.startsWith('steps')?steps:frames
 book[name]=rows
}
for(const name of Object.keys(pages))copyFileSync(dir+'/'+name+'.webp','dist/'+name+'.webp')
writeFileSync('frames.json',JSON.stringify(frames))
writeFileSync('dist/step-atlas.mjs','export default '+JSON.stringify(steps)+'\n')
console.log(Object.values(frames).flat().length,'duel frames +',Object.values(steps).flat().length,'stance frames')
