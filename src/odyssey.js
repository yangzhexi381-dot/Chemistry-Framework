(async()=>{
const m=CFOdyssey,$=s=>document.querySelector(s),canvas=$('canvas');
const art=CFJourneyArt(canvas),english=['The Void','The State','The Symmetry','The Bond','The Competition','The Many','The Landscape','The Time','The Chain','The Material','The Observer','The Chemical Universe'],zh=['虚无','状态','对称','成键','竞争','众生','自由能地形','时间','无限延伸','物质之城','观察者','化学宇宙'];
const systems=await CFMatterRegistry.load();
let mode='chapter',en=false,i=0,clock=0,previous=0,transition=0,probe=.5,drag=false;
const tr=(a,b)=>en?b:a;
const fresh=()=>({prepared:45,flip:false,theta:45,t:0,play:false,shots:[],op:'P',group:0,parity:-1,odd:false,d:0,g:1,n:2,upper:false});
let s=fresh(),done=[0,0,0,0];
const probes=new Map();
let wellState;
let cachedPair,signature;
function pairResult(){
 const args=[s.d,s.g,s.n,allowed()];
 const key=args.join(',');
 if(key!==signature){cachedPair=m.bond(...args);signature=key}
 return cachedPair;
}
const shell=CFOrigin({systems,go,translate:tr});
const allowed=()=>m.channel(s.parity,s.odd);
function frame(){
 const angle=(s.flip?-1:1)*s.theta*Math.PI/180;
 return {...s,i,en,probe,clock,transition,psi:m.state(angle,s.t),comparison:m.compare(angle,s.op),
 gate:allowed(),pair:pairResult()};
}
const chapters={...CFEnsembleChapters,...CFAssemblyChapters,...CFObserverChapters};
const all=Object.fromEntries(Object.entries(chapters).map(([k,c])=>[k,c.init()]));
const num=k=>String(k).padStart(2,'0');
function api(){
 all[3]=frame();
 return {s:all[i],all,tr,probe,t:clock};
}
const goal=()=>i>=4?chapters[i].complete(api()):[s.shots.length>=12,done[1]===7,done[2]===7,done[3]===7&&!!allowed()][i];
function hint(){
 return [
 tr('轻触光点，重复测量同样制备的状态。','Tap the light. Repeat on fresh copies.'),
 !(done[1]&1)?tr('让 H 作用前后的箭头共线。','Align the two arrows by tuning the state.'):
 !(done[1]&2)?tr('比较 H 与 X 的两种次序。','Compare both orders with X.'):
 tr('换成镜映 P，再交换次序。','Compare the orders with reflection P.'),
 !(done[2]&1)?tr('旋转或镜映，追踪金色标记。','Transform the frame. Follow the gold mark.'):
 !(done[2]&2)?tr('寻找被禁止的耦合。','Find a forbidden channel.'):
 tr('改变轨道或扰动的镜像奇偶性，打开通道。','Change orbital or perturbation parity to allow mixing.'),
 !allowed()?tr('镜映禁止耦合。返回改变奇偶性。','Mixing blocked. Go back and change parity.'):
 !(done[3]&1)?tr('把耦合 g 降到零。','Turn coupling g down to zero.'):
 !(done[3]&2)?tr('重新打开耦合，观察两条能级。','Restore coupling. Watch the levels.'):
 tr('改变电子数，比较两个位点的占据。','Change the electron count. Compare site populations.')
 ][i];
}
function status(){
 if(mode!=='chapter')return;
 if(i>=4){
   const a=api(),hint=chapters[i].hint(a);
   if($('#hint').textContent!==hint)$('#hint').textContent=hint;
   $('#next').disabled=!chapters[i].complete(a);
   const title=i===11?tr('探索地图','Explore'):tr(zh[i+1],english[i+1])+' →';
   if($('#next').textContent!==title)$('#next').textContent=title;
   return;
 }
 $('#hint').textContent=goal()&&(i!==2||allowed())?[tr('每次只留下一个位置。它们一起描出了什么？','One position each. What shape emerges?'),tr('镜映与 H 对易。交换两个模式与 H 不对易。','Reflection commutes with H. Mode exchange does not.'),tr('通道已打开。把这个条件带入双位点。','Channel open. Carry it to the two sites.'),tr('回到对称，试试关闭通道后再来。','Return to symmetry and try the blocked channel.')][i]:hint();
 $('#next').disabled=!goal();
 $('#next').textContent=tr(zh[i+1],english[i+1])+'  →';
}
function measure(n){
 const psi=frame().psi;
 for(let k=0;k<n;k++)s.shots.push(m.sample(psi));
 if(s.shots.length>4096)s.shots.splice(0,s.shots.length-4096);
 probe=s.shots.at(-1);status();
}
function render(){
 document.documentElement.lang=en?'en':'zh-CN';
 canvas.setAttribute('aria-label',tr('拖动观察者，方向键移动，空格操作','Drag observer or use arrow keys and Space'));
 if(i>=12||mode==='origin'){
   $('#lang').textContent=en?'中':'EN';
   shell.render(mode,i);return;
 }
 $('small').textContent=num(i)+'   /   '+english[i].toUpperCase();
 $('h1').textContent=en?english[i]:zh[i];
 $('#lang').textContent=en?'中':'EN';$('#notes').textContent=tr('科学手记','Field notes');
 $('#back').disabled=!i;$('#trail').textContent=num(i)+' / 11';
 $('#map').title=$('#trail').title=tr('章节地图','Chapter map');
 $('#map').setAttribute('aria-label',$('#map').title);
 $('#reset').title=tr('重置本章','Reset chapter');
 const actions=$('#actions');actions.replaceChildren();
 function button(name,fn,on=false){
   const b=document.createElement('button');b.textContent=name;b.classList.toggle('on',on);
   b.onclick=()=>{fn();if(b.isConnected)status()};actions.append(b);
 }
 function range(key,label,min,max,step,fn){
   const l=document.createElement('label'),r=document.createElement('input');
   const state=i<4?s:all[i];
   const numeric=mode==='lab';
   l.append(label,r);r.type=numeric?'number':'range';
   if(numeric)l.className='numeric';
   Object.assign(r,{min,max,step,value:state[key]});
   r.dataset.parameter=key;
   r.onchange=()=>{if(!r.checkValidity()||r.value==='')r.value=state[key]};
   const value=document.createElement('span');
   if(!numeric&&i>=4&&i<=9){
     value.className='reading';value.textContent=r.value;l.append(value);
   }
   r.oninput=()=>{if(!r.checkValidity()||r.value==='')return;state[key]=+r.value;value.textContent=r.value;fn?.();status()};actions.append(l);
 }
 if(i>=4){
   chapters[i].controls({...api(),get probe(){return probe},range,button:(name,fn,on)=>button(name,()=>{fn();render()},on)});
 }
 if(!i){
   button(tr('测量','Measure'),()=>measure(1));button('+ 64',()=>measure(64));
   button(tr('换态','Prepare')+' · '+(s.theta===45?'|2〉':'|+〉'),()=>{s.prepared=s.theta=s.theta===45?90:45;s.shots=[];render()});
 }
 if(i===1){
   range('theta','θ',0,90,1,()=>{s.t=0;if(frame().comparison.eigen!==null)done[1]|=1});
   for(const op of ['X','P'])button('H ⇄ '+op,()=>{s.op=op;s.t=0;s.play=false;done[1]|=op==='X'?2:4;render()},op===s.op);
   button(tr('作用 ','Apply ')+s.op,()=>{
     // Re-prepare at τ=0. Keep the first coefficient nonnegative up to global sign.
     s.t=0;s.play=false;
     const v=m.apply(frame().comparison.v,s.op);
     s.theta=Math.round(Math.atan2(Math.abs(v[1]),Math.abs(v[0]))*180/Math.PI);
     s.flip=v[0]*v[1]<0;
     if(frame().comparison.eigen!==null)done[1]|=1;
     render();
   });
   button(s.play?tr('暂停','Pause'):tr('演化','Evolve'),()=>{s.play=!s.play;render()},s.play);
 }
 if(i===2){
   for(const [k,name] of ['E','σyz','σxz','C₂'].entries())if(k)button(name,()=>{
     s.group=m.transform(s.group,k);done[2]|=1;if(!allowed())done[2]|=2;
   });
   for(const key of ['parity','odd'])button((key==='odd'?tr('扰动 ','Field '):tr('轨道 B ','Site B '))+
     ((key==='odd'?s.odd:s.parity<0)?tr('奇','odd'):tr('偶','even')),()=>{
       if(key==='odd')s.odd=!s.odd;else s.parity*=-1;
       if(!allowed())done[2]|=2;else if(done[2]&2)done[2]|=4;
       render();
     });
 }
 if(i===3){
   range('d','Δ',-4,4,.1,()=>{});
   range('g','g',0,2,.05,()=>{if(!s.g)done[3]|=1;else if(done[3]&1)done[3]|=2});
   range('n','e⁻',0,4,1,()=>done[3]|=4);
   button(s.upper?'ψ₊':'ψ₋',()=>{s.upper=!s.upper;render()});
 }
 shell.render(mode,i);
 status();
}
function map(){
 const article=$('article');article.replaceChildren();
 const grid=document.createElement('div');grid.className='grid';
 const title=document.createElement('strong');title.textContent=tr('化学宇宙 · 章节地图','Chemical Universe · Map');
 article.append(title,grid);
 english.forEach((name,k)=>{
   const b=document.createElement('button');b.textContent=num(k)+'  '+tr(zh[k],name);b.classList.toggle('on',i===k);
   b.onclick=()=>{$('dialog').close();go(k)};grid.append(b);
 });
 $('dialog').showModal();
}
$('#map').onclick=$('#trail').onclick=map;
function go(k,next='chapter',record=true){
 if(!systems[k])return;
 const change=i!==k;
 const target=next==='origin'?'#origin':next==='chapter'?(k>=12?'#guide/'+systems[k].id:'#chapter-'+num(k)):'#'+next+'/'+systems[k].id;
 if(record&&location.hash!==target)history.pushState(null,'',target);
 if(change){
   probes.set(i,probe);
   probe=probes.get(k)??.5;
   if(i===1)wellState={theta:s.theta,flip:s.flip,t:s.t,play:s.play,prepared:s.prepared};
   if(k===0){s.theta=s.prepared;s.flip=false;s.t=0;s.play=false}
   if(k===1&&wellState?.prepared===s.prepared)Object.assign(s,wellState);
   if(k===3&&!done[2]&&!s.odd)s.parity=1;
   if(!canvas.hidden&&mode==='chapter'&&next==='chapter')art.depart();
 }
 mode=next;i=k;transition=change&&next==='chapter'?1:0;
 render();
}
$('#next').onclick=()=>{if(i===11)map();else go(i+1)};
$('#back').onclick=()=>go(i-1);
$('#reset').onclick=()=>{
 if(i>=4){all[i]=chapters[i].init();probe=.5;go(i,mode);return}
 const defaults=fresh();
 for(const k of [['theta','shots','prepared'],['theta','op','flip'],['group','parity','odd'],['d','g','n','upper']][i])s[k]=defaults[k];
 done[i]=0;probe=.5;if(i===1){s.t=0;s.play=false}go(i,mode);
};
$('#lang').onclick=()=>{en=!en;render()};
$('#notes').onclick=()=>{
 if(i>=12){
   const obj=systems[i];
   shell.evidence([obj.name[en?1:0],...(!en?[obj.law,obj.observables]:[])]);
   return;
 }
 const entries=i>=4?chapters[i].notes(api()):[
 tr(['一维无限深势阱 · 解析','ξ=x/L，uₙ=√2 sin(nπξ)；ψ=cosθ u₁+sinθ u₂。|+〉取 θ=45°。','正交性消去交叉项的积分，故 ∫₀¹|ψ|²dξ=1。金线为每单位 ξ 的概率密度，浅色柱（12 次起）为独立制备后位置测量的频率密度。青线为实部，紫线为虚部。','有限抽样会波动。位置的展宽来自量子态，ΔxΔp≥ℏ/2；这里没有测量动量或追踪轨迹。'],
 ['Infinite well · analytic','ξ=x/L, uₙ=√2 sin(nπξ). ψ=cosθ u₁+sinθ u₂. |+〉 uses θ=45°.','Orthogonality removes the integrated cross term, so ∫₀¹|ψ|²dξ=1. Gold is probability density per ξ. After 12 trials bars estimate it from fresh preparations. Cyan and violet trace real and imaginary parts.','Spread is intrinsic to the state. ΔxΔp≥ℏ/2. No momentum measurement or trajectory is simulated.']),
 tr(['两模子空间 · 解析','边界条件给出 Eₙ=n²π²ℏ²/(2mL²)。以 E₁ 为单位，H=diag(1,4)，P=diag(1,−1)，X 交换分量。','箭头比较初始 v=(cosθ,sinθ) 与 Hv。共线时 Hv=λv。两行数字按箭头顺序作用于 v；[H,X]v 的范数非零。作用键对 τ=0 的制备态作变换，略去整体符号。算符乘法不代表连续测量。','场按 τ=tE₁/ℏ 演化，去整体相位后第二分量乘 exp(−3iτ)。本征态密度不动；调回 45° 看干涉。'],
 ['Two modes · analytic','Boundary conditions give Eₙ=n²π²ℏ²/(2mL²). In E₁ units H=diag(1,4), P=diag(1,−1). X swaps modes.','Arrows show initial v=(cosθ,sinθ) and Hv. Alignment gives Hv=λv. Rows act in arrow order on v. Apply acts at τ=0 up to global sign. Products do not simulate repeated measurements.','With τ=tE₁/ℏ remove the common phase. Mode two gains exp(−3iτ). Eigenstate densities stay fixed. Try 45° for interference.']),
 tr(['矩形框架 · C₂ᵥ 子群操作','在 xy 平面跟踪两次独立翻转；两镜面相乘为绕 z 的 C₂。金点仅为追踪标记。双色光斑示 B 在镜面两侧的相对符号。平面反演投影与 C₂ 重合，三维反演另需 z→−z。','选择 σyz，A 恒偶。对矩阵元作镜映平均，Π=(1+pA pV pB)/2。奇积相消；偶积只表示允许。','偶扰动在奇偶基底中分块。奇扰动可连接异奇偶态。此处只检查一个镜面，不推断完整点群的简并。'],
 ['Rectangle · C₂ᵥ operations','Independent flips in xy compose to C₂ around z. Gold tracks a corner. Lobes show signs of B across the mirror. Inversion projects identically here but also reverses z in 3D.','Under σyz, A is even. Average the matrix element with its reflection to get Π=(1+pA pV pB)/2. Odd products cancel. Even products merely permit mixing.','An even perturbation separates parity blocks. An odd one can mix opposite parities. One mirror cannot predict all degeneracies.']),
 tr(['正交双位点 · 独立电子近似','H/E*=[[Δ/2,−gΠ],[−gΠ,−Δ/2]]。Δ 为位点能差，g 为耦合幅度，E* 为任选正能量单位。','令 det(H/E*−εI)=0 得 ε±=±√((Δ/2)²+(gΠ)²)。环半径按系数绝对值，青/橙示相对正负，金柱示位点电子数 Σnᵢ|cᵢ|²。','每级容纳两个自旋，零温依序填充。简并时等权混合，基底不唯一。这里没有连续电子云、核排斥或真实键能；观察者与地景是隐喻。'],
 ['Orthogonal pair · independent electrons','H/E*=[[Δ/2,−gΠ],[−gΠ,−Δ/2]]. Δ is detuning, g coupling magnitude. E* is a positive energy scale.','det(H/E*−εI)=0 gives ε±=±√((Δ/2)²+(gΠ)²). Ring radius tracks coefficient magnitude. Cyan/orange encode signs. Gold bars show Σnᵢ|cᵢ|² per site.','Fill two spins per level at zero temperature. Equal mixture at degeneracy with nonunique basis. No spatial charge cloud, nuclear repulsion or binding energy. Observer and landscape are metaphors.'])
 ][i];
 shell.evidence(entries,CFReadings(i,api(),frame()));
};
function move(e){probe=Math.max(0,Math.min(1,(e.clientX/innerWidth-.12)/.76))}
canvas.onpointerdown=e=>{drag=true;canvas.setPointerCapture(e.pointerId);move(e)};
canvas.onpointermove=e=>{if(drag)move(e)};
canvas.onpointercancel=()=>drag=false;
canvas.onpointerup=e=>{drag=false;if(i>=4){move(e);return}if(!i)measure(1);else if(i===1){s.flip=false;s.theta=Math.round(probe*90);s.t=0;if(frame().comparison.eigen!==null)done[1]|=1;render()}else $('#actions button')?.click()};
canvas.onkeydown=e=>{
 if(e.key===' ') {e.preventDefault();$('#actions button')?.click()}
 if(e.key.startsWith('Arrow'))probe=Math.max(0,Math.min(1,probe+(e.key==='ArrowLeft'?-.04:.04)));
};
function tick(time){
 const dt=Math.min(.05,(time-previous)/1000);previous=time;
 if(i>=12||document.hidden||$('dialog').open){requestAnimationFrame(tick);return}
 clock+=dt;
 if(mode==='origin'){shell.draw(frame());requestAnimationFrame(tick);return}
 transition=Math.max(0,transition-dt*1.4);
 if(!$('dialog').open){
   if(i===1&&s.play)s.t+=dt*.65;
   if(i>=4)chapters[i].update(api(),dt);
 }
 if(i>=4)status();
 const f=frame(),b=f.pair,c=f.comparison;
 if(i>=4)f.stage=extra=>chapters[i].draw({...api(),...extra});
 const info=i>=4?chapters[i].info(api()):[
 'N = '+s.shots.length+'    ·    ξ '+probe.toFixed(2)+'    ·    |ψ|² '+m.field(f.psi,probe).rho.toFixed(2),
 'θ '+(s.flip?-s.theta:s.theta)+'°   ·   '+((c.eigen?'λ='+c.eigen+' · ':'')+'‖[H,'+s.op+']v‖='+c.difference.toFixed(1))+'   ·   τ '+s.t.toFixed(2),
 ['E','σyz','σxz','C₂'][s.group]+'    ·    Π = '+f.gate+'    '+(f.gate?tr('允许','Allowed'):tr('禁止','Forbidden')),
 'Δ '+s.d.toFixed(1)+'   ·   g '+s.g.toFixed(2)+'   ·   '+s.n+' e⁻   ·   '+tr('能隙 ','Gap ')+b.gap.toFixed(2)+' E*   ·   Π '+f.gate
 ][i];
 if($('output').textContent!==info)$('output').textContent=info;
 if(i===3&&mode!=='chapter')shell.draw(f);
 else art(f,$('footer').offsetTop,$('section').getBoundingClientRect().bottom);
 requestAnimationFrame(tick);
}
function route(){
 const hash=location.hash;
 const chapter=hash.match(/^#chapter-(\d{1,2})$/);
 const direct=hash.match(/^#(world|lab|guide)\/([a-z0-9-]+)$/);
 const key=direct?systems.findIndex(system=>system.id===direct[2]):-1;
 if($('dialog').open)$('dialog').close();
 if(hash==='#origin')go(3,'origin',false);
 else if(key>=0)go(key,direct[1]==='guide'?'chapter':direct[1],false);
 else go(chapter&&+chapter[1]<12?+chapter[1]:0,'chapter',false);
}
window.addEventListener('hashchange',route);
if(location.hash==='#origin')s.upper=true;
route();document.body.classList.remove('starting');requestAnimationFrame(tick);
})().catch(error=>{
 document.body.classList.remove('starting');
 console.error(error);
 const message=document.createElement('a');
 message.href='index.html#universe';
 message.textContent='无法加载体系 · 返回全景 / Return to atlas';
 message.style.cssText='position:fixed;z-index:10;left:10%;top:40%;background:#091a25;padding:18px';
 document.body.append(message);
});
