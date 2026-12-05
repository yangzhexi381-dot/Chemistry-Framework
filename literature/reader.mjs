import { matchConcepts, normalizeText, notesMarkdown, pdfImportMetadata, referenceExports, searchPages } from './core.mjs?v=5';
import { loadPdf, makePage, pageText, quadRect, readOutline, rectQuad } from './pdf.mjs';
import { addDocuments, fileId, listDocuments, readDocument, readFile, removeDocument, updateDocument } from './store.mjs';
import { createBackup, restoreBackup } from './backup.mjs';
import { makeTranslationPanel } from './translation-panel.mjs';

const $ = id => document.getElementById(id);
const translation = makeTranslationPanel();
history.scrollRestoration = 'manual';
const statusNames = { unread: '未读', reading: '阅读中', read: '已读' };
const kinds = { highlight: '高亮', underline: '下划线', figure: '图表' };
const state = { documents: [], doc: null, pdf: null, task: null, view: null, zoom: null,
  documentVersion: 0, renderVersion: 0, searchVersion: 0, text: new Map(), selection: null, area: null };
const knowledge = fetch('../data/knowledge.json').then(response => {
  if (!response.ok) throw new Error('知识网络数据无法载入。');
  return response.json();
}).then(data => data.nodes);
knowledge.catch(() => {});

function announce(message) { $('message').textContent = message; }
function report(error) {
  announce(error.name === 'QuotaExceededError' ? '本地存储空间不足。请备份并移除不再需要的文献后重试。' : error.message);
}
function run(action) {
  return event => Promise.resolve().then(() => action(event)).catch(report);
}
function button(text, action) {
  const control = document.createElement('button');
  control.type = 'button';
  control.textContent = text;
  control.addEventListener('click', run(action));
  return control;
}
function line(text, tag = 'small') {
  const element = document.createElement(tag);
  element.textContent = text;
  return element;
}
function item(parent, ...children) {
  const li = document.createElement('li');
  li.append(...children);
  parent.append(li);
  return li;
}

function renderLibrary() {
  const query = normalizeText($('filter').value);
  const filter = $('filter-status').value;
  $('doc-count').textContent = state.documents.length + ' 篇';
  $('documents').replaceChildren();
  const docs = state.documents.filter(doc => {
    const matchesStatus = !filter || (filter === 'starred' ? doc.starred : doc.status === filter);
    return matchesStatus && normalizeText([doc.title, doc.authors, doc.journal, doc.year, doc.doi,
      doc.folder, doc.tags, doc.name].join(' ')).includes(query);
  }).sort((a, b) => b.openedAt - a.openedAt || a.title.localeCompare(b.title));
  for (const doc of docs) {
    const link = button((doc.starred ? '★ ' : '') + doc.title, () => openDocument(doc.id));
    if (doc.id === state.doc?.id) link.setAttribute('aria-current', 'true');
    item($('documents'), link, line([doc.folder, statusNames[doc.status], doc.page + '/' + doc.pages,
      doc.tags].filter(Boolean).join(' · ')));
  }
  if (!docs.length) item($('documents'), line(state.documents.length ? '没有符合条件的文献' : '还没有导入文献'));
}
async function refreshLibrary() {
  state.documents = await listDocuments();
  renderLibrary();
}
function renderDocument(resetForms = false) {
  const doc = state.doc;
  const { pdf, text } = state;
  translation.setPage(doc && pdf ? { id: doc.id, number: doc.page, read: () => getText(pdf, doc.page, text) } : null);
  $('title').textContent = doc?.title || 'PDF 阅读器';
  $('byline').textContent = doc ? [doc.authors, doc.journal, doc.year].filter(Boolean).join(' · ') : '';
  $('empty').hidden = !!doc;
  $('tools-content').hidden = !doc;
  $('tools-empty').hidden = !!doc;
  $('page').value = doc?.page || 1;
  $('page').max = doc?.pages || 1;
  $('page-total').textContent = '/ ' + (doc?.pages || 0);
  $('progress').textContent = doc ? '进度 ' + doc.page + '/' + doc.pages : '';
  $('star').textContent = doc?.starred ? '已收藏 ★' : '收藏';
  $('star').setAttribute('aria-pressed', String(!!doc?.starred));
  for (const id of ['page', 'fit', 'zoom-out', 'zoom-in', 'rotate', 'query', 'search', 'figure', 'star', 'scan-page']) {
    $(id).disabled = !doc;
  }
  $('prev').disabled = !doc || doc.page <= 1;
  $('next').disabled = !doc || doc.page >= doc.pages;
  if (!doc) return;
  if (resetForms) {
    $('notes').value = doc.notes;
    for (const field of $('metadata').elements) {
      if (field.name) field.value = doc[field.name];
    }
    $('comment').value = '';
  }
  renderAnnotations();
  renderLinks();
}

