// Re-run all checks against the exact assets and modules served from dist/.
import {readdirSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
const cwd=fileURLToPath(new URL('.',import.meta.url))
const suites=readdirSync(cwd).filter(name=>/^(?:.+-)?check\.[cm]js$/.test(name)).sort()
const failed=[]
for(const name of suites){
 const args=process.argv.includes('--stress')&&['camera-check.mjs','combat-regression-check.mjs','tempo-check.mjs'].includes(name)?['--stress']:[]
 const test=spawnSync(process.execPath,[name,...args],{cwd,encoding:'utf8',timeout:180000})
 if(test.status!==0){
  failed.push(name)
  console.error(name,test.error??'',test.stdout,test.stderr)
 }else console.log('PASS',name)
}
console.log(suites.length-failed.length+'/'+suites.length,'passed')
if(failed.length)process.exitCode=1
