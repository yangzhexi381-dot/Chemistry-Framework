const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const path = require('node:path');
const base = process.env.CF_TEST_URL || 'http://127.0.0.1:8765/';
const output = process.env.SYM_CAPTURE;
const proxy = process.env.CF_BROWSER_PROXY;

async function capture(page, name) {
  if (output) await page.screenshot({path:path.join(output,name+'.png')});
}
async function main() {
  const browser = await chromium.launch({
    executablePath:process.env.CF_CHROMIUM || undefined,
    proxy:proxy ? {server:proxy}:undefined
  });
  try {
    const page=await browser.newPage({viewport:{width:1400,height:1050},ignoreHTTPSErrors:Boolean(proxy)});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('response',r=>{if(r.url().startsWith(base)&&r.status()>=400)errors.push(r.url());});
    await page.goto(base+'#learn/sc.4.1');
    await page.getByRole('link',{name:'打开分子对称性实验室 ↗'}).click();
    await page.waitForURL('**/symmetry/?molecule=water');
    const canvas=page.locator('#scene');
    const mapping=page.locator('#mapping');
    const play=page.locator('#play');
    const selected=page.locator('#operation');
    const category=page.locator('#category');
    const progress=page.locator('#progress');
    const stage=page.locator('#stage-label');
    await mapping.getByText('累计映射：H2 → H3').waitFor();
    await capture(page,'01-water-desktop');
    await play.click();
    await page.waitForFunction(()=>Number(document.querySelector('#progress').value)>100);
    await play.click();
    const held=await progress.inputValue();
    await page.waitForTimeout(120);
    assert.ok(Number(held)<1000);
    assert.equal(await progress.inputValue(),held);

    await progress.fill('500');
    const matrix=await page.locator('#matrix').textContent();
    const image=await canvas.evaluate(el=>el.toDataURL());
    const rect=await canvas.boundingBox();
    await page.mouse.move(rect.x+rect.width*.51,rect.y+rect.height*.52);
    await page.mouse.down();await page.mouse.move(rect.x+rect.width*.68,rect.y+rect.height*.61,{steps:8});await page.mouse.up();
    assert.notEqual(await canvas.evaluate(el=>el.toDataURL()),image);
    assert.equal(await page.locator('#matrix').textContent(),matrix,'camera motion cannot change molecular coordinates');
    await progress.fill('1000');
    await stage.getByText('已到终态').waitFor();

    await page.locator('#models [data-id="sf6"]').click();
    for(let i=0;i<4;i++)await page.locator('#commit').click();
    assert.equal(await page.locator('#committed').textContent(),'已应用总变换：E');
    await selected.selectOption({label:'S₄(z)'});
    await progress.fill('650');
    await stage.getByText('原态与数学终点对照').waitFor();
    await capture(page,'02-sf6-rotate-reflect');
    await progress.fill('1000');
    await capture(page,'03-sf6-reflected-endpoint');
    await category.selectOption('improper');
    assert.equal(await selected.locator('option').count(),24);
    await page.locator('#models [data-id="borane"]').click();
    await progress.fill('1000');
    assert.match(await page.locator('#metrics').innerText(),/有限群阶\s*120/);
    await capture(page,'04-borane-c5');
    await page.locator('#models [data-id="ammonia"]').click();
    await page.locator('#representation > summary').click();
    await page.locator('#basis').selectOption('displacement');
    assert.match(await page.locator('#character-table').innerText(),/3A₁ \+ A₂ \+ 4E/);
    await capture(page,'05-c3v-character-table');
    await page.locator('#multiplication > summary').click();
    await page.locator('#operand-a').selectOption({label:'σᵥ1'});
    await page.locator('#operand-b').selectOption({label:'σᵥ1'});
    await page.locator('#speed').selectOption('2');
    await page.locator('#compose').click();
    await page.waitForFunction(()=>document.querySelector('#progress').value==='1000');
    assert.equal(await page.locator('#product').innerText(),'σᵥ1 · σᵥ1 = E');
    assert.deepEqual(errors,[]);

    const lesson=await browser.newPage({viewport:{width:390,height:844},ignoreHTTPSErrors:Boolean(proxy)});
    lesson.on('pageerror',e=>errors.push(e.message));
    await lesson.goto(base+'#model.structure.symmetry');
    const rotationLink=lesson.getByRole('link',{name:/绕 z 轴旋转 180°/});
    await rotationLink.click();
    await lesson.locator('#mapping').getByText('累计映射：H2 → H3').waitFor();
    assert.equal(await lesson.locator('#operation option:checked').textContent(),'C₂(z)');
    assert.equal(await lesson.locator('#basis').inputValue(),'sites');
    assert.ok(await lesson.locator('#representation').evaluate(el=>el.open));
    await lesson.getByRole('link',{name:'返回群论选律'}).click();
    await lesson.waitForURL(base+'#model.structure.symmetry');
    await lesson.getByRole('link',{name:/沿分子平面反映/}).click();
    await lesson.locator('#mapping').getByText('累计映射：H2 → H2').waitFor();
    assert.equal(await lesson.locator('#operation option:checked').textContent(),'σ(xz)');
    await lesson.goBack();
    await rotationLink.waitFor();
    await lesson.locator('#irrepF').selectOption('B2');
    assert.match(await lesson.locator('#selResult').innerText(),/禁戒/);
    assert.ok(await lesson.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await lesson.close();
    assert.deepEqual(errors,[]);

    await page.locator('#full').click();
    await page.waitForFunction(()=>Boolean(document.fullscreenElement||document.querySelector('.full-fallback')));
    await capture(page,'06-classroom');
    await page.locator('#full').click();

    await page.waitForFunction(()=>!document.fullscreenElement&&!document.querySelector('.full-fallback'));
    await page.locator('#molecule-query').fill('C60');
    await page.waitForFunction(()=>document.querySelectorAll('#models button:not([hidden])').length===1);
    assert.equal(await page.locator('#models button:visible').count(),1);
    await page.locator('#models [data-id="fullerene"]').click();
    await page.locator('#point').getByText('Iₕ',{exact:true}).waitFor();
    assert.match(await page.locator('#metrics').innerText(),/有限群阶\s*120/);
    await capture(page,'09-c60');
    await page.locator('#molecule-query').fill('CO2');
    await page.locator('#models [data-id="co2"]').click();
    assert.ok(await page.locator('#category').isDisabled());
    assert.ok(await page.locator('#finite-products').isHidden());
    await page.locator('#linear-angle').fill('37.5');
    await page.getByRole('button',{name:'演示该角度'}).click();
    await page.waitForFunction(()=>document.querySelector('#progress').value==='1000');
    assert.match(await page.locator('#metrics').innerText(),/37.5°/);
    assert.match(await page.locator('#cycles').innerText(),/全部原子位置固定/);
    await capture(page,'10-co2-continuous');

    const phone=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,ignoreHTTPSErrors:Boolean(proxy)});
    await phone.goto(base+'symmetry/?molecule=sf6');
    await phone.locator('#metrics').getByText('同元素双射').waitFor();
    assert.ok(await phone.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    const before=await phone.locator('#scene').evaluate(el=>el.toDataURL());
    const cdp=await phone.context().newCDPSession(phone);
    const mobileRect=await phone.locator('#scene').boundingBox();
    const middle=mobileRect.x+mobileRect.width/2, y=mobileRect.y+mobileRect.height/2;
    const send=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
    await send('touchStart',[{x:middle-25,y,id:1},{x:middle+25,y,id:2}]);
    await send('touchMove',[{x:middle-60,y,id:1},{x:middle+60,y,id:2}]);
    await send('touchEnd',[]);
    assert.notEqual(await phone.locator('#scene').evaluate(el=>el.toDataURL()),before);
    await capture(phone,'07-touch-portrait');
    await phone.setViewportSize({width:844,height:390});
    assert.ok(await phone.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await capture(phone,'08-touch-landscape');
    console.log('Symmetry Lab passed: textbook entry, coordinates and camera independence, playback/timeline, C4^4, C5, C3v reduction, classroom and touch pinch.');
  } finally { await browser.close(); }
}
main().catch(e=>{console.error(e);process.exitCode=1;});
