(()=>{
 const m=CFObserver,ice='#86e5e7',gold='#ffcf85',white='#f2f3ed',faint='#c1e6f42b';
 const name=id=>'ABCD'[id],modes=m.modes;
 const remaining=s=>m.candidates(s.seen,s.target);
 function chart(a,k){
   const {R,H,line,label}=a;
   const [axis,unit,lo,hi,max]=m.axes[k];
   const w=R*.84,h=H*.66;
   for(let i=0;i<=4;i++){
     const x=-w+w*i/2,y=h-h*i/2;
     line(x,-h,x,h,faint);line(-w,y,w,y,faint);
     if(i%2===0)label(x,h+15,String(+(lo+(hi-lo)*i/4).toFixed(2)),white,11);
     if(i>0&&i%2===0)label(-w-16,y+4,String(+(max*i/4).toFixed(2)),white,10);
   }
   label(-w*.68,-h-10,unit,white,12);label(w*.71,-h-10,axis,white,12);
   return ([x,y])=>[-w+2*w*(x-lo)/(hi-lo),h-2*h*y/max];
 }
 function curve(a,pts,project,col,dots=false){
   const {ctx,oval}=a;
   ctx.beginPath();
   pts.forEach((p,j)=>{const [x,y]=project(p);if(!j)ctx.moveTo(x,y);else ctx.lineTo(x,y)});
   ctx.strokeStyle=col;ctx.lineWidth=dots?1:2;ctx.stroke();
   if(dots)pts.forEach((p,j)=>{if(j%5===0)oval(...project(p),2.4,2.4,col,true)});
 }
 const observer={
   init:()=>({target:Math.floor(Math.random()*4),guess:0,k:0,seen:[],elapsed:0}),
   controls({s,tr,button}){
     button(tr('假设 ','Model ')+name(s.guess),()=>s.guess=(s.guess+1)%4);
     button(modes[s.k]+' ⇄',()=>{s.k=(s.k+1)%6;s.elapsed=1});
     button(tr('测量','Measure'),()=>{if(!s.seen.includes(s.k))s.seen.push(s.k);s.elapsed=0},s.seen.includes(s.k));
   },
   update({s},dt){s.elapsed=Math.min(1,s.elapsed+dt*1.6)},
   complete({s}){return remaining(s).length===1&&remaining(s)[0]===s.guess&&s.elapsed===1},
   hint({s,tr}){
     if(!s.seen.length)return tr('青线是预测。测量后比较金色数据点。','Test the cyan prediction against gold observations.');
     if(remaining(s).length>1)return tr('仍有两个解释。换测量方式，再测一次。','Two models fit. Switch instruments and measure again.');
     return s.guess===remaining(s)[0]?tr('候选集中仅此模型相容。仍可换实验检验。','One candidate fits. Test another prediction.'):tr('切换假设，找出与全部观测相容的模型。','Change model to fit all measurements.');
   },
   info({s,tr}){
     const fit=s.seen.includes(s.k)?'  ·  RMS* '+m.residual(s.k,s.guess,s.target).toFixed(3):'';
     return tr('相容 ','Viable ')+remaining(s).map(name).join(' / ')+fit+'  ·  '+s.seen.length+'/6';
   },
   draw(a){
     const {s,label,probe,oval,H}=a,project=chart(a,s.k);
     const points=m.curves[s.k][s.guess],j=Math.round(probe*240);
     curve(a,points,project,ice);
     if(s.seen.includes(s.k))curve(a,m.curves[s.k][s.target].slice(0,1+Math.floor(240*s.elapsed)),project,gold,true);
     oval(...project(points[j]),5,5,white);
     label(0,-H*.82,name(s.guess)+'  '+points[j].map(v=>v.toFixed(2)).join(' · '),ice,11);
   },
   notes({tr}){
     return tr(['观察者 · 无噪声合成数据','A/B 的立方晶格 a=0.40 nm，C/D 为 0.46 nm。A/C 的 Rₚ=40 Ω，B/D 为 80 Ω。每个样品由两种独立标签指定，其他属性按候选表配对，不推断因果。','XRD 用 λ=0.15406 nm，2d sinθ=λ，简单立方前四条等权高斯峰。UV 单峰在 2.2 或 2.6 eV。小应变 σ=Eε，E 为 40 或 70 GPa。三者按晶格标签分组。','EIS 用 Z=5+Rₚ/(1+iωRₚC)，C=100 μF，0.1 Hz 至 10 kHz。直流 I=U/(5+Rₚ)。等简并二态 Cᵥ/R=x²e⁻ˣ/(1+e⁻ˣ)²，x=ΔE/RT，ΔE 为 5 或 8 kJ/mol。三者按电阻标签分组。','RMS* 按两轴跨度归一化逐点残差，低于 10⁻⁸ 视为一致。金点为虚拟观测。唯一性仅限四候选与理想数据。'],
     ['Observer · synthetic, noiseless','A/B have a=0.40 nm, C/D 0.46 nm. A/C have Rₚ=40 Ω, B/D 80 Ω. Other properties are paired by design, without causal implications.','Simple cubic first four equal Gaussian peaks, 2d sinθ=0.15406 nm. One optical band at 2.2 or 2.6 eV. σ=Eε at small strain with E=40 or 70 GPa. All follow the lattice label.','Z=5+Rₚ/(1+iωRₚC), C=100 μF, 0.1 Hz–10 kHz. DC I=U/(5+Rₚ). Equal-degeneracy Cᵥ/R=x²e⁻ˣ/(1+e⁻ˣ)² with x=ΔE/RT, ΔE=5 or 8 kJ/mol. All follow the resistance label.','RMS* normalizes residuals by axis spans. Match below 10⁻⁸. Gold points simulate experiments. Uniqueness applies only within this noiseless candidate set.']);
   }
 };
 function design({all,s}){
   const input={fraction:s.fraction,area:s.area,thickness:s.thickness,
     coherence:all[3].pair.coherence,dp:Math.max(1,all[8].stats?.dpNumber||1),
     diffusion:all[9].metrics?.diffusion??1};
   return {...input,...m.laminate(input)};
 }
 const universe={
   init:()=>({fraction:.4,area:1,thickness:60,ref:null,result:null}),
   controls(a){
     const {s,tr,range,button}=a;
     range('fraction','φ',0,1,.05);range('area','A',.5,3,.1);range('thickness','L',10,120,5);
     button(tr('留样','Save A'),()=>{s.ref=design(a);s.result=null});
     button(tr('测量 B','Test B'),()=>{s.result=design(a)});
   },
   update(){},complete:()=>true,
   hint({s,tr}){
     return s.ref&&s.result?'The world is not finished. Neither is chemistry.':tr('留样后改变膜层或回访其他章，再测 B。','Save A, change layers or revisit chapters, then test B.');
   },
   info(a){
     const d=design(a),{s}=a;
     return 'φ '+d.fraction.toFixed(2)+' · '+d.area.toFixed(1)+' cm² · '+d.thickness+' μm · '+d.r.toFixed(1)+' Ω'+(s.ref&&s.result?' · ΔI '+(s.result.dc-s.ref.dc).toFixed(2)+' mA':'');
   },
   draw(a){
     const {s,R,H,oval,line,ctx,label,t,probe}=a,d=design(a);
     const w=R*.62*Math.sqrt(d.area/3),h=H*(.22+d.thickness/350),top=-H*.82;
     const rows=14,tilt=H*.12;
     for(let i=rows;i>=0;i--){
       const y=top+h*i/rows,poly=i/rows<d.fraction;
       ctx.fillStyle=poly?'#8adddf55':'#efae6255';
       ctx.beginPath();ctx.moveTo(-w,y);ctx.lineTo(-w*.68,y-tilt);ctx.lineTo(w,y-tilt);ctx.lineTo(w*.68,y);ctx.closePath();ctx.fill();
       line(-w,y,w*.68,y,poly?ice:gold,.8);
       if(!poly)for(let k=0;k<12;k++)oval(w*(-.91+.135*k),y,1.4,1.4,gold,true);
     }
     const y=H*.69,r=Math.min(H*.63,R*.6);
     const max=Math.max(...[s.ref,d,s.result].filter(Boolean).map(v=>v.r));
     line(-r,y,r,y,faint);line(-r,y,-r,y-r*1.1,faint);
     for(const [v,col] of [[s.ref,gold],[s.result,'#c4a9ff'],[d,ice]])if(v){
       const pts=Array.from({length:101},(_,k)=>m.impedance(v.r,v.c,v.peak*10**(k/25-2)));
       const project=([x,z])=>[-r+2*r*(x-5)/max,y-2*r*z/max];
       curve(a,pts,project,col);
       oval(...project(pts[Math.round(probe*100)]),3,3,col,true);
     }
     label(0,y+16,'Z′ − 5  /  −Z″   ·   Ω',white,11);
     label(-R*.7,H*.08,s.ref?'A '+s.ref.dc.toFixed(2)+' mA':'A —',gold,12);
     label(R*.7,H*.08,s.result?'B '+s.result.dc.toFixed(2)+' mA':'B —','#daccff',12);
     const f=(t*.38)%1;oval(w*.44,top+h*f,3,3,white,true);
   },
   notes(a){
     const d=design(a);
     return [a.tr('开放实验 · 两层复合膜','Open lab · bilayer film'),
       '03  |P₁₂| = '+Math.abs(d.coherence).toFixed(3)+'    08  DPₙ = '+d.dp.toFixed(1)+'    09  D/D₀ = '+d.diffusion.toFixed(2),
       a.tr('用章节地图回访成键、聚合、物质之城。保留样品 A，改动后返回测 B。金色为 A，紫色为 B，青色为当前设计。数值为 100 mV 直流电流。','Revisit Bond, Chain or Material through the map. Gold A and violet B are frozen samples. Cyan is the current design. Currents use 100 mV DC.'),
       'σₚ=0.01(1+1/DPₙ), σₛ=0.02(0.05+D/D₀)(1+|P₁₂|)  [S/m].  R=L[φ/σₚ+(1−φ)/σₛ]/A.  C/A=100 μF/cm².',
       a.tr('前两式是可探索的假设关系，未用实验标定。无链时 DPₙ 取 1，未构建晶格时 D/D₀ 默认 1。φ 为聚合层厚度分数。串联电阻按 SI 换算，沿用观察者的等效电路。没有从微观直接预测真实材料。','The two conductivity laws are uncalibrated hypotheses. Missing chains use DPₙ=1 and missing lattice data use D/D₀=1. φ is polymer thickness fraction. Series layers use SI conversion and the Observer circuit. No real material prediction.')];
   }
 };
 globalThis.CFObserverChapters={10:observer,11:universe};
})();
