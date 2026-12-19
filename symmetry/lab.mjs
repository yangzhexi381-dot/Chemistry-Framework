import {
  apply,bases,character,characterTable,decisionPath,describe,determinant,equal,frame,generateGroup,identity,
  molecules,multiply,order,rotation,permutation,representationMatrix,residual,symmetryElements,transpose
} from '../src/models/molecular-symmetry.mjs?v=phase-b';
import {createView} from './view.mjs?v=spatial-light';

const $=id=>document.getElementById(id);
const params=new URLSearchParams(location.search);
const titles={E:'主操作',C:'旋转',sigma:'镜面反映',i:'反演',I:'旋转反演',S:'旋转反映'};
const explanation={
  E:'保持坐标不变。', C:'绕轴按右手定则连续刚体旋转。',
  sigma:'终点为镜面的数学反映；对照原态与终态。',
  i:'终点为绕原点反演；对照原态与终态。',
  I:'先绕轴旋转，再绕原点反演。',
  S:'先绕轴旋转，再在垂直于轴的镜面反映。'
};
let id, model, group, geometry, op, start=identity, progress=0, atom=0, operations=[];
let yaw=.55, pitch=-.29, zoom=1, basis='polar', playback=null, last=0, request=0;
let history=[], sequence=[];
let quiz, step=0;
const cache=new Map();
const format=(value,digits=3)=>Math.abs(value)<1e-8?'0':Number(value.toFixed(digits)).toString();
const position=coords=>'('+coords.map(value=>format(value)).join(', ')+')';
const matrixText=rows=>rows.map(row=>row.map(value=>format(value).padStart(7)).join('')).join('\n');
const rows=matrix=>[matrix.slice(0,3),matrix.slice(3,6),matrix.slice(6,9)];
const label=i=>model.atoms[i].element+(i+1);
const find=matrix=>group.find(g=>equal(g.matrix,matrix)) ?? (model.continuous ? describe(matrix,'复合操作') : undefined);
const dst=()=>multiply(op.matrix,start);
function optionList(el, values, selected=0) {
  el.replaceChildren(...values.map(([label,value])=>new Option(label,value)));
  el.selectedIndex=selected;
}
const drawView=createView($('scene'),{
  select(i){atom=i;$('atom').value=String(i);refresh();},
  redraw(){if(model)paint();},
  rotateView(x,y){yaw+=x;pitch=Math.max(-1.54,Math.min(1.54,pitch+y));paint();},
  zoomView(factor){zoom=Math.max(.55,Math.min(1.85,zoom*factor));paint();}
});
function paint() {
  const trail=[];
  if($('trail').checked && ['C','I','S'].includes(op.type)){
    // Only the proper-rotation portion is sampled, including for an improper operation.
    const end=op.type==='C'?progress:Math.min(.4999999,progress);
    for(let i=0;i<=32;i++)trail.push(apply(multiply(frame(op,end*i/32),start),model.atoms[atom].position));
  }
  drawView(model,{op,atom,trail,yaw,pitch,zoom,current:multiply(frame(op,progress),start),start,finish:dst(),
    labels:$('labels').checked,guides:$('guides').checked,overlay:$('overlay').checked,space:$('display').value==='space'});
}
function cycles(p) {
  const seen=new Set(), result=[];
  p.forEach((_,i)=>{
    if(seen.has(i))return;
    let j=i, cycle=[];
    while(!seen.has(j)){cycle.push(label(j));seen.add(j);j=p[j];}
    if(cycle.length>1)result.push('('+cycle.join(' ')+')');
  });
  return result.join(' ')||'全部原子位置固定';
}
function refresh() {
  const actual=multiply(frame(op,progress),start), final=dst(), perm=permutation(model.atoms,final);
  $('progress').value=String(Math.round(progress*1000));
  $('percent').value=Math.round(progress*100)+'%';
  $('meaning').textContent=titles[op.type]+' · '+explanation[op.type];
  const properPhase=op.type==='C'?progress:Math.min(1,2*progress);
  const degrees=op.angle?Math.round(op.angle*properPhase*180/Math.PI*10)/10:0;
  const ends=progress>=1;
  $('stage-label').textContent=ends?'已到终态':op.type==='C'?'旋转 '+degrees+'°':
    ['I','S'].includes(op.type)&&progress<.5?'第一步 · 旋转 '+degrees+'°':
    op.type==='E'?'主操作':'原态与数学终点对照';
  const metrics=[['当前旋转角',degrees+'°'],['当前 det',format(determinant(actual))],
    ['正交残差',residual(multiply(transpose(actual),actual),identity).toExponential(1)],['终点 det',format(determinant(final))],['所选操作阶',String(order(op.matrix) ?? '240 步内未回到 E')],
    ['终点复原',perm?'同元素双射':'匹配失败'],[model.continuous?'连续群':'有限群阶',model.continuous?'连续（∞）':String(group.length)],['正常转轴 / 镜面',model.continuous?(model.centrosymmetric?'∞ / ∞':'1 / ∞'):geometry.axes+' / '+geometry.planes],['反演中心',geometry.center?'有':'无']];
  $('metrics').replaceChildren(...metrics.map(([key,value])=>{
    const item=document.createElement('div'),dt=document.createElement('dt'),dd=document.createElement('dd');
    dt.textContent=key;dd.textContent=value;item.append(dt,dd);return item;
  }));
  $('matrix').textContent=matrixText(rows(actual));
  $('total').textContent=matrixText(rows(final));
  const tracked=model.atoms[atom].position;
  $('coords').textContent=label(atom)+'：当前 '+position(apply(actual,tracked))+'；终点 '+position(apply(final,tracked));
  $('mapping').textContent='累计映射：'+label(atom)+' → '+(perm?label(perm[atom]):'无');
  $('cycles').textContent=perm?'循环置换：'+cycles(perm):'';
  $('committed').textContent='已应用总变换：'+find(start).label;
  $('chain').textContent='已应用：'+(history.slice(-6).join(' → ')||'E');
  paint();
}
function renderRepresentation(){
  const selected=$('basis').value||basis;
  basis=selected;
  $('character').textContent='所选操作 χ = '+format(character(model,op.matrix,selected))+'。矩阵以目标基向量为行，初始基向量为列。';
  const matrix=representationMatrix(model,op.matrix,selected);
  $('rep-matrix').textContent=matrixText(matrix);
  const table=characterTable(id,selected);
  if(!table){$('character-table').textContent='完整特征标表当前覆盖 H₂O、NH₃。';return;}
  const {labels,rows:representations,values,reduction}=table;
  const caption=document.createElement('p');
  caption.textContent='约化结果：'+reduction.filter(([,n])=>n).map(([name,n])=>(n===1?'':n)+name).join(' + ');
  $('character-table').replaceChildren(buildTable(['表示 / 类',...labels],[
    ...representations.map(([name,v])=>[name,...v.map(formatCell)]),
    ['所选基 χ',...values.map(formatCell)]
  ]),caption);
}
function formatCell(x){return format(x);}
function buildTable(headers,data){
  const el=document.createElement('table'),head=el.createTHead().insertRow();
  for(const value of headers){const cell=document.createElement('th');cell.scope='col';cell.textContent=value;head.append(cell);}
  const body=el.createTBody();
  for(const line of data){
    const row=body.insertRow();
    for(const [i,item] of line.entries()){
      if(i===0){const cell=document.createElement('th');cell.scope='row';cell.textContent=item;row.append(cell);}
      else if(item instanceof Node)row.insertCell().append(item);
      else row.insertCell().textContent=item;
    }
  }
  return el;
}
function showTable(){
  $('multiplication').hidden=model.continuous||group.length>6;
  if(model.continuous||group.length>6){$('table').replaceChildren();return;}
  $('table').replaceChildren(buildTable(['行 B · 列 A',...group.map(g=>g.label)],group.map((b,j)=>[b.label,...group.map((a,i)=>{
    const result=find(multiply(b.matrix,a.matrix)),button=document.createElement('button');
    button.type='button';button.textContent=result.label;button.setAttribute('aria-label',a.label+' 后 '+b.label+' 等于 '+result.label);
    button.addEventListener('click',()=>{$('operand-a').value=i;$('operand-b').value=j;showProduct();runSequence();});
    return button;
  })])));
}
function showProduct(){
  const a=group[Number($('operand-a').value)],b=group[Number($('operand-b').value)];
  $('product').textContent=b.label+' · '+a.label+' = '+find(multiply(b.matrix,a.matrix)).label;
}
function setPlaying(active){
  playback=active?performance.now():null;
  $('play').textContent=active?'暂停':'播放';
  if(active)requestFrame();
}
function applySelected(){
  start=find(dst()).matrix;
  history.push(op.label);
  progress=0;
  $('announcement').textContent='已应用 '+op.label+'；当前总变换为 '+find(start).label;
}
function stopSequence(){sequence=[];setPlaying(false);}
function begin(operation){
  const index=operations.indexOf(operation);
  if(index<0&&model.continuous){
    operations=[...model.ops,operation];
    optionList($('operation'),operations.map((g,i)=>[g.label,i]),operations.length-1);
  }else if(index<0){
    $('category').value='all';
    fillOperations(operation);
  }else $('operation').selectedIndex=index;
  op=operation;progress=0;refresh();renderRepresentation();setPlaying(true);
}
function runSequence(){
  stopSequence();
  sequence=[group[Number($('operand-b').value)]];
  start=identity;history=[];
  begin(group[Number($('operand-a').value)]);
}
function requestFrame(){if(!request)request=requestAnimationFrame(tick);}
function tick(now){
  request=0;
  const dt=Math.min(40,last?now-last:16);last=now;
  if($('auto').checked)yaw+=dt*.00046;
  if(playback!==null){
    const duration=1200/Number($('speed').value);
    progress=Math.min(1,progress+dt/duration);
    if(progress>=1){
      setPlaying(false);
      if(sequence.length){applySelected();begin(sequence.shift());}
    }
    refresh();
  }else if($('auto').checked)paint();
  if(playback!==null||$('auto').checked)requestFrame();
  else last=0;
}
function renderDecision(){
  const current=quiz.result[step];
  $('decision-question').textContent=current?.question??'按本构型生成的操作，点群为 '+quiz.point+'。';
  $('decision-yes').disabled=$('decision-no').disabled=!current;
}
function resetDecision(){
  quiz=decisionPath(group);step=0;
  $('decision-feedback').textContent='';
  renderDecision();
}
function decide(yes){
  const item=quiz.result[step];
  if(!item)return;
  $('decision-feedback').textContent=(yes===item.yes?'符合。':'再检验一次。')+item.evidence;
  if(yes===item.yes){step++;renderDecision();}
}
function fillOperations(preferred){
  const category=$('category').value;
  operations=category===''?model.ops:category==='proper'?group.filter(g=>determinant(g.matrix)>0):
    category==='improper'?group.filter(g=>determinant(g.matrix)<0):group;
  const at=operations.findIndex(g=>g===preferred);
  optionList($('operation'),operations.map((g,i)=>[g.label,i]),at>=0?at:0);
  op=operations[$('operation').selectedIndex];
  progress=0;refresh();renderRepresentation();
}
function setModel(next, preferred){
  if(!Object.hasOwn(molecules,next))next='water';
  stopSequence();id=next;model=molecules[id];
  if(!cache.has(id))cache.set(id,model.continuous?model.ops:generateGroup(model));
  group=cache.get(id);
  geometry=model.continuous?{center:model.centrosymmetric}:symmetryElements(group);
  $('linear-angle-form').hidden=$('continuous-note').hidden=!model.continuous;
  $('finite-products').hidden=$('decision-panel').hidden=$('category').disabled=Boolean(model.continuous);
  start=identity;history=[];atom=model.atoms.length>12?0:1;progress=0;
  $('formula').textContent=model.formula;
  $('model-name').textContent=model.name;
  $('point').textContent=model.point;
  $('clue').textContent=model.clue;
  for(const button of $('models').querySelectorAll('button'))button.setAttribute('aria-pressed',String(button.dataset.id===id));
  optionList($('atom'),model.atoms.map((_,i)=>[label(i),i]),atom);
  $('category').value='';
  const operands=group.map((g,i)=>[g.label,i]);
  optionList($('operand-a'),operands);optionList($('operand-b'),operands);
  fillOperations(model.ops.find(g=>g.label===preferred)||model.ops[1]);showTable();
  if(!model.continuous){showProduct();resetDecision();}
}
const normalize=value=>value.normalize('NFKC').toLowerCase();
for(const [key,m] of Object.entries(molecules)){
  const button=document.createElement('button'),point=document.createElement('small');
  button.type='button';button.dataset.id=key;button.dataset.search=normalize([key,m.name,m.formula,m.point].join(' '));button.title=m.name;point.textContent=m.point;button.append(m.formula,point);
  button.addEventListener('click',()=>setModel(key));$('models').append(button);
}
$('molecule-query').addEventListener('input',event=>{
  const query=normalize(event.target.value.trim());
  let visible=0;
  for(const button of $('models').querySelectorAll('button')){
    button.hidden=!button.dataset.search.includes(query);
    if(!button.hidden)visible++;
  }
  $('molecule-empty').hidden=visible>0;
});
$('linear-angle-form').addEventListener('submit',event=>{
  event.preventDefault();
  if(!model.continuous)return;
  const degrees=Number($('linear-angle').value);
  if(!Number.isFinite(degrees)||Math.abs(degrees)>360)return;
  stopSequence();
  const angle=degrees*Math.PI/180;
  const axis=[0,0,1];
  begin({type:'C',axis,angle,label:'轴向 '+degrees+'°',matrix:rotation(axis,angle)});
});
optionList($('basis'),Object.entries(bases).map(([key,value])=>[value,key]));
const requestedBasis=params.get('basis');
if(Object.hasOwn(bases,requestedBasis)){
  $('basis').value=requestedBasis;
  $('representation').open=true;
}
$('operation').addEventListener('change',()=>{stopSequence();op=operations[$('operation').selectedIndex];progress=0;refresh();renderRepresentation();});
$('category').addEventListener('change',()=>{stopSequence();fillOperations(op);});
$('play').addEventListener('click',()=>{
  if(playback!==null){setPlaying(false);return;}
  if(progress>=1)progress=0;
  last=0;setPlaying(true);
});
$('commit').addEventListener('click',()=>{stopSequence();applySelected();refresh();});
$('inverse').addEventListener('click',()=>{
  stopSequence();
  if(progress>0)applySelected();
  begin(find(transpose(start)));
});
$('reset').addEventListener('click',()=>{stopSequence();start=identity;history=[];progress=0;refresh();});
$('progress').addEventListener('input',()=>{stopSequence();progress=Number($('progress').value)/1000;refresh();});
$('atom').addEventListener('change',()=>{atom=Number($('atom').value);refresh();});
for(const control of ['display','labels','guides','overlay','trail'])$(control).addEventListener('change',paint);
$('auto').addEventListener('change',requestFrame);
$('reset-view').addEventListener('click',()=>{yaw=.55;pitch=-.29;zoom=1;paint();});
$('compose').addEventListener('click',runSequence);
$('operand-a').addEventListener('change',showProduct);
$('operand-b').addEventListener('change',showProduct);
$('basis').addEventListener('change',renderRepresentation);
$('full').addEventListener('click',async()=>{
  try { if(document.fullscreenElement)await document.exitFullscreen();else await $('classroom').requestFullscreen(); }
  catch { $('classroom').classList.toggle('full-fallback');$('full').textContent=$('classroom').classList.contains('full-fallback')?'退出课堂模式':'课堂全屏'; }
});
document.addEventListener('fullscreenchange',()=>{$('full').textContent=document.fullscreenElement?'退出全屏':'课堂全屏';});
document.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&$('classroom').classList.contains('full-fallback')){
    $('classroom').classList.remove('full-fallback');$('full').textContent='课堂全屏';
  }
});
$('decision-yes').addEventListener('click',()=>decide(true));
$('decision-no').addEventListener('click',()=>decide(false));
$('decision-reset').addEventListener('click',resetDecision);
setModel(params.get('molecule'),params.get('op'));

window.pauseLab=()=>{
  setPlaying(false);
  $('auto').checked=false;
  cancelAnimationFrame(request);
  request=last=0;
};
document.addEventListener('visibilitychange',()=>{if(document.hidden)window.pauseLab()});
if(params.get('embedded')==='1'){
  document.body.classList.add('embedded');
  window.labQuality=low=>{
    document.body.classList.toggle('economy',low);
    window.dispatchEvent(new Event('labquality'));
  };
}
