/* One spinless particle, one orthonormal orbital per site. Energy unit E* > 0. */
(function(root){
  const api=root.CFStructureModels || require('./structure-chemistry.js');
  function chain(n,k,b,tau){
    if(!Number.isInteger(n)||n<1||n>32||!Number.isInteger(k)||k<1||k>n||
       !Number.isFinite(b)||b<0||b>2||!Number.isFinite(tau)||tau<.05||tau>4)
      throw new RangeError('Invalid finite chain or reduced temperature');
    const sites=Array.from({length:n},(_,i)=>i+1);
    const energies=sites.map(i=>n===1?0:api.huckelEnergy(n,i,-b));
    const coefficients=sites.map(j=>n===1?1:api.huckelCoefficient(n,j,k));
    const weights=energies.map(e=>Math.exp(-(e-energies[0])/tau));
    const sum=weights.reduce((a,x)=>a+x,0);
    const probabilities=weights.map(x=>x/sum);
    const logZ=Math.log(sum)-energies[0]/tau;
    const matrix=sites.map(i=>sites.map(j=>Math.abs(i-j)===1?-b:0));
    return {matrix,energies,coefficients,probabilities,logZ,free:-tau*logZ,
      mean:energies.reduce((u,e,i)=>u+e*probabilities[i],0)};
  }
  root.CFChain=chain;
  if(typeof module!=='undefined')module.exports=chain;
})(globalThis);
