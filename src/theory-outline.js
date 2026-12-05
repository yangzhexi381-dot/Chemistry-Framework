/* The theory outline selects and presents entries from the shared knowledge graph. */
(function (global) {
  'use strict';
  const doc = global.document;
  const domainNav = doc.getElementById('theory-domains');
  const outline = doc.getElementById('theory-outline');
  const { groups, disciplines, disciplineFor } = global.CFUnifiedMap;
  const domainHash = id => id === 'structure' ? '#structure' : '#theory/' + id;
  let selectedDomain = groups[0].id;
  let focusPending = false;

  function element(tag, text, className) {
    const node = doc.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  function link(label, hash) {
    const node = element('a', label);
    node.href = hash;
    return node;
  }

  function list(value) {
    return Array.isArray(value) ? value : value ? [value] : [];
  }

  function explain(node, supplied, targetHash) {
    const article = element('article', null, 'theory-concept');
    article.dataset.concept = node.id;
    const definition = node.presentation?.chemical_meaning || node.statement;
    const explanation = node.presentation?.intuitive_explanation || node.description;
    article.append(element('h5', node.title), element('p', definition));
    if (explanation && explanation !== definition) article.append(element('p', explanation));

    for (const equation of list(node.equations)) article.append(element('code', equation));
    const boundaries = element('dl', null, 'theory-conditions');
    for (const [label, value] of [['前提', node.assumptions], ['适用边界', node.limitations]]) {
      const values = list(value);
      if (!values.length) continue;
      boundaries.append(element('dt', label));
      for (const text of values) boundaries.append(element('dd', text));
    }
    if (boundaries.childElementCount) article.append(boundaries);

    const links = element('div', null, 'theory-links');
    const lesson = targetHash(node.curriculum_ref || '');
    const model = targetHash(node.model_ref ? 'model.structure.' + node.model_ref : node.model_route?.slice(1) || '');
    if (lesson && !supplied.has(lesson)) links.append(link('教材详读', lesson));
    if (model && !supplied.has(model)) links.append(link('交互模型', model));
    links.append(link('查看知识关系', '#concept/' + node.id));
    article.append(links);
    return article;
  }

  function renderTopic(topic, nodes, targetHash) {
    const section = element('section', null, 'theory-topic');
    if (topic.chapter) section.dataset.structureChapter = topic.chapter;
    section.append(element('h4', topic.title));
    const supplied = new Set();
    const links = element('div', null, 'theory-links');
    for (const { label, target } of topic.links || []) {
      const hash = targetHash(target);
      if (!hash) continue;
      supplied.add(hash);
      links.append(link(label, hash));
    }
    if (links.childElementCount) section.append(links);
    if (topic.node_ids.length) {
      const details = element('details', null, 'theory-concepts');
      details.append(element('summary', '概念讲解'));
      for (const id of topic.node_ids) {
        const node = nodes.get(id);
        if (node) details.append(explain(node, supplied, targetHash));
      }
      section.append(details);
    }
    return section;
  }

  function sync() {
    for (const item of domainNav.querySelectorAll('[data-theory-domain-link]')) {
      if (item.dataset.theoryDomainLink === selectedDomain) item.setAttribute('aria-current', 'location');
      else item.removeAttribute('aria-current');
    }
    for (const group of domainNav.querySelectorAll('[data-discipline]')) {
      group.classList.toggle('is-current', disciplineFor(selectedDomain)?.id === group.dataset.discipline);
    }
    for (const section of outline.querySelectorAll('[data-theory-domain]')) {
      section.hidden = section.dataset.theoryDomain !== selectedDomain;
    }
    const heading = outline.querySelector('[data-theory-domain]:not([hidden]) h3');
    if (!focusPending || !heading) return;
    focusPending = false;
    global.requestAnimationFrame(() => {
      if (outline.hidden || heading.parentElement.hidden || !doc.getElementById('theory').classList.contains('active')) return;
      domainNav.scrollIntoView({ block: 'start' });
      heading.focus({ preventScroll: true });
    });
  }

  function render(topicsByDomain, nodes, targetHash) {
    const nodesById = new Map(nodes.map(node => [node.id, node]));
    const domainLink = id => {
      const group = groups.find(item => item.id === id);
      const node = link(id === 'structure' ? '结构化学' : group.title, domainHash(id));
      node.dataset.theoryDomainLink = id;
      return node;
    };
    domainNav.replaceChildren(...disciplines.map(discipline => {
      if (discipline.domains.length === 1) return domainLink(discipline.domains[0]);
      const group = element('div', null, 'theory-discipline');
      group.dataset.discipline = discipline.id;
      group.setAttribute('role', 'group');
      group.setAttribute('aria-label', discipline.title);
      group.append(element('span', discipline.title, 'discipline-title'));
      const children = element('div', null, 'discipline-children');
      children.append(...discipline.domains.map(domainLink));
      group.append(children);
      return group;
    }), link('教材检索', '#learn'));
    outline.replaceChildren(...groups.map(group => {
      const section = element('section', null, 'theory-domain');
      section.dataset.theoryDomain = group.id;
      const discipline = disciplineFor(group.id);
      if (discipline) section.dataset.discipline = discipline.id;
      section.id = group.id === 'structure' ? 'structure' : 'theory-' + group.id;
      const title = group.id === 'structure' ? '结构化学 · 从量子到分子' : group.title;
      const heading = element('h3', title);
      heading.tabIndex = -1;
      heading.id = group.id === 'structure' ? 'sc-theory-heading' : section.id + '-heading';
      section.setAttribute('aria-labelledby', heading.id);
      if (discipline?.domains.length > 1) section.append(element('p', discipline.title + ' / ' + group.title, 'discipline-breadcrumb'));
      section.append(heading, element('p', group.subtitle, 'theory-domain-path'));
      const topics = element('div', null, 'theory-topic-list');
      for (const topic of topicsByDomain[group.id] || []) topics.append(renderTopic(topic, nodesById, targetHash));
      section.append(topics);
      return section;
    }));
    sync();
  }

  function select(id, focus) {
    selectedDomain = id;
    focusPending = focus;
    sync();
  }

  global.CFTheoryOutline = Object.freeze({ render, select, domainHash });
})(window);
