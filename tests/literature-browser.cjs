const assert = require('node:assert/strict');
const { chromium } = require('playwright');

function fixture(title = 'Reading an Electrochemistry Paper') {
  const page = '/Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 6 0 R >> >>';
  const stream = (body, entries = '') => '<< ' + entries + '/Length ' + Buffer.byteLength(body) + ' >>\nstream\n' + body + '\nendstream';
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R /Outlines 9 0 R /Metadata 13 0 R >>',
    '<< /Type /Pages /Kids [3 0 R 4 0 R 5 0 R] /Count 3 >>',
    '<< ' + page + ' /Contents 7 0 R >>',
    '<< ' + page + ' /Contents 8 0 R >>',
    '<< ' + page + ' /Contents 12 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    stream([
      'BT /F1 11 Tf 52 789 Td (CF LITERATURE - SYNTHETIC TEST DOCUMENT) Tj ET',
      'BT /F1 24 Tf 52 748 Td (Reading an Electrochemistry Paper) Tj ET',
      'BT /F1 12 Tf 52 718 Td (Example Author; Test Author) Tj 0 -19 Td (doi: 10.0000/cf-fixture) Tj ET',
      '0.2 0.4 0.32 RG 52 679 m 543 679 l S',
      'BT /F1 16 Tf 52 645 Td (01  Methods) Tj 260 0 Td (02  Interpretation) Tj ET',
      'BT /F1 12 Tf 52 612 Td (The canonical ensemble is discussed.) Tj 0 -20 Td (This column contains selectable text.) Tj',
      '0 -20 Td (X-ray diffraction is a method topic.) Tj 0 -20 Td (Butler-Volmer describes electrode kinetics.) Tj ET',
      'BT /F1 12 Tf 312 612 Td (This fixture contains no measured data.) Tj 0 -20 Td (Tafel slope requires a fitting interval.) Tj',
      '0 -20 Td (Use a shared potential scale.) Tj ET',
      '0.45 0.67 0.57 RG 70 220 430 250 re S 90 240 m 90 445 l 470 240 m 90 240 l S',
      '0.11 0.44 0.37 RG 2 w 97 266 m 165 278 l 230 300 l 295 333 l 360 376 l 445 425 l S',
      'BT /F1 11 Tf 72 192 Td (Figure 1. Schematic trace for testing the region reader.) Tj ET',
    ].join('\n')),
    stream('BT /F1 21 Tf 52 748 Td (Discussion) Tj /F1 12 Tf 0 -45 Td (The canonical ensemble appears again.) Tj ET'),
    '<< /Type /Outlines /First 10 0 R /Last 10 0 R /Count 1 >>',
    '<< /Title (Discussion) /Parent 9 0 R /Dest [4 0 R /Fit] >>',
    '<< /Title (' + title + ') /Author (Example Author; Test Author) /Subject (doi: 10.0000/cf-fixture) >>',
    stream('0.85 g 50 500 450 240 re f'),
    stream([
      '<x:xmpmeta xmlns:x="adobe:ns:meta/">',
      '<rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">',
      '<rdf:Description rdf:about="" xmlns:prism="http://prismstandard.org/namespaces/basic/2.0/">',
      '<prism:publicationName>Fixture Chemistry Journal</prism:publicationName>',
      '<prism:publicationDate>2024-06-15</prism:publicationDate>',
      '</rdf:Description></rdf:RDF></x:xmpmeta>',
    ].join('\n'), '/Type /Metadata /Subtype /XML '),
  ];
  let pdf = '%PDF-1.4\n';
  const offsets = objects.map((object, i) => {
    const start = Buffer.byteLength(pdf);
    pdf += (i + 1) + ' 0 obj\n' + object + '\nendobj\n';
    return start;
  });
  const xref = Buffer.byteLength(pdf);
  pdf += 'xref\n0 ' + (objects.length + 1) + '\n0000000000 65535 f \n'
    + offsets.map(offset => String(offset).padStart(10, '0') + ' 00000 n \n').join('')
    + 'trailer\n<< /Size ' + (objects.length + 1) + ' /Root 1 0 R /Info 11 0 R >>\nstartxref\n' + xref + '\n%%EOF\n';
  return { name: 'CF-test.pdf', mimeType: 'application/pdf', buffer: Buffer.from(pdf) };
}

