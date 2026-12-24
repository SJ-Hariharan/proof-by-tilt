// Capture the real lesson without flags or injected answers.
const { chromium } = require('playwright')
const { pathToFileURL } = require('node:url')
const { mkdirSync, readFileSync } = require('node:fs')
const assert = require('node:assert/strict')
const folder='submission/gallery'
const file=pathToFileURL('index.html').href

async function main() {
  mkdirSync(folder,{recursive:true})
  const {pip}=await import('../src/pip.mjs')
  const {beamArt}=await import('../src/beam.mjs')
  const {logo}=await import('../src/icons.mjs')
  const browser=await chromium.launch({args:['--disk-cache-size=1']})
  try {
    const art=await browser.newPage({viewport:{width:1200,height:800},reducedMotion:'reduce'})
    const css=readFileSync('index.html','utf8').split('<style>')[1].split('</style>')[0]
    await art.setContent(`<!doctype html><html><head><meta charset="utf-8"><style>${css}
      body{width:1200px;height:800px;overflow:hidden;position:relative;
        background:radial-gradient(#a4cfe0 1.6px,transparent 1.8px) 0 0/30px 30px,linear-gradient(155deg,#e5f7fd,#bce2f6);color:#142f45}
      .sun{background:#fff2b7;width:535px;height:535px;position:absolute;top:-28px;right:8px;border-radius:50%;box-shadow:0 0 0 9px #fff9dd80}
      .main{position:absolute;top:47px;left:67px;z-index:3}
      .name{display:flex;align-items:center;gap:14px;font:800 50px/.98 var(--headline);letter-spacing:-.054em}
      .logomark{width:67px;height:65px}
      h1{font-size:97px;letter-spacing:-.057em;line-height:.98;font-family:var(--headline);margin-top:27px}
      h1 span{position:relative;display:inline-block}
      h1 span:after{content:"";display:block;position:absolute;z-index:-1;background:#ffcf4b;height:36%;width:102%;left:0;bottom:2px;transform:rotate(-1.6deg)}
      .sub{font-size:54px;font-weight:750;letter-spacing:-.045em;line-height:1.22;margin-top:15px}
      .hero{position:absolute;right:54px;top:37px;width:457px;transform:rotate(6deg)}
      .balance{position:absolute;bottom:-3px;left:17px;width:1166px;z-index:2}
      </style></head><body>
      <div class="sun"></div><div class="main"><div class="name">${logo()}Proof by Tilt</div>
      <h1>Pip gets<br><span>92% right.</span></h1><div class="sub">Prove it wrong.</div></div>
      <div class="hero">${pip('hello','cover')}</div>
      <div class="balance">${beamArt([4,1,2,3],{id:'coverRig',simple:true,released:true})}</div>
      </body></html>`)
    await art.evaluate(()=>document.fonts.ready)
    await art.screenshot({path:'submission/cover.png',animations:'disabled'})
    await art.close()
    if(process.argv.includes('--cover')) return
    const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    await page.goto(file)
    const click=async (act,val)=>page.locator(`[data-act="${act}"]`+(val===undefined?'':`[data-value="${val}"]`)).last().click({timeout:3500})
    const snap=async name=>{
      await page.evaluate(async()=>{await document.fonts.ready;window.scrollTo(0,0)})
      const grid=await page.locator('.research-grid').boundingBox({timeout:80}).catch(()=>null)
      const height=grid ? Math.ceil(grid.y+grid.height+30) : await page.evaluate(()=>document.documentElement.scrollHeight)
      await page.screenshot({path:`${folder}/${name}.png`,animations:'disabled',fullPage:true,clip:{x:0,y:0,width:1440,height}})
      console.log(name)
    }
    await snap('01-predict')
    for (const choice of ['left','level','right','level']) {await click('choose',choice);await click('next')}
    await click('adjust','1:-1');await click('adjust','1:-1')
    await snap('02-break-a-rule')
    await click('choose','right')
    await snap('03-counterexample')
    await click('next');await click('rule','turn');await click('test')
    await snap('04-test-every-setup')
    await click('next');await click('place',4);await click('release');await click('next')
    await snap('05-crane')
    await click('reason','half');await click('next')
    await snap('06-exit-ticket')
    await click('tab','teacher')
    await snap('07-teachers')
    assert.deepEqual(errors,[])
  } finally {await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
