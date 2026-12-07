// Row-major matrices act on column vectors. Stored positions use relative teaching units.
export const tolerance = 1e-7;
export const identity = [1, 0, 0, 0, 1, 0, 0, 0, 1];
export const inversion = [-1, 0, 0, 0, -1, 0, 0, 0, -1];
const dot = (a, b) => a.reduce((sum, x, i) => sum + x * b[i], 0);
const delta = (a, b) => a.map((x, i) => x - b[i]);
const add = (a, b) => a.map((x, i) => x + b[i]);
const scale = (a, s) => a.map(x => x * s);
const norm = a => Math.hypot(...a);
export const unit = axis => {
  if (!Array.isArray(axis) || axis.length !== 3 || !axis.every(Number.isFinite)) throw new RangeError('invalid axis');
  const length = norm(axis);
  if (length < tolerance) throw new RangeError('invalid axis');
  return scale(axis, 1 / length);
};
export const apply = (matrix, vector) => [0, 3, 6].map(i => dot(matrix.slice(i, i + 3), vector));
export const transpose = matrix => matrix.map((_, i) => matrix[(i % 3) * 3 + Math.floor(i / 3)]);
export const multiply = (after, before) => {
  const columns = transpose(before);
  return [0, 3, 6].flatMap(i => [0, 3, 6].map(j => dot(after.slice(i, i + 3), columns.slice(j, j + 3))));
};
export const determinant = ([a,b,c,d,e,f,g,h,i]) => a*(e*i-f*h)-b*(d*i-f*g)+c*(d*h-e*g);
export const residual = (a,b) => Math.max(...a.map((value,i) => Math.abs(value-b[i])));
export const equal = (a,b) => residual(a,b) < tolerance;
export const trace = m => m[0]+m[4]+m[8];
export function rotation(axis, angle) {
  if (!Number.isFinite(angle)) throw new RangeError('invalid angle');
  const [x,y,z] = unit(axis);
  const c = Math.cos(angle), s = Math.sin(angle), k = 1-c;
  return [c+x*x*k,x*y*k-z*s,x*z*k+y*s,y*x*k+z*s,c+y*y*k,y*z*k-x*s,z*x*k-y*s,z*y*k+x*s,c+z*z*k];
}
export function reflection(normal) {
  const u = unit(normal);
  return identity.map((x,i) => x-2*u[Math.floor(i/3)]*u[i%3]);
}
export function operation(type, axis = [0,0,1], n = 1, power = 1, label) {
  if (!Number.isInteger(n) || n < 1 || !Number.isInteger(power)) throw new RangeError('invalid operation power');
  const angle = 2*Math.PI*power/n;
  const u = unit(axis);
  switch (type) {
    case 'E': return {label:label ?? 'E', matrix:identity, type};
    case 'i': return {label:label ?? 'i', matrix:inversion, type};
    case 'sigma': return {label:label ?? 'σ', matrix:reflection(u), axis:u, type};
    case 'C': return {label:label ?? 'C'+n, matrix:rotation(u,angle), axis:u, angle, type};
    case 'I':
    case 'S': {
      const finalStep = type==='I'?inversion:reflection(u);
      const matrix = multiply(finalStep, rotation(u,angle));
      return {label:label ?? type+n, matrix, axis:u, angle, type};
    }
    default: throw new RangeError('unknown operation');
  }
}
export function permutation(atoms, matrix) {
  const used = new Set(), matches = [];
  for (const atom of atoms) {
    const transformed = apply(matrix, atom.position);
    const id = atoms.findIndex((candidate,index) => !used.has(index) && candidate.element===atom.element &&
      norm(delta(transformed,candidate.position)) < tolerance);
    if (id < 0) return null;
    matches.push(id); used.add(id);
  }
  return matches;
}
export function order(matrix, limit = 240) {
  let result = identity;
  for (let i=1;i<=limit;i++) {
    result = multiply(matrix,result);
    if (equal(result,identity)) return i;
  }
  return null;
}
export function describe(matrix,label) {
  if (equal(matrix,identity)) return operation('E',undefined,1,1,label);
  if (equal(matrix,inversion)) return operation('i',undefined,1,1,label);
  const normalPart = determinant(matrix)<0 ? matrix.map(x=>-x) : matrix;
  const angle = Math.acos(Math.max(-1,Math.min(1,(trace(normalPart)-1)/2)));
  const skew = [normalPart[7]-normalPart[5],normalPart[2]-normalPart[6],normalPart[3]-normalPart[1]];
  const plus = transpose(normalPart.map((x,i)=>x+identity[i]));
  const axis = unit(norm(skew)>tolerance ? skew : [plus.slice(0,3),plus.slice(3,6),plus.slice(6,9)].sort((a,b)=>norm(b)-norm(a))[0]);
  if (determinant(matrix)>0) return {type:'C',angle,axis,matrix,label};
  if (equal(matrix,reflection(axis))) return {type:'sigma',axis,matrix,label};
  return {type:'I',angle,axis,matrix,label};
}
export function frame(op,t) {
  if(t>=1)return op.matrix;
  if(op.type==='C')return rotation(op.axis,op.angle*t);
  if(op.type==='I'||op.type==='S')return rotation(op.axis,op.angle*Math.min(1,t*2));
  return identity;
}

