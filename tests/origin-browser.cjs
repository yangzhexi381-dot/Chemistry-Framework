/* Exercise actual routing, form validation and state continuity on the deployed or local app. */
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base=process.env.CF_TEST_URL||'http://127.0.0.1:8765/';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CF_CHROMIUM||chromium.executablePath(),args:['--no-sandbox']});
 try{
 for(const width of [390,768,1280]){
  const page=await browser.newPage({viewport:{width:Math.max(width+40,820),height:950},hasTouch:width===390,reducedMotion:'reduce'});
  page.setDefaultTimeout(14000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
  await page.goto(base+'tests/browser-harness.html');
  await page.selectOption('#viewport',String(width));
  const f=page.frameLocator('iframe[title*="responsive"]');
  const el=sel=>f.locator(sel);
  const choose=async sel=>width===390?el(sel).tap():el(sel).click();
  const mode=m=>choose('[data-mode="'+m+'"]');
  const fit=async()=>assert.ok(await el('body').evaluate(b=>b.scrollWidth<=b.clientWidth));
  await el('#opening').waitFor();
  await fit();
  await choose('#paths button:nth-child(2)');
  await el('#layers').waitFor();
  await choose('#layers button:nth-child(3)');
  await el('#volume').press('ArrowRight');
  await mode('lab');
  const d=el('[data-parameter=d]'),g=el('[data-parameter=g]');
  await d.fill('3');await g.fill('2');
  await el('#inspect').getByText(/0\.400\s+1\.600/).waitFor();
  await d.fill('6');assert.ok(await d.evaluate(i=>!i.validity.valid));
  await d.press('Tab');assert.equal(await d.inputValue(),'3');
  await choose('#notes');
  await el('dialog a[href*="ODYSSEY.md"]').waitFor();
  await choose('dialog form button');
  await mode('chapter');
  assert.equal(await d.inputValue(),'3');assert.equal(await g.inputValue(),'2');
  await mode('world');assert.equal(await d.inputValue(),'3');
  assert.ok(await el('#layers button:nth-child(3)').evaluate(b=>b.classList.contains('on')));
  await choose('#lang');await el('h1').getByText('Two-site bonding').waitFor();
  await fit();
  await choose('#objects');assert.equal(await el('dialog .grid button').count(),16);
  await choose('dialog .grid button:nth-child(13)');
  const instrument=f.frameLocator('#instrument iframe');
  await instrument.locator('#inspector .volume canvas').waitFor();
  await mode('lab');
  const n=instrument.locator('#inspector [data-field="n"]');
  await n.fill('6');await mode('world');await mode('lab');
  assert.equal(await n.inputValue(),'6');
  await choose('#objects');await choose('dialog .grid button:nth-child(4)');
  assert.equal(await d.inputValue(),'3');
  await choose('#home');await choose('#paths button:first-child');
  await el('#stage').waitFor();
  assert.equal(await d.inputValue(),'3');
  assert.deepEqual(errors,[]);
  console.log('Origin',width,'passed');
  await page.close();
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
