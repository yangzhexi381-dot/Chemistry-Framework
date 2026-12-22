const test=require('node:test'),assert=require('node:assert/strict'),m=require('../src/models/observer.js');
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-9);
test('Bragg law, impedance apex, DC, elastic, spectral and thermal checks',()=>{
 for(const [i,angle] of m.peaks(.4).entries())near(2*.4/Math.sqrt(i+1)*Math.sin(angle*Math.PI/360),.15406);
 const [x,y]=m.impedance(80,.0001,1/(2*Math.PI*80*.0001));near(x,45);near(y,40);
 near(m.response(2,0,1)[1],100/45);near(m.response(3,0,.375)[1],.92);
 near(m.response(5,2,1)[1],140);
 const z=5000/(8.314*500);near(m.response(4,0,.5)[1],(z/(2*Math.cosh(z/2)))**2);
});
test('no single measurement identifies a specimen, orthogonal measurements discriminate',()=>{
 for(let t=0;t<4;t++){
  for(let k=0;k<6;k++)assert.equal(m.candidates([k],t).length,2);
  assert.equal(m.candidates([1,2,4],t).length,2);
  assert.deepEqual(m.candidates([0,1],t),[t]);
 }
});
test('series slab limits, additional series resistance, inverse area scaling',()=>{
 const p={dp:1,diffusion:1.95,coherence:0,thickness:100,area:1,fraction:.5};
 const a=m.laminate(p);near(a.r,37.5);near(a.dc,100/42.5);
 near(m.laminate({...p,area:2}).r,18.75);near(m.laminate({...p,fraction:1}).r,50);
 near(m.laminate({...p,fraction:0}).r,25);
 near(m.laminate({...p,fraction:0,diffusion:0}).r,1000);
 for(const f of [()=>m.response(1,7,0),()=>m.impedance(0,1,1),()=>m.peaks(-1),()=>m.laminate({...p,area:0}),()=>m.laminate({...p,dp:NaN})])assert.throws(f,RangeError);
});
