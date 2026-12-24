// Use the identical public entry points locally or on the published website.
const {chromium}=require('playwright')
const axe=require('axe-core')
const {spawn}=require('node:child_process')
const {readFile}=require('node:fs/promises')
const {once}=require('node:events')
const {pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
async function main(){
  let server,browser
  try {
    let url=process.argv[2]
    if(!url) {
      server=spawn(process.execPath,['scripts/serve.mjs'],{env:{...process.env,PORT:'0'}})
      const [line]=await once(server.stdout,'data')
      url=line.toString().match(/http:\/\/127\.0\.0\.1:\d+/)[0]+'/'
    }
    const base=new URL(url)
    if(!base.pathname.endsWith('/')) throw Error('Use a URL ending in /')
    browser=await chromium.launch({args:['--disk-cache-size=1']})
    const context=await browser.newContext({acceptDownloads:true,viewport:{width:1280,height:720}})
    const page=await context.newPage()
    page.setDefaultTimeout(15000)
    const foreign=[],errors=[]
    page.on('request',r=>{
      if(r.url().startsWith('http')&&new URL(r.url()).origin!==base.origin)foreign.push(r.url())
    })
    page.on('pageerror',err=>errors.push(err.message))
    const click=async(act,v)=>page.locator(`[data-act="${act}"]`+(v===undefined?'':`[data-value="${v}"]`)).last().click()
    const navigate=async suffix=>{
      const res=await page.goto(url+suffix)
      if(res) assert.equal(res.status(),200)
    }
    await navigate('#teachers')
    await page.locator('.chart-result').waitFor()
    assert.match(await page.locator('main').innerText(),/191 of 395/)
    await page.addScriptTag({content:axe.source})
    const aa=await page.evaluate(async()=>{
      const scan=await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}})
      return scan.violations.map(v=>v.id)
    })
    assert.deepEqual(aa,[])
    const [file]=await Promise.all([page.waitForEvent('download'),page.locator('[download]').first().click()])
    assert.deepEqual(await readFile(await file.path()),await readFile('index.html'),'Hosted download matches the checked-in lesson')
    for (const file of ['output/pdf/Proof-by-Tilt-Classroom.pdf','submission/cover.png']) {
      const res=await context.request.get(url+file)
      assert.equal(res.status(),200)
      assert.deepEqual(await res.body(),await readFile(file),file)
    }
    await navigate('#beam-4123')
    await click('sandbox-pick','right')
    assert.match(await page.locator('main').innerText(),/counterexample/)
    await click('share')
    assert.equal(await page.locator('#share-field').inputValue(),url+'#beam-4123')
    await click('dismiss')
    await navigate('#check-B')
    await page.getByRole('img',{name:/Hanging sculpture/}).waitFor()
    await navigate('#lesson')
    await page.getByRole('heading',{name:/Which way/}).waitFor()
    // Cut off all network access halfway through the browser session.
    await context.setOffline(true)
    for (const way of ['left','level','right','level']) {await click('choose',way);await click('next')}
    await click('adjust','1:-1');await click('adjust','1:-1')
    await click('choose','right');await click('next');await click('rule','turn');await click('test')
    assert.equal(await page.locator('.matrix i').count(),625)
    assert.equal(await page.locator('.matrix .fixed').count(),52)
    await click('next');await click('place',4);await click('release');await click('next')
    await click('reason','half');await click('next')
    await page.locator('.exit').waitFor()
    // Downloads get opaque names in Playwright. The exact HTML bytes were
    // checked above. Also verify a new tab from the local HTML while offline.
    const offline=await context.newPage()
    await offline.goto(pathToFileURL('index.html').href)
    assert.equal(await offline.locator('.choice').count(),3)
    assert.equal(await offline.locator('[download]').count(),0)
    assert.deepEqual(foreign,[])
    assert.deepEqual(errors,[])
    console.log(url+' passed. Public deep links, downloads, teacher accessibility scan, offline lesson and exit ticket.')
  } finally {
    if(browser) await browser.close()
    if(server) server.kill()
  }
}
main().catch(e=>{console.error(e);process.exitCode=1})
