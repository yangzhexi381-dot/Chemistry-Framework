const {test}=require('node:test');
const assert=require('node:assert/strict');
const {groups,disciplines,disciplineFor}=require('../src/unified-map.js');

test('physical chemistry is a parent discipline of thermodynamics, kinetics and electrochemistry',()=>{
  assert.deepEqual(disciplineFor('thermo').domains,['thermo','kinetics','electrochem']);
  for(const id of ['thermo','kinetics','electrochem'])assert.equal(disciplineFor(id).title,'物理化学');
  assert.equal(disciplineFor('structure').title,'结构化学');
  assert.equal(disciplineFor('unknown'),null);
});
test('every existing graph partition belongs to exactly one navigation discipline',()=>{
  const ids=disciplines.flatMap(d=>d.domains);
  assert.equal(new Set(ids).size,ids.length);
  assert.deepEqual([...ids].sort(),groups.map(g=>g.id).sort());
});
