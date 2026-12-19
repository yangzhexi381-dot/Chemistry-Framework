/* Seven native, lazily animated structure-chemistry experiments.
   Visual/rendering logic adapted from the user-provided interactive laboratory. */
(function(){
'use strict';
const root=document.getElementById('structure-studio'),M=window.CFStructureModels;
if(!root||!M)return;
const $=s=>root.querySelector(s), $$=s=>Array.from(root.querySelectorAll(s));
const C={teal:'#63cfb0',pink:'#d99bd7',blue:'#8bb8eb',amber:'#ffd08c',muted:'#a3b6c9',white:'#eaf1fa',grid:'#30435b'};
let page=1,now=0,reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches,active=false,raf=0;
function go(i){page=Math.max(1,Math.min(7,i));
  $$('.sc-page').forEach((e,j)=>{e.hidden=j+1!==page;e.classList.toggle('active',j+1===page)});
  $$('.sc-mode-tabs button').forEach((b,j)=>{let on=j+1===page;b.classList.toggle('active',on);b.setAttribute('aria-selected',String(on));b.tabIndex=on?0:-1});
  const current=M.catalog[page-1];$('#sc-mode-boundary').textContent=current.scope;$('#sc-concept-link').href='#concept/'+current.node;
  drawAll();window.requestAnimationFrame(drawAll);
}
function applyHash(){const match=location.hash.match(/^#model\.structure\.([a-z]+)$/);if(!match)return;
  const idx=M.catalog.findIndex(m=>m.id===match[1]);if(idx>=0)go(idx+1);
}
$$('.sc-mode-tabs button').forEach((b,i)=>b.addEventListener('click',()=>{location.hash='#model.structure.'+M.catalog[i].id;go(i+1)}));
$$('.sc-mode-tabs').forEach(nav=>nav.addEventListener('keydown',e=>{
if(e.key!=='ArrowRight'&&e.key!=='ArrowLeft')return;e.preventDefault();
const n=(page-1+(e.key==='ArrowRight'?1:6))%7;
location.hash='#model.structure.'+M.catalog[n].id;go(n+1);$$('.sc-mode-tabs button')[n].focus();
}));
function seg(id,callback){$$('#'+id+' button').forEach(b=>b.onclick=()=>{$$('#'+id+' button').forEach(x=>x.classList.remove('on'));b.classList.add('on');callback(b.dataset.val)})}
const spatialUhd=CFSpatialResolution.isUhd();
function cv(id){
  const canvas=$('#'+id),rect=canvas.getBoundingClientRect();
  const w=Math.max(60,rect.width),h=Math.max(60,rect.height);
  const uhd=id==='orbitalCanvas'&&spatialUhd;
  const {width,height}=CFSpatialResolution.bufferSize(w,h,window.devicePixelRatio,false,uhd);
  if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height}
  if(id==='orbitalCanvas')canvas.dataset.quality=uhd?'4k':'auto';
  const x=canvas.getContext('2d');
  x.setTransform(width/w,0,0,height/h,0,0);
  return {x,w,h};
}
function grid(ctx,w,h,pad=30){ctx.strokeStyle='rgba(110,148,185,.12)';ctx.lineWidth=1;for(let i=0;i<7;i++){let yy=pad+i*(h-2*pad)/6;ctx.beginPath();ctx.moveTo(pad,yy);ctx.lineTo(w-pad,yy);ctx.stroke()}for(let i=0;i<11;i++){let xx=pad+i*(w-2*pad)/10;ctx.beginPath();ctx.moveTo(xx,pad);ctx.lineTo(xx,h-pad);ctx.stroke()}}
function line(ctx,pts,color,width=2){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.stroke()}
function textAt(ctx,txt,x,y,color=C.muted,size=12,align='left'){ctx.fillStyle=color;ctx.font=`${size}px Inter,system-ui,"Microsoft YaHei"`;ctx.textAlign=align;ctx.fillText(txt,x,y);ctx.textAlign='left'}
function dot(ctx,x,y,r,col,alpha=1){ctx.globalAlpha=alpha;ctx.fillStyle=col;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1}
function drawHero(){if(page!==0)return;let{x:c,w,h}=cv('heroCanvas');c.clearRect(0,0,w,h);let items=[['Ĥ',.5,.5,38,C.teal],['ψ',.19,.27,24,C.pink],['E',.78,.21,24,C.amber],['L,S,J',.85,.70,25,C.blue],['Γ',.29,.77,25,C.teal],['μ',.5,.12,17,C.blue],['π',.12,.56,19,C.amber]];let t=now*.00028;for(let i=1;i<items.length;i++){let a=items[0],b=items[i],x1=a[1]*w,y1=a[2]*h,x2=b[1]*w,y2=b[2]*h;c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.strokeStyle='rgba(85,224,197,.24)';c.lineWidth=1.3;c.stroke();let f=(t+i*.18)%1;dot(c,x1+(x2-x1)*f,y1+(y2-y1)*f,2.5,C.teal,.8)}items.forEach(([name,x,y,r,color])=>{let xx=x*w,yy=y*h;c.shadowBlur=25;c.shadowColor=color+'66';dot(c,xx,yy,r,'#152d3e');c.shadowBlur=0;c.strokeStyle=color+'88';c.lineWidth=1.5;c.beginPath();c.arc(xx,yy,r,0,7);c.stroke();textAt(c,name,xx,yy+5,color,name==='L,S,J'?12:20,'center')})}
let nBox=3,waveMode='static';$('#nBox').oninput=e=>{nBox=+e.target.value;$('#nBoxOut').textContent=nBox;$('#boxNodes').textContent=nBox-1;$('#boxEnergy').textContent=`${nBox*nBox} E₁`;drawBox()};seg('waveMode',v=>{waveMode=v;drawBox()});
function drawBox(){if(page!==1)return;let{x:c,w,h}=cv('boxCanvas');c.clearRect(0,0,w,h);grid(c,w,h,36);let pad=Math.max(45,w*.1),left=pad,right=w-pad,mid=h*.42,amp=h*.25,base=h*.80; // upper ψ & lower probability
c.fillStyle='rgba(85,224,197,.05)';c.fillRect(left,35,right-left,h-65);c.strokeStyle='#77b1e688';c.lineWidth=3;c.beginPath();c.moveTo(left,24);c.lineTo(left,h-28);c.moveTo(right,24);c.lineTo(right,h-28);c.stroke();
textAt(c,waveMode==='static'?'ψₙ(x)':'Re[Ψₙ(x,t)]',left+4,31,C.teal,12);textAt(c,'|ψₙ(x)|²',left+4,base-amp*.83,C.pink,12);textAt(c,'0',left,h-13,C.muted);textAt(c,'L',right,h-13,C.muted,12,'right');let scale=(right-left)/nBox,zero=mid,cos=waveMode==='time'?Math.cos(now*.0018*nBox*nBox):1;let wp=[],pp=[];for(let i=0;i<=450;i++){let u=i/450,v=M.wellWave(nBox,u)/Math.sqrt(2),xx=left+u*(right-left);wp.push([xx,zero-v*amp*cos]);pp.push([xx,base-v*v*amp*.85])}line(c,[[left,zero],[right,zero]],'#5e708b',1);line(c,[[left,base],[right,base]],'#5e708b',1);line(c,wp,C.teal,2.8);line(c,pp,C.pink,2.4);for(let j=1;j<nBox;j++){let xx=left+j*scale;c.strokeStyle='#e3f1ff2a';c.setLineDash([4,4]);c.beginPath();c.moveTo(xx,mid-amp-8);c.lineTo(xx,mid+amp+12);c.stroke();c.setLineDash([]);dot(c,xx,mid,3,C.amber)}textAt(c,'Eₙ ∝ n²',right,27,C.amber,12,'right')}
// hydrogen orbitals, sample exact radial marginal |R|²r² with numerical inverse-CDF
const orbSpec={'1s':{n:1,l:0,m:'0',rnode:0,anode:0,max:9},'2s':{n:2,l:0,m:'0',rnode:1,anode:0,max:18},'2p':{n:2,l:1,m:'0',rnode:0,anode:1,max:18},'3p':{n:3,l:1,m:'0',rnode:1,anode:1,max:30},'3d':{n:3,l:2,m:'0',rnode:0,anode:2,max:30}};
const Rrad=M.radial;
const Yang=M.angular;
function radialCDF(type){let max=orbSpec[type].max,arr=[0],sum=0,N=900;for(let i=1;i<=N;i++){let r=max*(i-.5)/N,v=Rrad(type,r);sum+=r*r*v*v;arr.push(sum)}return arr.map(z=>z/sum)}
let orbit='2p',cloud={},orbYaw=-.73,orbPitch=-.68,autoOrb=true;$('#orbSelect').onchange=e=>{orbit=e.target.value;let s=orbSpec[orbit];$('#orbQuantum').textContent=`n=${s.n}, l=${s.l}, m=${s.m}`;$('#rNodes').textContent=s.rnode;$('#aNodes').textContent=s.anode;drawOrbital();drawRadial()};$('#orbSpin').onclick=()=>{autoOrb=!autoOrb;$('#orbSpin').classList.toggle('on',autoOrb);$('#orbSpin').textContent=autoOrb?'⟳ 自动旋转':'▶ 开启旋转'};$('#orbReset').onclick=()=>{orbYaw=-.73;orbPitch=-.68;drawOrbital()};
let drag=false,oldx=0,oldy=0;$('#orbitalCanvas').addEventListener('pointerdown',e=>{drag=true;oldx=e.clientX;oldy=e.clientY;e.target.setPointerCapture(e.pointerId)});$('#orbitalCanvas').addEventListener('pointerup',()=>drag=false);$('#orbitalCanvas').addEventListener('pointermove',e=>{if(!drag)return;orbYaw+=(e.clientX-oldx)*.009;orbPitch=Math.max(-1.5,Math.min(1.5,orbPitch+(e.clientY-oldy)*.008));oldx=e.clientX;oldy=e.clientY;drawOrbital()});
function sampleCloud(type){if(cloud[type])return cloud[type];let cdf=radialCDF(type),max=orbSpec[type].max,points=[];for(let k=0;k<2600;k++){let rr=Math.random(),lo=0,hi=cdf.length-1;while(lo<hi){let mid=(lo+hi)>>1;if(cdf[mid]<rr)lo=mid+1;else hi=mid}let r=max*(lo+.5)/(cdf.length-1);let u,phi,angular;do{u=2*Math.random()-1;angular=Yang(type,u)}while(Math.random()>angular*angular);phi=Math.random()*Math.PI*2;let st=Math.sqrt(1-u*u);points.push([r*st*Math.cos(phi),r*st*Math.sin(phi),r*u,Math.sign(Rrad(type,r)*angular)||1,r])}return cloud[type]=points}
function drawOrbital(){
  if(page!==2)return;
  const {x:c,w,h}=cv('orbitalCanvas');
  const m=orbSpec[orbit].max,scale=Math.min(w,h)*.37/(m*.62);
  const cy=Math.cos(orbYaw),sy=Math.sin(orbYaw),cp=Math.cos(orbPitch),sp=Math.sin(orbPitch);
  const project=([x,y,z])=>{
    const xx=x*cy-z*sy,zz=x*sy+z*cy,yy=y*cp-zz*sp,depth=y*sp+zz*cp;
    const p=1/(1+depth/m*.35);
    return [w/2+xx*scale*p,h/2-yy*scale*p,depth,p];
  };
  const light=c.createRadialGradient(w*.42,h*.4,0,w*.5,h*.48,Math.max(w,h)*.66);
  light.addColorStop(0,'#2c455c');light.addColorStop(.56,'#182d43');light.addColorStop(1,'#091423');
  c.fillStyle=light;c.fillRect(0,0,w,h);
  const bounce=c.createRadialGradient(w*.67,h*.7,0,w*.67,h*.7,Math.min(w,h)*.47);
  bounce.addColorStop(0,'#36727a4d');bounce.addColorStop(1,'#36727a00');
  c.fillStyle=bounce;c.fillRect(0,0,w,h);
  grid(c,w,h,32);
  for(const [axis,label] of [[0,'x'],[1,'y'],[2,'z']]){
    const to=[0,0,0];to[axis]=m*.58;
    const from=to.map(value=>-value);
    line(c,[project(from),project(to)],'#8eb0cb60',.9);
    const [x,y]=project(to);
    textAt(c,label,x+4,y-4,'#b0cbdf',11);
  }
  const projected=sampleCloud(orbit).map(point=>[...project(point),point[3]]).sort((a,b)=>b[2]-a[2]);
  for(const [x,y,depth,p,sign] of projected){
    const near=.5-depth/(2*m);
    dot(c,x,y,(.72+near*.52)*p*(w<360?.82:1),sign>0?'#65ecd8':'#f49ae2',.28+near*.55);
  }
  const core=c.createRadialGradient(w/2,h/2,.7,w/2,h/2,10);
  core.addColorStop(0,'#fffbd5');core.addColorStop(.32,'#fac677');core.addColorStop(1,'#edb66000');
  dot(c,w/2,h/2,10,core);
  textAt(c,'|ψ|² · 概率采样',14,23,'#bed4e2',11);
  textAt(c,'a₀ 作为距离单位',14,h-14,'#bed4e2',11);
}
function drawRadial(){if(page!==2)return;let{x:c,w,h}=cv('radialCanvas');c.clearRect(0,0,w,h);grid(c,w,h,30);let left=37,right=w-13,top=20,bottom=h-30,max=orbSpec[orbit].max;let values=[];for(let i=0;i<=400;i++){let r=max*i/400,R=Rrad(orbit,r);values.push([r,r*r*R*R])}let vmax=Math.max(...values.map(v=>v[1]))*1.16;line(c,values.map(v=>[left+v[0]/max*(right-left),bottom-v[1]/vmax*(bottom-top)]),C.blue,2.6);textAt(c,'P(r)',12,18,C.blue,12);textAt(c,'r / a₀',right,h-8,C.muted,11,'right');if(orbSpec[orbit].rnode){let nr=orbit==='2s'?2:6,x=left+nr/max*(right-left);c.setLineDash([5,3]);line(c,[[x,top],[x,bottom]],C.amber,1);c.setLineDash([]);textAt(c,`r=${nr} (径向节点)`,Math.min(right-105,x+5),top+11,C.amber,10)}for(let i=0;i<=4;i++)textAt(c,(max*i/4).toFixed(0),left+(right-left)*i/4,bottom+14,C.muted,10,'center')}
// multi-electron spectra
let config='pd',chosen=0,terms=[];const Lname=['S','P','D','F','G'];seg('termConfig',v=>{config=v;chosen=0;renderTerms()});function renderTerms(){terms=M.allowedTerms(config);let grid=$('#termGrid');grid.innerHTML='';terms.forEach((t,i)=>{let b=document.createElement('button');b.innerHTML=`<sup>${2*t.S+1}</sup>${Lname[t.L]}`;b.className=i===chosen?'on':'';b.onclick=()=>{chosen=i;renderTerms()};grid.append(b)});let t=terms[chosen],js=[];for(let j=Math.abs(t.L-t.S);j<=t.L+t.S;j++)js.push(j);$('#Lval').textContent='L = '+t.L;$('#Sval').textContent='S = '+t.S;$('#Jval').textContent=js.join(', ');drawTerms()}
function drawTerms(){if(page!==3||!terms.length)return;let{x:c,w,h}=cv('termCanvas');c.clearRect(0,0,w,h);grid(c,w,h,35);let t=terms[chosen],js=[];for(let j=Math.abs(t.L-t.S);j<=t.L+t.S;j++)js.push(j);let x0=w*.18,x1=w*.78,top=h*.23,bottom=h*.82;textAt(c,'选中光谱项',x0,39,C.muted);textAt(c,`⁽${2*t.S+1}⁾${Lname[t.L]}`,x0+8,top+16,C.teal,30);textAt(c,'J 支项（不表示真实能级顺序）',x1-55,39,C.muted,11,'center');c.strokeStyle='#6e8ba288';c.lineWidth=1.3;js.forEach((j,i)=>{let y=top+(i+.5)*(bottom-top)/js.length;line(c,[[x1-43,y],[x1+70,y]],C.amber,3);textAt(c,`J=${j}`,x1+85,y+4,C.amber,12);line(c,[[x0+97,top+7],[x1-48,y]],'#8dd0d14d',1)});textAt(c,'L 与 S 耦合',x0,bottom+30,C.muted);textAt(c,`J = |L−S| ... L+S`,x1-65,bottom+30,C.blue,12);if(config==='pp'){textAt(c,'等价电子：交换反对称性筛选允许项',14,h-17,C.pink,11)}else{textAt(c,'非等价电子：L = 1,2,3；S = 0,1',14,h-17,C.pink,11)}}
// two-state model
let delta=0,V=-.8;$('#delta').oninput=e=>{delta=+e.target.value;$('#deltaOut').textContent=delta.toFixed(1);drawMO();drawMOWave()};$('#coupling').oninput=e=>{V=+e.target.value;$('#couplingOut').textContent=V.toFixed(2);drawMO();drawMOWave()};const eig=M.twoState;
function drawMO(){if(page!==4)return;let{x:c,w,h}=cv('moCanvas');c.clearRect(0,0,w,h);grid(c,w,h,37);let left=44,right=w-22,top=27,bottom=h-45,high=3.6;function xy(dd,e){return [left+(dd+3)/6*(right-left),top+(high-e)/(2*high)*(bottom-top)]}let lower=[],upper=[],bareA=[],bareB=[];for(let i=0;i<=180;i++){let dd=-3+i/30,ex=eig(dd,V);lower.push(xy(dd,ex.low));upper.push(xy(dd,ex.high));bareA.push(xy(dd,dd/2));bareB.push(xy(dd,-dd/2))}c.setLineDash([4,5]);line(c,bareA,'#7d91ac77',1.2);line(c,bareB,'#7d91ac77',1.2);c.setLineDash([]);line(c,lower,C.teal,2.7);line(c,upper,C.pink,2.7);let cur=eig(delta,V),p1=xy(delta,cur.low),p2=xy(delta,cur.high);line(c,[[p1[0],top],[p1[0],bottom]],C.amber+'88',1);dot(c,...p1,5,C.teal);dot(c,...p2,5,C.pink);textAt(c,`E− = ${cur.low.toFixed(2)} eV`,Math.min(w-130,p1[0]+9),p1[1]+22,C.teal,12);textAt(c,`E+ = ${cur.high.toFixed(2)} eV`,Math.min(w-130,p2[0]+9),p2[1]-13,C.pink,12);textAt(c,'Δ / eV',right,bottom+24,C.muted,11,'right');textAt(c,'E / eV',8,23,C.muted,11);textAt(c,'虚线：无耦合能级',left+4,top+13,C.muted,11);for(let i=-3;i<=3;i++)textAt(c,''+i,xy(i,0)[0],bottom+16,C.muted,10,'center')}
function drawMOWave(){if(page!==4)return;let{x:c,w,h}=cv('moWaveCanvas');c.clearRect(0,0,w,h);grid(c,w,h,24);let ex=eig(delta,V),left=25,right=w-19,b=h*.78,s=h*.37,pts=[],probs=[];for(let i=0;i<=300;i++){let xx=-3.5+7*i/300,ax=Math.exp(-Math.pow(xx+1.1,2)/.95),bx=Math.exp(-Math.pow(xx-1.1,2)/.95),psi=ex.a*ax+ex.b*bx,px=left+i/300*(right-left);pts.push([px,b-psi*s]);probs.push([px,b-psi*psi*s])}line(c,[[left,b],[right,b]],'#5d7c91',1);line(c,pts,C.teal,2.5);line(c,probs,C.pink,2);dot(c,left+(3.5-1.1)/7*(right-left),b,3,C.amber);dot(c,left+(3.5+1.1)/7*(right-left),b,3,C.amber);textAt(c,'ψ（青）',left+4,20,C.teal,11);textAt(c,'|ψ|²（粉）',left+75,20,C.pink,11);textAt(c,'A',left+(3.5-1.1)/7*(right-left),h-12,C.amber,11,'center');textAt(c,'B',left+(3.5+1.1)/7*(right-left),h-12,C.amber,11,'center');$('#moReadout').textContent=`较低能态系数（基底相位约定下）：cA=${ex.a.toFixed(3)}，cB=${ex.b.toFixed(3)}；能隙 ΔE=${(ex.high-ex.low).toFixed(3)} eV。`}
// Vibrations
let vModel='harmonic',vLevel=2,depth=7,spec='IR';seg('vibModel',v=>{vModel=v;drawVib()});seg('specMode',v=>{spec=v;drawSpec()});$('#vLevel').oninput=e=>{vLevel=+e.target.value;$('#vLevelOut').textContent=vLevel;drawVib()};$('#dissoc').oninput=e=>{depth=+e.target.value;$('#dissocOut').textContent=depth.toFixed(1);drawVib()};
function vibE(v){return M.vibrationEnergy(v,vModel,depth)}
function vibPotential(x){return M.vibrationPotential(x,vModel,depth)}
function drawVib(){if(page!==5)return;let{x:c,w,h}=cv('vibCanvas');c.clearRect(0,0,w,h);grid(c,w,h,36);let left=52,right=w-20,top=27,bottom=h-47,escale=8.3;let X=x=>left+(x+2.3)/6.3*(right-left),Y=e=>bottom-e/escale*(bottom-top);let curve=[];for(let i=0;i<=300;i++){let x=-2.3+6.3*i/300,yy=vibPotential(x);curve.push([X(x),Y(Math.min(yy,escale+2))])}line(c,curve,C.blue,2.7);for(let v=0;v<=6;v++){if(!M.vibrationLevelExists(v,vModel,depth))continue;let e=vibE(v);const [qLeft,qRight]=M.vibrationTurningPoints(v,vModel,depth);let x0=X(Math.max(-2.3,qLeft)),x1=X(Math.min(4,qRight));line(c,[[x0,Y(e)],[x1,Y(e)]],v===vLevel?C.amber:'#85a7b7',v===vLevel?3:1.2);textAt(c,`v=${v}`,Math.min(right-30,x1+6),Y(e)+4,v===vLevel?C.amber:C.muted,11)}let e=vibE(vLevel);let cyc=now*.0025;let ampl=Math.min(1.3,Math.sqrt(2*e)*.45),x=ampl*Math.sin(cyc);let atomx=X(x),y=Y(Math.max(.1,vibPotential(x)));dot(c,atomx,y,7,C.teal,.9);c.shadowColor=C.teal;c.shadowBlur=12;dot(c,atomx,y,3,'#f2fff9');c.shadowBlur=0;textAt(c,'V(q)',13,20,C.muted,12);textAt(c,'核间距偏移 q',right,h-10,C.muted,12,'right');textAt(c,'0',X(0),bottom+15,C.muted,11,'center');textAt(c,vModel==='harmonic'?'谐振势：等间隔能级':'Morse 势：高振动态能级收缩',right,24,C.teal,11,'right');textAt(c,'运动小点：经典示意',left,bottom-10,C.muted,10)}
function drawSpec(){if(page!==5)return;let{x:c,w,h}=cv('specCanvas');c.clearRect(0,0,w,h);let left=24,right=w-20,bottom=h-27,top=20;if(spec==='FC'){let p=(x,x0)=>{let v=(x-x0)**2*.7;return bottom-v*(h-35)/4.3};for(let e=0;e<2;e++){let pts=[];for(let i=0;i<170;i++){let x=-2.1+4.2*i/169;pts.push([left+(x+2.1)/4.2*(right-left),p(x,e===0?-0.65:0.8)-(e===1?58:0)])}line(c,pts,e?C.pink:C.blue,2)}let xx=left+(0.05+2.1)/4.2*(right-left),y1=p(.05,-.65),y2=p(.05,.8)-58;line(c,[[xx,y1-3],[xx,y2+4]],C.amber,2);textAt(c,'↑ 固定核坐标下的电子跃迁',xx+10,(y1+y2)/2,C.amber,11);textAt(c,'初态势能面',left+5,h-12,C.blue,11);textAt(c,'末态势能面',right-95,25,C.pink,11);$('#specReadout').textContent='Franck–Condon：电子跃迁近似垂直于核坐标；不同振动波函数的重叠控制振动精细结构的相对强度。';return}let bars=spec==='IR'?[1,.09,.02,0]:[1,.05,.015,0];let labels=spec==='IR'?['基频','泛频（非谐）','组合频（多模）','禁戒（示意）']:['基频','高阶散射项','组合频（多模）','禁戒（示意）'];for(let i=0;i<4;i++){let x=left+(i+.5)*(right-left)/4;let v=bars[i],height=(h-75)*Math.sqrt(v);c.fillStyle=i===0?C.amber:'#647d9c';c.fillRect(x-15,bottom-height,30,height);textAt(c,labels[i],x,bottom+17,C.muted,10,'center')}textAt(c,spec==='IR'?'IR 吸收 · 偶极矩随振动变化':'Raman 散射 · 极化率随振动变化',left,21,C.teal,11);$('#specReadout').textContent=spec==='IR'?'理想谐振子 + 偶极矩线性近似：Δv=±1；非谐性与高阶项可使泛频等跃迁出现。':'理想谐振子 + 极化率线性近似：Stokes / anti-Stokes 常对应 Δv=±1；图示柱高不是实验强度预测。'}
// symmetry
let symMode='+',irrep={A1:0,A2:3,B1:1,B2:2},revirrep=['A1','B1','B2','A2'];seg('symMode',v=>{symMode=v;drawSym()});['irrepI','irrepF','irrepOp'].forEach(id=>$('#'+id).onchange=checkSelection);
function drawSym(){if(page!==6)return;let svg=$('#symSVG'),a=symMode==='+'?1:-1;svg.innerHTML=`<defs><radialGradient id="oGrad"><stop offset="0%" stop-color="#8baef0"/><stop offset="100%" stop-color="#345575"/></radialGradient><radialGradient id="hPos"><stop offset="0" stop-color="#9dffef"/><stop offset="1" stop-color="#319488"/></radialGradient><radialGradient id="hNeg"><stop offset="0" stop-color="#ffc5f1"/><stop offset="1" stop-color="#9c3c8b"/></radialGradient></defs><g opacity=".55" stroke="#7598bc" stroke-width="1.5" stroke-dasharray="5 5"><path d="M325 28 V345"/><path d="M60 135 H590"/></g><g stroke="#789fbd" stroke-width="7" stroke-linecap="round" opacity=".5"><path d="M325 118 L197 269 M325 118 L453 269"/></g><circle cx="325" cy="118" r="35" fill="url(#oGrad)" stroke="#9db6db" stroke-width="1.5"/><circle cx="197" cy="269" r="22" fill="url(#hPos)"/><circle cx="453" cy="269" r="22" fill="url(#${a===1?'hPos':'hNeg'})"/><circle cx="197" cy="269" r="43" fill="url(#hPos)" opacity=".24"/><circle cx="453" cy="269" r="43" fill="url(#${a===1?'hPos':'hNeg'})" opacity=".24"/><text x="325" y="125" text-anchor="middle" fill="#e9f4ff" font-size="19" font-weight="700">O</text><text x="197" y="275" text-anchor="middle" fill="#0b2837" font-size="16">${'+'}</text><text x="453" y="275" text-anchor="middle" fill="#0b2837" font-size="16">${a===1?'+':'−'}</text><text x="197" y="333" text-anchor="middle" fill="#9aafc4" font-size="15">H₁: φ₁</text><text x="453" y="333" text-anchor="middle" fill="#9aafc4" font-size="15">H₂: ${a===1?'+':'−'}φ₂</text><text x="341" y="43" fill="#78b6ef" font-size="14">z (C₂)</text><text x="576" y="126" fill="#78b6ef" font-size="14">x</text><text x="325" y="212" fill="#e7a0e0" font-size="16" text-anchor="middle">χ${symMode==='+'?'₊ ∼ A₁':'₋ ∼ B₁'}</text>`;$('#symReadout').innerHTML=symMode==='+'?'对称组合 χ₊：交换两个 H 原子时不改变符号，可与中心 O 的 A₁ 轨道匹配。':'反对称组合 χ₋：交换两个 H 原子时改变符号，可与中心 O 的 B₁ 轨道匹配。';checkSelection()}
function checkSelection(){let i=$('#irrepI').value,f=$('#irrepF').value,o=$('#irrepOp').value,m=irrep[i]^irrep[f]^irrep[o];let allow=M.transitionAllowed(i,f,o);$('#selResult').innerHTML=`Γᵢ(${i}) ⊗ Γμ(${o}) ⊗ Γ𝒇(${f}) = <strong style="color:${allow?'var(--teal)':'var(--pink)'}">${revirrep[m]}</strong> → ${allow?'包含 A₁：电偶极跃迁对称允许（强度仍可能很小）':'不包含 A₁：这一偏振分量的电偶极跃迁对称禁戒'}`}
// Huckel
let hn=3,hbeta=-1,hk=1;$('#hN').oninput=e=>{hn=+e.target.value;hk=Math.min(hk,hn);$('#hNOut').textContent=hn;drawHuckel();drawCoeff()};$('#hBeta').oninput=e=>{hbeta=+e.target.value;$('#hBetaOut').textContent=hbeta.toFixed(2);drawHuckel();drawCoeff()};function hE(k){return M.huckelEnergy(hn,k,hbeta)}function hc(j,k){return M.huckelCoefficient(hn,j,k)}
function drawHuckel(){if(page!==7)return;let{x:c,w,h}=cv('huckelCanvas');c.clearRect(0,0,w,h);grid(c,w,h,36);let left=Math.max(90,w*.2),right=w-60,top=35,bottom=h-50,range=Math.max(3,Math.abs(hbeta)*2.35);textAt(c,'能量（α=0）',14,24,C.muted,12);let energyY=e=>top+(range-e)/(2*range)*(bottom-top);line(c,[[left-22,energyY(0)],[right+14,energyY(0)]],'#7e9baf66',1);textAt(c,'α = 0',left-65,energyY(0)+4,C.muted,11);for(let k=1;k<=hn;k++){let e=hE(k),y=energyY(e);line(c,[[left,y],[right,y]],k===hk?C.teal:'#86a5bb',k===hk?4:2);textAt(c,`k=${k}`,right+8,y+3,k===hk?C.teal:C.muted,12);textAt(c,e.toFixed(3),left-12,y+4,k===hk?C.teal:C.muted,12,'right');if(k===hk){let grad=c.createLinearGradient(left,0,right,0);grad.addColorStop(0,'rgba(85,224,197,.03)');grad.addColorStop(.5,'rgba(85,224,197,.16)');grad.addColorStop(1,'rgba(85,224,197,.03)');c.fillStyle=grad;c.fillRect(left,y-10,right-left,20)}}textAt(c,'点击能级线选择轨道，观察下方的系数与节点',left,h-17,C.muted,11);c.canvas.onclick=e=>{let r=c.canvas.getBoundingClientRect(),y=e.clientY-r.top,best=1,min=1e9;for(let k=1;k<=hn;k++){let d=Math.abs(y-energyY(hE(k)));if(d<min){min=d;best=k}}hk=best;drawHuckel();drawCoeff()}}
function drawCoeff(){if(page!==7)return;let{x:c,w,h}=cv('coeffCanvas');c.clearRect(0,0,w,h);let cy=h*.50,left=35,right=w-28,n=hn;line(c,[[left,cy],[right,cy]],'#66829b',1);let step=(right-left)/(n-1);for(let j=1;j<=n;j++){let coeff=hc(j,hk),xx=left+(j-1)*step,r=15+Math.abs(coeff)*35;c.shadowBlur=13;c.shadowColor=coeff>=0?C.teal:C.pink;dot(c,xx,cy,r,coeff>=0?C.teal:C.pink,.19);c.shadowBlur=0;c.strokeStyle=coeff>=0?C.teal:C.pink;c.lineWidth=2;c.beginPath();c.arc(xx,cy,r,0,Math.PI*2);c.stroke();textAt(c,coeff>=0?'+':'−',xx,cy+6,coeff>=0?C.teal:C.pink,19,'center');textAt(c,coeff.toFixed(3),xx,h-15,C.muted,11,'center');textAt(c,`p${j}`,xx,28,C.muted,11,'center')}$('#hKOut').textContent='k='+hk;$('#hNodes').textContent=hk-1;$('#hEnergy').textContent=hE(hk).toFixed(3)}

function drawAll(){if(page===1)drawBox();if(page===2){drawOrbital();drawRadial()}if(page===3)renderTerms();if(page===4){drawMO();drawMOWave()}if(page===5){drawVib();drawSpec()}if(page===6)drawSym();if(page===7){drawHuckel();drawCoeff()}}
function frame(t){raf=0;if(!active||document.hidden)return;now=t;
  if(!reduced){if(page===1&&waveMode==='time')drawBox();if(page===2&&autoOrb){orbYaw+=.006;drawOrbital()}if(page===5)drawVib()}
  raf=requestAnimationFrame(frame);
}
function activate(isVisible){if(isVisible===active)return;active=isVisible;if(active){drawAll();if(!document.hidden&&!raf)raf=requestAnimationFrame(frame)}else if(raf){cancelAnimationFrame(raf);raf=0}}
if('IntersectionObserver' in window){new IntersectionObserver(entries=>activate(entries.some(e=>e.isIntersecting)),{threshold:0.01}).observe(root)}
else activate(true);
window.addEventListener('visibilitychange',()=>{if(document.hidden&&raf){cancelAnimationFrame(raf);raf=0}else if(active&&!raf)raf=requestAnimationFrame(frame)});
window.addEventListener('resize',()=>{if(active)requestAnimationFrame(drawAll)});
new ResizeObserver(()=>{if(active)drawOrbital()}).observe($('#orbitalCanvas'));
window.addEventListener('hashchange',applyHash);
$('#orbQuantum').textContent='n=2, l=1, m=0';
renderTerms();go(1);applyHash();
})();
