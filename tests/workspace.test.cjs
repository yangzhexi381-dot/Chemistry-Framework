const { test } = require('node:test');
const assert = require('node:assert/strict');
const { buildIndex, find } = require('../src/workspace.js');
const { targetHash } = require('../src/curriculum.js');
const { nodes } = require('../data/knowledge.json');
const profile = require('../data/workspace-index.json');

test('workspace metadata references existing nodes and routes without duplicating knowledge records', () => {
  const ids = new Set(nodes.map(node => node.id));
  for (const axis of profile.principles) {
    assert.equal(new Set(axis.nodes).size, axis.nodes.length);
    assert.ok(axis.nodes.every(id => ids.has(id)), axis.id);
  }
  assert.ok(Object.keys(profile.aliases).every(id => ids.has(id)));
  assert.ok(profile.models.every(model => targetHash(model.route)));
  const index = buildIndex(nodes, profile, targetHash);
  assert.equal(index.entries.filter(entry => entry.kind === '知识节点').length, nodes.length);
  assert.equal(index.principles.filter(axis => axis.nodes.some(node => node.href === '#concept/qm.hamiltonian')).length, 2);
});

test('search unifies aliases, compatibility-normalized formulas and registered model routes', () => {
  const { entries } = buildIndex(nodes, profile, targetHash);
  assert.ok(find(entries, 'HAMILTONIAN').some(entry => entry.href === '#concept/qm.hamiltonian'));
  assert.ok(find(entries, 'N2O4').some(entry => entry.href === '#model.n2o4'));
  assert.ok(find(entries, 'Nernst 丹尼尔').some(entry => entry.href === '#model.daniell'));
  assert.deepEqual(find(entries, ''), []);
  assert.deepEqual(find(entries, 'no-such-concept'), []);
});
