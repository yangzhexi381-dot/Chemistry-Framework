const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const ctx={window:{}};vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../src/models/electrochemical-cell.js'),'utf8'),ctx);
const m=ctx.window.CFModels.electrochemicalCell;
const base={temperatureK:298.15,electrons:2,standardEmfV:1.1,reactionQuotient:1};
test('cell contract: Q=1 reference and reversible Gibbs electrical work',()=>{
  const x=m.reversible(base);assert.equal(x.emfV,1.1);
  assert.ok(Math.abs(x.deltaGJMol+212267.730664)<1e-6);
  const decade=m.reversible({...base,reactionQuotient:10});
  assert.ok(Math.abs(decade.emfV-1.070420325)<1e-8);
});
test('cell contract: thermodynamic equilibrium and invalid input',()=>{
  const K=Math.exp(2*m.F*1.1/(m.R*298.15));
  assert.ok(Math.abs(m.reversible({...base,reactionQuotient:K}).emfV)<1e-12);
  for(const patch of [{temperatureK:0},{electrons:0},{electrons:1.5},{reactionQuotient:0},{standardEmfV:NaN}])assert.throws(()=>m.reversible({...base,...patch}));
});
test('Daniell cell: standard voltage, forward quotient and reciprocal response',()=>{
  const standard={temperatureK:298.15,aZn2:1,aCu2:1};
  const reference=m.daniell(standard);
  assert.equal(reference.emfV,1.1);
  assert.equal(reference.reactionQuotient,1);
  const productRich=m.daniell({...standard,aZn2:10});
  const reactantRich=m.daniell({...standard,aCu2:10});
  assert.equal(productRich.reactionQuotient,10);
  assert.equal(reactantRich.reactionQuotient,0.1);
  assert.ok(Math.abs(productRich.emfV-1.070420325)<1e-8);
  assert.ok(Math.abs(reactantRich.emfV-1.129579675)<1e-8);
  assert.equal(m.daniell({...standard,temperatureK:273.15,aZn2:0.01,aCu2:0.01}).emfV,1.1);
  assert.ok(m.daniell({...standard,temperatureK:373.15,aZn2:10}).emfV<productRich.emfV);
});
test('Daniell cell: invalid inputs are rejected before reversible calculation',()=>{
  const standard={temperatureK:298.15,aZn2:1,aCu2:1};
  for(const temperatureK of [undefined,Infinity,273.14,373.16]){
    assert.throws(()=>m.daniell({...standard,temperatureK}),/温度/);
  }
  for(const activity of [undefined,NaN,0,0.009,10.01]){
    assert.throws(()=>m.daniell({...standard,aZn2:activity}),/Zn²⁺ 活度/);
    assert.throws(()=>m.daniell({...standard,aCu2:activity}),/Cu²⁺ 活度/);
  }
});
