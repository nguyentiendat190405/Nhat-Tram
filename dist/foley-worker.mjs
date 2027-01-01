import {sounds,clip} from './foley.mjs'
for(const [kind,power] of sounds){
 const pcm=clip(kind,power)
 postMessage({id:kind+power,pcm},[pcm.buffer])
}
close()
