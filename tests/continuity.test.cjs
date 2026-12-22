const {test}=require('node:test'),assert=require('node:assert/strict');
for(const group of ['ensemble','assembly','observer']){
 globalThis['CF'+group[0].toUpperCase()+group.slice(1)]=require('../src/models/'+group+'.js');
 require('../src/'+group+'.js');
}
const chapters={...CFEnsembleChapters,...CFAssemblyChapters,...CFObserverChapters};
function journey(){
 const all=Object.fromEntries(Object.entries(chapters).map(([k,c])=>[k,c.init()]));
 all[3]={pair:{coherence:1}};
 return k=>{
  const c=chapters[k],buttons=[];
  const a={all,s:all[k],probe:.5,tr:x=>x,range(){},button:(name,f)=>buttons.push(f)};
  c.controls(a);
  return {a,buttons,tick(n=1){for(let j=0;j<n;j++)c.update(a,.04)},done:()=>c.complete(a)};
 };
}
test('04–09 can progress through actual control callbacks and timed models',()=>{
 const at=journey();
 let u=at(4);u.tick();u.a.s.splitting=30;u.tick();assert.ok(u.done());
 u=at(5);for(let t=50;t<=1800;t+=10){u.a.s.temperature=t;u.tick()}assert.ok(u.done());
 u=at(6);
 for(const x of [.1,.95]){
   u.a.probe=x;u.buttons[0]();u.tick(150);
 }
 assert.ok(u.done());
 u=at(7);u.buttons[0]();u.tick(80);assert.ok(u.done());
 u=at(8);u.a.s.propagation=12;u.tick(160);assert.ok(u.done());
 u=at(9);Object.assign(u.a.s,{vacancy:.03,grain:1,impurity:.08});u.tick();assert.ok(u.done());
});
test('10–11 independent evidence and frozen before/after measurements survive chapter visits',()=>{
 const at=journey(),u=at(10);
 u.buttons[2]();u.tick(30);assert.ok(!u.done());
 u.buttons[1]();u.buttons[2]();u.tick(30);
 for(let i=0;i<4&&!u.done();i++)u.buttons[0]();
 assert.ok(u.done());
 const v=at(11);v.buttons[0]();const initial=v.a.s.ref.dc;
 const solid=at(9);solid.a.s.vacancy=.03;solid.tick();v.buttons[1]();
 assert.equal(initial,v.a.s.ref.dc);assert.ok(v.a.s.result.dc>initial);
});
test('cap volume invariant and heterogeneous barrier tends down as wetting improves',()=>{
 const cap=require('../src/models/wetting.js');
 assert.equal(cap(0).factor,.5);
 let last=1;
 for(const cosine of [-.94,-.6,0,.6,.94]){
   const c=cap(cosine);
   assert.ok(c.factor<last);last=c.factor;
   assert.ok(Math.abs(c.height**2*(3*c.radius-c.height)-4)<1e-10);
 }
 assert.throws(()=>cap(1),RangeError);
});
