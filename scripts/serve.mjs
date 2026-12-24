import { createServer } from 'node:http'
import { createReadStream, statSync } from 'node:fs'
import { build } from './build.mjs'
const port = Number(process.env.PORT || 4173)
const assets = new Map([
  ['/output/pdf/Proof-by-Tilt-Classroom.pdf','application/pdf'],
  ['/submission/cover.png','image/png'],
  ['/submission/video-cover.jpg','image/jpeg'],
  ['/submission/Proof-by-Tilt-demo.mp4','video/mp4'],
  ['/submission/Proof-by-Tilt-demo.srt','application/x-subrip'],
  ['/demo/index.html','text/html; charset=utf-8'],
  ['/demo/captions.vtt','text/vtt; charset=utf-8']
])

// Only the listed release assets are served. Support the single byte ranges
// browsers use to seek through the MP4 without fetching the entire file.
function serveAsset(path,req,res){
  const file=new URL('..'+path,import.meta.url)
  const {size}=statSync(file)
  const headers={'Content-Type':assets.get(path),'Accept-Ranges':'bytes'}
  const request=req.headers.range
  let start=0,end=size-1
  if(request){
    const m=/^bytes=(\d*)-(\d*)$/.exec(request)
    if(m && (m[1]||m[2])){
      start=m[1] ? Number(m[1]) : Math.max(0,size-Number(m[2]))
      if(m[1]&&m[2])end=Math.min(end,Number(m[2]))
    }else start=size
    if(start>end||start>=size) return res.writeHead(416,{'Content-Range':`bytes */${size}`}).end()
    headers['Content-Range']=`bytes ${start}-${end}/${size}`
  }
  res.writeHead(request?206:200,{...headers,'Content-Length':end-start+1})
  if(req.method==='HEAD')return res.end()
  const fileStream=createReadStream(file,{start,end})
  res.on('close',()=>fileStream.destroy())
  fileStream.on('error',()=>res.destroy())
  fileStream.pipe(res)
}
const server = createServer((req, res) => {
  const path = req.url.split('?')[0]
  if(!['GET','HEAD'].includes(req.method)) return res.writeHead(405,{'Allow':'GET, HEAD'}).end()
  if(path==='/demo') return res.writeHead(301,{'Location':'/demo/'}).end()
  if (path==='/demo/'||assets.has(path)) {
    try {return serveAsset(path==='/demo/'?'/demo/index.html':path,req,res)}
    catch {return res.writeHead(404).end('Asset unavailable')}
  }
  if (!['/','/index.html'].includes(path)) return res.writeHead(404).end('Not found')
  try {
    const body = build()
    res.writeHead(200, { 'Content-Type':'text/html; charset=utf-8', 'Cache-Control':'no-store' })
    res.end(body)
  } catch (e) {
    console.error(e)
    res.writeHead(500).end('Build failed. See terminal.')
  }
})
server.listen(port, '127.0.0.1', () => console.log(`Proof by Tilt at http://127.0.0.1:${server.address().port}`))