async function save(id, change) {
  const updated = await updateDocument(id, change);
  if (!updated) throw new Error('该文献已被移除。');
  if (state.doc?.id === id) {
    state.doc = updated;
    renderDocument();
  }
  await refreshLibrary();
  return updated;
}

async function importFiles(files) {
  let lastId;
  let added = 0;
  let duplicates = 0;
  const errors = [];
  for (const file of files) {
    let task;
    try {
      announce('正在读取 ' + file.name);
      const bytes = await file.arrayBuffer();
      const id = await fileId(bytes);
      if (await readDocument(id)) {
        duplicates++;
        lastId = id;
        continue;
      }
      task = loadPdf(bytes);
      const pdf = await task.promise;
      const firstPage = await pageText(pdf, 1).catch(() => '');
      const fields = await pdfImportMetadata(pdf, firstPage, file.name);
      const doc = { ...fields, id, name: file.name, pages: pdf.numPages, page: 1, rotation: 0,
        scrollTop: 0, scrollLeft: 0, openedAt: 0, starred: false, status: 'unread', notes: '', folder: '', tags: '', annotations: [], links: [] };
      if (await addDocuments([{ document: doc, file }])) added++;
      else duplicates++;
      lastId = id;
    } catch (error) {
      const reason = error.name === 'PasswordException' ? '暂不支持加密 PDF' : error.message;
      errors.push(file.name + '（' + reason + '）');
    } finally {
      await task?.destroy();
    }
  }
  if (lastId) await openDocument(lastId);
  announce([added ? '导入 ' + added + ' 篇' : '', duplicates ? '跳过 ' + duplicates + ' 个相同文件' : '',
    errors.length ? '导入失败：' + errors.join('、') : ''].filter(Boolean).join(' · '));
}

function setSelection(selection = null) {
  state.selection = selection;
  translation.setSelection(selection?.text || '');
  $('selection-summary').textContent = selection?.text || '选中 PDF 文本后可添加标记。';
  for (const id of ['highlight', 'underline', 'scan-selection']) $(id).disabled = !selection;
}

