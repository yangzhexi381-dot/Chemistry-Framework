const test=require('node:test'),assert=require('node:assert/strict');
const solve=require('../src/models/coupled-chain.js');
const close=(x,y)=>assert.ok(Math.abs(x-y)<1e-11,`${x} != ${y}`);
test('single site, independent dimer and three-site benchmarks',()=>{
  close(solve(1,1,1,1).free,0);
  const d=solve(2,1,1,.5);
  assert.deepEqual(d.matrix,[[0,-1],[-1,0]]);
  close(d.energies[0],-1);close(d.energies[1],1);
  close(d.mean,-Math.tanh(2));close(d.logZ,Math.log(2*Math.cosh(2)));
  close(solve(3,1,1,.5).energies[0],-Math.SQRT2);
});
test('all supported sizes satisfy open-boundary eigenproblem and thermal normalization',()=>{
  for(let n=1;n<=32;n++)for(let k=1;k<=n;k++){
    const {energies:e,coefficients:c,probabilities:p,free}=solve(n,k,1.6,.05);
    c.forEach((v,i)=>close(-1.6*((c[i-1]||0)+(c[i+1]||0)),v*e[k-1]));
    close(c.reduce((s,v)=>s+v*v,0),1);close(p.reduce((s,v)=>s+v,0),1);
    assert.ok(free<=e[0]+1e-12);
  }
});
test('zero hopping, temperature response and invalid input',()=>{
  const d=solve(8,1,0,1);
  close(d.free,-Math.log(8));d.probabilities.forEach(p=>close(p,1/8));
  assert.ok(solve(6,1,1,.1).mean<solve(6,1,1,2).mean);
  for(const args of [[0,1,1,1],[33,1,1,1],[2,3,1,1],[2,1,-1,1],[2,1,1,0],[2,1,NaN,1]])assert.throws(()=>solve(...args),RangeError);
});
