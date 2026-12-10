const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const out=process.env.ATLAS_SCREENSHOTS || 'build/preview-screenshots';
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.ATLAS_CHROME,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 for(const [name,width,height] of [['desktop',1380,900],['mobile',390,844]]){
  const page=await browser.newPage({viewport:{width,height}}),errors=[];
  page.setDefaultTimeout(60000);
  page.on('pageerror',e=>errors.push(String(e)));
  await page.goto(process.argv[2],{waitUntil:'networkidle'});
  await page.waitForFunction(()=>document.querySelector('#ext-size').textContent.includes('mm')&&document.querySelector('#inventory').children.length>100);
  await page.locator('[data-mode=explode]').click();
  await page.locator('#explode-slider').fill('100');
  assert.equal(await page.locator('.explode-row').count(),15);
  await page.getByRole('button',{name:/Camera housing/}).click();
  assert.match(await page.locator('#explode-focus').innerText(),/Camera housing/);
  await page.locator('#explode-reverse').click();
  await page.waitForFunction(()=>Number(document.querySelector('#explode-slider').value)<98);
  await page.locator('[data-mode=assembly]').click();
  assert.equal(await page.locator('#explode-slider').inputValue(),'0');
  await page.locator('[data-mode=explode]').click(); await page.locator('#explode-slider').fill('100');
  await page.getByRole('button',{name:/Main PCB/}).click();
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  assert.deepEqual(errors,[]);
  await page.locator('#stage').screenshot({path:path.join(out,name+'.png')});
  console.log(name,await page.locator('#status').innerText(),await page.locator('#ext-size').innerText());
  await page.close();
 }
 await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
