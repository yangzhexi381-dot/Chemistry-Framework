const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {targetHash}=require('../src/curriculum.js');
const {version,realms,systems}=require('../data/systems.v1.json');
const kb=require('../data/knowledge.json');
const sections=fs.readdirSync('data/curriculum').filter(p=>/^(pc|sc)-/.test(p))
  .flatMap(p=>require('../data/curriculum/'+p).sections.map(v=>v.id));
test('registry v1 resolves every system, course, model and evidence file',()=>{
  assert.equal(version,1);
  assert.equal(realms.length,5);
  assert.equal(new Set(systems.map(s=>s.id)).size,systems.length);
  function valid(id){
    assert.ok(targetHash(id),id);
    if(id.startsWith('concept/'))assert.ok(kb.nodes.some(n=>n.id===id.slice(8)),id);
    if(targetHash(id).startsWith('#learn/'))assert.ok(sections.includes(id),id);
  }
  realms.forEach(r=>Object.values(r.links).forEach(valid));
  for(const s of systems){
    for(const k of 'id name composition view boundary state controls constraints interaction law observables status verification limit'.split(' '))assert.ok(s[k],k);
    assert.ok(s.scales.length&&s.scales.every(i=>realms[i]));
    assert.ok(['symmetry','density','chamber','chain'].includes(s.view));
    Object.values(s.concepts).forEach(id=>valid('concept/'+id));
    Object.values(s.lessons).forEach(valid);
    Object.values(s.models).forEach(valid);
    assert.ok(fs.existsSync('docs/models/'+s.source+'.md'));
  }
});
