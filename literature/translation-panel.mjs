import { splitForTranslation, translateSegment } from './translation.mjs';

export function makeTranslationPanel() {
  const $ = id => document.getElementById(id);
  const panel = $('translation-panel');
  const surface = $('reading-surface');
  const status = $('translation-status');
  const results = $('translation-results');
  const consent = $('translation-consent');
  const cache = new Map();
  let current = null;
  let selected = '';
  let auto = false;
  let active = null;
  let pending = null;
  let retry = null;

  function showMobileTranslation(show) {
    surface.classList.toggle('mobile-translation', show);
    $('translation-view-original').setAttribute('aria-pressed', String(!show));
    $('translation-view-chinese').setAttribute('aria-pressed', String(show));
  }

  function show(open) {
    panel.hidden = !open;
    surface.classList.toggle('with-translation', open);
    $('translation-switch').hidden = !open;
    $('translation-toggle').setAttribute('aria-expanded', String(open));
    if (!open) showMobileTranslation(false);
  }

  function updateControls() {
    $('translation-toggle').disabled = !current;
    $('translate-selection').disabled = !selected;
    $('translation-auto').checked = auto;
    $('translation-retry').hidden = !retry;
  }

  function cancel() {
    active?.abort();
    active = null;
    retry = null;
    results.replaceChildren();
    results.scrollTop = 0;
    $('translation-heading').textContent = '中文译文';
    status.textContent = '可翻译当前页或 PDF 中的选区。';
    updateControls();
  }

  function appendChunk(original, translated) {
    const entry = document.createElement('li');
    const text = document.createElement('p');
    text.textContent = translated;
    const source = document.createElement('details');
    const summary = document.createElement('summary');
    summary.textContent = '查看对应原文';
    const quote = document.createElement('p');
    quote.textContent = original;
    quote.lang = 'en';
    source.append(summary, quote);
    entry.append(text, source);
    results.append(entry);
  }

  async function run(scope, text = '') {
    if (!current) return;
    cancel();
    const page = current;
    const controller = new AbortController();
    active = controller;
    const { signal } = controller;
    $('translation-heading').textContent = '第 ' + page.number + ' 页 · ' + (scope === 'selection' ? '选区译文' : '中文译文');
    status.textContent = '正在提取文字…';
    let complete = 0;
    try {
      const source = scope === 'selection' ? text : await page.read();
      if (signal.aborted) return;
      if (!source.trim()) {
        status.textContent = '本页没有可提取的文字。扫描页需先做 OCR。';
        return;
      }
      if (!/[A-Za-z]{2,}/.test(source)) {
        status.textContent = '未找到可译的英文文本。公式和图表可在原文中查看。';
        return;
      }
      const chunks = splitForTranslation(source);
      for (const chunk of chunks) {
        if (signal.aborted) return;
        status.textContent = '正在翻译 ' + (complete + 1) + ' / ' + chunks.length + ' 段…';
        let translated = cache.get(chunk);
        if (translated === undefined) {
          translated = await translateSegment(chunk, signal);
          if (signal.aborted) return;
          if (cache.size >= 240) cache.delete(cache.keys().next().value);
          cache.set(chunk, translated);
        }
        appendChunk(chunk, translated);
        complete++;
      }
      status.textContent = '完成 · ' + complete + ' 段 · MyMemory';
    } catch (error) {
      if (signal.aborted) return;
      status.textContent = (complete ? '已译 ' + complete + ' 段。' : '') + (error.message || '翻译失败。');
      retry = { scope, text };
      updateControls();
    } finally {
      if (active === controller) active = null;
    }
  }

  function request(scope, enableAuto = false) {
    if (!current) return;
    const text = scope === 'selection' ? selected : '';
    if (scope === 'selection' && !text) return;
    if (!auto) {
      pending = { page: current, scope, text, enableAuto };
      $('translation-consent-scope').textContent = enableAuto
        ? '本次打开的这篇文献。开启后，翻页会自动发送新页提取的文本。'
        : scope === 'selection' ? '本次选中的文本片段。' : '本次当前页提取出的文本。';
      consent.returnValue = 'cancel';
      consent.showModal();
      updateControls();
      return;
    }
    showMobileTranslation(true);
    run(scope, text);
  }

  consent.addEventListener('close', () => {
    const action = pending;
    pending = null;
    if (consent.returnValue !== 'translate' || !action || action.page !== current) return;
    if (action.enableAuto) auto = true;
    showMobileTranslation(true);
    run(action.scope, action.text);
  });

  $('translation-toggle').addEventListener('click', () => {
    if (panel.hidden) show(true);
    else {
      auto = false;
      cancel();
      show(false);
    }
  });
  $('translation-auto').addEventListener('change', event => {
    if (event.target.checked) request('page', true);
    else {
      auto = false;
      active?.abort();
      active = null;
      retry = null;
      status.textContent = '已关闭自动翻译。';
      updateControls();
    }
  });
  $('translate-page').addEventListener('click', () => request('page'));
  $('translate-selection').addEventListener('click', () => request('selection'));
  $('translation-retry').addEventListener('click', () => {
    if (!retry) return;
    const { scope, text } = retry;
    if (auto) run(scope, text);
    else {
      pending = { page: current, scope, text, enableAuto: false };
      $('translation-consent-scope').textContent = scope === 'selection' ? '上次选中的文本片段。' : '当前页提取出的文本。';
      consent.returnValue = 'cancel';
      consent.showModal();
    }
  });
  $('translation-view-original').addEventListener('click', () => showMobileTranslation(false));
  $('translation-view-chinese').addEventListener('click', () => showMobileTranslation(true));

  return {
    setPage(page) {
      if (current?.id === page?.id && current?.number === page?.number) return;
      if (current?.id !== page?.id) {
          auto = false;
      }
      current = page;
      selected = '';
      if (consent.open) consent.close('cancel');
      cancel();
      if (!page) show(false);
      if (auto) run('page');
    },
    setSelection(text) {
      selected = text;
      updateControls();
    },
  };
}
