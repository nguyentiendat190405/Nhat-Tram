const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const code=fs.readFileSync('app.js','utf8'), css=fs.readFileSync('style.css','utf8');
const slice=(a,b)=>code.slice(code.indexOf(a),code.indexOf(b));
const box={localStorage:{getItem(){return null}}};vm.createContext(box);
vm.runInContext(slice('const catalog','function gift()')+slice('const trials=','function pathGate')+'\nthis.maps=arenas;this.chapters=trials;',box);
assert.equal(box.maps.length,5);assert.equal(new Set(box.maps.map(x=>x[0])).size,5);
assert.equal(new Set(box.chapters.map(x=>x.arena)).size,5);
for(let i=0;i<5;i++){
 assert.equal(box.normalizeProgress({arena:i}).arena,i);
 assert.equal(box.chapters[i].arena,box.maps[i][0]);
 assert.equal(box.chapters[i].name,box.maps[i][1]);
 const id=box.maps[i][0];const match=css.match(new RegExp('\\[data-map="'+id+'"\\] #scenery\\{background-image:url\\((print-[^)]*)\\)\\}'));
 assert.ok(match);assert.equal(match[1],'print-'+id+'-hd.webp');assert.ok(fs.statSync('dist/'+match[1]).size>100000);
}
for(const arena of [-1,5,99,1.5,'4',null])assert.equal(box.normalizeProgress({arena}).arena,0);
const visual=fs.readFileSync('arena-environment.js','utf8').replaceAll('export ','')+'\nthis.look=arenaLook;';vm.runInContext(visual,box);
let calls=0;const gradient={addColorStop(){}};
const c=new Proxy({createRadialGradient(){calls++;return gradient}}, {get(o,k){if(k in o)return o[k];return (...args)=>{for(const a of args)if(typeof a==='number')assert.ok(Number.isFinite(a));calls++}}});
for(const [map] of box.maps){assert.ok(box.look[map]);for(const [w,h] of [[1920,1080],[360,800],[844,390]]){const game={clock:0},actors=[{x:-1,dir:1,st:'step'},{x:1,dir:-1,st:'slide'}];for(let j=0;j<120;j++){game.clock=j/60;actors[0].x+=.04;actors[1].x-=.025;box.drawArenaAir(c,map,1000*j/60,w,h);box.drawArenaWater(c,map,game,actors,x=>w/2+x*40,.81,w/6.6,w,h)} }}
console.log('OK 5 unique map/chapters, saved selection, assets, visual math at 3 viewports:',calls,'canvas operations');
