import {readFileSync as read, writeFileSync as write, mkdirSync,copyFileSync} from 'node:fs'
import {posix} from 'node:path'
import {Script} from 'node:vm'
const source=file=>read(file,'utf8').replace(/^\uFEFF/,'')
const scripts=new Map()
// Only static local imports and named declarations, plus default-exported data arrays.
function bundle(file){
  if(scripts.has(file))return
  const names=[]
  const js=source(file)
    .replace(/^import (.+?) from '([^']+)'\s*$/gm,(_,vars,path)=>{
      const id=posix.join(posix.dirname(file),path)
      bundle(id)
      return `const ${vars}=modules['${id}']${vars.startsWith('{')?'':'.default'};\n`
    })
    .replace(/^export (?:const|function) (\w+)/gm,(s,name)=>{names.push(name);return s.slice(7)})
    .replace(/^export default /gm,()=>{names.push('default:data');return 'const data='})
  scripts.set(file,`modules['${file}']=(()=>{\n${js}\nreturn {${names.join(',')}}\n})();`)
}
bundle('app/main.mjs')
const code=`(()=>{"use strict"; const modules={};\n${[...scripts.values()].join('\n')}\n})();`
new Script(code)
const html=source('app/index.html').replace('</head>',()=> '<!-- ECDICT / '+source('docs/ECDICT-LICENSE.txt')+' -->\n</head>').replace('/*CSS*/',()=>source('app/style.css')).replace('/*JS*/',()=>code.replace(/<\/script/gi,'<\\/script'))
mkdirSync('dist',{recursive:true})
write('dist/index.html',html)
copyFileSync('assets/gull.webp','dist/gull.webp')
write('语境岛.html',html.replace('url("gull.webp")',()=>`url("data:image/webp;base64,${read('assets/gull.webp').toString('base64')}")`))
// GitHub Pages serves the repository root. Keep its entry point in sync with dist/.
copyFileSync('dist/index.html','index.html')
copyFileSync('dist/gull.webp','gull.webp')
console.log('Built website and standalone HTML, '+scripts.size+' modules')
