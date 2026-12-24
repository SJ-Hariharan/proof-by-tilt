// Check local and public playback, captions, byte ranges and deep links.
const {chromium}=require('playwright')
const {spawn}=require('node:child_process')
const {once}=require('node:events')
const {readFile,mkdir}=require('node:fs/promises')
const assert=require('node:assert/strict')
const axe=require('axe-core')
async function main(){
  let server,browser
  try{
    let url=process.argv[2]
    if(!url){
      server=spawn(process.execPath,['scripts/serve.mjs'],{env:{...process.env,PORT:'0'}})
      const [line]=await once(server.stdout,'data')
      url=line.toString().match(/http:\/\/127\.0\.0\.1:\d+/)[0]+'/'
    }
    if(!url.endsWith('/'))throw Error('Provide the site root URL with a trailing slash')
    browser=await chromium.launch({args:['--disk-cache-size=1','--mute-audio']})
    const ctx=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce'})
    const page=await ctx.newPage()
    page.setDefaultTimeout(15000)
    const errors=[],foreign=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',e=>{if(e.type()==='error') errors.push(e.text().slice(0,140))})
    page.on('request',req=>{if(/^https?:/.test(req.url())&&new URL(req.url()).origin!==new URL(url).origin)foreign.push(req.url())})
    const captures=process.env.DEMO_PREVIEWS==='1'
    if(captures)await mkdir('tmp',{recursive:true})
    const snap=async name=>{if(captures)await page.screenshot({path:'tmp/'+name+'.png',animations:'disabled'})}
    const expectStart=async t=>{
      await page.waitForFunction(t=>{
        const v=document.querySelector('video')
        return !v.paused&&!v.seeking&&v.readyState>=2 && v.currentTime>=t+.04 && v.currentTime<t+3
      },t)
    }
    await page.goto(url)
    assert.equal(await page.locator('a[href="demo/"]').count(),1)
    await page.goto(url+'demo/')
    await page.evaluate(()=>document.fonts.ready)
    await page.waitForFunction(()=>document.querySelector('video').readyState>=1)
    const video=page.locator('video')
    const specs=await video.evaluate(el=>[el.duration,el.videoWidth,el.videoHeight])
    assert.equal(specs[1],1920)
    assert.equal(specs[2],1080)
    assert(Math.abs(specs[0]-98)<.05)
    await snap('watch')
    assert.equal(await page.locator('.chapter').count(),8)
    await page.addScriptTag({content:axe.source})
    const axes=async()=>await page.evaluate(async()=>{
      const r=await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}})
      return r.violations.map(v=>[v.id,v.nodes[0].target,v.nodes[0].failureSummary])
    })
    const violations=await axes()
    for(const width of [320,360,390,430,561,620,768,960,975,1024,1180,1280,1440,1920]){
      await page.setViewportSize({width,height:width<=620?830:800})
      const bad=await page.evaluate(()=>[...document.querySelectorAll('body,nav,a,button,.chapter,.watch,.chapters,.meta,main,section,summary,.under')].filter(e=>e.clientWidth&&(e.getBoundingClientRect().right>innerWidth+1||e.clientWidth<e.scrollWidth-2)).map(e=>e.tagName+' '+e.className))
      assert.deepEqual(bad,[],'overflow '+width+' '+bad)
      if(width===390)await snap('watch-phone')
    }
    await page.setViewportSize({width:1280,height:800})
    await page.locator('#start').click()
    await expectStart(0)
    await page.evaluate(()=>{document.querySelector('video').textTracks[0].mode='hidden'})
    await page.waitForFunction(()=>document.querySelector('video').textTracks[0].cues?.length===36)
    for(const btn of await page.locator('.chapter').all()){
      const at=Number(await btn.getAttribute('data-at'))
      await btn.click()
      await expectStart(at)
      await page.waitForFunction(t=>Number(document.querySelector('.chapter[aria-current="true"]').dataset.at)===t,at)
    }
    await video.evaluate(v=>v.pause())
    await page.locator('summary').click()
    assert.equal(await page.locator('.seg').count(),8)
    const spoken=await page.locator('.seg p:first-child').allTextContents()
    const fullText=await video.evaluate(v=>Array.from(v.textTracks[0].cues).map(c=>c.text).join(' '))
    assert.equal(spoken.join(' '),fullText.replaceAll('\n',' '))
    const more=await axes()
    await page.locator('.seg button').nth(3).click()
    await expectStart(37.4)
    await video.evaluate(v=>{v.currentTime=97.8})
    await page.waitForFunction(()=>document.querySelector('video').ended)
    await page.locator('#start').click()
    await expectStart(0)
    await video.evaluate(v=>v.pause())
    assert.equal(await page.locator('#warning').isVisible(),false)
    const mp4='submission/Proof-by-Tilt-demo.mp4'
    const bytes=await readFile(mp4)
    const range=await ctx.request.get(url+mp4,{headers:{Range:'bytes=1234-1374'}})
    assert.equal(range.status(),206)
    assert.deepEqual(await range.body(),bytes.subarray(1234,1375))
    if(server){
      const suffix=await ctx.request.get(url+mp4,{headers:{Range:'bytes=-21'}})
      assert.deepEqual(await suffix.body(),bytes.subarray(-21))
      assert.equal((await ctx.request.get(url+mp4,{headers:{Range:'bytes=999999999-'}})).status(),416)
      assert.equal((await ctx.request.get(url+'README.md')).status(),404)
    }
    for(const path of [mp4,'demo/captions.vtt','submission/Proof-by-Tilt-demo.srt','submission/video-cover.jpg']){
      const res=await ctx.request.get(url+path)
      assert.equal(res.status(),200,path)
      const data=await res.body()
      const expected=path===mp4?bytes:await readFile(path)
      assert(data.equals(expected),'Unexpected asset '+path)
    }
    await page.locator('.companion a').click()
    await page.getByRole('heading',{name:'A beam to test.'}).waitFor()
    assert.match(await page.locator('main').innerText(),/Shared challenge/)
    assert.deepEqual(violations,[])
    assert.deepEqual(more,[])
    assert.deepEqual(foreign,[])
    assert.deepEqual(errors,[])
    console.log(url+'demo/ passed. 8 chapters, 36 captions, replay, transcript, shared challenge, 14 layouts, 2 axe scans, byte ranges and exact media files.')
  }finally{if(browser)await browser.close();if(server)server.kill()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
