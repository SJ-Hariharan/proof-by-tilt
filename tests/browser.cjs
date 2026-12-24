const {chromium} = require('playwright')
const axe = require('axe-core')
const {pathToFileURL}=require('node:url')
const assert = require('node:assert/strict')
const {readFile}=require('node:fs/promises')

const src=pathToFileURL('index.html').href
const issues=new Map()
const external=[]
const errors=[]
let screens=0, scans=0, checks=0
const widths=[
  [320,640],[360,800],[390,844],[430,932],[600,840],[768,1024],[820,1180],[980,800],
  [1024,768],[1120,780],[1280,720],[1366,768],[1440,900],[1920,1080]
]
function report(key,details) {
  if(!issues.has(key)) issues.set(key,details)
}
async function run() {
  const browser=await chromium.launch({args:['--disk-cache-size=1']})
  console.log('Browser',browser.version(),'axe-core',axe.version)
  try {
    const ctx=await browser.newContext({acceptDownloads:true,reducedMotion:'reduce',viewport:{width:1366,height:768}})
    const page=await ctx.newPage()
    page.setDefaultTimeout(4800)
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',msg=>{if (msg.type()==='error') errors.push(msg.text().slice(0,140))})
    await page.route('**/*', route=>{
      if (route.request().url().startsWith('http')) { external.push(route.request().url());return route.abort() }
      return route.continue()
    })
    await page.goto(src)
    await page.addScriptTag({content:axe.source})
    const find=(name,v)=>page.locator(`[data-act="${name}"]`+(v===undefined?'':`[data-value="${v}"]`)).last()
    const click=async(name,v)=>{await find(name,v).click();checks++}
    const text=selector=>page.locator(selector).innerText()
    const capture=async(label, designs=true, runAxe=true)=>{
      if (designs) {
        for (const [width,height] of widths) {
          await page.setViewportSize({width,height})
          const metrics=await page.evaluate(async()=>{
            await document.fonts.ready
            const viewport=document.documentElement.clientWidth
            const over=[...document.querySelectorAll('button,.editor,.stepper,.lab-rail,.sample-weights,.input-row,textarea,nav,.steps,.map-sample,.modal-body,.tagline,.record,.matrix,.exit,.lab-footer')].filter(el=>{
              const r=el.getBoundingClientRect()
              return r.width>1&&(r.x<-.5||r.right>viewport+1||el.scrollWidth>el.clientWidth+2)
            })
            const leaf=document.querySelector('.predictions,.feedback,.place-wrap,.answers-wrap')
            return {
              viewport, scroll:document.documentElement.scrollWidth,
              over:over.map(el=>[el.localName,el.className,el.textContent.trim().slice(0,30)]),
              bottom:leaf?leaf.getBoundingClientRect().bottom+window.scrollY:0
            }
          })
          screens++
          if (metrics.scroll>metrics.viewport+1 || metrics.over.length) {
            report(label+' layout '+width,{scroll:metrics.scroll,over:metrics.over.slice(0,3)})
          }
          if (width>=1024 && ['first','build','crane','predict-outcome','map-turn','counterexample'].includes(label) && metrics.bottom>height+3) {
            report(label+' action '+width,Math.round(metrics.bottom)+' > '+height)
          }
        }
        await page.setViewportSize({width:1366,height:768})
      }
      if (runAxe) {
        const violations=await page.evaluate(async()=>{
          const r=await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}})
          return r.violations.map(v=>({id:v.id,impact:v.impact,n:v.nodes.length,first:v.nodes[0].target.join(' '),explain:v.nodes[0].failureSummary}))
        })
        scans++
        for(const v of violations) report(v.id+' '+v.first,{label, count:v.n, explain:v.explain.slice(0,240)})
      }
    }
    const download=async(action)=>{
      const [d]=await Promise.all([page.waitForEvent('download'),click(action)])
      const body=JSON.parse(await readFile(await d.path(),'utf8'))
      return body
    }

    await capture('first')
    assert.equal(await page.evaluate(()=>document.fonts.check('700 20px "Bricolage Grotesque"')),true)
    await click('guide');await capture('guide',false)
    await page.keyboard.press('3')
    await page.keyboard.press('Escape')
    assert.equal(await page.locator('.choice').count(),3)
    await click('read-beam');await click('dismiss')
    await page.keyboard.press('1')
    await capture('predict-outcome')
    assert.match(await text('#feedback'),/called it/)
    await click('evidence');await capture('fit',false);await click('review',0);await click('dismiss')
    await click('next');await page.keyboard.press('2')
    await click('next');await page.keyboard.press('3')
    await click('next');await page.keyboard.press('2')
    await capture('final probe')
    await click('next')
    await capture('build')
    await click('choose','left')
    assert.match(await text('#feedback'),/got this one right/)
    await click('retry');await click('hint');await click('hint')
    await click('tiles');await capture('hint')
    assert.match(await text('.hint'),/Move the left stack to space 1/)
    await click('tiles')
    const [start,end]=await page.locator('.drawing svg').evaluate(el=>{
      const pt=x=>{const p=new DOMPoint(x,183).matrixTransform(el.getScreenCTM());return {x:p.x,y:p.y}}
      return [pt(225),pt(375)]
    })
    await page.mouse.move(start.x,start.y)
    await page.mouse.down()
    await page.mouse.move(end.x,end.y,{steps:6})
    await page.mouse.up()
    assert.equal(await text('[data-quantity="1"]'),'1')
    await click('choose','right');await capture('counterexample')
    await click('next');await capture('teach')
    await click('rule','add');await click('test')
    assert.match(await text('.map'),/573/)
    await capture('map-add')
    await page.locator('.matrix').focus()
    const before=Number(await page.locator('.matrix').getAttribute('aria-valuenow'))
    await page.keyboard.press('ArrowDown')
    assert.equal(+await page.locator('.matrix').getAttribute('aria-valuenow'),before+25)
    await click('next-cell')
    await click('retry');await click('rule','turn');await click('test')
    assert.equal(await page.locator('.matrix .fixed').count(),52)
    assert.match(await text('.map-sample'),/Stays level/)
    await click('next-cell')
    assert.equal(await page.locator('.matrix .fixed.picked').count(),1)
    await capture('map-turn')
    await click('next');await capture('crane')
    await click('place',5);await click('release');await capture('crane-miss',false)
    assert.match(await text('#feedback'),/closer/)
    await click('retry');await page.locator('[data-hook="4"]').click()
    assert.equal(await find('place',4).getAttribute('aria-pressed'),'true')
    await click('release');await click('next')
    await capture('halfway')
    await click('reason','double');await click('retry')
    await click('reason','half')
    assert.match(await page.locator('.crane').getAttribute('aria-label'),/2 metres, and 2 units on the blue side 3 metres/)
    await click('next');await capture('exit')
    const r=await download('export')
    assert.deepEqual(r.helpUsed,{hintLevel:2,tilesBeforeSuccess:true,viewedRulesBeforeSuccess:true})
    assert.deepEqual(r.buildAttempts.at(-1).beam,[4,1,2,3])
    assert.deepEqual(r.crane.responses,['double','half'])
    assert.equal(r.crane.attempts[0].place,5)
    await click('take-proof')
    await capture('sandbox')
    await click('mirror')
    await click('sandbox-rule','count')
    await click('map-open');await capture('dialog map',false)
    await page.locator('[data-cell="382"]').click()
    await click('use-cell');await click('share')
    await capture('share',false)
    assert.equal(await page.locator('#share-field').inputValue(),'4123')
    await page.fill('#join-field','9001');await click('join-code')
    assert.match(await text('#join-status'),/four digits/)
    await page.fill('#join-field','4132');await page.keyboard.press('Enter')
    await capture('friend challenge')
    await click('sandbox-pick','right');await click('sandbox-open')
    await click('shuffle');await click('sandbox-math');await click('sandbox-math')
    await click('tab','teacher');await capture('teacher')
    await click('cohort','both')
    assert.match(await text('.chart-result'),/67 of 209/)
    await click('cohort','all')
    assert.match(await text('.chart-result'),/219 of 484/)
    await click('inspect-add');await click('next-cell');await click('dismiss')
    await click('rubric');await click('dismiss')
    await click('worksheet');await capture('worksheet',false);await click('dismiss')
    await click('fresh-menu');await click('start-check','A');await capture('form-A')
    await click('commit-prediction','left');await capture('form-builder')
    await click('adjust','1:1');await click('adjust','1:1')
    await click('commit-build','left');await capture('form-explain')
    const phrase='Two rows of four beats three rows of two. 8 > 6. <a> & "pass"'
    await page.fill('#why',phrase);await click('finish-check');await capture('form-result')
    const exported=await download('export-check')
    assert.equal(exported.explanation,phrase)
    assert(exported.mobile.correct&&exported.build.correct)
    assert.equal(await text('.why-answer'),phrase)
    await click('leave-check');await click('end-check')
    await click('tab','lesson')
    assert(await page.locator('.stage-done').count())
    await click('restart');await click('confirm-restart')
    await page.goto(src+'#check-B')
    await page.waitForSelector('.mobile-art')
    await click('commit-prediction','level')
    await click('adjust','0:1')
    await click('commit-build','left')
    await click('finish-check');await capture('form-B-result',false,false)
    const wrong=await download('export-check')
    assert(!wrong.mobile.correct && !wrong.build.correct)
    await page.goto(src+'#beam-5533')
    await page.waitForSelector('.view-sandbox')
    assert.match(await text('main'),/Shared challenge/)
    await ctx.close()

    const mobile=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
    mobile.setDefaultTimeout(3500)
    mobile.on('pageerror',err=>errors.push(err.message))
    await mobile.goto(src)
    await mobile.addScriptTag({content:axe.source})
    const tap=async(act,v)=>{
      const node=mobile.locator(`button[data-act="${act}"]`+(v===undefined?'':`[data-value="${v}"]`)).last()
      await node.tap()
      checks++
    }
    for (const way of ['left','left','level','level']) {
      await tap('choose',way);await tap('next')
    }
    assert.match(await mobile.locator('main').innerText(),/Count weights/)
    const mobAxe=await mobile.evaluate(async()=> (await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa','wcag22aa']}})).violations.map(v=>[v.id,v.nodes[0].target[0]]))
    scans++
    for(const [id,node] of mobAxe) report(id+' mobile '+node,'phone')
    await tap('adjust','1:-1');await tap('adjust','1:-1')
    await tap('choose','right');await tap('next');await tap('rule','turn');await tap('test');await tap('next')
    await tap('place',4);await tap('release');await tap('next');await tap('reason','half');await tap('next')
    assert(await mobile.locator('.stage-done').count())
    await mobile.close()
    assert.deepEqual(errors,[])
    assert.deepEqual(external,[])
    console.log(`${checks} pointer actions, ${screens} viewport checks at ${widths.length} widths, ${scans} axe scans. No external requests or page errors.`)
    if (issues.size) {
      console.error(JSON.stringify(Object.fromEntries(issues),null,2))
      process.exitCode=1
    }
  } finally {await browser.close()}
}
run().catch(e=>{console.error(e,errors,JSON.stringify(Object.fromEntries(issues)));process.exitCode=1})
