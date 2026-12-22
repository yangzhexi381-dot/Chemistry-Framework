const test=require('node:test'),assert=require('node:assert/strict');
const m=require('../src/models/odyssey.js');
function near(x,y,eps=1e-10){assert.ok(Math.abs(x-y)<eps,[x,y].join(' vs '))}
test('well boundary, norm, relative phase and revival',()=>{
 for(const t of [0,.15,Math.PI/6,2*Math.PI/3]){
   const v=m.state(Math.PI/4,t);
   near(m.field(v,0).rho,0);near(m.field(v,1).rho,0);
   let sum=0;
   for(let i=0;i<2000;i++)sum+=m.field(v,i/2000).rho;
   near(sum/2000,1);
   near(m.field(v,.25).rho,1.5+Math.SQRT2*Math.cos(3*t));
 }
});
test('seeded Born sampling agrees with integrated sin²',()=>{
 let seed=19,n=0;
 const rng=()=>((seed=seed*16807%2147483647)/2147483647);
 for(let i=0;i<16000;i++)if(m.sample([1,0,0],rng)<.25)n++;
 near(n/16000,.25-1/(2*Math.PI),.009);
});
test('eigenvectors and commutator',()=>{
 near(m.compare(0,'P').eigen,1);near(m.compare(Math.PI/2,'X').eigen,4);
 assert.equal(m.compare(.4,'P').eigen,null);
 near(m.compare(.4,'P').difference,0);near(m.compare(.4,'X').difference,3);
});
test('mirrors compose and parity blocks mixing',()=>{
 for(let k=0;k<4;k++)assert.equal(m.transform(k,k),0);
 assert.equal(m.transform(1,2),3);
 for(const p of [-1,1])for(const odd of [true,false]){
   const a=m.channel(p,odd);
   near(m.bond(0,2,1,a).gap,p===(odd?-1:1)?4:0);
 }
});
test('pair eigen residual, trace, occupations and degenerate ensemble',()=>{
 for(const d of [-4,-1,0,2,4])for(const g of [0,.01,1,2])for(let n=0;n<=4;n++){
   const r=m.bond(d,g,n);
   near(r.low+r.high,0);near(r.low*r.high,-d*d/4-g*g);
   for(const [E,[a,b]] of [[r.low,r.lower],[r.high,r.upper]]){
     near(Math.hypot(a,b),1);near(d*a/2-g*b,E*a);near(-g*a-d*b/2,E*b);
   }
   near(r.pop[0]+r.pop[1],n);near(r.filling[0]+r.filling[1],n);
   if(!d)near(r.pop[0],n/2);
 }
 near(m.bond(3,2,2).pop[0],.4);
});
test('invalid inputs rejected, valid call recovers',()=>{
 for(const f of [()=>m.bond(0,-1,1),()=>m.bond(0,0,5),()=>m.state(NaN),()=>m.transform(4,0),
   ()=>m.channel(0,true),()=>m.apply([1,0],'Z'),()=>m.sample([0,0,0]),()=>m.field([1,0,0],-1)])
   assert.throws(f,RangeError);
 near(m.bond(0,1,2).gap,2);
});
