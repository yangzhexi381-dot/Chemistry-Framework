const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base=process.env.CF_TEST_URL||'http://127.0.0.1:8765/';
async function checkUhd(browser,errors){
  const page=await browser.newPage({
    viewport:{width:1280,height:900},
    reducedMotion:'reduce',
    ignoreHTTPSErrors:Boolean(process.env.CF_BROWSER_PROXY)
  });
  page.on('pageerror',e=>errors.push(e.message));
  const root=new URL(base);
  root.searchParams.set('quality','4k');
  const canvasSize=locator=>locator.evaluate(c=>[c.width,c.height]);
  async function checkView(locator){
    await locator.waitFor();
    await locator.evaluate(c=>{c.style.width='640px';c.style.height='360px'});
    for(let attempt=0;attempt<60;attempt++){
      if((await canvasSize(locator)).join() === '3840,2160')break;
      await new Promise(resolve=>setTimeout(resolve,100));
    }
    assert.equal(await locator.getAttribute('data-quality'),'4k');
    assert.deepEqual(await canvasSize(locator),[3840,2160]);
    const buffer=await locator.evaluate(c=>{
      if(c.closest('.volume')?.dataset.renderer!=='webgl')return null;
      const gl=c.getContext('webgl');
      return [gl.drawingBufferWidth,gl.drawingBufferHeight,gl.isContextLost()];
    });
    if(buffer)assert.deepEqual(buffer,[3840,2160,false]);
  }
  await page.goto(root.href+'#universe');
  await page.waitForSelector('#scope canvas[data-camera]');
  const atlas=page.locator('#scope canvas');
  await checkView(atlas);
  assert.equal(await page.locator('.markers a:visible').count(),5);
  for(const scale of [0,1,2,3,4]){
    await page.click('.scale-strip a[href="#universe/'+scale+'"]');
    assert.deepEqual(await canvasSize(atlas),[3840,2160]);
  }
  await page.click('#quality');
  assert.deepEqual(await canvasSize(atlas),[640,360]);
  await page.click('#quality');
  assert.deepEqual(await canvasSize(atlas),[3840,2160]);
  for(const id of ['chain','gas','h2plus']){
    await page.goto(root.href+'#system/'+id);
    await checkView(page.locator('#inspector .volume:visible canvas[data-camera]'));
  }
  await page.click('#h2-enter-walk');
  const corridor=page.locator('.passage-view canvas[data-camera]');
  await checkView(corridor);
  await page.click('[data-r="2.49"]');
  await page.waitForFunction(()=>document.querySelector('.passage-view').dataset.R==='2.49');
  await page.click('#h2-exit-walk');

  await page.goto(root.href+'#system/water');
  const lab=page.frameLocator('#instruments iframe');
  const water=lab.locator('#scene[data-quality]');
  await checkView(water);
  await page.click('#quality');
  assert.deepEqual(await canvasSize(water),[640,360]);
  await page.click('#quality');
  assert.deepEqual(await canvasSize(water),[3840,2160]);
  const standalone=new URL('symmetry/?quality=4k',base);
  await page.goto(standalone.href);
  await checkView(page.locator('#scene[data-quality]'));

  await page.goto(root.href+'#model.structure.orbitals');
  const orbital=page.locator('#orbitalCanvas[data-quality]');
  await checkView(orbital);
  await page.selectOption('#orbSelect','3d');
  assert.match(await page.innerText('#orbQuantum'),/n=3/);

  await page.addInitScript(()=>{
    const acquire=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(kind,...args){
      return kind==='webgl'?null:acquire.call(this,kind,...args);
    };
  });
  await page.goto(root.href+'#universe');
  // Changing fragments alone preserves the existing WebGL context. Apply the init script on a new document.
  await page.reload();
  await checkView(atlas);
  assert.equal(await page.locator('#scope').getAttribute('data-renderer'),'cpu');
  await page.setViewportSize({width:390,height:844});
  await atlas.evaluate(c=>{c.style.width='';c.style.height=''});
  await page.waitForFunction(()=>{
    const c=document.querySelector('#scope canvas');
    return Math.max(c.width,c.height)<=3840&&Math.min(c.width,c.height)<=2160&&
      Math.abs(c.width/c.height-c.clientWidth/c.clientHeight)<.001;
  });
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.evaluate(()=>localStorage.setItem('fe.cinema.uhd','on'));
  await page.goto(base+'#universe');
  await page.waitForSelector('#scope canvas[data-quality="4k"]');
  await page.evaluate(()=>sessionStorage.setItem('fe.cinema.uhd','off'));
  await page.reload();
  await page.waitForSelector('#scope canvas[data-quality="auto"]');
  await page.evaluate(()=>sessionStorage.removeItem('fe.cinema.uhd'));
  const auto=new URL(base);
  auto.searchParams.set('quality','auto');
  await page.goto(auto.href+'#system/water');
  await lab.locator('#scene[data-quality="auto"]').waitFor();
  await page.close();
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CF_CHROMIUM||chromium.executablePath(),
    args:['--no-sandbox','--enable-unsafe-swiftshader'],proxy:process.env.CF_BROWSER_PROXY?{server:process.env.CF_BROWSER_PROXY}:undefined});
  try{
    const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,ignoreHTTPSErrors:Boolean(process.env.CF_BROWSER_PROXY)});
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
    await p.goto(base+'#universe');
    await p.waitForSelector('#scope canvas[data-camera]');
    const renderer=await p.locator('#scope').getAttribute('data-renderer');
    assert.equal(renderer,'webgl');
    assert.equal(await p.locator('.markers a:visible').count(),5);
    await p.locator('.markers a[href="#universe/2"]').tap();
    await p.waitForFunction(()=>document.querySelector('#scope canvas').dataset.camera.split(',')[8]==='5.750');
    const field=p.locator('#scope canvas');
    const position=async()=> (await field.getAttribute('data-camera')).split(',').map(Number);
    const cdp=await p.context().newCDPSession(p);
    const {x,y,width,height}=await field.boundingBox(),cx=x+width/2,cy=y+height/2;
    const touch=(type,...points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points.map(([x,y],id)=>({x,y,id}))});
    await touch('touchStart',[cx,cy]);
    await touch('touchMove',[cx+20,cy+30]);
    await touch('touchEnd');
    await p.waitForFunction(()=>Number(document.querySelector('#scope canvas').dataset.camera.split(',')[1])>.28);
    const before=await position();
    await touch('touchStart',[cx-30,cy],[cx+30,cy]);
    await touch('touchMove',[cx-50,cy+14],[cx+50,cy+14]);
    await touch('touchEnd');
    await p.waitForFunction(()=>Number(document.querySelector('#scope canvas').dataset.camera.split(',')[2])>1.4);
    const after=await position();
    assert.deepEqual(after.slice(0,2),before.slice(0,2));
    assert.ok(after[4]>0);
    await p.tap('#scope [data-cmd=reset]');
    assert.deepEqual((await position()).slice(0,5),[.37,.28,1,0,0]);
    for(const size of [1,2,4,12,32]){
      await p.tap('#chain-controls [data-n="'+size+'"]');
      assert.equal(await p.locator('#chain-controls .spectrum button').count(),size);
    }
    await p.tap('#chain-controls [data-n="2"]');
    await p.tap('#chain-controls .matrix-panel summary');
    await p.waitForSelector('#chain-controls .matrix-panel[open] tbody tr:nth-child(2)');
    assert.deepEqual(await p.locator('#chain-controls td.hop').allTextContents(),['-1','-1']);
    assert.equal(await p.locator('#chain-controls td.hop').count(),2);
    await p.goto(base+'#system/h2plus');
    await p.waitForSelector('#inspector .volume canvas[data-samples="6002"]');
    await p.selectOption('#h2-state','antibonding');
    assert.match(await p.innerText('.detector output'),/中点 ρ = 0/);
    await p.goto(base+'#system/gas');
    await p.waitForSelector('.transport');
    await p.tap('.transport button:first-child');
    await p.waitForFunction(()=>+document.querySelector('.transport input').value>2);
    await p.tap('.transport button:first-child');
    const t=await p.inputValue('.transport input');
    await p.locator('#inspector .detector:visible .volume canvas').press('ArrowRight');
    assert.equal(await p.inputValue('.transport input'),t);
    await p.close();
    await checkUhd(browser,errors);
    assert.deepEqual(errors,[]);
    console.log(renderer,'3D overview, touch orbit, pinch, pan, reset, coupling, orbital node, gas state, UHD atlas and all 3D instrument routes passed');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
