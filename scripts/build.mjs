import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'
import { Script } from 'node:vm'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const read = (path, as='utf8') => readFileSync(resolve(root, path), as)

// Embed the small, explicit module graph in a classic script. Each file keeps
// its own scope. No browser module fetch, CDN, bundler or server is required.
function bundle(entry) {
  const modules = new Map()
  const exportedNames = new Map()
  function visit(name) {
    if (!/^[\w-]+\.mjs$/.test(name)) throw new Error('Expected flat source graph, got ' + name)
    if (modules.has(name)) return
    const raw = read('src/' + name)
    const src = raw.replace(/^import\s*\{([^}]+)\}\s*from\s*['"]\.\/([^'"]+)['"];?\s*$/gm, (_, names, dep) => {
      visit(dep)
      for (const id of names.split(',').map(s=>s.trim()).filter(Boolean)) {
        if (!exportedNames.get(dep).includes(id)) throw new Error(`${name} needs ${id} from ${dep}. Use one export per declaration.`)
      }
      return `const {${names}} = modules['${dep}']\n`
    })
    const exports = []
    const body = src.replace(/^export (const|function|class) (\w+)/gm, (_, kind, id) => {
      exports.push(id)
      return kind+' '+id
    })
    exportedNames.set(name, exports)
    modules.set(name, `// ${name}\nmodules['${name}'] = (() => {\n${body}\nreturn {${exports.join(',')}}\n})()\n`)
  }
  visit(entry)
  const script = `(() => {\n"use strict"\nconst modules = Object.create(null)\n${[...modules.values()].join(';\n')}\n})()`
  new Script(script)
  return script.replace(/<\/script/gi,'<\\/script')
}

function embedFonts() {
  return [['dm-sans','DM Sans','100 1000'],['bricolage-grotesque','Bricolage Grotesque','200 800']].map(([file, name, weights])=>{
    const notice = read('src/fonts/'+file+'-OFL.txt').replaceAll('\r','')
    const font = read('src/fonts/'+file+'.woff2','base64')
    return `/*\n${notice}\n*/\n@font-face{font-family:"${name}";font-weight:${weights};font-style:normal;font-display:swap;src:url(data:font/woff2;base64,${font}) format("woff2")}`
  }).join('\n')
}

function counts() {
  const data = {}
  for (const row of read('research/counts.csv').trim().split(/\r?\n/).slice(1)) {
    const [key, n, family, ...cells] = row.split(',')
    if (cells.length!==6 || cells.map(Number).reduce((a,b)=>a+b,0)!==+n) throw Error('Bad aggregate')
    data[key] ??= { n:+n }
    data[key][family] = cells.map(Number)
  }
  return data
}

export function build() {
  const styles = [embedFonts(),read('src/style.css')].join('\n')
  const js = bundle('app.mjs').replace('/* STATS */ null', () => JSON.stringify(counts()))
  return read('src/shell.html').replace('/* CSS_SLOT */', () => styles).replace('/* JS_SLOT */', () => js)
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const html = build()
  if (process.argv.includes('--check')) {
    if (read('index.html') !== html) throw new Error('Rebuild index.html with npm run build')
    console.log('Standalone index matches the sources.')
  } else {
    writeFileSync(resolve(root, 'index.html'),html)
    console.log(`Standalone index.html · ${(Buffer.byteLength(html)/1024).toFixed(1)} KiB`)
  }
}
