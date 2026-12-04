const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

let core, knowledge;
test.before(async () => {
  core = await import('../literature/core.mjs');
  knowledge = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/knowledge.json'), 'utf8')).nodes;
});

test('normalizes compatibility forms, case, whitespace and hyphens without altering source text', () => {
  assert.equal(core.normalizeText('  Ｈ₂Ｏ—Energy\n  '), 'h2o energy');
  const pages = ['The H₂O—energy term appears; H₂O energy appears again.'];
  const found = core.searchPages(pages, 'h2o energy');
  assert.equal(found[0].page, 1);
  assert.equal(found[0].count, 2);
  assert.match(found[0].snippet, /H₂O/);
});

test('extracts conservative PDF metadata and explicit DOI', () => {
  assert.deepEqual(core.pdfMetadata(
    { Title: 'A paper', Author: 'Lin; Chen', CreationDate: 'D:20230102120000' },
    { 'prism:publicationName': 'Journal of Tests', 'prism:doi': '10.1234/AbC.2', 'prism:publicationDate': '2022-11' },
    'First page text', 'paper.pdf'
  ), { title: 'A paper', authors: 'Lin; Chen', journal: 'Journal of Tests', year: '2022', doi: '10.1234/AbC.2' });
  assert.deepEqual(core.pdfMetadata({}, {}, 'unpublished manuscript', 'mystery-2020.pdf'), { title: 'mystery-2020', authors: '', journal: '', year: '', doi: '' });
});

test('exports references and optional notes records', () => {
  const doc = { title: 'A Study', authors: ['A. Author', 'B. Researcher'], journal: 'Chemistry', year: '2024', doi: '10.1234/example', status: 'reading' };
  const exported = core.referenceExports(doc);
  assert.match(exported.bibtex, /@article\{AAuthor2024/);
  assert.match(exported.bibtex, /doi = \{10\.1234\/example\}/);
  assert.match(exported.ris, /AU  - A\. Author/);
  assert.match(exported.ris, /DO  - 10\.1234\/example/);
  const md = core.notesMarkdown(doc, 'Useful result', [{ page: 3, kind: 'highlight', text: 'Key claim', comment: 'Check controls' }], [{ page: 3, nodeId: 'qm.hamiltonian', text: 'Hamiltonian' }]);
  assert.match(md, /## Notes[\s\S]*Useful result/);
  assert.match(md, /Page 3 \(highlight\): Key claim — Check controls/);
  assert.match(md, /qm\.hamiltonian/);
});

test('matches curated aliases to exact IDs from the knowledge graph', () => {
  const hits = core.matchConcepts('The canonical ensemble uses a partition-function formulation for 四氧化二氮.', knowledge);
  assert.deepEqual(hits.map((hit) => hit.id), ['stat.canonical', 'stat.partition', 'matter.n2o4']);
  assert.equal(core.matchConcepts('unknown fabricated phrase', knowledge).length, 0);
});

test('PDF import reads iterable XMP and selectively falls back when metadata cannot be read', async () => {
  const pdf = { getMetadata: async () => ({
    info: { Author: 'Example Author' },
    metadata: new Map([['dc:title', 'XMP title'], ['prism:publicationDate', '2024-06-15']]),
  }) };
  assert.deepEqual(await core.pdfImportMetadata(pdf, '', 'example.pdf'), {
    title: 'XMP title', authors: 'Example Author', journal: '', year: '2024', doi: '',
  });

  pdf.getMetadata = async () => ({ info: { Title: 'Embedded title' }, metadata: {} });
  assert.equal((await core.pdfImportMetadata(pdf, '', 'example.pdf')).title, 'Embedded title');

  pdf.getMetadata = async () => { throw new Error('Malformed packet'); };
  assert.deepEqual(await core.pdfImportMetadata(pdf, 'doi: 10.1234/example', 'fallback.pdf'), {
    title: 'fallback', authors: '', journal: '', year: '', doi: '10.1234/example',
  });
});
