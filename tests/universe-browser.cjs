const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base=process.env.CF_TEST_URL||'http://127.0.0.1:8765/';
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CF_CHROMIUM||chromium.executablePath(),args:['--no-sandbox','--disable-webgl']});
  try{
    const errors=[];
    for(const [width,height] of [[1280,860],[390,844],[844,390]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch:width!==1280});
      p.setDefaultTimeout(30000);
      p.on('pageerror',e=>errors.push(e.message));
      p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())});
      p.on('requestfailed',r=>{if(!r.failure()?.errorText.includes('ABORTED'))errors.push(r.url())});
      const fits=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),p.url());
      await p.goto(base);
      await p.waitForSelector('#scope');
      assert.equal(await p.locator('#cosmos [href="null"]').count(),0);
      assert.equal(await p.locator('meta[name=application-version]').getAttribute('content'),'0.7.0');
      assert.equal(await p.locator('.fe-return').getAttribute('href'),'https://yangzhexi381-dot.github.io/Framework-Engine/#space=institute');
      await fits();
      for(let i=0;i<5;i++){
        await p.click('.scale-strip a[href="#universe/'+i+'"]');
        await p.waitForSelector('#atlas[data-scale="'+i+'"]');
      }
      await p.click('#near');
      await p.press('#scope','ArrowDown');
      assert.match(await p.locator('#specimen').getAttribute('style'),/18px.*1.2/);
      await p.click('#center');
      if(width===1280 && base.startsWith('http://127.0.0.1')){
        await p.route('**/symmetry/lab.mjs*',async route=>{
          assert.ok(await p.locator('#instruments iframe').isHidden());
          await route.continue();
        });
      }
      await p.click('.rail a[href="#system/water"]');
      const lab=p.frameLocator('#instruments iframe');
      await lab.locator('#scene').waitFor();
      assert.ok(await lab.locator('#operation option').count()>0);
      await lab.locator('#scene').press('ArrowUp');
      await lab.locator('#play').click();
      await lab.locator('#play').filter({hasText:'暂停'}).waitFor();
      await fits();
      await p.click('#evidence a[href="#learn/sc.4.1"]');
      await p.waitForSelector('#curriculum-current');
      await p.click('#universe-return');
      assert.equal(await lab.locator('#play').innerText(),'播放');
      await p.click('#evidence a[href="#concept/matter.water"]');
      await p.click('#detail a[href="#system/water"]');
      await p.click('#flight a[href="#universe"]');
      await p.click('.rail a[href="#system/h2plus"]');
      await p.fill('#h2-R','3');
      await p.selectOption('#h2-state','antibonding');
      await p.waitForFunction(()=>document.querySelector('#inspector output')?.textContent.includes('σu'));
      assert.equal(await p.locator('#h2-Eg').innerText(),await p.evaluate(()=>CFModels.h2plus.solve(3).bonding.totalEnergy.toFixed(6)));
      await fits();
      await p.fill('#h2-R','-1');
      await p.waitForSelector('#h2-error');
      await p.click('#h2-reset');
      await p.click('#quality');
      assert.equal(await p.locator('.detector:visible canvas').evaluate(c=>c.width),160);
      await p.goto(base+'#system/gas');
      await p.fill('#phys-T','310');
      await p.click('#phys-run');
      const expected=await p.evaluate(()=>CFModels.n2o4IdealGas.simulate({T:310,volumeM3:.001,n4:.001,n2:.0001,K:.2,kappa:.5,durationSec:1200,points:300}).rows[0].p4Pa);
      await p.waitForFunction(v=>document.querySelector('.detector:not([hidden]) .transport + output')?.innerText.includes(v),String(Number((expected/1e5).toPrecision(5))));
      const play=p.locator('.transport button').first();
      await play.click();
      await p.waitForFunction(()=>+document.querySelector('.transport input').value>0);
      await play.click();
      await fits();
      const time=await p.inputValue('.transport input');
      await p.goto(base+'#model.n2o4');
      await p.waitForSelector('#workbench #phys-T');
      await p.goBack();
      await p.waitForSelector('.transport');
      assert.equal(await p.inputValue('.transport input'),time);
      await p.click('.transport button:nth-child(2)');
      assert.equal(await p.inputValue('.transport input'),'0');
      await p.reload();
      await p.waitForSelector('.transport');
      await p.click('#flight a[href="#explore"]');
      await p.waitForSelector('#workspace-query');
      await p.close();
      console.log(width,height,'passed');
    }
    assert.deepEqual(errors,[]);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
