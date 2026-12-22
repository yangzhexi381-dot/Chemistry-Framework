const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { join } = require('../src/matter-registry.js');
const manifest = require('../data/matter.v1.json');
const original = require('../data/systems.v1.json');

const ids = [
  'well', 'operators', 'mirror', 'pair', 'ligand', 'ensemble', 'nucleation', 'kinetics',
  'polymer', 'defects', 'observer', 'composite', 'chain', 'water', 'h2plus', 'gas',
];

test('registry exposes one stable route per system in chapter and legacy order', () => {
  const change = structuredClone(manifest);
  change.chapters.reverse();
  change.legacy.reverse();
  const records = join(change, original);
  assert.deepEqual(records.map(s => s.id), ids);
  assert.deepEqual(records.map(s => s.chapter), [...Array.from({ length: 12 }, (_, i) => i), null, null, null, null]);
  assert.equal(records[3].route, 'odyssey.html#chapter-03');
  assert.equal(records[13].route, 'index.html#system/water');
  assert.equal(new Set(records.map(s => s.route)).size, ids.length);
});

test('legacy details and authority come from the original registry without changing either input', () => {
  const copy = structuredClone(original);
  const added = structuredClone(manifest);
  const expectedCopy = structuredClone(copy);
  const expectedAdded = structuredClone(added);
  copy.systems[0].composition = expectedCopy.systems[0].composition = 'π test';
  copy.systems[0].name = expectedCopy.systems[0].name = '开链原名';
  const joined = join(added, copy);
  for (const [i, entry] of copy.systems.entries()) {
    const adapted = joined[12 + i];
    assert.equal(adapted.composition, entry.composition);
    assert.equal(adapted.name[0], entry.name);
    assert.equal(adapted.verification[0], entry.verification);
    assert.equal(adapted.scope[0], entry.boundary);
    assert.equal(adapted.view, entry.view);
    assert.equal(adapted.source, 'docs/models/' + entry.source + '.md');
    assert.deepEqual(adapted.concepts, entry.concepts);
  }
  assert.deepEqual(copy, expectedCopy);
  assert.deepEqual(added, expectedAdded);
});

test('vocabulary and source references resolve within the repository', () => {
  const systems = join(manifest, original);
  assert.deepEqual(manifest.tags, [
    'State', 'Interaction', 'Symmetry', 'Constraint', 'Energy', 'Statistics',
    'Stability', 'Evolution', 'Transport', 'Response', 'Observation', 'Evidence',
  ]);
  assert.deepEqual(Object.keys(manifest.grades), ['A', 'B', 'C', 'D', 'E']);
  const observedTags = new Set(systems.flatMap(s => s.tags));
  assert.deepEqual(observedTags, new Set(manifest.tags));
  assert.deepEqual(new Set(systems.flatMap(s => [...s.grade])), new Set(Object.keys(manifest.grades)));
  for (const system of systems) {
    for (const ref of [system.model, system.source, ...system.tests, ...(system.related ?? [])]) {
      assert.ok(fs.existsSync(path.join(__dirname, '..', ref)), system.id + ' → ' + ref);
    }
  }
});

test('invalid numbering, records and metadata fail validation with useful locations', () => {
  const expect = (mutate, message) => {
    const catalog = structuredClone(manifest);
    const legacy = structuredClone(original);
    mutate(catalog, legacy);
    assert.throws(() => join(catalog, legacy), message);
  };
  expect(c => { c.version = 2; }, /unsupported schema version/);
  expect(c => { c.chapters[2].chapter = 1; }, /chapter numbering/);
  expect(c => { c.chapters[1].id = c.chapters[0].id; }, /duplicate ID/);
  expect(c => { c.chapters[3].id = 'new-pair'; }, /two-site chapter ID/);
  expect(c => { c.chapters[3].tags.push('Unknown'); }, /pair tags/);
  expect(c => { c.chapters[3].grade = 'AA'; }, /pair grade/);
  expect(c => { c.chapters[3].source = 'docs/models/../bad.md'; }, /pair source/);
  expect(c => { c.chapters[3].limit = ['单语']; }, /pair bilingual fields/);
  expect(c => { c.chapters[3].scales = [1, 1]; }, /pair scales/);
  expect((_, l) => { l.systems[2].id = 'missing'; }, /h2plus legacy join/);
});

test('browser global loads both manifests and distinguishes HTTP failures from valid data', async () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/matter-registry.js'), 'utf8');
  const requests = [];
  let status = 503;
  const sandbox = vm.createContext({
    fetch: async url => {
      requests.push(url);
      const joined = url === 'data/matter.v1.json';
      return {
        ok: !joined || status === 200,
        status,
        json: async () => structuredClone(joined ? manifest : original),
      };
    },
  });
  vm.runInContext(source, sandbox);
  const registry = sandbox.CFMatterRegistry;
  await assert.rejects(registry.load(), /data\/matter.v1.json HTTP 503/);
  status = 200;
  const records = await registry.load();
  assert.deepEqual(Array.from(records, s => s.id), ids);
  assert.deepEqual(requests, [
    'data/matter.v1.json', 'data/systems.v1.json?v=080',
    'data/matter.v1.json', 'data/systems.v1.json?v=080',
  ]);
  assert.deepEqual(Array.from(registry.tags), manifest.tags);
  assert.equal(registry.grades.E[1], 'Unvalidated hypothesis');
});

test('Archive reports public observations and the same two-site eigensolution',()=>{
  const read=require('../src/observation-record.js');
  const m=require('../src/models/odyssey.js');
  globalThis.CFObserver=require('../src/models/observer.js');
  const pair=m.bond(3,2,2);
  const record=read(3,{}, {pair});
  assert.deepEqual(record['H/E*'],[1.5,-2,-2,-1.5]);
  assert.deepEqual(record['ε−, ε+'],[-2.5,2.5]);
  assert.ok(Math.abs(record['nA, nB'][0]-.4)<1e-10);
  const s={seen:[],guess:0,target:3};
  assert.deepEqual(read(10,{s}),{});
  s.seen.push(0);
  assert.deepEqual(Object.keys(read(10,{s})),['XRD RMS*']);
});