const atom = (element, position) => ({element,position});
const axis = {x:[1,0,0], y:[0,1,0], z:[0,0,1], diagonal:[1,1,1], swap:[1,-1,0]};
const {x,y,z,diagonal,swap}=axis;
const E=operation('E');
const R=(u,n,label,power=1)=>operation('C',u,n,power,label);
const mirror=(normal,label)=>operation('sigma',normal,1,1,label);
const inv=operation('i');
const ring=(element,targetZ)=>Array.from({length:3},(_,i)=>atom(element,[1.18*Math.cos(i*2*Math.PI/3),1.18*Math.sin(i*2*Math.PI/3),targetZ]));
const radial = length => Array.from({length},(_,i)=>[0,i+1]);
const methane=[[1,1,1],[1,-1,-1],[-1,1,-1],[-1,-1,1]].map(v=>atom('H',scale(v,.78)));
const fluoride=[x,y,z].flatMap(v=>[1.55,-1.55].map(s=>atom('F',scale(v,s))));
const phi=(1+Math.sqrt(5))/2;
const vertices=[-1,1].flatMap(a=>[-1,1].flatMap(b=>[[0,a,b*phi],[b*phi,0,a],[a,b*phi,0]]));
const first=vertices[0];
const adjacent=(a,b)=>Math.abs(norm(delta(a,b))-2)<tolerance;
const neighbors=vertices.filter(v=>adjacent(v,first));
const face=add(first,add(neighbors[0],neighbors.find(v=>adjacent(v,neighbors[0]))));
const cageBonds=vertices.flatMap((a,i)=>vertices.flatMap((b,j)=>i<j&&adjacent(a,b)?[[i,j]]:[]))
  .concat(vertices.map((_,i)=>[i,i+12]));