async function openDocument(id, targetPage) {
  if (!/^[a-f0-9]{64}$/.test(id)) return;
  const version = ++state.documentVersion;
  ++state.searchVersion;
  state.activeQuery = '';
  const oldTask = state.task;
  state.task = null;
  state.doc = null;
  state.pdf = null;
  state.text = new Map();
  state.zoom = null;
  clearPage();
  $('outline').replaceChildren();
  $('concept-matches').replaceChildren();
  $('query').value = '';
  $('search-panel').hidden = true;
  renderDocument();
  if (oldTask) await oldTask.destroy();
  const [doc, file] = await Promise.all([readDocument(id), readFile(id)]);
  if (version !== state.documentVersion) return;
  if (!doc || !file) { announce('此浏览器中没有这篇本地文献。'); return; }
  const bytes = await file.arrayBuffer();
  if (version !== state.documentVersion) return;
  const task = loadPdf(bytes);
  state.task = task;
  const pdf = await task.promise;
  if (version !== state.documentVersion) return;
  const page = Math.min(pdf.numPages, Math.max(1, targetPage || doc.page));
  const updated = await updateDocument(id, current => ({
    openedAt: Date.now(), page, ...(targetPage ? { scrollTop: 0, scrollLeft: 0 } : {}), status: current.status === 'unread' ? 'reading' : current.status,
  }));
  if (version !== state.documentVersion || !updated) return;
  state.doc = updated;
  state.pdf = pdf;
  renderDocument(true);
  const url = new URL(location.href);
  url.search = new URLSearchParams({ doc: id });
  history.replaceState(null, '', url);
  await Promise.all([drawPage(true, updated), refreshLibrary(), showOutline(pdf, version)]);
}
async function showOutline(pdf, version) {
  const entries = await readOutline(pdf).catch(() => []);
  if (version !== state.documentVersion) return;
  if (!entries.length) item($('outline'), line('此 PDF 没有内嵌目录'));
  for (const entry of entries) {
    const link = button(entry.title, () => goTo(entry.page));
    link.style.paddingInlineStart = 8 + Math.min(entry.depth, 4) * 10 + 'px';
    item($('outline'), link, line('第 ' + entry.page + ' 页'));
  }
}
function clearPage() {
  clearTimeout(resizeTimer);
  ++state.renderVersion;
  state.view?.cancel();
  state.view = null;
  state.area = null;
  state.figureDrag = null;
  $('figure').setAttribute('aria-pressed', 'false');
  $('viewport').classList.remove('select-figure');
  if ($('figure-dialog').open) $('figure-dialog').close();
  setSelection();
  $('page-view').replaceChildren();
}
function getText(pdf, page, cache = state.text) {
  if (!cache.has(page)) cache.set(page, pageText(pdf, page).catch(error => {
    cache.delete(page);
    throw error;
  }));
  return cache.get(page);
}
async function drawPage(resetScroll = true, position = null) {
  if (!state.doc) return;
  const { page, rotation } = state.doc;
  const frame = $('viewport');
  const scroll = resetScroll ? position : { scrollLeft: frame.scrollLeft, scrollTop: frame.scrollTop };
  clearPage();
  const version = state.renderVersion;
  const pdf = state.pdf;
  const source = await pdf.getPage(page);
  if (version !== state.renderVersion) return;
  const native = source.getViewport({ scale: 1, rotation: (source.rotate + rotation) % 360 });
  const maxWidth = Math.max(120, (frame.clientWidth || $('reading-surface').clientWidth) - 28);
  const scale = state.zoom ?? Math.min(1.65, maxWidth / native.width);
  const view = makePage(source, scale, rotation);
  state.view = { ...view, page, scale };
  $('page-view').append(view.paper);
  $('fit').textContent = Math.round(scale * 100) + '% · 适合宽度';
  frame.scrollTo(scroll?.scrollLeft || 0, scroll?.scrollTop || 0);
  state.view.positionReady = true;
  try { await view.ready; }
  catch (error) { if (version === state.renderVersion) throw error; }
  if (version !== state.renderVersion) return;
  view.paper.dataset.ready = 'true';
  drawMarks();
  const text = await getText(pdf, page);
  if (version !== state.renderVersion) return;
  $('selection-summary').textContent = text
    ? '选中 PDF 文本后可添加标记。'
    : '此页无可提取文本，可能是扫描页。当前没有配置 OCR；仍可使用图表选区。';
}
async function goTo(input, rotation = state.doc?.rotation) {
  if (!state.doc) return;
  const { id, pages, page } = state.doc;
  const target = Number.isFinite(input) ? Math.min(pages, Math.max(1, Math.trunc(input))) : page;
  const updated = await updateDocument(id, () => ({ page: target, rotation, scrollLeft: 0, scrollTop: 0, openedAt: Date.now() }));
  if (state.doc?.id !== id || !updated) return;
  state.doc = updated;
  renderDocument();
  $('concept-matches').replaceChildren();
  await Promise.all([drawPage(), refreshLibrary()]);
}

