import { createServer } from 'node:http'
import { readFileSync } from 'node:fs'
import { build } from './build.mjs'
const port = Number(process.env.PORT || 4173)
const server = createServer((req, res) => {
  const path = req.url.split('?')[0]
  const assets = new Map([['/output/pdf/Proof-by-Tilt-Classroom.pdf','application/pdf'],['/submission/cover.png','image/png']])
  if (assets.has(path)) {
    try {
      const data=readFileSync(new URL('..'+path,import.meta.url))
      return res.writeHead(200,{'Content-Type':assets.get(path)}).end(data)
    } catch {return res.writeHead(404).end('Asset unavailable')}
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