const waterMirrorX=mirror(y,'σ(xz)'),waterMirrorY=mirror(x,'σ(yz)');
const ammoniaMirrors=[0,1,2].map(i=>mirror(apply(rotation(z,i*2*Math.PI/3),y),'σᵥ'+(i+1)));
const tetraS=operation('S',z,4,1,'S₄(z)');
const hexaS=operation('S',z,4,1,'S₄(z)');
const cageI=operation('I',first,5,1,'I₅ · 顶点轴');
export const molecules = {
  water:{name:'水',formula:'H₂O',point:'C₂ᵥ',size:4,atoms:[atom('O',[0,0,0]),atom('H',[.96,0,.74]),atom('H',[-.96,0,.74])],bonds:radial(2),
    clue:'主轴为 z，沿 H–O–H 角平分线。含主轴的两个镜面决定 C₂ᵥ。',
    ops:[E,R(z,2,'C₂(z)'),waterMirrorX,waterMirrorY],generators:[R(z,2),waterMirrorX]},
  ammonia:{name:'氨',formula:'NH₃',point:'C₃ᵥ',size:6,atoms:[atom('N',[0,0,.53]),...ring('H',-.16)],bonds:radial(3),
    clue:'主轴穿过 N 和三角形 H₃ 的中心。三重主轴及三个含主轴镜面给出 C₃ᵥ。',
    ops:[E,R(z,3,'C₃(z)'),R(z,3,'C₃²(z)',2),...ammoniaMirrors],generators:[R(z,3),ammoniaMirrors[0]]},
  methane:{name:'甲烷',formula:'CH₄',point:'T_d',size:24,atoms:[atom('C',[0,0,0]),...methane],bonds:radial(4),
    clue:'四个等价顶点形成正四面体。C₃ 轴穿过顶点和对面中心；结构具有 S₄。',
    ops:[E,R(diagonal,3,'C₃ · 顶点轴'),R(z,2,'C₂(z)'),mirror(swap,'σ_d'),tetraS],
    generators:[R(diagonal,3),R(z,2),mirror(swap)]},
  sf6:{name:'六氟化硫',formula:'SF₆',point:'Oₕ',size:48,atoms:[atom('S',[0,0,0]),...fluoride],bonds:radial(6),
    clue:'六个等价 F 为正八面体顶点。C₄ 绕一对反向 S–F 键，并有反演中心。',
    ops:[E,R(z,4,'C₄(z)'),R(diagonal,3,'C₃ · 面心轴'),mirror(z,'σ(xy)'),inv,hexaS,operation('I',diagonal,3,1,'I₃ · 面心轴')],
    generators:[R(z,4),R(diagonal,3),inv]},
  borane:{name:'十二氢合十二硼酸根',formula:'[B₁₂H₁₂]²⁻',point:'Iₕ',size:120,atoms:[...vertices.map(v=>atom('B',scale(v,.76))),...vertices.map(v=>atom('H',scale(v,1.12)))],bonds:cageBonds,
    clue:'正二十面体 B₁₂ 骨架，H 沿顶点径向外伸。C₅ 轴穿过一对相对顶点，并有反演中心。',
    ops:[E,R(first,5,'C₅ · 顶点轴'),R(face,3,'C₃ · 面心轴'),inv,cageI],
    generators:[R(first,5),R(face,3),inv]}
};

export function generateGroup(model) {
  const matrices=[identity];
  for(let i=0;i<matrices.length;i++) {
    for(const generator of model.generators) {
      const product=multiply(generator.matrix,matrices[i]);
      if(matrices.some(m=>equal(m,product)))continue;
      if(matrices.length>=model.size || !permutation(model.atoms,product))throw new Error('invalid group generator');
      matrices.push(product);
    }
  }
  if(matrices.length!==model.size)throw new Error('incomplete group');
  return matrices.map((matrix,i)=>model.ops.find(op=>equal(matrix,op.matrix)) ?? describe(matrix,'g'+i));
}

export function symmetryElements(group) {
  const axes=[],planes=[];
  for(const value of group){
    const op=describe(value.matrix,value.label);
    if(op.type!=='C'&&op.type!=='sigma')continue;
    const set=op.type==='C'?axes:planes;
    if(!set.some(axis=>Math.abs(dot(axis,op.axis))>1-tolerance))set.push(op.axis);
  }
  return {axes:axes.length,planes:planes.length,center:group.some(op=>equal(op.matrix,inversion))};
}

