// Explicit public file list. Never recursively package the working directory.
import { readFileSync, mkdirSync, writeFileSync, lstatSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'
import { createHash } from 'node:crypto'
import { build } from './build.mjs'

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..')
export const siteFiles=[
  '.nojekyll','index.html','output/pdf/Proof-by-Tilt-Classroom.pdf','submission/cover.png',
  'demo/index.html','demo/captions.vtt','submission/Proof-by-Tilt-demo.mp4',
  'submission/Proof-by-Tilt-demo.srt','submission/video-cover.jpg'
]
export const gallery=['01-predict','02-break-a-rule','03-counterexample','04-test-every-setup','05-crane','06-exit-ticket','07-teachers']
  .map(name=>'submission/gallery/'+name+'.png')
export const sourceFiles=[
  ...siteFiles,...gallery,'.gitignore','README.md','package.json','package-lock.json',
  ...['engine','lesson','check','app','beam','icons','pip','crane','extras','views'].map(f=>'src/'+f+'.mjs'),
  'src/style.css','src/shell.html',
  ...['bricolage-grotesque','dm-sans'].flatMap(n=>['src/fonts/'+n+'.woff2','src/fonts/'+n+'-OFL.txt']),
  ...['build.mjs','serve.mjs','print.cjs','gallery.cjs','pack.mjs'].map(f=>'scripts/'+f),
  ...['browser.cjs','hosted.cjs','demo.cjs','lesson.test.mjs','engine.test.mjs'].map(f=>'tests/'+f),
  ...['README.md','audit.R','check-uci.mjs','benchmark.mjs','benchmark.json','counts.csv'].map(f=>'research/'+f)
]
export function archive(name,paths) {
  if(!/^[\w-]+$/.test(name)||new Set(paths).size!==paths.length)throw Error('Invalid archive')
  for (const path of paths) {
    if(!/^[\w.][\w./-]*$/.test(path)||path.includes('..')||!lstatSync(resolve(root,path)).isFile())throw Error('Invalid path '+path)
  }
  const job=spawnSync('zip',['-q','-X','-',...paths],{cwd:root,maxBuffer:80*1024*1024})
  if(job.error)throw job.error
  if(job.status!==0)throw Error(job.stderr.toString()||'zip exited '+job.status)
  const data=job.stdout
  if(data.readUInt32LE(0)!==0x04034b50)throw Error('Invalid ZIP header')
  mkdirSync(resolve(root,'dist'),{recursive:true})
  const dest='dist/'+name+'.zip'
  writeFileSync(resolve(root,dest),data)
  console.log(dest,data.length+' bytes',createHash('sha256').update(data).digest('hex'))
}
if(process.argv[1]===fileURLToPath(import.meta.url)) {
  if(readFileSync(resolve(root,'index.html'),'utf8')!==build())throw Error('Run npm run build before packaging')
  archive('Proof-by-Tilt-site',siteFiles)
  archive('Proof-by-Tilt-source',sourceFiles)
}
