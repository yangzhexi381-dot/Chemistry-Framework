const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base=process.env.CF_TEST_URL||'http://127.0.0.1:8119/';
(async()=>{
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 const errors=[];
 const page=await browser.newPage({viewport:{width:1280,height:870}});
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto(base+'#system/h2plus');
 await page.locator('#h2-enter-walk').click();
 const r=page.locator('#h2-walk-r'),v=page.locator('.passage-view'),canvas=v.locator('canvas');
 await page.waitForFunction(()=>document.querySelector('.passage-view')?.dataset.R==='8.00');
 const camera=await canvas.getAttribute('data-camera');
 await page.keyboard.down('w');
 try{await page.waitForFunction(()=>Number(document.querySelector('.passage-view').dataset.R)<7.88);}finally{await page.keyboard.up('w')}
 assert.notEqual(await canvas.getAttribute('data-camera'),camera);
 await page.locator('[data-r="2.49"]').click();
 await page.waitForFunction(()=>document.querySelector('.passage-view').dataset.R==='2.49');
 let score=await page.locator('#h2-walk-energy').innerText();assert.match(score,/-0\.56483/);
 await page.locator('#h2-walk-state').selectOption('antibonding');
 await page.locator('#h2-walk-field').selectOption('phase');
 await page.waitForFunction(()=>document.querySelector('.passage-view').dataset.field==='phase');
 assert.match(await page.locator('#h2-walk-energy').innerText(),/中点 ρ = 0\.00/);
 await page.locator('#h2-walk-zoom').click();
 assert.equal(await page.locator('#h2-walk-zoom').getAttribute('aria-pressed'),'true');
 await page.locator('#h2-walk-zoom').click();
 if(process.env.CF_CORRIDOR_SCREENSHOT)await page.locator('.passage-layout').screenshot({path:process.env.CF_CORRIDOR_SCREENSHOT});
 await page.locator('[data-r="0.45"]').click();
 await page.waitForFunction(()=>document.querySelector('.passage-view').dataset.R==='0.45');
 assert.equal(await r.textContent(),'0.45 a₀');
 await page.locator('#h2-exit-walk').click();
 assert(await page.locator('#h2-run').isVisible());
 await page.close();
 const mobile=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
 mobile.on('pageerror',e=>errors.push(e.message));
 await mobile.addInitScript(()=>{const fn=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(k,...o){return k==='webgl'?null:fn.call(this,k,...o)};});
 await mobile.goto(base+'#system/h2plus');
 await mobile.locator('#h2-enter-walk').tap();
 await mobile.waitForFunction(()=>document.querySelector('.passage-view').dataset.R==='8.00');
 assert.equal(await mobile.locator('.passage-view').getAttribute('data-renderer'),'cpu');
 await mobile.locator('[data-move="1"]').tap();
 await mobile.waitForFunction(()=>Number(document.querySelector('.passage-view').dataset.R)<8);
 for(const [width,height] of [[390,844],[768,900],[844,390]]){
   await mobile.setViewportSize({width,height});
   assert(await mobile.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth),'no horizontal overflow');
   assert(await mobile.locator('#h2-walk-progress').isVisible());
 }
 await mobile.locator('#h2-exit-walk').tap();
 assert(await mobile.locator('#h2-run').isVisible());
 assert.deepEqual(errors,[]);
 console.log('H2+ corridor: actual camera movement, phases and energy, touch/CPU, return to workbench passed');
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
