import {readFileSync,writeFileSync} from 'node:fs'
const page=readFileSync('Kotora-Strata.html','utf8')
function extract(left,right){
 const i=page.indexOf(left),j=page.indexOf(right,i)
 if(i<0||j<=i)throw new Error('Missing bundle boundary '+left)
 return page.slice(i,j)
}
const quiz=extract('// Weights describe','const $=s')
const engine=extract('// Shared, deterministic','// Tiny hand-painted')
writeFileSync('worker/index.js','const gamePage='+JSON.stringify(page)+'\n'+quiz+engine+readFileSync('worker/api.js','utf8'))
