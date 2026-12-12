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

  // A visual introduction to the existing structural chemistry curriculum.
  // This is a conceptual map, not a calculated spectrum or a second model runtime.
  function renderQuantumJourney(targetHash) {
    const hero = element('section', null, 'quantum-journey');
    hero.setAttribute('aria-labelledby', 'quantum-journey-title');
    const copy = element('div', null, 'quantum-journey-copy');
    copy.append(element('span', 'THE UNIFYING QUESTION', 'quantum-kicker'));
    const heading = element('h4', '一个哈密顿算符，', 'quantum-journey-title');
    heading.id = 'quantum-journey-title';
    heading.append(doc.createElement('br'), element('span', '能生成怎样的世界？'));
    copy.append(heading, element('p', '调节量子数、改变耦合强度、选择轨道对称性，观察能级、波函数和光谱响应如何随模型条件改变。'));
    const start = link('开始探索 →', targetHash('model.structure.well'));
    start.className = 'quantum-start';
    copy.append(start,link('三维探索 · 从局域到耦合','#system/chain'));
    const legend = element('div', null, 'quantum-legend');
    for (const [name, kind] of [['数学推导','teal'],['空间相位','pink'],['光谱响应','amber']]) {
      const item = element('span', name);
      item.dataset.kind = kind;
      legend.append(item);
    }
    copy.append(legend);
    const visual = element('div', null, 'quantum-visual');
    const ns = 'http://www.w3.org/2000/svg';
    const svgNode = (tag, attributes) => {
      const node = doc.createElementNS(ns, tag);
      for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, String(value));
      return node;
    };
    const svg = svgNode('svg', {viewBox:'0 0 420 300', role:'group', 'aria-label':'哈密顿算符与量子化学专题的概念导航'});
    const items = [
      {symbol:'Ĥ', x:210,y:150,r:43,kind:'teal',label:'哈密顿算符与本征方程',target:'sc.1.2'},
      {symbol:'ψ', x:77,y:76,r:29,kind:'pink',label:'波函数与原子轨道',target:'model.structure.orbitals'},
      {symbol:'E', x:336,y:57,r:28,kind:'amber',label:'能级与轨道耦合',target:'model.structure.coupling'},
      {symbol:'L,S,J', x:352,y:215,r:31,kind:'blue',label:'角动量与光谱项',target:'model.structure.terms'},
      {symbol:'Γ', x:116,y:242,r:29,kind:'teal',label:'对称性与选律',target:'model.structure.symmetry'},
      {symbol:'μ', x:210,y:37,r:23,kind:'blue',label:'振动光谱与跃迁',target:'model.structure.spectra'},
      {symbol:'π', x:53,y:174,r:25,kind:'amber',label:'共轭体系与 Hückel 模型',target:'model.structure.huckel'}
    ];
    for (const [index,item] of items.slice(1).entries()) {
      const attrs = {x1:210,y1:150,x2:item.x,y2:item.y};
      svg.append(svgNode('line',{...attrs,class:'quantum-edge'}));
      const pulse = svgNode('line',{...attrs,class:'quantum-pulse'});
      pulse.style.animationDelay = (-index * .37) + 's';
      svg.append(pulse);
    }
    for (const item of items) {
      const anchor = svgNode('a',{href:targetHash(item.target),class:'quantum-node','data-kind':item.kind,'aria-label':item.label,tabindex:'0'});
      const hint = svgNode('title',{});
      hint.textContent = item.label;
      const circle = svgNode('circle',{cx:item.x,cy:item.y,r:item.r});
      const symbol = svgNode('text',{x:item.x,y:item.y,'dominant-baseline':'central','text-anchor':'middle','font-size':item.symbol==='L,S,J'?15:item.symbol==='Ĥ'?31:24,'aria-hidden':'true'});
      symbol.textContent = item.symbol;
      anchor.append(hint,circle,symbol);
      svg.append(anchor);
    }
    visual.append(svg,element('p','点击符号进入对应理论或模型 · 连线为概念联系，并非数值求解。','quantum-visual-note'));
    hero.append(copy,visual);
    const takeaway = element('p','在保持物理体系、算符与态的等价表示时，可观测结果不依赖于任意选择的基底；矩阵元素与展开系数则可能随表示改变。','quantum-takeaway');
    hero.append(takeaway);
    return hero;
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
      if (group.id === 'structure') section.append(renderQuantumJourney(targetHash));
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