async function search(event) {
  event.preventDefault();
  if (!state.doc) return;
  const query = $('query').value.trim();
  if (!normalizeText(query)) return;
  const version = ++state.searchVersion;
  const pdf = state.pdf;
  const cache = state.text;
  const pages = [];
  let unreadable = 0;
  $('search-panel').hidden = false;
  $('results').replaceChildren();
  for (let i = 1; i <= pdf.numPages; i++) {
    if (version !== state.searchVersion) return;
    $('search-count').textContent = '正在索引 ' + i + '/' + pdf.numPages + ' 页';
    pages.push(await getText(pdf, i, cache).catch(() => { unreadable++; return ''; }));
  }
  if (version !== state.searchVersion) return;
  const matches = searchPages(pages, query);
  const empty = pages.filter(page => !page).length - unreadable;
  $('search-count').textContent = matches.length + ' 页，' + matches.reduce((sum, match) => sum + match.count, 0) + ' 处'
    + (empty ? ' · ' + empty + ' 页无可提取文本' : '') + (unreadable ? ' · ' + unreadable + ' 页提取失败' : '');
  state.activeQuery = normalizeText(query);
  for (const match of matches) {
    item($('results'), button('第 ' + match.page + ' 页 · ' + match.count + ' 处', () => goTo(match.page)),
      line(match.snippet));
  }
  drawMarks();
}
function selectionChanged() {
  const view = state.view;
  const selected = document.getSelection();
  if (!view || !selected?.rangeCount || selected.isCollapsed) return;
  const range = selected.getRangeAt(0);
  const text = selected.toString().trim();
  if (!text || !view.text.contains(range.startContainer) || !view.text.contains(range.endContainer)) return;
  const quads = Array.from(range.getClientRects())
    .filter(rect => rect.width > 0 && rect.height > 0)
    .map(rect => rectQuad(rect, view));
  if (quads.length) setSelection({ page: view.page, text, quads });
}
function drawMarks() {
  const view = state.view;
  if (!view || !state.doc) return;
  view.marks.replaceChildren();
  for (const entry of state.doc.annotations.filter(entry => entry.page === view.page)) {
    for (const quad of entry.quads) {
      const shape = document.createElement('span');
      shape.className = 'page-mark ' + entry.kind;
      for (const [key, val] of Object.entries(quadRect(quad, view))) shape.style[key] = val + 'px';
      view.marks.append(shape);
    }
  }
  markSearch(view);
}
function markSearch(view) {
  if (!globalThis.CSS?.highlights || !globalThis.Highlight) return;
  CSS.highlights.delete('pdf-search');
  const query = state.activeQuery;
  if (!query) return;
  let text = '';
  const segments = [];
  for (const span of view.text.querySelectorAll('span:not(.markedContent)')) {
    const node = span.firstChild;
    if (node?.nodeType !== Node.TEXT_NODE) continue;
    const normalized = normalizeText(node.data);
    if (!normalized) continue;
    if (text) text += ' ';
    segments.push({ start: text.length, end: text.length + normalized.length, node });
    text += normalized;
  }
  const ranges = [];
  for (let start = text.indexOf(query); start >= 0; start = text.indexOf(query, start + query.length)) {
    const end = start + query.length;
    for (const segment of segments) {
      if (segment.start >= end) break;
      if (segment.end <= start) continue;
      // The text span supplies the original PDF geometry even when Unicode normalization changes its length.
      const range = document.createRange();
      range.selectNodeContents(segment.node);
      ranges.push(range);
    }
  }
  if (ranges.length) CSS.highlights.set('pdf-search', new Highlight(...ranges));
}
async function annotate(kind, selection = state.selection) {
  if (!state.doc || !selection) return;
  const entry = { ...selection, kind, id: crypto.randomUUID(), comment: $('comment').value.trim() };
  await save(state.doc.id, doc => ({ annotations: [...doc.annotations, entry] }));
  $('comment').value = '';
  setSelection();
  drawMarks();
  announce('已保存' + kinds[kind]);
}
function renderAnnotations() {
  $('annotations').replaceChildren();
  for (const entry of state.doc.annotations) {
    const label = '第 ' + entry.page + ' 页 · ' + kinds[entry.kind];
    item($('annotations'), button(label, async () => {
      await goTo(entry.page);
      if (entry.kind === 'figure') showFigure(entry, false);
    }), line(entry.text || ''), line(entry.comment || ''), button('删除' + kinds[entry.kind], async () => {
      await save(state.doc.id, doc => ({ annotations: doc.annotations.filter(a => a.id !== entry.id) }));
      drawMarks();
    }));
  }
}
function figureMode(enabled) {
  $('figure').setAttribute('aria-pressed', String(enabled));
  $('viewport').classList.toggle('select-figure', enabled);
  if (enabled) announce('在 PDF 页面上拖动，框选要放大的区域。');
}
function figureStart(event) {
  const view = state.view;
  if ($('figure').getAttribute('aria-pressed') !== 'true' || !view?.paper.contains(event.target)) return;
  event.preventDefault();
  const drag = document.createElement('span');
  drag.className = 'figure-drag';
  view.marks.append(drag);
  state.figureDrag = { x: event.clientX, y: event.clientY, pointer: event.pointerId, drag };
  $('viewport').setPointerCapture(event.pointerId);
}
function figureMove(event) {
  const start = state.figureDrag;
  const bounds = state.view?.paper.getBoundingClientRect();
  if (!start || !bounds || event.pointerId !== start.pointer) return;
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const x = clamp(event.clientX, bounds.left, bounds.right);
  const y = clamp(event.clientY, bounds.top, bounds.bottom);
  const rect = { left: Math.min(start.x, x), top: Math.min(start.y, y),
    right: Math.max(start.x, x), bottom: Math.max(start.y, y) };
  for (const [key, value] of Object.entries({ left: rect.left - bounds.left, top: rect.top - bounds.top,
    width: rect.right - rect.left, height: rect.bottom - rect.top })) start.drag.style[key] = value + 'px';
  start.rect = rect;
}
function figureEnd(event) {
  const start = state.figureDrag;
  if (!start || event.pointerId !== start.pointer) return;
  if (event.type !== 'pointercancel') figureMove(event);
  state.figureDrag = null;
  start.drag.remove();
  figureMode(false);
  const rect = start.rect;
  if (event.type === 'pointercancel' || !rect || rect.right - rect.left < 6 || rect.bottom - rect.top < 6) return;
  showFigure({ page: state.view.page, quads: [rectQuad(rect, state.view)], text: '' }, true);
}
function showFigure(entry, editable) {
  const view = state.view;
  if (!view || view.page !== entry.page) return;
  const crop = quadRect(entry.quads[0], view);
  const source = view.canvas;
  const sx = source.width / view.viewport.width;
  const sy = source.height / view.viewport.height;
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(crop.width * sx));
  canvas.height = Math.max(1, Math.round(crop.height * sy));
  canvas.getContext('2d').drawImage(source, crop.left * sx, crop.top * sy, crop.width * sx, crop.height * sy,
    0, 0, canvas.width, canvas.height);
  $('figure-image').replaceChildren(canvas);
  $('save-figure').hidden = !editable;
  state.area = entry;
  $('figure-dialog').showModal();
}

