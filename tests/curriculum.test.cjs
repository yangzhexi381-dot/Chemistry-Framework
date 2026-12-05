const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { targetHash } = require('../src/curriculum.js');

const root = path.resolve(__dirname, '..');
const text = file => fs.readFileSync(path.join(root, file), 'utf8');
const read = file => JSON.parse(text(file));
const catalog = read('data/curriculum/index.json');
const graph = read('data/knowledge.json');

test('curriculum covers each published section with consistent page and knowledge links', () => {
  const expected = {
    'pc-11': Array.from({ length: 10 }, (_, index) => `11.${index + 1}`),
    'sc-01': ['1.2', '1.3'],
    'sc-02': ['2.1', '2.6'],
    'sc-03': ['3.2', '3.5'],
    'sc-04': ['4.1', '4.2', '4.3', '4.4', '4.5', '4.6'],
    'sc-05': ['5.1', '5.2', '5.3', '5.4', '5.5', '5.6', '5.7', '5.8', '5.9'],
    'sc-06': ['6.1', '6.2', '6.3', '6.4', '6.5', '6.6'],
    'pc-08': ['8.1', '8.2', '8.3', '8.4', '8.5'],
    'pc-09': ['9.1', '9.2', '9.3', '9.4', '9.5', '9.6', '9.7', '9.8'],
    'pc-10': ['10.1', '10.2', '10.3', '10.4', '10.5', '10.6']
  };
  assert.deepEqual(catalog.chapters.map(chapter => chapter.id).sort(), Object.keys(expected).sort());
  assert.equal(catalog.review.status, 'in_review');
  const chapters = catalog.chapters.map(entry => {
    const chapter = read(entry.path);
    const prefix = entry.bookId === 'structure' ? 'sc.' : 'pc.';
    const offset = entry.bookId === 'physical' ? 11 : 13;
    assert.equal(chapter.id, entry.id);
    assert.equal(chapter.bookId, entry.bookId);
    assert.equal(chapter.sections.length, entry.sectionCount);
    assert.deepEqual(chapter.sections.map(section => section.id), expected[entry.id].map(number => prefix + number));
    if (entry.bookId === 'electrochem') {
      assert.ok([chapter, ...chapter.sections].every(item => !item.source?.printedPages && !item.source?.pdfPages));
      return chapter;
    }
    const [start, end] = chapter.source.printedPages;
    for (const { source } of [chapter, ...chapter.sections]) {
      const [first, last] = source.printedPages;
      assert.ok(start <= first && first <= last && last <= end);
      assert.deepEqual(source.pdfPages, [first + offset, last + offset]);
    }
    return chapter;
  });
  const sections = chapters.flatMap(chapter => chapter.sections);
  const ids = new Set(sections.map(section => section.id));
  assert.equal(ids.size, sections.length);
  const concepts = new Set(graph.nodes.map(node => 'concept/' + node.id));
  for (const section of sections) {
    assert.ok(section.overview && section.title);
    assert.ok(['theory', 'approximation', 'empirical', 'concept'].includes(section.level));
    if (!/^pc\.(8|9|10)\./.test(section.id)) {
      for (const key of ['subtopics', 'derivation', 'assumptions', 'pitfalls', 'examples', 'links', 'tags']) {
        assert.ok(section[key]?.length, `${section.id}.${key}`);
      }
    }
    for (const topic of section.subtopics || []) assert.ok(topic.title && topic.explanation.length >= 20, section.id);
    for (const equation of section.equations || []) {
      const fields = section.source?.printedPages ? ['label', 'expression', 'meaning', 'conditions'] : ['label', 'expression'];
      for (const key of fields) assert.ok(equation[key], `${section.id}.${key}`);
    }
    for (const example of section.examples || []) assert.ok(example.question && example.answer, section.id);
    for (const { target, label } of section.links || []) {
      const model = targetHash(target) === '#' + target && (target.startsWith('model.') || target === 'electrochem');
      const planned = section.id.startsWith('pc.') && /^pc\.12\.[1-9]\d*$/.test(target);
      assert.ok(label && (ids.has(target) || concepts.has(target) || model || planned), `${section.id}: ${target}`);
    }
  }
  for (const node of graph.nodes.filter(node => node.curriculum_ref)) {
    assert.ok(ids.has(node.curriculum_ref), `${node.id}: ${node.curriculum_ref}`);
  }
  assert.equal(graph.nodes.find(node => node.id === 'structure.c2v_symmetry').curriculum_ref, 'sc.4.6');
  assert.equal(graph.nodes.find(node => node.id === 'structure.huckel_pi').curriculum_ref, 'sc.5.4');
  assert.ok(!text('index.html').includes('href="#learn/pc.12.1"'));
  assert.match(text('src/curriculum.js'), /sectionReady/);
});

test('public curriculum contains authored text and no source scans or private paths', () => {
  for (const entry of catalog.chapters) {
    assert.doesNotMatch(text(entry.path), /<\s*(script|iframe|img)\b|data:image|libfile_|\/workspace\//i);
  }
});

test('lesson navigation crosses chapter boundaries within each book without skipping missing chapters', () => {
  const { adjacentSections } = require('../src/curriculum.js');
  const loaded = new Map(catalog.chapters.map(entry => [entry.id, read(entry.path)]));
  const ch4 = loaded.get('sc-04'), ch5 = loaded.get('sc-05');
  assert.equal(adjacentSections(catalog.chapters, loaded, ch4, ch4.sections.at(-1)).next.id, 'sc.5.1');
  assert.equal(adjacentSections(catalog.chapters, loaded, ch5, ch5.sections[0]).previous.id, 'sc.4.6');
  const ch1 = loaded.get('sc-01'), ch6 = loaded.get('sc-06');
  assert.equal(adjacentSections(catalog.chapters, loaded, ch1, ch1.sections[0]).previous, null);
  assert.equal(adjacentSections(catalog.chapters, loaded, ch6, ch6.sections.at(-1)).next, null);
  loaded.delete('sc-05');
  assert.equal(adjacentSections(catalog.chapters, loaded, ch4, ch4.sections.at(-1)).next, null);
  const pc = loaded.get('pc-09');
  assert.equal(adjacentSections(catalog.chapters, loaded, pc, pc.sections[0]).previous.id,'pc.8.5');
});
