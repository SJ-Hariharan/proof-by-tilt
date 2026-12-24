/* Exercise the same print views available in the offline file. */
const {chromium}=require('playwright')
const {mkdirSync}=require('node:fs')
const {pathToFileURL}=require('node:url')
async function main(){
  mkdirSync('tmp/pdfs',{recursive:true})
  const browser=await chromium.launch({args:['--disk-cache-size=1']})
  try {
    const page=await browser.newPage({viewport:{width:1320,height:900}, reducedMotion:'reduce'})
    await page.goto(pathToFileURL('index.html').href)
    await page.evaluate(()=>document.fonts.ready)
    const click=async (act,value)=>page.locator(`button[data-act="${act}"]`+(value===undefined?'':`[data-value="${value}"]`)).last().click({timeout:4000})
    const print=async name=>{
      for (const format of ['A4','Letter']) {
        await page.pdf({path:`tmp/pdfs/${name}-${format}.pdf`,format,printBackground:true,tagged:true})
      }
    }
    await click('tab','teacher')
    await click('worksheet')
    await print('activity')
    await click('dismiss')
    await click('tab','lesson')
    for(const choice of ['left','level','right','level']){await click('choose',choice);await click('next')}
    await click('adjust','1:-1');await click('adjust','1:-1');await click('choose','right')
    await click('next');await click('rule','turn');await click('test');await click('next')
    await click('place',4);await click('release');await click('next');await click('reason','half');await click('next')
    await print('example')
  } finally {await browser.close()}
}
main().catch(err=>{console.error(err);process.exitCode=1})
