// cf.odyssey.v1 • dimensionless well, rectangle group and orthogonal site pair
((root)=>{
  const base=root.CFStructureModels || require('./structure-chemistry.js');
  function check(ok){if(!ok) throw new RangeError('Outside model domain')}
  const unit=x=>Number.isFinite(x)&&x>=0&&x<=1;
  function state(theta,t=0){
    check(Number.isFinite(theta)&&Number.isFinite(t));
    // Rotate away E1. Time is in ħ/E1.
    return [Math.cos(theta),Math.sin(theta)*Math.cos(3*t),-Math.sin(theta)*Math.sin(3*t)];
  }
  function field([a,b,c],x){
    check(unit(x)&&[a,b,c].every(Number.isFinite));
    const u=base.wellWave(1,x),v=base.wellWave(2,x);
    const real=a*u+b*v,imag=c*v;
    return {real,imag,rho:real*real+imag*imag};
  }
  function sample(psi,rng=Math.random){
    // Cauchy-Schwarz: rho <= |u|²+|v|² <= 4
    check(Math.abs(Math.hypot(...psi)-1)<1e-10);
    for(let i=0;i<10000;i++){
      const x=rng(),y=rng();
      check(unit(x)&&unit(y));
      if(y*4<field(psi,x).rho)return x;
    }
    throw new Error('Sampling source stalled');
  }
  const operators={H:([a,b])=>[a,4*b],P:([a,b])=>[a,-b],X:([a,b])=>[b,a]};
  function apply(pair,order){
    check(pair.length===2&&pair.every(Number.isFinite)&&/^[HPX]{1,2}$/.test(order));
    return [...order].reduce((v,k)=>operators[k](v),pair);
  }
  function compare(theta,op){
    const v=state(theta).slice(0,2),h=apply(v,'H');
    const left=apply(v,'H'+op),right=apply(v,op+'H');
    return {v,h,left,right,difference:Math.hypot(left[0]-right[0],left[1]-right[1]),
      eigen:Math.abs(v[0]*h[1]-v[1]*h[0])<1e-10?v[0]*h[0]+v[1]*h[1]:null};
  }
  // C2v in the xy plane, bit 0 negates x, bit 1 negates y
  function transform(code,operation){
    check([code,operation].every(k=>Number.isInteger(k)&&k>=0&&k<=3));
    return code^operation;
  }
  function channel(parity,odd){
    check([1,-1].includes(parity)&&typeof odd==='boolean');
    return (1+parity*(odd?-1:1))/2;
  }
  function bond(d,g,n,allowed=1){
    check(Number.isFinite(d)&&Math.abs(d)<=4&&unit(g/2)&&Number.isInteger(n)&&n>=0&&n<=4&&[0,1].includes(allowed));
    const v=-g*allowed;
    const {a,b,low,high,gap}=base.twoState(d,v);
    const l=Math.min(n,2),u=n-l;
    // Equal ensemble over degenerate orbitals
    const A=gap?l*a*a+u*b*b:n/2;
    return {matrix:[d/2,v,v,-d/2],low,high,gap,v,lower:[a,b],upper:[-b,a],pop:[A,n-A],
      filling:gap?[l,u]:[n/2,n/2],coherence:gap?(l-u)*a*b:0};
  }
  const api={state,field,sample,apply,compare,transform,channel,bond};
  if(typeof module==='object')module.exports=api;else root.CFOdyssey=api;
})(globalThis);
