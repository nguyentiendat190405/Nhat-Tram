from pathlib import Path as P
from base64 import b64encode
import subprocess,sys,os
def read(f):return P(f).read_text(encoding='utf8')
def data(f):
 m={'woff2':'font/woff2','png':'image/png','ttf':'font/ttf','glb':'model/gltf-binary','webp':'image/webp','svg':'image/svg+xml','mp4':'video/mp4','webm':'video/webm'}[f.split('.')[-1]]
 return 'data:'+m+';base64,'+b64encode(P('dist/'+f).read_bytes()).decode()
subprocess.run(['node_modules/.bin/esbuild.cmd' if os.name=='nt' else 'node_modules/.bin/esbuild','app.js','--bundle','--define:import.meta.url=document.baseURI','--minify','--outfile=dist/app.js'],check=True)
lic='Nhất Trảm / Long Ngâm. Katana và vỏ kiếm dựng từ tài nguyên do chủ dự án cung cấp. Mẫu Ninja và kiếm mặc định của nhân vật từ https://github.com/neko-legends/neko-animator\n'+read('notices/Neko-MIT.txt')+'\n'+read('notices/Three-MIT.txt')+'\n'+read('notices/Lora-OFL.txt')+'\n'+read('notices/Inter-OFL.txt')
lic+='\n'+read('notices/barlow-semi-condensed-OFL.txt')+'\n'+read('notices/eb-garamond-OFL.txt')
lic+='\nBlade FX modules © SunneV and contributors, Eteru-ThreeJS-VFX, Apache-2.0. See eteru/LICENSE and eteru/NOTICE. https://github.com/SunneV/Eteru-ThreeJS-VFX\n'
P('dist/licenses.txt').write_text(lic,encoding='utf8')
html=read('index')
P('dist/index.html').write_text(html,encoding='utf8')
css=read('typography.css')+read('style.css')+read('ink.css')+read('rare-showcase.css')+read('rare-reveal.css')+read('asset-polish.css')+read('precision-fix.css')+read('lumina.css')
P('dist/style.css').write_text(css,encoding='utf8')
P('dist/typography.css').write_text(read('typography.css'),encoding='utf8')
import re
for f in sorted(set(re.findall(r'url\(([a-zA-Z0-9.-]+)\)',css))):
 if P('dist/'+f).exists(): css=css.replace('url('+f+')','url('+data(f)+')')
js=read('dist/app.js')
for f in ('border-09.webp','border-25.webp','border-38.webp','linh-qua.webp',*[f'ui-icon-{n}.webp' for n in range(5)],'soul.webp','n.glb','ronin.webp','dai6.glb','dai7.glb','spin6.webp','spin7.webp','dai6.webp','dai7.webp',*[f'k{n}.webp' for n in range(8)]):js=js.replace('"'+f+'"','"'+data(f)+'"')
single=html.replace('<link rel="stylesheet" href="style.css">','<style>'+css+'</style>').replace('<script src="app.js"></script>','<script>'+js.replace('</script','<\\/script')+'</script>') 

single=single.replace('</body>', '<script type="text/plain" id="licenses">'+lic+'</script></body>')
out=P(sys.argv[1]) if len(sys.argv)>1 else P('Nhat-Tram-V3.html')
out.write_text(single,encoding='utf8')

subprocess.run(['node_modules/.bin/esbuild.cmd' if os.name=='nt' else 'node_modules/.bin/esbuild','duel.js','--bundle','--format=esm','--external:./dist/rig.mjs','--minify','--outfile=dist/duel.js'],check=True)

# Live PvC uses the same rig and atlas as the choreography viewer.
subprocess.run(['node_modules/.bin/esbuild.cmd' if os.name=='nt' else 'node_modules/.bin/esbuild','rig-entry.js','--bundle','--format=esm','--minify','--outfile=dist/rig.mjs'],check=True)
from shutil import copyfile
copyfile('foley.js','dist/foley.mjs')
copyfile('wardrobe.json','dist/wardrobe.json')

copyfile('arena-environment.js','dist/arena-environment.mjs')
