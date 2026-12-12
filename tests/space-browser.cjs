const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base=process.env.CF_TEST_URL||'http://127.0.0.1:8765/';
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CF_CHROMIUM||chromium.executablePath(),
    args:['--no-sandbox','--enable-unsafe-swiftshader'],proxy:process.env.CF_BROWSER_PROXY?{server:process.env.CF_BROWSER_PROXY}:undefined});
  try{
    const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,ignoreHTTPSErrors:Boolean(process.env.CF_BROWSER_PROXY)});
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
    await p.goto(base);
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
    assert.deepEqual(errors,[]);
    console.log(renderer,'3D overview, touch orbit, pinch, pan, reset, coupling, orbital node and gas state passed');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