// This teaching tree covers only the five ideal geometries supplied by this lab.
export function decisionPath(group) {
  const {planes,center}=symmetryElements(group);
  const rotations=group.filter(op=>determinant(op.matrix)>0);
  const orders=rotations.map(op=>order(op.matrix));
  const result=[];
  const check=(question,yes,evidence)=>{
    result.push({question,yes,evidence});return yes;
  };
  if(check('是否具有五重轴和多个三重轴？',orders.includes(5)&&orders.filter(n=>n===3).length>=8,
    '在正常操作中查找阶为 5 的旋转，并核对多条三重轴。')){
    check('是否具有反演中心？',center,'查找矩阵 −I。');
    return {result,point:center&&group.length===120?'Iₕ':null};
  }
  if(check('是否具有四重轴和多条三重轴？',orders.includes(4)&&orders.filter(n=>n===3).length>=8,
    '在正常操作中检验四重轴与三重轴的组合。')){
    check('是否具有反演中心？',center,'查找矩阵 −I。');
    return {result,point:center&&group.length===48?'Oₕ':null};
  }
  if(check('是否有四条三重轴且没有反演中心？',orders.filter(n=>n===3).length===8&&!center,
    '每条三重轴给出两个非主操作，八个三重旋转对应四条轴。')){
    check('是否有镜面？',planes>0,'用矩阵特征值 (1, 1, −1) 识别镜面。');
    return {result,point:planes===6&&group.length===24?'T_d':null};
  }
  const n=orders.includes(3)?3:orders.includes(2)?2:1;
  check('主轴是否为三重轴？',n===3,'正常旋转中最高阶为 '+n+'。');
  const vertical=group.map(op=>describe(op.matrix,op.label)).filter(op=>op.type==='sigma')
    .every(op=>Math.abs(op.axis[2])<tolerance);
  check('镜面是否都含主轴，且数量等于主轴次数？',vertical&&planes===n&&group.length===2*n,
    '对每个镜面检验法向量与主轴 z 垂直，并统计镜面。');
  return {result,point:vertical&&planes===n&&group.length===2*n?(n===3?'C₃ᵥ':n===2?'C₂ᵥ':null):null};
}

const classIrreps={
  water:{labels:['E','C₂','σ(xz)','σ(yz)'], counts:[1,1,1,1],
    rows:[['A₁',[1,1,1,1]],['A₂',[1,1,-1,-1]],['B₁',[1,-1,1,-1]],['B₂',[1,-1,-1,1]]],
    reps:molecules.water.ops},
  ammonia:{labels:['E','2C₃','3σᵥ'],counts:[1,2,3],
    rows:[['A₁',[1,1,1]],['A₂',[1,1,-1]],['E',[2,-1,0]]],
    reps:[E,molecules.ammonia.ops[1],ammoniaMirrors[0]]}
};
export const bases = {
  polar:'笛卡尔极性矢量',
  sites:'原子位置置换基',
  axial:'转动轴矢量',
  displacement:'原子笛卡尔位移 (3N)'
};
export function character(model, matrix, basis) {
  const fixed=permutation(model.atoms,matrix)?.filter((x,i)=>x===i).length ?? 0;
  if(basis==='sites') return fixed;
  if(basis==='axial') return determinant(matrix)*trace(matrix);
  if(basis==='displacement') return fixed*trace(matrix);
  return trace(matrix);
}
export function representationMatrix(model,matrix,basis) {
  if(basis==='polar')return [matrix.slice(0,3),matrix.slice(3,6),matrix.slice(6,9)];
  if(basis==='axial')return representationMatrix(model,matrix.map(x=>x*determinant(matrix)),'polar');
  const mapped=permutation(model.atoms,matrix);
  if(!mapped)return null;
  const dimensions=basis==='sites'?1:3;
  const n=dimensions*mapped.length;
  const result=Array.from({length:n},()=>Array(n).fill(0));
  for(let from=0;from<mapped.length;from++){
    const to=mapped[from];
    for(let r=0;r<dimensions;r++)for(let c=0;c<dimensions;c++){
      result[to*dimensions+r][from*dimensions+c]=dimensions===1?1:matrix[3*r+c];
    }
  }
  return result;
}
export function characterTable(id,basis) {
  const table=classIrreps[id]; if(!table)return null;
  const model=molecules[id], values=table.reps.map(op=>character(model,op.matrix,basis));
  const reduction=table.rows.map(([label,row])=>[label,Math.round(row.reduce((sum,x,i)=>sum+x*values[i]*table.counts[i],0)/model.size)]);
  return {...table, values,reduction};
}
