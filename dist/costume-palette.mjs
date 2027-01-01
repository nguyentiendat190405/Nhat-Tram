// Garment dyes on cloned materials, shared by the actual GL and scanline paths.
// slot 0 deliberately remains ink/pine rather than literally black: at a distance
// a black kosode and hakama merged on several maps.
const palette=[
 ['#42869a','#294b66','#779a99','#30343f','#3c4155','#e33943','#dfcca6'],
 ['#fff8de','#75878a','#f0e9ce','#484851','#646774','#109992','#f0e6c8'],
 ['#22a085','#3c5855','#8ca98c','#394341','#536057','#ffcb75','#e4cf9f'],
 ['#a172cf','#54377d','#dcb7fa','#403b48','#56515e','#f3a4db','#ead0bb'],
 ['#cf3846','#702135','#ed7066','#333745','#3c3e4c','#ffb138','#dfc3a3'],
 ['#487dd1','#3f5569','#8ca7bb','#303946','#47576a','#8cecf5','#e2d9b9']
]
const names={'Y33 Aizome':0,'Y33 Aizome skirt':0,'Y33 Aizome mantle':0,'Y33 Kasuri':0,'Y33 Haori back':1,'Y33 Yomogi':1,'Y33 Ura':2,'Y33 Sumi':3,'Y33 Hida':4,'Y33 Shu':5,'Y33 Kinari':6}
export function applyCostumePalette(model,slot=0){
 const swatch=palette[slot]||palette[0]
 model.traverse(o=>{
  if(!o.isMesh||!o.material)return
  const m=o.material,i=names[m.name]
  if(i!==undefined)m.color.set(swatch[i])
 })
}

export const atlasDyes=(slot=0)=>{const c=palette[slot]||palette[0];return [c[0],c[5]]}