async function scan(selectionOnly) {
  if (!state.doc) return;
  const snapshot = state.doc;
  const chosen = state.selection;
  const text = selectionOnly ? chosen?.text : await getText(state.pdf, snapshot.page);
  const nodes = await knowledge;
  if (snapshot.id !== state.doc?.id || snapshot.page !== state.doc.page) return;
  const matches = matchConcepts(text || '', nodes);
  const output = $('concept-matches');
  output.replaceChildren();
  if (!matches.length) { output.append(line('此范围未匹配到现有知识节点。', 'p')); return; }
  const list = document.createElement('ol');
  list.className = 'item-list';
  for (const match of matches) {
    const provenance = { page: snapshot.page, nodeId: match.id, text: match.term };
    item(list, line(match.term + ' → ' + match.title, 'span'), button('确认关联', async () => {
      await save(snapshot.id, doc => ({ links: doc.links.some(link =>
        link.page === provenance.page && link.nodeId === provenance.nodeId) ? doc.links : [...doc.links, provenance] }));
      announce('已关联 ' + match.title);
    }));
  }
  output.append(list);
}
async function renderLinks() {
  const doc = state.doc;
  if (!doc?.links.length) { $('concept-links').replaceChildren(); return; }
  const nodes = await knowledge.catch(() => []);
  if (doc !== state.doc) return;
  $('concept-links').replaceChildren();
  for (const link of doc.links) {
    const node = nodes.find(entry => entry.id === link.nodeId);
    const action = node ? document.createElement('a') : line('待核对：' + link.nodeId, 'span');
    if (node) {
      action.href = '../index.html#concept/' + encodeURIComponent(node.id);
      action.textContent = node.title + ' ↗';
    }
    item($('concept-links'), action, button('回到第 ' + link.page + ' 页', () => goTo(link.page)),
      button('移除关联', () => save(doc.id, current => ({
        links: current.links.filter(entry => entry.nodeId !== link.nodeId || entry.page !== link.page),
      }))));
  }
}

