// Exercise the same startup path used by the application before and after the first frame.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {fixture} from './battle-fixture.mjs'
const text=f=>readFileSync('dist/'+f,'utf8')
const html=text('dau-may.html'),css=text('style.css')
assert(html.includes('src="arena-entry.mjs"')&&html.indexOf('arena-entry.mjs')<html.indexOf('src="pvc.mjs"'))
for(const f of ['app.js','style.css','giao-dau.html','dau-may.html','pvc.mjs','pvc.css','combat-ink.css','duel.js']){
 assert.doesNotMatch(text(f),/[·•‧∙⋅・]|\\(?:xb7|u00b7|u2022)|&(?:middot|bull|#183|#8226);/i,f)
}
const names=['dojo','bamboo','lake','bell','veranda']
async function check(query,state,i){
 const {api,all}=await fixture(query,state),image=all.vista
 assert.equal(image.src,'print-'+names[i]+'-hd.webp')
 assert.equal(image.dataset.arena,names[i])
 assert(!image.hidden)
 api.tick(50)
 assert(!image.hidden);assert.equal(image.dataset.layer,'scenic')
 // One image transitions from loading plate to native camera plate; no swap or blank.
 assert.equal(image.src,'print-'+names[i]+'-hd.webp')
}
for(const [i,id] of names.entries()){
 const path='print-'+id+'.png'
 assert(css.includes('--print:url('+path+')'))
 assert.equal(readFileSync('dist/'+path).readUInt32BE(0),0x89504e47)
 await check('',{arena:i},i)
 await check('?doi=1',{arena:i},i)
 await check('?san='+i+'&thu=7',{arena:(i+1)%5},i)
 await check('?ai='+i+'&san=0',{cleared:5},i)
}
await check('?ai=4',{cleared:1,arena:2},2)
await check('?san=99',{arena:-1},0)
console.log('Original map art, first frame and UI text passed')
