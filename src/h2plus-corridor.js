/* Place is a parameter, not a molecular trajectory. No scientific formula
   is maintained here: both the installed curve and the live cloud use h2plus.
*/
((root)=>{
  'use strict';
  const far=8, near=.45, run=32;
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  function position(s){return far-(far-near)*clamp(s,0,run)/run;}
  function station(R){return run*(far-clamp(R,near,far))/(far-near);}
  const labels=[[8,'分离端'],[2.49,'近似势阱'],[.45,'强排斥端']];

  function mount(parent,initialLow){
    const section=document.createElement('section');
    section.className='h2-passage';section.setAttribute('aria-labelledby','h2-passage-title');
    section.innerHTML=`
      <header><small>QUANTUM WALK · 01</small><h2 id="h2-passage-title">H₂⁺ 核间距走廊</h2>
      <p>前进让两个质子靠近，后退拉开核间距。你走的是 <b>R 参数空间</b>，不是电子的轨迹。</p>
      <button type="button" id="h2-enter-walk" aria-expanded="false" aria-controls="h2-walk-deck">进入走廊 →</button></header>
      <div id="h2-walk-deck" hidden>
        <div class="passage-layout"><div>
          <div class="volume passage-view"></div>
          <div class="passage-move"><button type="button" data-move="-1">← 后退</button><button type="button" data-move="1">靠近 →</button></div>
          <p>在画面内按住 W / ↑ 或 S / ↓；手机可按住按钮。下面也可直达三个观察点。</p>
        </div><div class="console">
          <div class="passage-now"><span>当前核间距 R</span><output id="h2-walk-r">8.00 a₀</output></div>
          <input type="range" id="h2-walk-progress" min="0" max="32" step="0.01" value="0" aria-label="沿走廊推进，前进使核间距缩短">
          <div class="passage-stops">${labels.map(([r,l])=>`<button type="button" data-r="${r}">${l}</button>`).join('')}</div>
          <div class="passage-mode"><label>轨道 <select id="h2-walk-state"><option value="bonding">σg 成键</option><option value="antibonding">σu* 反键</option></select></label>
          <label>显示 <select id="h2-walk-field"><option value="density">概率密度 |ψ|²</option><option value="phase">波函数相位 ±</option></select></label></div>
          <button type="button" id="h2-walk-zoom" aria-pressed="false">放大势阱</button>
          <svg class="passage-plot" viewBox="0 0 320 150" role="img" aria-label="左右分别为大和小核间距。两条曲线是含核间排斥的总能量"></svg>
          <output id="h2-walk-energy"></output><p id="h2-walk-info"></p>
        </div></div>
        <p>固定核、非相对论、未优化的两个氢 1s 基函数。曲线是该基组内的近似总能量，不是振动轨迹。金点表示质子；走廊尺度仅用于交互，核距以 a₀ 为准。</p>
        <button type="button" id="h2-exit-walk">退出走廊，回到模型工作台</button>
      </div>`;
    parent.append(section);
    const $=q=>section.querySelector(q);
    const deck=$('#h2-walk-deck'), start=$('#h2-enter-walk'), stage=$('.passage-view');
    const slider=$('#h2-walk-progress'), state=$('#h2-walk-state'), field=$('#h2-walk-field');
    const ROut=$('#h2-walk-r'), EOut=$('#h2-walk-energy'), info=$('#h2-walk-info'), plot=$('.passage-plot');
    const model=CFModels.h2plus;
    const curve=model.curve({minR:near,maxR:far,points:141}).reverse();
    const eMin=Math.min(...curve.map(row=>row.bonding.totalEnergy))-.08;
    const eMax=Math.max(...curve.map(row=>row.antibonding.totalEnergy))+.1;
    let zoom=false;
    const yPlot=E=>115-92*(E-(zoom?-.59:eMin))/((zoom?-.42:eMax)-(zoom?-.59:eMin));
    const xPlot=s=>40+254*s/run;
    function drawAxes(){
    plot.innerHTML=`<defs><clipPath id="h2-walk-chart-clip"><rect x="40" y="13" width="254" height="102"/></clipPath></defs>
      <path d="M40 13V115H294" fill="none" stroke="#718c9d"/>
      <path d="M40 ${yPlot(-.5)}H294" stroke="#718c9d" stroke-dasharray="3 4"/>
      <g clip-path="url(#h2-walk-chart-clip)">
      ${['bonding','antibonding'].map((k,i)=>`<polyline fill="none" stroke="${i?'#ffbf83':'#8feede'}" stroke-width="2" points="${curve.map(row=>[xPlot(station(row.R)),yPlot(row[k].totalEnergy)].join(',')).join(' ')}"/>`).join('')}
      <line class="passage-cursor" y1="12" y2="115" stroke="#ffffff" stroke-opacity=".5"/>
      <circle class="passage-dot" r="4" fill="#fff"/></g>
      <text x="42" y="12">总能量 / Eₕ</text><text x="4" y="${yPlot(-.5)+4}">−0.5</text>
      <text x="40" y="133">8.00</text><text x="245" y="133">0.45 R/a₀</text>
      <text x="113" y="147" fill="#8feede">σg</text><text x="159" y="147" fill="#ffbf83">σu*</text>`;
    }
    drawAxes();
    const geometry=[],mesh=[];
    const {ceramic,alloy,light}=CFSpace.materials;
    const frameMaterial=['879d9e','3b5a67','597981'];
    const ledMaterial=['9adecf','4d9b9c','4e7e8a'];
    // Fixed exhibition geometry on the path through parameter space.
    for(let z=6;z>=-44;z-=2){
      const major=Math.round((6-z)/2)%4===2;
      const panel=major?'274152':z%4===2?'172d43':'1e374d';
      CFSpace.quad(mesh,[-2.55,-.09,z],[2.55,-.09,z],[2.55,-.09,z-2],[-2.55,-.09,z-2],panel,1,ceramic);
      CFSpace.quad(mesh,[-2.55,-.085,z],[2.55,-.085,z],[2.55,-.085,z-.024],[-2.55,-.085,z-.024],major?'789c9d':'38546a',1,alloy);
      CFSpace.quad(mesh,[-2.55,2.89,z],[2.55,2.89,z],[2.55,2.89,z-2],[-2.55,2.89,z-2],'223b4d',1,ceramic);
      for(const side of [-1,1]){
        const x=side*2.55,baseX=side*1.83;
        CFSpace.quad(mesh,[x,-.09,z],[x,.53,z],[x,.53,z-2],[x,-.09,z-2],'294757',1,ceramic);
        CFSpace.quad(mesh,[x,.53,z],[baseX,-.085,z],[baseX,-.085,z-2],[x,.53,z-2],'243c4d',1,alloy);
        const edge=side*2.25,lip=side*2.28;
        CFSpace.quad(mesh,[edge,.26,z-.14],[lip,.29,z-.14],[lip,.29,z-1.68],[edge,.26,z-1.68],'6eafaa',1,light);
        if(major){
          CFSpace.block(mesh,[x-.06,.53,z-.075],[x+.06,2.82,z+.075],frameMaterial);
          CFSpace.block(mesh,[x-.075,2.69,z-.086],[x+.075,2.76,z+.086],ledMaterial,light);
        }
      }
      if(major){
        CFSpace.block(mesh,[-2.55,2.75,z-.071],[2.55,2.83,z+.071],frameMaterial);
        CFSpace.quad(mesh,[-1.52,2.746,z-.042],[1.52,2.746,z-.042],
          [1.52,2.746,z+.042],[-1.52,2.746,z+.042],'bce4d4',1,light);
      }
    }
    for(const x of [-1.66,1.66]){
      CFSpace.block(mesh,[x-.028,-.08,-46],[x+.028,-.037,6],ledMaterial,light);
    }
    for(const row of curve)for(const k of ['bonding','antibonding']){
      geometry.push([k==='bonding'?-2.18:2.18,.16+2.04*(row[k].totalEnergy-eMin)/(eMax-eMin),
        -station(row.R)-4.7,.055,k==='bonding'?'8feede':'ffbf83',1]);
    }
    let low=initialLow,view,s=0,req=0,frame=0,prior=0,direction=0,held=false;
    // The cutoffs affect display only. A fixed world scale lets a visitor
    // compare the same amplitude thresholds at each R; no per-frame renorm.
    function draw(){
      req=0;if(deck.hidden||!section.offsetWidth)return;
      const R=position(s), k=state.value, asPhase=field.value==='phase';
      const row=model.solve(R), sample=model.orbital(R,k), center=sample(0);
      const z=-s-4.7,scale=.46,coords=[];
      const step=low?.57:.43,extent=Math.min(6.3,R/2+2.15);
      for(let j=-Math.floor(extent/step);j<=Math.floor(extent/step);j++)
        for(let n=-4;n<=4;n++)for(let p=-4;p<=4;p++){
          const [x,y,d]=[j*step,n*step,p*step],psi=sample(x,y,d),value=asPhase?Math.abs(psi):psi*psi;
          if(value<(asPhase?.051:.007))continue;
          const visible=asPhase?Math.min(1,value/.39):Math.min(1,Math.sqrt(value/.16));
          coords.push([x*scale,1.25+y*scale,z+d*scale,.026+.031*visible,
            asPhase&&psi<0?'ff9b66':asPhase?'89eade':'91cfe9',.19+visible*.75]);
        }
      coords.push([-R*scale/2,1.25,z,.105,'ffcb6f'],[R*scale/2,1.25,z,.105,'ffcb6f']);
      view.walk(-s,[...geometry,...coords],mesh);
      slider.value=s; slider.setAttribute('aria-valuetext',R.toFixed(2)+' a₀');
      stage.dataset.R=R.toFixed(2);stage.dataset.orbital=k;stage.dataset.field=field.value;
      ROut.value=R.toFixed(2)+' a₀';
      EOut.innerHTML=`E<sub>tot</sub> = ${row[k].totalEnergy.toFixed(5)} Eₕ<br>V<sub>NN</sub> = ${row.nuclearRepulsion.toFixed(5)} Eₕ · 中点 ρ = ${(center*center).toPrecision(3)} a₀⁻³`;
      info.textContent=k==='antibonding'?'两核正中是节面；相位图青为正、橙为负，均不表示电荷。':
        R<1?'核间仍有概率密度，但距离太近时核间排斥抬高总能量。':
        R>5?'这里接近 H + H⁺ 分离极限；两态能量逐渐靠拢。展示的是对称本征态，不强制电子局域在某一核上。':
        '成键态的能量谷来自电子能与核间排斥的共同作用，不是“密度越大越稳定”。';
      const X=xPlot(s),Y=yPlot(row[k].totalEnergy),line=$('.passage-cursor'),dot=$('.passage-dot');
      line.setAttribute('x1',X);line.setAttribute('x2',X);dot.setAttribute('cx',X);dot.setAttribute('cy',Y);
    }
    const redraw=()=>{if(!req)req=requestAnimationFrame(draw)};
    const seek=x=>{s=clamp(x,0,run);redraw()};
    function pause(){direction=0;held=false;cancelAnimationFrame(frame);frame=0;prior=0}
    function advance(t){frame=0;if(!direction||deck.hidden||!section.offsetWidth)return;
      if(prior)seek(s+direction*Math.min(.045,(t-prior)/1000)*5.4);
      prior=t;frame=requestAnimationFrame(advance);
    }
    function begin(d){pause();held=true;direction=d;seek(s+d*.25);frame=requestAnimationFrame(advance)}
    start.onclick=()=>{
      deck.hidden=false;start.hidden=true;start.setAttribute('aria-expanded','true');
      if(!view){view=CFSpace.viewer(stage,false,{walking:true});view.quality(low)}
      redraw();stage.querySelector('canvas').focus();
    };
    $('#h2-exit-walk').onclick=()=>{pause();deck.hidden=true;start.hidden=false;start.setAttribute('aria-expanded','false');start.focus()};
    $('#h2-walk-zoom').onclick=e=>{
      zoom=!zoom;e.currentTarget.setAttribute('aria-pressed',String(zoom));
      e.currentTarget.textContent=zoom?'查看全能量范围':'放大势阱';drawAxes();redraw();
    };
    slider.oninput=()=>{pause();seek(Number(slider.value))};
    for(const el of [state,field])el.onchange=redraw;
    for(const button of section.querySelectorAll('[data-r]'))button.onclick=()=>{pause();seek(station(Number(button.dataset.r)))};
    for(const button of section.querySelectorAll('[data-move]')){
      const d=Number(button.dataset.move);
      button.onpointerdown=e=>{button.setPointerCapture(e.pointerId);begin(d)};
      button.onpointerup=button.onpointercancel=button.onlostpointercapture=pause;
      button.onclick=e=>{if(e.detail===0&&!held)seek(s+d*.65)};
    }
    const movement=e=>({KeyW:1,ArrowUp:1,KeyS:-1,ArrowDown:-1})[e.code]||0;
    stage.onkeydown=e=>{const d=movement(e);if(d){e.preventDefault();if(!e.repeat)begin(d)}};
    stage.onkeyup=e=>{if(movement(e))pause()};
    stage.addEventListener('focusout',pause);
    window.addEventListener('blur',pause);
    return {pause,quality(v){low=v;view?.quality(v);redraw()}};
  }
  const api={mount,position,station,near,far,run};
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.CFCorridor=api;
})(typeof window==='object'?window:globalThis);
