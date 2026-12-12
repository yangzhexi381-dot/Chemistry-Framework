/* Optional browser acceptance; requires local HTTP server and Playwright. */
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CF_CHROMIUM||chromium.executablePath(),headless:true,args:['--no-sandbox'],proxy:process.env.CF_BROWSER_PROXY?{server:process.env.CF_BROWSER_PROXY}:undefined});
 try{
  const page=await browser.newPage({ignoreHTTPSErrors:Boolean(process.env.CF_BROWSER_PROXY)}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  const base=process.env.CF_TEST_URL||'http://127.0.0.1:8765/';
  await page.goto(base+'#explore');
  const workspace = page.locator('#workspace-query');
  const workspaceResults = page.locator('#workspace-results');
  await workspace.fill('Hamiltonian');
  await workspaceResults.getByRole('link', { name: '哈密顿算符', exact: true }).click();
  await page.waitForURL(base+'#concept/qm.hamiltonian');
  await page.locator('#detail h3').filter({ hasText: '哈密顿算符' }).waitFor();
  await page.locator('#workspace-principles > summary').click();
  await page.locator('#workspace-principles').getByText('数学空间与表示', { exact: true }).click();
  await page.locator('#workspace-principles').getByRole('link', { name: '哈密顿算符', exact: true }).waitFor();
  await workspace.fill('Arrhenius');
  await workspaceResults.locator('a[href^="#learn/"]').first().waitFor();
  await workspace.fill('丹尼尔');
  await workspaceResults.getByRole('link', { name: '丹尼尔电池', exact: true }).click();
  await page.waitForURL(base+'#model.daniell');
  await page.goBack();
  await page.waitForURL(base+'#concept/qm.hamiltonian');
  await page.reload();
  await page.locator('#workspace-recent').getByRole('link', { name: '哈密顿算符', exact: true }).waitFor();
  await workspace.fill('no-such-concept-cf');
  await workspaceResults.getByText('未找到匹配项。可尝试概念、课程或模型名称。').waitFor();
  await page.keyboard.press('Escape');
  assert.ok(await workspaceResults.isHidden());
  // Reset the graph camera before exercising the independent legacy route sequence.
  await page.goto(base);
  await page.reload();

  await page.goto(base+'#learn/pc.11.1');
  await page.waitForFunction(()=>document.querySelector('#curriculum-current h2'));
  assert.match(await page.locator('#curriculum-current h2').innerText(),/化学动力学的任务和目的/);
  assert.equal(await page.locator('nav.tabs .tab').count(),4);
  assert.equal(await page.locator('nav.tabs [data-page="electrochem"]').count(),0);
  assert.equal(await page.locator('nav.tabs [data-page="workbench"]').count(),1);
  assert.equal(await page.locator('nav.tabs [data-page="learn"]').count(),0);
  assert.ok(await page.locator('#theory').evaluate(node=>node.classList.contains('active')));
  assert.ok(await page.locator('#learn').evaluate(node=>node.closest('.page')?.id==='theory'));
  await page.goto(base+'#theory');
  assert.equal(await page.locator('#theory #unified-theory-board').count(),1);
  assert.equal(await page.locator('#theory #unified-theory-board .textbook-chapters').count(),0);
  assert.equal(await page.locator('#theory #unified-theory-board #learn').count(),1);
  const theoryNav = page.getByRole('navigation', { name: '理论知识领域' });
  await theoryNav.getByRole('link', { name: '统计与热力学' }).waitFor();
  assert.equal(await theoryNav.locator('[data-theory-domain-link]').count(), 6);
  const physical = theoryNav.getByRole('group', { name: '物理化学', exact: true });
  assert.deepEqual(await physical.locator('[data-theory-domain-link]').evaluateAll(links=>links.map(link=>link.dataset.theoryDomainLink)), ['thermo','kinetics','electrochem']);
  assert.equal(await theoryNav.locator('[data-theory-domain-link="structure"]').innerText(),'结构化学');
  assert.equal(await page.locator('.theory-domain:visible').count(), 1);
  assert.ok(await page.locator('#learn').isHidden());
  assert.equal(await page.locator('#theory-outline [data-concept]').count(), 67);
  await theoryNav.getByRole('link', { name: '统计与热力学' }).click();
  await page.waitForURL(base + '#theory/thermo');
  const thermo = page.locator('#theory-thermo:visible');
  await thermo.waitFor();
  assert.match(await thermo.locator('.discipline-breadcrumb').innerText(), /物理化学/);
  assert.ok(await physical.evaluate(el=>el.classList.contains('is-current')));
  assert.deepEqual(await thermo.locator('.theory-topic h4').allTextContents(), [
    '热库、温度与统计系综', '能级布居与配分函数', '内能、熵与 Helmholtz 自由能', 'Gibbs 能、化学平衡与非体积功'
  ]);
  await thermo.locator('summary').first().click();
  await thermo.getByRole('heading', { name: '量子正则系综', exact: true }).waitFor();
  await theoryNav.getByRole('link', { name: '电化学与界面' }).click();
  await page.waitForURL(base + '#theory/electrochem');
  await page.locator('#theory-electrochem:visible').getByRole('link', { name: '可逆电池热力学' }).click();
  await page.getByRole('heading', { name: '可逆电池热力学', exact: true }).waitFor();
  assert.equal(await page.locator('#curriculum-book').inputValue(), 'electrochem');
  assert.equal(await page.locator('#curriculum-chapter option').count(), 3);
  assert.ok(await page.locator('#theory-outline').isHidden());
  await page.locator('#curriculum-current').getByRole('link', { name: '丹尼尔电池 →' }).click();
  await page.locator('#workbench.active #daniell-cell').waitFor();
  await page.goBack();
  await page.getByRole('heading', { name: '可逆电池热力学', exact: true }).waitFor();
  await page.getByRole('link', { name: '返回知识目录' }).click();
  await page.waitForURL(base + '#theory/electrochem');
  await page.locator('#theory-electrochem:visible').waitFor();
  await page.goto(base+'#learn/pc.11.1');
  await page.waitForFunction(()=>document.querySelector('#curriculum-current h2')?.textContent.includes('化学动力学的任务和目的'));
  assert.equal(await page.locator('#curriculum-chapter option').count(),1);
  for(const width of [390,768,1280]){
   await page.setViewportSize({width,height:900});
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth),`overflow at ${width}`);
  }
  await page.locator('#curriculum-current summary').first().click();
  assert.ok(await page.locator('#curriculum-current details[open]').count()>0);
  await page.locator('#curriculum-search').fill('Arrhenius');
  await page.locator('#curriculum-search-form button[type=submit]').click();
  await page.waitForFunction(()=>document.querySelector('#curriculum-main')?.textContent.includes('Arrhenius'));
  assert.ok(await page.locator('.curriculum-search-result').count()>0);
  await page.locator('#curriculum-clear').click();
  await page.locator('#curriculum-sections a[href="#learn/pc.11.7"]').click();
  await page.waitForFunction(()=>document.querySelector('#curriculum-current h2')?.textContent.includes('温度对反应速率的影响'));
  await page.goBack();await page.waitForFunction(()=>document.querySelector('#curriculum-current h2')?.textContent.includes('化学动力学的任务和目的'));
  await page.goForward();await page.waitForFunction(()=>document.querySelector('#curriculum-current h2')?.textContent.includes('温度对反应速率的影响'));
  await page.goto(base+'#explore');
  await page.locator('#graph .node[data-node="battery.emf"] .network-hit-target').click();
  await page.locator('#detail a[href="#model.daniell"]').click();
  const daniell = page.locator('#workbench.active #daniell-cell');
  await daniell.getByRole('heading', { name: '丹尼尔电池' }).waitFor();
  assert.equal(new URL(page.url()).hash, '#model.daniell');
  assert.equal(await daniell.locator('#daniell-emf').innerText(), '1.1000 V');
  await daniell.getByLabel('Zn²⁺ 活度').fill('10');
  await daniell.getByRole('button', { name: '计算电动势' }).click();
  assert.equal(await daniell.locator('#daniell-emf').innerText(), '1.0704 V');
  assert.equal(await daniell.locator('#daniell-quotient').innerText(), '10');
  await daniell.getByLabel('Cu²⁺ 活度').fill('0');
  await daniell.getByRole('button', { name: '计算电动势' }).click();
  await daniell.getByRole('alert').filter({ hasText: /Cu²⁺ 活度/ }).waitFor();
  assert.equal(await daniell.locator('#daniell-emf').innerText(), '—');
  await daniell.getByRole('button', { name: '恢复默认参数' }).click();
  await daniell.locator('#daniell-emf').filter({ hasText: '1.1000 V' }).waitFor();
  assert.equal(await daniell.getByRole('alert').count(), 0);
  for (const width of [390, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), 'Daniell model overflow at ' + width);
  }
  await daniell.getByRole('link', { name: /活度与非理想电解质/ }).click();
  await page.locator('#explore.active #detail h3').filter({ hasText: '活度与非理想电解质' }).waitFor();
  await page.locator('#detail a[href="#model.daniell"]').waitFor();
  await page.goto(base + '#model.daniell');
  await daniell.locator('#daniell-emf').filter({ hasText: '1.1000 V' }).waitFor();
  await page.goto(base+'#explore');
  assert.equal(await page.getByRole('navigation', { name: '课程入口' }).count(), 0);
  const structureGroup = page.getByRole('button', { name: /结构化学/ });
  const structureCourse = page.locator('#domains').getByRole('link', { name: /打开结构化学课程/ });
  assert.equal(await structureCourse.count(), 0);
  await structureGroup.click();
  assert.equal(await structureGroup.getAttribute('aria-expanded'), 'true');
  await structureCourse.click();
  const structure = page.locator('#theory.active #structure');
  await structure.waitFor({ state: 'visible' });
  assert.equal(new URL(page.url()).hash, '#structure');
  assert.equal(await structure.locator('[data-structure-chapter]').count(), 6);
  const journey = structure.locator('.quantum-journey');
  await journey.getByRole('heading', { name: /一个哈密顿算符/ }).waitFor();
  assert.equal(await journey.locator('svg a.quantum-node').count(), 7);
  assert.equal(await journey.locator('svg a[href="#learn/sc.1.2"]').count(), 1);
  await journey.getByRole('link', { name: '开始探索 →' }).click();
  await page.locator('#workbench.active #structure-studio [data-structure-mode="well"].active').waitFor();
  await page.locator('#structure-studio').getByRole('link', { name: '返回结构化学' }).click();
  await journey.waitFor();
  await journey.locator('svg a[href="#model.structure.orbitals"]').click();
  await page.locator('#workbench.active #structure-studio [data-structure-mode="orbitals"].active').waitFor();
  await page.locator('#structure-studio').getByRole('link', { name: '返回结构化学' }).click();
  await journey.waitFor();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  assert.equal(await journey.locator('.quantum-pulse').first().evaluate(el=>getComputedStyle(el).animationName),'none');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  for (const width of [390, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), 'structure path overflow at ' + width);
  }
  await structure.getByRole('link', { name: '操作一维势阱' }).click();
  await page.locator('#workbench.active #structure-studio [data-structure-mode="well"].active').waitFor();
  await page.locator('#structure-studio').getByRole('link', { name: '返回结构化学' }).click();
  await structure.waitFor({ state: 'visible' });
  await structure.getByRole('link', { name: '对称操作', exact: true }).click();
  const lesson = page.locator('#curriculum-current h2');
  await page.waitForFunction(() => document.querySelector('#curriculum-current h2')?.textContent.includes('对称操作'));
  assert.equal(await page.locator('#curriculum-book').inputValue(), 'structure');
  await page.locator('#curriculum-current').getByRole('link', { name: '返回结构化学' }).click();
  await page.waitForURL(base + '#structure');
  await structure.getByRole('link', { name: '对称操作', exact: true }).click();
  await page.waitForURL(base + '#learn/sc.4.1');
  assert.equal(await page.locator('#curriculum-chapter option').count(), 6);
  await page.locator('#curriculum-chapter').selectOption('sc-05');
  await page.waitForFunction(() => document.querySelector('#curriculum-current h2')?.textContent.includes('二面角'));
  assert.equal(await page.locator('#curriculum-sections a').count(), 9);
  await page.locator('#curriculum-sections a[href="#learn/sc.5.2"]').click();
  await lesson.filter({ hasText: /杂化轨道/ }).waitFor();
  await page.locator('#curriculum-current a[href="#learn/sc.2.1"]').click();
  await lesson.filter({ hasText: /单电子原子轨道/ }).waitFor();
  await page.goto(base + '#learn/sc.4.6');
  await page.locator('#curriculum-current nav[aria-label="相邻小节"] a[href="#learn/sc.5.1"]').click();
  await page.waitForURL(base + '#learn/sc.5.1');
  await page.locator('#curriculum-current nav[aria-label="相邻小节"] a[href="#learn/sc.4.6"]').click();
  await page.waitForURL(base + '#learn/sc.4.6');
  await page.goto(base + '#learn/sc.6.2');
  await page.waitForFunction(() => document.querySelector('#curriculum-current h2')?.textContent.includes('配位场'));
  assert.match(await page.locator('#curriculum-current').innerText(), /−2Δo \+ 2P/);
  for (const width of [390, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), 'structure lesson overflow at ' + width);
  }
  await page.goto(base + '#concept/structure.c2v_symmetry');
  await page.locator('#detail a[href="#learn/sc.4.6"]').click();
  await lesson.filter({ hasText: /群的表示/ }).waitFor();
  await page.locator('#curriculum-current a[href="#model.structure.symmetry"]').click();
  await page.waitForFunction(() => document.querySelector('#workbench')?.classList.contains('active'));
  assert.ok(await page.locator('#structure-studio').isVisible());
  await page.goto(base+'#explore');
  await page.waitForFunction(()=>document.querySelectorAll('#graph .atlas-cluster').length===6);
  await page.locator('#network-reset').click();
  assert.equal(await page.locator('#graph #network-svg').count(),1);
  assert.equal(await page.locator('#graph .network-node').count(),67);
  assert.equal(await page.locator('#graph .network-relation').count(),54);
  assert.equal(await page.locator('#graph .network-relation.is-cross').count(),11);
  assert.equal(await page.locator('#graph .network-junction').count()>0,true);
  const initialView=await page.locator('#network-svg').getAttribute('viewBox');
  assert.equal(await page.locator('#network-viewport.is-overview').count(),1);
  assert.equal(await page.locator('#network-svg .network-node circle:not(.network-hit-target)').count(),67);
  assert.ok(await page.locator('#network-svg .network-node .network-label tspan').count()>67,'full labels are wrapped, not truncated');
  await page.locator('#domains .atlas-jump[data-group="structure"]').click();
  assert.equal(await page.locator('#network-viewport.is-domain-zoom').count(),1);
  await page.locator('#network-zoom-in').click();
  assert.equal(await page.locator('#network-viewport.is-detail-zoom').count(),1);
  const overlaps=await page.locator('#network-svg .network-node[data-group="structure"] .network-label').evaluateAll(labels=>{
    const boxes=labels.filter(el=>getComputedStyle(el).display!=='none').map(el=>el.getBBox());
    let count=0;
    for(let i=0;i<boxes.length;i++)for(let j=i+1;j<boxes.length;j++){
      const a=boxes[i],b=boxes[j];
      if(Math.min(a.x+a.width,b.x+b.width)-Math.max(a.x,b.x)>2 &&
         Math.min(a.y+a.height,b.y+b.height)-Math.max(a.y,b.y)>2)count++;
    }
    return count;
  });
  assert.equal(overlaps,0,'zoomed labels must not overlap');
  await page.locator('#network-reset').click();
  assert.equal(await page.locator('#network-viewport.is-overview').count(),1);
  assert.equal(initialView,'0 0 1840 1380');
  assert.match(await page.locator('#graph .network-footnote').innerText(),/8 个关系子网，5 个节点/);
  await page.locator('#network-zoom-in').click();
  assert.notEqual(await page.locator('#network-svg').getAttribute('viewBox'),initialView);
  await page.locator('#network-zoom-out').click();
  await page.locator('#network-reset').click();
  assert.equal(await page.locator('#network-svg').getAttribute('viewBox'),initialView);
  assert.equal((await page.locator('#node-count').innerText()),'67 个节点 · 54 条关系');
  assert.equal(await page.locator('#domains .atlas-jump').count(),6);
  assert.deepEqual(await page.locator('#domains [data-discipline="physical"] .atlas-jump').evaluateAll(buttons=>buttons.map(button=>button.dataset.group)), ['thermo','kinetics','electrochem']);
  assert.equal(await page.locator('#domains .domain-btn').count(),0);
  assert.equal(await page.locator('#graph .atlas-node').count(),67);
  assert.equal(await page.locator('#graph .atlas-bridge').count(),11);
  assert.equal(await page.locator('#relations .relation-card').count(),54);
  assert.equal(await page.locator('#graph [data-atlas-group="matter"] .atlas-node').count(),15);
  assert.equal(await page.locator('#graph [data-atlas-group="kinetics"] .atlas-node').count(),14);
  const expectedGroups={matter:15,structure:13,thermo:16,kinetics:14,electrochem:7,analysis:2};
  for(const [id,count] of Object.entries(expectedGroups)){
   assert.equal(await page.locator('#atlas-'+id+' .atlas-node').count(),count,id);
  }
  await page.locator('#domains .atlas-jump[data-group="kinetics"]').click();
  assert.equal(await page.locator('#graph .network-node').count(),67,'topic click must not filter/hide nodes');
  assert.notEqual(await page.locator('#network-svg').getAttribute('viewBox'),initialView,'topic control zooms within the same graph');
  await page.locator('#domains .atlas-jump[data-group="matter"]').click();
  await page.locator('.network-index>summary').click();
  assert.equal(await page.locator('#graph .atlas-cluster').count(),6,'secondary index has all six regions');
  await page.locator('#atlas-matter details.atlas-more summary').click();
  await page.locator('#network-reset').click();
  await page.locator('#graph .node[data-node="matter.h2plus"] .network-hit-target').click();
  assert.match(await page.locator('#detail').innerText(),/化学式|元素计量/);
  await page.locator('#detail a[href="#model.h2plus"]').click();
  await page.waitForFunction(()=>document.querySelector('#workbench')?.classList.contains('active'));
  await page.goto(base+'#explore');
  await page.locator('#network-reset').click();
  await page.locator('#graph .node[data-node="matter.n2o4"] .network-hit-target').click();
  assert.match(await page.locator('#detail').innerText(),/N₂O₄/);
  await page.locator('#detail a[href="#model.n2o4"]').click();
  await page.waitForFunction(()=>document.querySelector('#workbench')?.classList.contains('active'));
  await page.goto(base+'#explore');
  await page.locator('#domains .atlas-jump[data-group="kinetics"]').click();
  assert.equal(await page.locator('#graph .node[data-node^="kinetics.ch11."]').count(),10);
  const numberedConcepts=await page.locator('#graph .node[data-node^="kinetics.ch11."]').evaluateAll(nodes=>nodes.some(n=>/^11\.\d+/.test(n.textContent)));
  assert.equal(numberedConcepts,false);
  await page.locator('#network-reset').click();
  await page.locator('#graph .node[data-node="kinetics.ch11.3"] .network-hit-target').click();
  assert.match(await page.locator('#detail h3').innerText(),/速率方程/);
  await page.locator('#detail a[href="#learn/pc.11.3"]').click();
  await page.waitForFunction(()=>document.querySelector('#curriculum-current h2')?.textContent.includes('化学反应的速率方程'));
  assert.ok(await page.locator('#theory').evaluate(e=>e.classList.contains('active')));
  await page.goto(base+'#concept/kinetics.ch11.8');
  await page.waitForFunction(()=>document.querySelector('#detail h3')?.textContent.includes('活化能'));
  assert.ok(await page.locator('#graph .network-node[data-node="kinetics.ch11.8"]').evaluate(node=>node.classList.contains('selected')));
  assert.notEqual(await page.locator('#network-svg').getAttribute('viewBox'),initialView,'deep link focuses the actual network node');
  await page.goto(base+'#explore');
  await page.locator('#domains .atlas-jump[data-group="kinetics"]').click();
  await page.locator('#network-reset').click();
  await page.locator('#graph .node[data-node="kinetics.ch11.4"] .network-hit-target').click();
  await page.locator('#detail a[href="#learn/pc.11.4"]').click();
  await page.waitForFunction(()=>document.querySelector('#curriculum-current h2')?.textContent.includes('具有简单级数的反应'));
  assert.ok(await page.locator('#theory').evaluate(e=>e.classList.contains('active')));
  for(const width of [390,768,1280]){
   await page.setViewportSize({width,height:850});
   await page.goto(base+'#explore');
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth),'unified atlas page overflow '+width);
   assert.equal(await page.locator('#graph .network-node').count(),67);
   assert.equal(await page.locator('#graph .network-relation').count(),54);
  }
  // A real mobile-sized browser starts with a legible topic, not tiny 67-node labels.
  const mobilePage=await browser.newPage({ignoreHTTPSErrors:Boolean(process.env.CF_BROWSER_PROXY),viewport:{width:390,height:840},isMobile:true,hasTouch:true});
  try{
   await mobilePage.goto(base+'#explore');
   await mobilePage.waitForFunction(()=>document.querySelectorAll('#network-svg .network-node').length===67);
   assert.equal(await mobilePage.locator('#network-viewport.is-overview').count(),1);
   const courseLink = mobilePage.locator('#domains').getByRole('link', { name: /打开结构化学课程/ });
   assert.equal(await courseLink.count(), 0);
   await mobilePage.getByRole('button', { name: /结构化学/ }).tap();
   await mobilePage.waitForFunction(() => {
     const link = document.querySelector('#atlas-structure-course a').getBoundingClientRect();
     return link.top >= 0 && link.bottom <= window.innerHeight;
   });
   await courseLink.tap();
   const mobileCourse = mobilePage.locator('#theory.active #structure');
   await mobileCourse.waitFor();
   await mobilePage.waitForFunction(() => {
     const heading = document.querySelector('#sc-theory-heading').getBoundingClientRect();
     return heading.top >= 0 && heading.bottom <= window.innerHeight;
   });
   let releaseChapter;
   const chapterGate = new Promise(resolve => { releaseChapter = resolve; });
   await mobilePage.route('**/data/curriculum/sc-05.json', async route => {
     await chapterGate;
     await route.continue();
   });
   try {
     await mobileCourse.getByRole('link', { name: '杂化轨道', exact: true }).tap();
     await mobilePage.waitForFunction(() => {
       const heading = document.querySelector('#curriculum-heading').getBoundingClientRect();
       return heading.top >= 0 && heading.bottom <= window.innerHeight;
     });
     await mobilePage.getByText('正在加载所选小节 sc.5.2…', { exact: true }).waitFor();
     assert.equal(await mobilePage.locator('#curriculum-current').count(), 0);
     releaseChapter();
     await mobilePage.waitForFunction(() => {
       const heading = document.querySelector('#curriculum-current h2');
       if (!heading?.textContent.includes('杂化轨道')) return false;
       const rect = heading.getBoundingClientRect();
       return rect.top >= 0 && rect.bottom <= window.innerHeight && document.activeElement === heading;
     });
     await mobilePage.getByRole('link', { name: '返回结构化学' }).tap();
     await mobileCourse.waitFor();
   } finally {
     releaseChapter();
     await mobilePage.unroute('**/data/curriculum/sc-05.json');
   }
   await mobilePage.goto(base+'#explore');
   await mobilePage.locator('#network-reset').click();
   assert.equal(await mobilePage.locator('#network-svg').getAttribute('viewBox'),'0 0 1840 1380');
   assert.equal(await mobilePage.locator('#network-svg .network-node').count(),67);
   assert.ok(await mobilePage.locator('#network-svg .network-node .network-label').evaluateAll(labels=>labels.filter(el=>getComputedStyle(el).display!=='none').length)>=20);
   await mobilePage.locator('#domains .atlas-jump[data-group="matter"]').click();
   assert.equal(await mobilePage.locator('#network-viewport.is-domain-zoom').count(),1);
   await mobilePage.locator('#network-zoom-in').click();
   assert.equal(await mobilePage.locator('#network-viewport.is-detail-zoom').count(),1);
   assert.ok(await mobilePage.locator('#network-svg .network-node[data-group="matter"] .network-label').evaluateAll(labels=>labels.every(el=>getComputedStyle(el).display!=='none')));
   assert.equal(await mobilePage.locator('#network-pan-toggle').count(),0,'touch panning requires no toggle');
   assert.equal(await mobilePage.locator('#graph .network-node .network-hit-target').count(),67);
   assert.ok(await mobilePage.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth),'mobile network layout overflow');
   const beforePan=await mobilePage.locator('#network-svg').getAttribute('viewBox');
   await mobilePage.evaluate(()=>{
    const svg=document.getElementById('network-svg'),rect=svg.getBoundingClientRect();
    const x=rect.left+rect.width/2,y=rect.top+rect.height/2;
    const emit=(type,id,dx,dy)=>svg.dispatchEvent(new PointerEvent(type,{
      bubbles:true,cancelable:true,pointerId:id,pointerType:'touch',button:0,
      clientX:x+dx,clientY:y+dy,isPrimary:id===111
    }));
    emit('pointerdown',111,0,0);emit('pointermove',111,65,30);emit('pointerup',111,65,30);
   });
   assert.notEqual(await mobilePage.locator('#network-svg').getAttribute('viewBox'),beforePan,'one-finger pan must change the camera');
   const beforePinch=(await mobilePage.locator('#network-svg').getAttribute('viewBox')).split(' ').map(Number)[2];
   await mobilePage.evaluate(()=>{
    const svg=document.getElementById('network-svg'),rect=svg.getBoundingClientRect();
    const x=rect.left+rect.width/2,y=rect.top+rect.height/2;
    const emit=(type,id,dx)=>svg.dispatchEvent(new PointerEvent(type,{
      bubbles:true,cancelable:true,pointerId:id,pointerType:'touch',button:0,
      clientX:x+dx,clientY:y,isPrimary:id===201
    }));
    emit('pointerdown',201,-35);emit('pointerdown',202,35);
    emit('pointermove',201,-70);emit('pointermove',202,70);
    emit('pointerup',201,-70);emit('pointerup',202,70);
   });
   const afterPinch=(await mobilePage.locator('#network-svg').getAttribute('viewBox')).split(' ').map(Number)[2];
   assert.ok(afterPinch<beforePinch,'pinch-out must zoom in');
   await mobilePage.locator('#network-reset').click();
   assert.equal(await mobilePage.locator('#network-svg').getAttribute('viewBox'),'0 0 1840 1380');
   await mobilePage.locator('#domains .atlas-jump[data-group="kinetics"]').click();
   assert.equal(await mobilePage.locator('#network-svg .network-node').count(),67);
  } finally {await mobilePage.close();}
  for(const moduleId of ['explore','inquire','theory','electrochem','workbench']){
    await page.goto(base+'#'+moduleId);
    if (moduleId === 'theory') await page.locator('#theory-connections summary').click();
    const host=page.locator('#'+moduleId+' [data-knowledge-module="'+moduleId+'"]');
    await host.locator('.knowledge-bridge-card').first().waitFor();
    assert.ok(await host.locator('a.concept-link').count()>0,moduleId);
    await host.locator('a.concept-link').first().click();
    await page.waitForFunction(()=>document.querySelector('#explore')?.classList.contains('active')&&document.querySelector('#detail .statement'));
    assert.ok((await page.locator('#detail h3').innerText()).length>0);
  }
  await page.goto(base+'#concept/kinetics.ch11.8');
  await page.waitForFunction(()=>document.querySelector('#detail h3')?.textContent.includes('活化能'));
  await page.goto(base+'#inquire');
  await page.locator('.inquiry-examples summary').click();
  await page.locator('#case-list .case-btn').last().click();
  await page.locator('#analyze').click();
  await page.locator('#analysis a[href="#concept/battery.measurement"]').first().waitFor();
  const photo='光化学反应ΔG≤Wf，Wf是非膨胀功。反应只取决于吸收的光子数？看起来是不满足热力学第二定律的。';
  let calls=[];
  let serviceMode='found';
  const crossref='https://api.crossref.org/works?**';
  await page.route(crossref, async route=>{
    calls.push(new URL(route.request().url()).searchParams.get('query.bibliographic'));
    if(serviceMode==='fail') return route.abort();
    const items=serviceMode==='empty'?[]:[{DOI:'10.12345/test',title:['Browser test metadata'],issued:{'date-parts':[[2025]]}}];
    await route.fulfill({json:{message:{items}},headers:{'access-control-allow-origin':'*'}});
  });
  await page.locator('#intuition').fill(photo);
  await page.locator('#system').fill('恒温恒压，持续光照');
  await page.locator('#analyze').click();
  assert.equal(await page.locator('.inquiry-original').textContent(),photo);
  assert.equal(await page.locator('#analysis a[href="#concept/battery.measurement"]').count(),0);
  await page.locator('#analysis a[href="#concept/kinetics.photochemical_quantum_yield"]').first().waitFor();
  assert.match(await page.locator('.inquiry-keywords').innerText(),/光子/);
  assert.match(await page.locator('#literature-status').innerText(),/尚未检索/);
  assert.deepEqual(calls,[]);
  for(const width of [390,768,1280]){
    await page.setViewportSize({width,height:900});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth),`inquiry overflow at ${width}`);
  }
  await page.locator('#literature-query').fill('photochemical quantum yield');
  await page.locator('#literature-search').click();
  await page.locator('#literature-results a[href="https://doi.org/10.12345/test"]').waitFor();
  assert.deepEqual(calls,['photochemical quantum yield']);
  await page.locator('#save-inquiry').click();
  await page.getByText('已保存在此浏览器。', {exact:true}).waitFor();
  await page.reload();
  await page.locator('#saved-inquiries .saved-item').last().click();
  assert.equal(await page.locator('.inquiry-original').textContent(),photo);
  assert.match(await page.locator('#literature-status').innerText(),/返回 1 条题录/);
  assert.deepEqual(calls,['photochemical quantum yield']);
  serviceMode='fail';
  await page.locator('#literature-search').click();
  await page.getByText('暂时无法完成检索。', {exact:false}).waitFor();
  serviceMode='empty';
  await page.locator('#literature-query').fill('edited query');
  await page.locator('#literature-search').click();
  await page.getByText('未找到可展示的题录', {exact:false}).waitFor();
  await page.locator('#analysis a[href="#concept/kinetics.photochemical_quantum_yield"]').first().click();
  await page.waitForFunction(()=>document.querySelector('#explore')?.classList.contains('active'));
  assert.match(await page.locator('#detail h3').innerText(),/量子产率/);
  await page.goto(base+'#inquire');
  await page.locator('#intuition').fill('Cr³⁺是否改变 UOR 的亚硝酸盐选择性？');
  await page.locator('#system').clear();
  await page.locator('#analyze').click();
  await page.getByText('当前知识网络没有识别到足够明确的概念', {exact:false}).waitFor();
  assert.equal(await page.locator('#analysis a.concept-link').count(),0);
  await page.unroute(crossref);
  await page.goto(base+'#workbench');
  assert.ok(await page.locator('#workbench').evaluate(e=>e.classList.contains('active')));
  assert.equal(await page.locator('#workbench #electrochem').count(),1);
  assert.deepEqual(await page.locator('#workbench .module-jump-links a').evaluateAll(links => links.map(link => link.getAttribute('href'))),
    ['#workbench', '#electrochem', '#model.structure.well']);
  await page.getByRole('navigation', { name: '体系与模型导航' }).getByRole('link', { name: '结构与光谱模型' }).click();
  await page.waitForURL(base + '#model.structure.well');
  await page.locator('#workbench.active #structure-studio [data-structure-mode="well"].active').waitFor();
  await page.locator('#workbench .module-jump-links a[href="#electrochem"]').click();
  assert.ok(await page.locator('#workbench').evaluate(e=>e.classList.contains('active')));
  await page.locator('#electrochem .mode-btn[data-mode="charge"]').click();
  assert.ok(await page.locator('#electrochem .mode-btn[data-mode="charge"]').evaluate(e=>e.classList.contains('active')));
  await page.goto(base+'#electrochem');
  assert.ok(await page.locator('#workbench').evaluate(e=>e.classList.contains('active')));
  assert.equal(await page.locator('#electrochem .textbook-chapters').count(),0);
  // Seven structure-chemistry modes share the same native workbench and knowledge routes.
  await page.goto(base+'#structure');
  await page.waitForFunction(()=>document.querySelectorAll('#structure [data-structure-chapter]').length===6);
  const expectedModelRoutes = ['well','orbitals','terms','coupling','spectra','symmetry','huckel'].map(mode=>'#model.structure.'+mode).sort();
  for (const area of ['.theory-topic-list','.quantum-journey']) {
    const routes = await page.locator('#structure '+area+' a[href^="#model.structure."]').evaluateAll(links=>links.map(link=>link.getAttribute('href')).sort());
    assert.deepEqual(routes,expectedModelRoutes,area+' must link to exactly the seven existing model routes');
  }
  assert.equal(await page.locator('#structure-studio').count(),1,'one native model runtime');
  for(const mode of ['well','orbitals','terms','coupling','spectra','symmetry','huckel']){
    await page.goto(base+'#model.structure.'+mode);
    await page.waitForFunction(expected=>document.querySelector('#workbench')?.classList.contains('active')&&document.querySelector('#structure-studio .sc-mode-tabs button.active')?.dataset.structureMode===expected,mode);
    assert.equal(await page.locator('#structure-studio .sc-page:not([hidden])').count(),1);
    const visible=page.locator('#structure-studio .sc-page:not([hidden])');
    assert.ok(await visible.locator('canvas,svg').count()>0,mode);
    assert.ok((await page.locator('#sc-mode-boundary').innerText()).length>10);
    await page.locator('#sc-concept-link').click();
    await page.waitForFunction(()=>document.querySelector('#explore')?.classList.contains('active'));
  }
  await page.goto(base+'#model.structure.well');
  await page.locator('#nBox').evaluate(el=>{el.value='5';el.dispatchEvent(new Event('input',{bubbles:true}))});
  assert.match(await page.locator('#boxEnergy').innerText(),/25 E/);
  await page.goto(base+'#model.structure.orbitals');
  await page.locator('#orbSelect').selectOption('3p');
  assert.equal(await page.locator('#rNodes').innerText(),'1');
  await page.goto(base+'#model.structure.terms');
  await page.locator('#termConfig button[data-val="pp"]').click();
  assert.equal(await page.locator('#termGrid button').count(),3);
  await page.goto(base+'#model.structure.coupling');
  await page.locator('#coupling').evaluate(el=>{el.value='1.2';el.dispatchEvent(new Event('input',{bubbles:true}))});
  assert.equal(await page.locator('#couplingOut').innerText(),'1.20');
  await page.goto(base+'#model.structure.spectra');
  await page.locator('#vibModel button[data-val="morse"]').click();
  assert.ok(await page.locator('#vibModel button[data-val="morse"]').evaluate(el=>el.classList.contains('on')));
  const morseLabels=await page.locator('#dissoc').evaluate(slider=>{
    const context=document.querySelector('#vibCanvas').getContext('2d');
    const fillText=context.fillText;
    let labels=[];
    context.fillText=function(text,...args){labels.push(text);return fillText.call(this,text,...args)};
    try {
      return ['3','7'].map(value=>{
        labels=[];
        slider.value=value;
        slider.dispatchEvent(new Event('input',{bubbles:true}));
        return labels;
      });
    } finally {
      context.fillText=fillText;
    }
  });
  assert.ok(morseLabels[0].includes('v=5'));
  assert.ok(!morseLabels[0].includes('v=6'));
  assert.ok(morseLabels[1].includes('v=6'));
  await page.goto(base+'#model.structure.symmetry');
  await page.locator('#irrepF').selectOption('B1');
  assert.match(await page.locator('#selResult').innerText(),/A₁|允许|禁戒/);
  await page.goto(base+'#model.structure.huckel');
  await page.locator('#hN').evaluate(el=>{el.value='6';el.dispatchEvent(new Event('input',{bubbles:true}))});
  assert.equal(await page.locator('#hNOut').innerText(),'6');
  for(const width of [390,768,1280]){
    await page.setViewportSize({width,height:850});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth),'structure studio overflow '+width);
  }
  await page.goto(base+'#model.n2o4');assert.ok(await page.locator('#workbench').evaluate(e=>e.classList.contains('active')));
  await page.goto(base+'#learn/pc.unknown.0');await page.waitForFunction(()=>document.querySelector('.curriculum-route-warning'));
  let fail=true;
  await page.route('**/data/curriculum/pc-11.json',r=>fail?r.fulfill({status:503,body:'temporarily unavailable'}):r.continue());
  await page.goto(base+'#learn/pc.11.1');await page.reload();
  await page.waitForFunction(()=>document.querySelector('#curriculum-errors')?.textContent.includes('503'));
  await page.waitForFunction(() => document.querySelector('#curriculum-status')?.textContent.includes('已加载 9 / 10'));
  fail=false;await page.getByRole('button',{name:'重试未加载内容',exact:true}).click();
  await page.waitForFunction(()=>document.querySelector('#curriculum-current h2')?.textContent.includes('化学动力学的任务和目的')&&document.querySelector('#curriculum-errors').hidden);
  assert.deepEqual(errors,[]);
  console.log('PASS: screenshot-style spiral graph, 67 nodes and 54 relations, no label overlap, mobile gestures, structure chapters, original-query validation and literature states');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
