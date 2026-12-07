const { test } = require('node:test');
const assert = require('node:assert/strict');

test('ideal molecules have independent symmetry counts, group closure, and bijective element-preserving maps', async () => {
  const {molecules,generateGroup,apply,order,determinant,multiply,transpose,identity,equal,permutation,symmetryElements,decisionPath} =
    await import('../src/models/molecular-symmetry.mjs');
  const expected = {
    water:[4,{1:1,2:1}],ammonia:[6,{1:1,3:2}],methane:[24,{1:1,2:3,3:8}],
    sf6:[48,{1:1,2:9,3:8,4:6}],borane:[120,{1:1,2:15,3:20,5:24}]
  };
  const elements={water:[1,2,false],ammonia:[1,3,false],methane:[7,6,false],sf6:[13,9,true],borane:[31,15,true]};
  const formulas={water:{O:1,H:2},ammonia:{N:1,H:3},methane:{C:1,H:4},sf6:{S:1,F:6},borane:{B:12,H:12}};
  for (const [id,model] of Object.entries(molecules)) {
    const group=generateGroup(model);
    assert.equal(group.length,expected[id][0]);
    assert.deepEqual(Object.values(symmetryElements(group)),elements[id]);
    assert.equal(decisionPath(group).point,model.point);
    const count={};
    for (const a of model.atoms) count[a.element]=(count[a.element]||0)+1;
    assert.deepEqual(count,formulas[id]);
    const byOrder={};
    for(const {matrix} of group){
      assert.ok(equal(multiply(transpose(matrix),matrix),identity),id);
      const p=permutation(model.atoms,matrix);
      assert.ok(p && new Set(p).size===model.atoms.length,id);
      if(determinant(matrix)>0){const number=order(matrix);byOrder[number]=(byOrder[number]||0)+1;}
      assert.ok(group.some(g=>equal(g.matrix,transpose(matrix))),id);
      for(const b of group)assert.ok(group.some(g=>equal(g.matrix,multiply(matrix,b.matrix))),id);
    }
    assert.deepEqual(byOrder,expected[id][1]);
    assert.deepEqual(apply(group[0].matrix,[2,3,5]),[2,3,5]);
  }
  assert.equal(molecules.borane.bonds.filter(([a,b])=>a<12&&b<12).length,30);
});

test('C2 swaps water hydrogens; SF6 C4 cycles four F; B12 C5 acts on opposite pentagonal rings', async()=>{
 const {molecules,permutation}=await import('../src/models/molecular-symmetry.mjs');
 assert.deepEqual(permutation(molecules.water.atoms,molecules.water.ops[1].matrix),[0,2,1]);
 assert.deepEqual(permutation(molecules.sf6.atoms,molecules.sf6.ops[1].matrix),[0,3,4,2,1,5,6]);
 const p=permutation(molecules.borane.atoms,molecules.borane.ops[1].matrix);
 assert.equal(p.filter((at,i)=>at===i).length,4);
 for(let i=0;i<p.length;i++)assert.equal(p[p[p[p[p[i]]]]],i);
});

test('I4 and S4 have different second stages; frames remain rigid including during det sign change',async()=>{
 const {operation,apply,frame,determinant,rotation,reflection,multiply,inversion,equal,identity}=await import('../src/models/molecular-symmetry.mjs');
 const x=[1,0,0],z=[0,0,1];
 const I=operation('I',z,4),S=operation('S',z,4);
 assert.ok(equal(apply(I.matrix,x),[0,-1,0]));
 assert.ok(equal(apply(S.matrix,x),[0,1,0]));
 assert.ok(equal(I.matrix,multiply(inversion,rotation(z,Math.PI/2))));
 assert.ok(equal(S.matrix,multiply(reflection(z),rotation(z,Math.PI/2))));
 assert.ok(equal(multiply(operation('C',z,4).matrix,operation('C',z,4,3).matrix),identity));
 for(const op of [I,S,operation('C',z,5),operation('sigma',z),operation('i')]){
   for(const t of [0,.17,.44,.5,.83,1]){
     const matrix=frame(op,t), a=apply(matrix,[2,3,4]),b=apply(matrix,[-1,0,1]);
     assert.ok(Math.abs(Math.hypot(...a.map((v,i)=>v-b[i]))-Math.sqrt(27))<1e-8);
     assert.ok(Math.abs(Math.abs(determinant(matrix))-1)<1e-8);
   }
 }
 assert.ok(equal(operation('I',z,1).matrix,inversion));
 assert.ok(equal(operation('I',z,2).matrix,reflection(z)));
 assert.ok(equal(operation('S',z,1).matrix,reflection(z)));
 assert.ok(equal(operation('S',z,2).matrix,inversion));
 assert.throws(()=>rotation([0,0,0],1),RangeError);
 assert.throws(()=>operation('C',z,0),RangeError);
});

test('C2v and C3v class characters reduce Cartesian and displacement bases correctly',async()=>{
 const {molecules,characterTable,representationMatrix,character}=await import('../src/models/molecular-symmetry.mjs');
 assert.deepEqual(characterTable('water','polar').reduction,[['A₁',1],['A₂',0],['B₁',1],['B₂',1]]);
 assert.deepEqual(characterTable('ammonia','polar').reduction,[['A₁',1],['A₂',0],['E',1]]);
 assert.deepEqual(characterTable('water','displacement').values,[9,-1,3,1]);
 assert.deepEqual(characterTable('ammonia','displacement').values.map(Math.round),[12,0,2]);
 for(const m of [molecules.water,molecules.ammonia]){
  for(const op of m.ops)for(const basis of ['polar','sites','axial','displacement']){
   const matrix=representationMatrix(m,op.matrix,basis);
   assert.ok(Math.abs(matrix.reduce((sum,row,i)=>sum+row[i],0)-character(m,op.matrix,basis))<1e-8);
  }
 }
});
