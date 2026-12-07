/* Portal navigation and search. Scientific content stays in the knowledge and curriculum datasets. */
(function (global) {
  'use strict';

  const normalize = value => String(value ?? '').normalize('NFKC').toLocaleLowerCase();
  const searchable = (entry, words) => ({ ...entry, words: normalize([entry.title, ...words].join(' ')) });
  const hrefFor = id => '#concept/' + encodeURIComponent(id);

  function buildIndex(nodes, profile, modelHref) {
    const byId = new Map(nodes.map(node => [node.id, node]));
    const entries = [
      ...nodes.map(node => searchable({
        title: node.title, href: hrefFor(node.id), kind: '知识节点'
      }, [node.id, node.statement, node.description, ...(node.equations || []), ...(profile.aliases?.[node.id] || [])])),
      ...(profile.models || []).flatMap(model => {
        const href = modelHref(model.route);
        return href ? [searchable({ title: model.title, href, kind: '科学模型', pinned: model.pinned }, [model.tags])] : [];
      })
    ];
    const principles = (profile.principles || []).map(axis => ({
      title: axis.title,
      nodes: axis.nodes.map(id => byId.get(id)).filter(Boolean).map(node => ({ title: node.title, href: hrefFor(node.id) }))
    }));
    return { entries, principles };
  }

  function find(entries, query) {
    const normalized = normalize(query).trim();
    const terms = normalized.split(/\s+/).filter(Boolean);
    if (!terms.length) return [];
    return entries.filter(entry => terms.every(term => entry.words.includes(term)))
      .sort((a, b) => Number(normalize(b.title).includes(normalized)) - Number(normalize(a.title).includes(normalized)));
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = { buildIndex, find };
  const doc = global.document;
  if (!doc?.getElementById('workspace-query')) return;

  const $ = id => doc.getElementById(id);
  const key = 'cf.workspace.recent.v1';
  const isRecent = entry => Boolean(entry && typeof entry.title === 'string' &&
    typeof entry.href === 'string' && /^#(?:concept|learn)\/[a-z0-9._%-]+$/i.test(entry.href) &&
    ['知识节点', '课程'].includes(entry.kind));
  let recent = [];
  try {
    const stored = JSON.parse(global.localStorage.getItem(key));
    if (Array.isArray(stored)) recent = stored.filter(isRecent).slice(0, 5);
  } catch { /* Recent history is optional in browsers with storage disabled. */ }

  let index = { entries: [], principles: [] };
  let timer;
  let searchId = 0;

  function element(tag, text, className) {
    const item = doc.createElement(tag);
    if (text) item.textContent = text;
    if (className) item.className = className;
    return item;
  }

  function link(entry) {
    const a = element('a', entry.title);
    a.href = entry.href;
    return a;
  }

  function list(entries) {
    const ul = element('ul', '', 'workspace-link-list');
    for (const entry of entries) {
      const li = element('li');
      li.append(link(entry));
      if (entry.context) li.append(element('small', entry.context));
      ul.append(li);
    }
    return ul;
  }

  function renderRecent() {
    $('workspace-recent').replaceChildren(recent.length ? list(recent) : element('p', '打开知识节点或课程后显示在这里。'));
  }

  function record(entry) {
    if (!isRecent(entry) || recent[0]?.href === entry.href) return;
    recent = [entry, ...recent.filter(previous => previous.href !== entry.href)].slice(0, 5);
    try { global.localStorage.setItem(key, JSON.stringify(recent)); } catch { /* In-memory history remains usable. */ }
    renderRecent();
  }

  function closeResults() {
    searchId++;
    clearTimeout(timer);
    $('workspace-results').hidden = true;
  }

  function renderResults(matches) {
    const blocks = ['知识节点', '课程', '科学模型'].flatMap(kind => {
      const results = matches.filter(entry => entry.kind === kind);
      if (!results.length) return [];
      const group = element('section', '', 'workspace-result-group');
      group.append(element('h3', kind), list(results.slice(0, 6)));
      return [group];
    });
    $('workspace-matches').replaceChildren(...blocks);
  }

  async function runSearch() {
    const query = $('workspace-query').value.trim();
    if (!query) { closeResults(); return; }
    const request = ++searchId;
    $('workspace-results').hidden = false;
    $('workspace-search-status').textContent = '正在检索课程索引…';
    const local = find(index.entries, query);
    renderResults(local);
    const { results, partial } = await global.CFCurriculum.searchIndex(query).catch(() => ({ results: [], partial: true }));
    if (request !== searchId) return;
    const all = [...local, ...results];
    renderResults(all);
    const status = all.length ? '每类最多显示 6 条，缩小关键词可进一步定位。' : '未找到匹配项。可尝试概念、课程或模型名称。';
    $('workspace-search-status').textContent = partial ? status + ' 部分课程暂不可用，可重新检索。' : status;
  }

  function init(nodes) {
    index = buildIndex(nodes, {}, global.CFCurriculum.targetHash);
    global.fetch('data/workspace-index.json?v=symmetry1').then(response => {
      if (!response.ok) throw new Error('Workspace index unavailable');
      return response.json();
    }).then(profile => {
      index = buildIndex(nodes, profile, global.CFCurriculum.targetHash);
      $('workspace-principle-links').replaceChildren(element('p', '这些索引共享同一批节点。归类表示学习线索。'), ...index.principles.map(axis => {
        const group = element('details', '', 'workspace-principle');
        group.append(element('summary', axis.title), list(axis.nodes));
        return group;
      }));
      $('workspace-shortcuts').replaceChildren(list(index.entries.filter(entry => entry.pinned)));
      $('workspace-planned').textContent = '专题待建设：' + profile.plannedDisciplines.join('、');
      $('workspace-planned').hidden = false;
      if (!$('workspace-results').hidden) runSearch();
    }).catch(() => {
      $('workspace-principle-links').textContent = '导航索引暂不可用。可刷新重试。';
      const fallback = link({ title: '打开科学模型', href: '#workbench' });
      $('workspace-shortcuts').replaceChildren(fallback);
    });
  }

  $('workspace-search-form').addEventListener('submit', event => {
    event.preventDefault();
    clearTimeout(timer);
    runSearch();
  });
  $('workspace-query').addEventListener('input', () => {
    closeResults();
    timer = setTimeout(runSearch, 160);
  });
  $('workspace-dismiss').addEventListener('click', () => { closeResults(); $('workspace-query').focus(); });
  $('workspace-results').addEventListener('click', event => {
    if (event.target.closest('a')) closeResults();
  });
  doc.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !$('workspace-results').hidden) {
      closeResults();
      $('workspace-query').focus();
    }
  });
  global.addEventListener('hashchange', closeResults);
  if (global.matchMedia('(max-width: 740px)').matches) {
    for (const disclosure of doc.querySelectorAll('.workspace-disclosure[data-compact]')) disclosure.open = false;
  }
  renderRecent();
  global.CFWorkspace = Object.freeze({ init, record });
})(typeof window === 'undefined' ? globalThis : window);
