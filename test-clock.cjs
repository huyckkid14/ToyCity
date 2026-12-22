// Run with Node and Playwright. Use the real animation clock throughout.
const {chromium}=require('playwright')
const {pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu']})
 try{
  const page=await browser.newPage()
  await page.goto(pathToFileURL(__dirname+'/Button-Bay.html').href)
  await page.keyboard.press('6')
  const sample=()=>page.evaluate(()=>[performance.now()/1000,now,cars.map(v=>v.run)])
  const a=await sample()
  await page.waitForTimeout(await page.evaluate(()=>cycle*1000))
  const b=await sample()
  assert.ok(Math.abs((b[1]-a[1])-(b[0]-a[0]))<.6,'simulation must track elapsed seconds')
  assert.ok(b[2].every((run,i)=>run>a[2][i]+5),'every starting car must move during a full cycle')
  await page.keyboard.press('Space')
  const frozen=await sample()
  await page.waitForTimeout(500)
  assert.equal((await sample())[1],frozen[1])
 }finally{await browser.close()}
})()