function download(content, name, type = 'text/plain;charset=utf-8') {
  const url = URL.createObjectURL(content instanceof Blob ? content : new Blob([content], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
function exportDocument(event) {
  const format = event.target.dataset.format;
  const doc = state.doc;
  if (!format || !doc) return;
  const refs = referenceExports(doc);
  const content = {
    md: notesMarkdown(doc, doc.notes, doc.annotations, doc.links),
    bib: refs.bibtex,
    ris: refs.ris,
    json: JSON.stringify(doc, null, 2),
  };
  download(content[format], doc.title.replace(/[\\/:*?"<>|]/g, '_') + '.' + format);
}

function setTheme(dark) {
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  $('theme').textContent = dark ? '浅色' : '深色';
}
for (const pane of ['library', 'tools']) {
  const input = $(pane + '-width');
  const key = 'cf-literature-' + pane + '-width';
  const apply = () => document.documentElement.style.setProperty('--custom-' + pane + '-width', input.value + 'px');
  try {
    const stored = localStorage.getItem(key);
    if (stored) { input.value = stored; apply(); }
  } catch {}
  input.addEventListener('input', () => {
    apply();
    try { localStorage.setItem(key, input.value); } catch {}
  });
}
const narrow = matchMedia('(max-width: 850px)');
function setPane(id, open) {
  $(id).hidden = !open;
  $('toggle-' + id).setAttribute('aria-expanded', String(open));
  document.querySelector('.layout').classList.toggle('hide-' + id, !open);
}
function responsive() {
  for (const id of ['library', 'tools']) setPane(id, !narrow.matches);
}
function toggleImmersion() {
  const active = $('immersive').getAttribute('aria-pressed') !== 'true';
  $('immersive').setAttribute('aria-pressed', String(active));
  if (active) {
    setPane('library', false);
    setPane('tools', false);
    $('viewport').focus();
  } else responsive();
}

const fileInput = $('import');
const importButtons = [$('import-button'), $('empty-import-button')];
let importing = false;
async function importSelection(files) {
  if (!files.length || importing) return;
  importing = true;
  for (const button of importButtons) button.disabled = true;
  try {
    await importFiles(files);
  } finally {
    importing = false;
    for (const button of importButtons) button.disabled = false;
  }
}
for (const button of importButtons) button.addEventListener('click', () => {
  announce('请选择 PDF 文件。若内置浏览器无法打开文件选择器，可用系统 Chrome 或 Safari 打开本页。');
  fileInput.click();
});
fileInput.addEventListener('change', () => {
  const files = Array.from(fileInput.files);
  fileInput.value = '';
  importSelection(files).catch(report);
});
fileInput.addEventListener('cancel', () => announce('未选择文件。'));
const workspace = document.querySelector('.workspace');
workspace.addEventListener('dragover', event => {
  if (event.dataTransfer.types.includes('Files')) event.preventDefault();
});
workspace.addEventListener('drop', event => {
  const files = Array.from(event.dataTransfer.files);
  if (!files.length) return;
  event.preventDefault();
  if (!importButtons[0].disabled) importSelection(files).catch(report);
});
$('filter').addEventListener('input', renderLibrary);
$('filter-status').addEventListener('change', renderLibrary);
$('prev').addEventListener('click', run(() => goTo(state.doc.page - 1)));
$('next').addEventListener('click', run(() => goTo(state.doc.page + 1)));
$('page').addEventListener('change', run(event => goTo(event.target.valueAsNumber)));
for (const [id, factor] of [['zoom-in', 1.25], ['zoom-out', 0.8], ['fit', null]]) {
  $(id).addEventListener('click', run(() => {
    if (!state.view) return;
    state.zoom = factor ? Math.min(4, Math.max(0.15, state.view.scale * factor)) : null;
    return drawPage(false);
  }));
}
$('rotate').addEventListener('click', run(() => goTo(state.doc.page, (state.doc.rotation + 90) % 360)));
$('star').addEventListener('click', run(() => save(state.doc.id, doc => ({ starred: !doc.starred }))));
$('search-form').addEventListener('submit', event => { event.preventDefault(); run(search)(event); });
$('metadata').addEventListener('submit', event => {
  event.preventDefault();
  const fields = Object.fromEntries(new FormData(event.target));
  run(async () => { await save(state.doc.id, () => fields); announce('已保存文献信息'); })(event);
});
$('note-form').addEventListener('submit', event => {
  event.preventDefault();
  const notes = $('notes').value;
  run(async () => { await save(state.doc.id, () => ({ notes })); announce('已保存笔记'); })(event);
});
document.addEventListener('selectionchange', selectionChanged);
$('highlight').addEventListener('click', run(() => annotate('highlight')));
$('underline').addEventListener('click', run(() => annotate('underline')));
$('figure').addEventListener('click', () => figureMode($('figure').getAttribute('aria-pressed') !== 'true'));
$('viewport').addEventListener('pointerdown', figureStart);
$('viewport').addEventListener('pointermove', figureMove);
for (const event of ['pointerup', 'pointercancel']) $('viewport').addEventListener(event, figureEnd);
$('save-figure').addEventListener('click', run(async () => {
  await annotate('figure', state.area);
  $('figure-dialog').close();
}));
$('scan-page').addEventListener('click', run(() => scan(false)));
$('scan-selection').addEventListener('click', run(() => scan(true)));
$('exports').addEventListener('click', exportDocument);
$('delete').addEventListener('click', run(async () => {
  const doc = state.doc;
  if (!doc || !confirm('删除当前浏览器中的 PDF、笔记、批注与关联？')) return;
  await removeDocument(doc.id);
  ++state.documentVersion;
  ++state.searchVersion;
  const task = state.task;
  state.task = state.doc = state.pdf = null;
  clearPage();
  await task?.destroy();
  $('outline').replaceChildren();
  $('search-panel').hidden = true;
  $('concept-matches').replaceChildren();
  history.replaceState(null, '', location.pathname);
  renderDocument();
  await refreshLibrary();
  announce('已删除本地文献及阅读记录');
}));
$('backup').addEventListener('click', run(async () => download(await createBackup(), 'CF-Literature.cflib')));
$('restore').addEventListener('change', event => {
  const file = event.target.files[0];
  event.target.value = '';
  if (!file) return;
  run(async () => {
    const count = await restoreBackup(file);
    await refreshLibrary();
    announce('已恢复 ' + count + ' 篇，跳过库中已有的相同 PDF。');
  })();
});
$('theme').addEventListener('click', () => {
  const dark = document.documentElement.dataset.theme !== 'dark';
  setTheme(dark);
  try { localStorage.setItem('cf-literature-theme', dark ? 'dark' : 'light'); } catch {}
});
try {
  const theme = localStorage.getItem('cf-literature-theme');
  setTheme(theme ? theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches);
} catch {}
for (const id of ['library', 'tools']) $('toggle-' + id).addEventListener('click', () => {
  $('immersive').setAttribute('aria-pressed', 'false');
  setPane(id, $(id).hidden);
});
$('immersive').addEventListener('click', toggleImmersion);
if (!document.fullscreenEnabled) $('fullscreen').hidden = true;
$('fullscreen').addEventListener('click', run(() => document.fullscreenElement ?
  document.exitFullscreen() : document.documentElement.requestFullscreen()));
document.addEventListener('fullscreenchange', () => {
  $('fullscreen').textContent = document.fullscreenElement ? '退出全屏' : '全屏';
});
narrow.addEventListener('change', () => {
  if ($('immersive').getAttribute('aria-pressed') !== 'true') responsive();
});
responsive();
let resizeTimer;
let observedWidth;
let scrollTimer;
$('viewport').addEventListener('scroll', () => {
  clearTimeout(scrollTimer);
  const current = state.doc;
  if (!current || !state.view?.positionReady || current.page !== state.view.page) return;
  const { scrollLeft, scrollTop } = $('viewport');
  scrollTimer = setTimeout(() => {
    if (state.doc !== current && (state.doc?.id !== current.id || state.doc.page !== current.page)) return;
    updateDocument(current.id, latest => latest.page === current.page ? { scrollLeft, scrollTop } : {}).catch(report);
  }, 160);
});
const viewportResize = new ResizeObserver(([entry]) => {
  if (observedWidth === entry.contentRect.width) return;
  observedWidth = entry.contentRect.width;
  clearTimeout(resizeTimer);
  if (observedWidth && state.view?.positionReady && state.zoom === null) resizeTimer = setTimeout(run(() => drawPage(false)), 110);
});
viewportResize.observe($('viewport'));

async function start() {
  await refreshLibrary();
  for (const button of importButtons) button.disabled = false;
  announce('');
  const url = new URL(location.href);
  const requested = url.searchParams.get('doc');
  const recent = state.documents.filter(doc => doc.openedAt).sort((a, b) => b.openedAt - a.openedAt)[0];
  if (requested || recent) await openDocument(requested || recent.id, Number(url.searchParams.get('page')));
}
export { start };
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').then(() => navigator.serviceWorker.ready).then(() => {
    $('offline-status').textContent = '离线阅读资源已就绪，可在此浏览器中离线打开文献工作台。';
  }).catch(() => {
    $('offline-status').textContent = '浏览器未能保存离线资源。通过本机 HTTP 服务仍可离线使用。';
  });
} else {
  $('offline-status').textContent = '此浏览器未启用离线页面缓存。可通过本机 HTTP 服务离线使用。';
}