async function main() {
  const browser = await chromium.launch({ executablePath: process.env.CF_CHROMIUM || chromium.executablePath(),
    headless: true, args: ['--no-sandbox'] });
  try {
    const base = process.env.CF_TEST_URL || 'http://127.0.0.1:8765/';
    const mobile = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    try {
      await mobile.addInitScript(() => { delete URL.parse; delete ReadableStream.prototype[Symbol.asyncIterator]; });
      const mobilePage = await mobile.newPage();
      const sent = [];
      let quota = false;
      await mobile.route('https://api.mymemory.translated.net/get?*', route => {
        const url = new URL(route.request().url());
        assert.equal(url.searchParams.get('langpair'), 'en|zh-CN');
        assert.equal(route.request().headers().referer, undefined);
        assert.ok(Buffer.byteLength(url.searchParams.get('q')) <= 480);
        sent.push(url.searchParams.get('q'));
        return route.fulfill({ json: quota ? { responseStatus: 429 } : {
          responseStatus: 200, responseData: { translatedText: '电极电位 &amp; 溶液' },
        }, headers: { 'Access-Control-Allow-Origin': '*' } });
      });
      await mobilePage.goto(base + 'literature/index.html#bookmark');
      await mobilePage.waitForURL('**/literature/read.html#bookmark');
      const [mobileChooser] = await Promise.all([
        mobilePage.waitForEvent('filechooser'), mobilePage.locator('#empty-import-button').tap(),
      ]);
      assert.deepEqual(await mobilePage.evaluate(() => [
        URL.parse('paper.pdf', 'https://example.com/docs/').href,
        URL.parse('not a valid absolute URL'),
      ]), ['https://example.com/docs/paper.pdf', null]);
      await mobileChooser.setFiles(fixture());
      await mobilePage.locator('.textLayer').getByText('The canonical ensemble is discussed.', { exact: true }).waitFor();
      const worker = mobilePage.workers().find(worker => worker.url().endsWith('/pdf-worker.mjs'));
      assert.ok(worker, 'PDF.js rendered the document with the compatibility worker');
      assert.equal(await worker.evaluate(() => URL.parse('bad URL')), null);
      assert.equal(sent.length, 0, 'reading a document makes no translation requests');
      await mobilePage.locator('#translation-toggle').tap();
      await mobilePage.locator('#translate-page').tap();
      await mobilePage.locator('#translation-consent button[value=cancel]').tap();
      assert.equal(sent.length, 0, 'cancel prevents sending page text');
      await mobilePage.locator('#translate-page').tap();
      await mobilePage.locator('#translation-consent button[value=translate]').tap();
      await mobilePage.getByText('电极电位 & 溶液').first().waitFor();
      await mobilePage.waitForFunction(() => document.querySelector('#translation-status').textContent.startsWith('完成'));
      const pageOneCount = sent.length;
      await mobilePage.locator('#next').tap();
      await mobilePage.waitForFunction(() => document.querySelector('#page').value === '2');
      assert.equal(sent.length, pageOneCount, 'single-page consent does not enable automatic translation');
      await mobilePage.locator('#translation-auto').tap();
      await mobilePage.keyboard.press('Escape');
      assert.equal(sent.length, pageOneCount, 'Escape is cancellation even after an earlier approval');
      assert.equal(await mobilePage.locator('#translation-auto').isChecked(), false);
      quota = true;
      await mobilePage.locator('#translation-auto').tap();
      await mobilePage.locator('#translation-consent button[value=translate]').tap();
      await mobilePage.getByText(/已达在线服务配额/).waitFor();
      quota = false;
      await mobilePage.locator('#translation-retry').tap();
      await mobilePage.waitForFunction(() => document.querySelector('#translation-status').textContent.startsWith('完成'));
      assert.match(sent.at(-1), /canonical ensemble appears again/);
      const pageTwoCount = sent.length;
      await mobilePage.locator('#next').tap();
      await mobilePage.getByText(/本页没有可提取的文字/).waitFor();
      assert.equal(sent.length, pageTwoCount, 'a scanned page makes no translation requests');
      await mobilePage.locator('#prev').tap();
      await mobilePage.waitForFunction(() => document.querySelector('#translation-status').textContent.startsWith('完成'));
      assert.equal(sent.length, pageTwoCount, 'revisited page uses the session cache');
      await mobilePage.locator('#translation-view-original').tap();
      const selectedText = await mobilePage.evaluate(() => {
        const source = [...document.querySelectorAll('.textLayer span')]
          .find(node => node.textContent.includes('canonical ensemble appears again'));
        const range = document.createRange();
        range.selectNodeContents(source);
        const selected = window.getSelection();
        selected.removeAllRanges();
        selected.addRange(range);
        return selected.toString();
      });
      await mobilePage.locator('#translate-selection').tap();
      await mobilePage.getByText(/第 2 页 · 选区译文/).waitFor();
      assert.equal(sent.at(-1), selectedText.trim());
      assert.equal(await mobilePage.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    } finally { await mobile.close(); }
    const context = await browser.newContext({ viewport: { width: 1440, height: 980 }, serviceWorkers: 'allow' });
    const page = await context.newPage();
    const errors = [], external = [], writes = [];
    page.on('pageerror', error => errors.push(error.message));
    context.on('request', request => {
      if (new URL(request.url()).origin !== new URL(base).origin) external.push(request.url());
      if (request.method() !== 'GET') writes.push(request.method() + ' ' + request.url());
    });
    await page.goto(base);
    await page.getByRole('link', { name: 'CF Literature' }).click();
    const [chooser] = await Promise.all([
      page.waitForEvent('filechooser'), page.locator('#import-button').click(),
    ]);
    await chooser.setFiles(fixture());
    await page.locator('.textLayer').getByText('The canonical ensemble is discussed.', { exact: true }).waitFor();
    assert.equal(await page.locator('#title').textContent(), 'Reading an Electrochemistry Paper');
    assert.equal(await page.locator('#page-total').textContent(), '/ 3');
    assert.match(await page.locator('#byline').textContent(), /Fixture Chemistry Journal · 2024/);
    await page.locator('#import').setInputFiles(fixture());
    await page.waitForFunction(() => document.querySelector('#message').textContent.includes('跳过 1'));
    assert.equal(await page.locator('#documents li').count(), 1);
    await page.locator('#outline button').getByText('Discussion').click();
    await page.waitForFunction(() => document.querySelector('#page').value === '2');
    await page.locator('#page').fill('3');
    await page.locator('#page').press('Tab');
    await page.waitForFunction(() => document.querySelector('#selection-summary').textContent.includes('OCR'));
    await page.locator('#query').fill('canonical ensemble');
    await page.locator('#search').click();
    await page.waitForFunction(() => document.querySelector('#search-count').textContent.includes('2 页，2 处'));
    await page.locator('#results button').first().click();
    await page.locator('.textLayer').getByText('The canonical ensemble is discussed.', { exact: true }).waitFor();
    await page.evaluate(() => {
      const span = [...document.querySelectorAll('.textLayer span')]
        .find(element => element.textContent === 'The canonical ensemble is discussed.');
      const range = document.createRange();
      range.selectNodeContents(span);
      window.getSelection().removeAllRanges();
      window.getSelection().addRange(range);
    });
    await page.locator('#comment').fill('Verify the ensemble assumptions.');
    await page.locator('#highlight').click();
    await page.locator('.page-mark.highlight').first().waitFor();
    for (const rotation of [90, 180, 270, 0]) {
      await page.locator('#rotate').click();
      await page.locator('.textLayer[data-main-rotation="' + rotation + '"]').waitFor();
      await page.locator('.page-mark.highlight').first().waitFor();
    }
    await page.locator('#scan-page').click();
    const match = page.locator('#concept-matches li').filter({ hasText: /canonical ensemble/i });
    await match.getByRole('button', { name: '确认关联' }).click();
    await page.locator('#notes').fill('The fixture contains no experimental data.');
    await page.getByRole('button', { name: '保存笔记' }).click();
    await page.getByRole('button', { name: '收藏', exact: true }).click();
    await page.locator('#metadata-panel summary').click();
    await page.locator('#metadata [name=journal]').fill('Fixture Journal');
    await page.locator('#metadata [name=folder]').fill('Methods');
    await page.locator('#metadata [name=tags]').fill('electrochemistry');
    await page.getByRole('button', { name: '保存文献信息' }).click();
    await page.locator('#metadata-panel summary').click();
    await page.locator('#filter').fill('Methods');
    assert.equal(await page.locator('#documents button').count(), 1);
    await page.locator('#filter').clear();
    const [markdown] = await Promise.all([
      page.waitForEvent('download'), page.locator('[data-format=md]').click(),
    ]);
    const chunks = [];
    for await (const chunk of await markdown.createReadStream()) chunks.push(chunk);
    assert.match(Buffer.concat(chunks).toString(), /Verify the ensemble assumptions/);
    await page.locator('#concept-links a').click();
    await page.locator('#detail h3').getByText('量子正则系综').waitFor();
    await page.locator('#detail a').getByText('Reading an Electrochemistry Paper · 第 1 页').click();
    await page.locator('.page-mark.highlight').first().waitFor();
    assert.equal(await page.locator('#notes').inputValue(), 'The fixture contains no experimental data.');

    await page.locator('#zoom-out').click();
    await page.waitForFunction(() => Number.parseInt(document.querySelector('#fit').textContent) < 120);
    await page.locator('#figure').click();
    const paper = await page.locator('.pdf-paper').boundingBox();
    const visible = await page.locator('#viewport').boundingBox();
    const zoom = paper.width / 595;
    const x = paper.x + 70 * zoom, y = paper.y + 372 * zoom;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 430 * zoom, Math.min(y + 250 * zoom, visible.y + visible.height - 5), { steps: 4 });
    await page.mouse.up();
    await page.locator('#figure-image canvas').waitFor();
    await page.locator('#save-figure').click();
    await page.locator('.page-mark.figure').waitFor();

    for (const width of [390, 768, 1280]) {
      await page.setViewportSize({ width, height: 920 });
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'overflow at ' + width);
    }
    await page.setViewportSize({ width: 1440, height: 980 });
    if (process.env.CF_PREVIEW) await page.screenshot({ path: process.env.CF_PREVIEW });
    await page.locator('.menu summary').click();
    await page.waitForFunction(() => navigator.serviceWorker.controller);
    const [backup] = await Promise.all([page.waitForEvent('download'), page.locator('#backup').click()]);
    const backupPath = await backup.path();
    await page.locator('.menu summary').click();
    await page.locator('#next').click();
    await page.waitForFunction(() => document.querySelector('#page').value === '2');
    await page.locator('.textLayer').getByText('The canonical ensemble appears again.').waitFor();
    await page.locator('.pdf-paper[data-ready=true]').waitFor();
    await page.locator('#viewport').evaluate(el => { el.scrollTop = 100; });
    const saved = await page.evaluate(async () => {
      const { listDocuments } = await import('./store.mjs');
      for (let attempt = 0; attempt < 30; attempt++) {
        const [doc] = await listDocuments();
        if (doc.page === 2 && doc.scrollTop === 100) return true;
        await new Promise(resolve => setTimeout(resolve, 40));
      }
      return false;
    });
    assert.equal(saved, true, 'page and scroll position committed to IndexedDB');
    await context.setOffline(true);
    await page.reload();
    await page.locator('.textLayer').getByText('The canonical ensemble appears again.').waitFor();
    assert.equal(await page.locator('#page').inputValue(), '2');
    await page.waitForFunction(() => document.querySelector('#viewport').scrollTop === 100);
    assert.equal(await page.locator('#notes').inputValue(), 'The fixture contains no experimental data.');
    await context.setOffline(false);
    page.once('dialog', dialog => dialog.accept());
    await page.locator('#delete').click();
    await page.waitForFunction(() => document.querySelector('#doc-count').textContent === '0 篇');
    await page.locator('.menu summary').click();
    await page.locator('#restore').setInputFiles(backupPath);
    await page.waitForFunction(() => document.querySelector('#doc-count').textContent === '1 篇');
    await page.locator('.menu summary').click();
    await page.locator('#documents button').click();
    await page.locator('.page-mark.highlight').first().waitFor();
    assert.equal(await page.locator('#notes').inputValue(), 'The fixture contains no experimental data.');
    const payload = fixture('Second local paper');
    const drop = await page.evaluateHandle(({ bytes, name, mimeType }) => {
      const transfer = new DataTransfer();
      transfer.items.add(new File([new Uint8Array(bytes)], name, { type: mimeType }));
      return transfer;
    }, { bytes: [...payload.buffer], name: payload.name, mimeType: payload.mimeType });
    await page.locator('#viewport').dispatchEvent('drop', { dataTransfer: drop });
    await page.waitForFunction(() => document.querySelector('#doc-count').textContent === '2 篇');
    assert.equal(await page.locator('#title').textContent(), 'Second local paper');
    await page.locator('#documents button').getByText('Reading an Electrochemistry Paper', { exact: false }).click();
    await page.locator('.page-mark.highlight').first().waitFor();
    assert.deepEqual(errors, []);
    assert.deepEqual(external, []);
    assert.deepEqual(writes, []);
    console.log('CF Literature browser acceptance passed: PDF, local annotations, knowledge round trip, offline reload, exports and restore.');
  } finally { await browser.close(); }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
