/* Registry adapter. Keep the original instruments alive during theory excursions. */
(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const main = byId('cosmos'), atlas = byId('atlas'), inspector = byId('inspector');
  const panels = new Map(), positions = new Map();
  let registry, last, active, pendingNode, scale = 1, low = false;
  const links = (map,prefix="") => Object.entries(map).map(([label,id]) =>
    `<a href="${CFCurriculum.targetHash(prefix+id)}" ${id==='lab.symmetry'?'target="_blank" rel="noopener"':''}>${label} ↗</a>`).join('');
  const entry = s => `<a class="enter" href="#system/${s.id}">${s.composition}　${s.name} →</a>`;
  function linkNode(id) {
    pendingNode = id;
    if (!registry) return;
    byId('detail').querySelector('.system-links')?.remove();
    const html = registry.systems.filter(s => Object.values(s.concepts).includes(id)).map(entry).join('');
    if (html) byId('detail').querySelector('h3')?.insertAdjacentHTML('afterend',`<div class="system-links">${html}</div>`);
  }
  window.CFUniverse = {linkNode};

  // The atlas is a diagram, never a quantitative spatial relation.
  function diagram(i) {
    const dots = (n,fn) => Array.from({length:n},(_,j)=>fn(j)).join('');
    const atom = (x,y,r,c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#${c})"/>`;
    const art = [
      dots(9,j=>`<ellipse cx="210" cy="140" rx="${76+j*12}" ry="${24+j*11}" opacity="${1-j*.09}"/>`)+atom(154,140,11,'ice')+atom(266,140,11,'ice'),
      '<path d="M210 12V268M50 191H370" stroke-dasharray="4 6"/><path d="M210 28L265 67V250L155 187V47Z" fill="#6de4df18"/><path d="M89 211L210 118L331 211" stroke="#8ca9bf" stroke-width="16"/>'+atom(210,118,56,'red')+atom(89,211,34,'ice')+atom(331,211,34,'ice'),
      dots(3,j=>`<path transform="translate(0 ${j*63})" d="M75 76L210 19L345 76L210 133Z M75 76v20M345 76v20" stroke-dasharray="5 4"/>`),
      '<path d="M45 155H375V247H45Z" fill="#7397ab28"/>'+dots(24,j=>atom(70+j%8*40,174+32*Math.floor(j/8),14,'ice'))+dots(7,j=>`<text fill="#aff7ef" font-size="22" x="${78+j*40}" y="${110-40*(j%2)}">${j%2?'−':'+'}</text>`),
      '<rect x="53" y="36" width="314" height="212" rx="25" fill="#67c7cd10"/>'+dots(23,j=>atom(78+(j*83)%260,60+(j*47)%160,j%3?7:11,j%3?'ice':'red'))
    ];
    return `<svg id="specimen" viewBox="0 0 420 280" aria-hidden="true"><defs>${['ice','red'].map((c,k)=>`<radialGradient id="${c}" cx=".33" cy=".27" r=".76"><stop stop-color="#fff"/><stop offset=".4" stop-color="${k?'#ff9586':'#d6f3ff'}"/><stop offset="1" stop-color="${k?'#7d2932':'#436585'}"/></radialGradient>`).join('')}</defs><g stroke="#84cbd3" fill="none">${art[i]}</g></svg>`;
  }
  function camera(box) {
    const points = new Map();
    let x=0,y=0,z=1;
    function move(dx,dy,factor) {
      z=Math.max(.65,Math.min(2.6,z*factor));
      const clamp=(v,d)=>Math.max(-d*.36,Math.min(d*.36,v));
      x=clamp(x+dx,box.clientWidth);
      y=clamp(y+dy,box.clientHeight);
      byId('specimen').style.transform=`translate(${x}px,${y}px) scale(${z})`;
    }
    box.onpointerdown=e=>{
      box.setPointerCapture(e.pointerId);
      points.set(e.pointerId,e);
    };
    box.onlostpointercapture=box.onpointercancel=box.onpointerup=e=>points.delete(e.pointerId);
    box.onpointermove=e=>{
      const old=points.get(e.pointerId);
      if (!old) return;
      const other=[...points.values()].find(p=>p!==old);
      const gap=p=>Math.hypot(other.clientX-p.clientX,other.clientY-p.clientY);
      if (other && gap(old)>8) move(0,0,gap(e)/gap(old));
      else if (!other) move(e.clientX-old.clientX,e.clientY-old.clientY,1);
      points.set(e.pointerId,e);
    };
    box.onwheel=e=>{e.preventDefault();move(0,0,Math.exp(-e.deltaY*.001))};
    box.onkeydown=e=>{
      const d={ArrowLeft:[-18,0],ArrowRight:[18,0],ArrowUp:[0,-18],ArrowDown:[0,18]}[e.key];
      if(d){e.preventDefault();move(...d,1)}
    };
    byId('near').onclick=()=>move(0,0,1.2);
    byId('far').onclick=()=>move(0,0,1/1.2);
    byId('center').onclick=()=>move(-x,-y,1/z);
  }
  function overview(i) {
    if(atlas.dataset.scale===String(i)) return;
    scale=i;
    atlas.dataset.scale=i;
    const r=registry.realms[i];
    atlas.innerHTML=`<div class="scale-strip">${registry.realms.map((v,j)=>`<a href="#universe/${j}" ${i===j?'aria-current="location"':''}><small>L${j}</small>${v.name}</a>`).join('')}</div>
      <div class="realm"><div class="reticle"><div tabindex="0" aria-label="尺度示意图，方向键平移" id="scope">${diagram(i)}</div>
      <div class="lens"><span>导航示意 · 非比例</span><button id="far" aria-label="缩小">−</button><button id="center">复位</button><button id="near" aria-label="放大">＋</button></div></div>
      <div class="readout"><small>L${i} / ${r.title}</small><h1>${r.name}</h1><p>${r.focus}</p>
      ${registry.systems.filter(s=>s.scales.includes(i)).map(entry).join('')}<div class="references">${links(r.links)}</div></div></div>
      <div class="rail"><small>体系直达</small>${registry.systems.map(entry).join('')}</div>
      <p>尺度可交叠，仅用于导航，不进行自动跨尺度预测。</p>`;
    camera(byId('scope'));
  }
  function inspect(s) {
    byId('identity').innerHTML=`<div class="references">${s.scales.map(i=>`<a href="#universe/${i}">L${i} ${registry.realms[i].name}</a>`).join('')}<span>${s.status}</span><a href="#evidence" id="jump">理论与证据 ↓</a></div>
      <h1>${s.composition}　${s.name}</h1><p>${s.boundary} ${s.limit}</p>`;
    byId('jump').onclick=e=>{e.preventDefault();byId('evidence').scrollIntoView()};
    byId('evidence').innerHTML=`<h2>理论与证据</h2><div class="references">${links(s.concepts,'concept/')}${links({...s.lessons,...s.models})}
      <a href="https://github.com/yangzhexi381-dot/Chemistry-Framework/blob/main/docs/models/${s.source}.md" target="_blank" rel="noopener">模型来源与验证 ↗</a><a href="#inquire">科学问题与证据</a></div>
      <dl>${Object.entries({'状态':s.state,'控制':s.controls,'约束':s.constraints,'相互作用':s.interaction,'规律':s.law,'观测量':s.observables,'验证':s.verification}).map(([k,v])=>`<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>`;
    try {
      if(!panels.has(s.id)) panels.set(s.id,createInstrument(s));
      panels.get(s.id).show(low);
    } catch(error) {
      console.error(error);
      active=null;
      byId('identity').insertAdjacentHTML('beforeend','<p role="alert">视图加载失败，请使用下方原模型入口。</p>');
    }
  }
  function route() {
    const h=location.hash;
    const s=registry.systems.find(v=>h==='#system/'+v.id);
    const map=h.match(/^#universe(?:\/([0-4]))?$/);
    const study=Boolean(h&&!s&&!map);
    if(active) {
      positions.set(active.id,scrollY);
      panels.get(active.id).hide();
    }
    active=s;
    main.hidden=study;
    byId('study').hidden=!study;
    document.body.classList.toggle('observing',!study);
    atlas.hidden=!!s;
    inspector.hidden=!s;
    if(s) {last=s;inspect(s)}
    else if(!study){last=null;overview(Number(map?.[1]??scale))}
    byId('universe-return').href=last?'#system/'+last.id:'#universe';
    byId('universe-return').textContent=last?'返回'+last.name:'化学宇宙';
    if(study && h==='#explore') window.scrollTo(0,0);
    if(!study) requestAnimationFrame(()=>{if(h===location.hash)scrollTo(0,positions.get(s?.id)||0)});
  }
  byId('quality').onclick=e=>{
    low=!low;
    e.currentTarget.setAttribute('aria-pressed',String(low));
    main.classList.toggle('low',low);
    if(active)panels.get(active.id).quality(low);
  };
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&active)panels.get(active.id).pause()});
  fetch('data/systems.v1.json?v=070').then(r=>r.json()).then(data=>{
    registry=data;
    if(pendingNode)linkNode(pendingNode);
    window.addEventListener('hashchange',route,true);
    route();
  }).catch(()=>{main.hidden=true;byId('study').hidden=false;document.body.classList.remove('observing');byId('universe-return').textContent='探索加载失败 · 学习模式';byId('universe-return').href='#explore'});

  function createInstrument(s) {
    const host=document.createElement('div');
    byId('instruments').append(host);
    if(s.view==='symmetry'){
      host.innerHTML='<iframe hidden title="水分子对称性实验室" allowfullscreen></iframe><p role="status">正在加载分子构型与对称操作…</p>';
      const frame=host.firstChild;
      function pause(){frame.contentWindow.pauseLab?.()}
      function quality(value){frame.contentWindow.labQuality?.(value)}
      frame.onload=()=>{
        if(!frame.contentWindow.labQuality){
          host.lastChild.textContent='实验室未就绪，请从下方完整实验室入口重试。';
          return;
        }
        host.lastChild.hidden=true;
        frame.hidden=false;
        quality(low);
        if(host.hidden)pause();
      };
      frame.src='symmetry/?molecule=water&embedded=1';
      return {pause,quality,show(value){host.hidden=false;quality(value)},hide(){pause();host.hidden=true}};
    }
    const gas=s.view==='chamber';
    const card=byId(gas?'n2o4-physical-model':'h2plus-calculation');
    const slot=document.createComment(s.id);
    card.before(slot);
    const stage=document.createElement('div');
    stage.className='detector';
    host.append(stage);
    const device=gas?chamber(stage,card):density(stage,card);
    let timer;
    card.addEventListener('input',()=>{
      if(host.hidden)return;
      device.pause();
      clearTimeout(timer);
      timer=setTimeout(()=>byId(gas?'phys-run':'h2-run').click(),100);
    });
    card.addEventListener('change',()=>clearTimeout(timer),true);
    return {...device,
      show(value){
        host.hidden=false;
        host.append(card);
        byId(gas?'phys-run':'h2-run').click();
      },
      hide(){
        clearTimeout(timer);
        device.pause();
        slot.after(card);
        host.hidden=true;
      }};
  }
  function density(stage,card) {
    stage.innerHTML='<canvas role="img" aria-label="核间轴所在平面的概率密度"></canvas><output></output>';
    const canvas=stage.firstChild;
    function draw(){
      const R=Number(byId('h2-R').value), state=byId('h2-state').value;
      stage.hidden=!byId('h2-error').hidden;
      if(stage.hidden||!stage.offsetWidth)return;
      const w=canvas.width=low?160:360,h=canvas.height=w/2;
      const ctx=canvas.getContext('2d'),pixels=ctx.createImageData(w,h);
      const span=Math.max(6,R+4), unit=span/w;
      const values=new Float64Array(w*h);
      let max=0;
      for(let j=0;j<h;j++)for(let i=0;i<w;i++){
        const rho=CFModels.h2plus.density({R,state,x:(i-w/2)*unit,y:(h/2-j)*unit});
        values[j*w+i]=rho;
        max=Math.max(max,rho);
      }
      values.forEach((v,k)=>{
        const t=Math.sqrt(v/max);
        pixels.data.set([10+180*t,23+225*t,40+208*t,255],4*k);
      });
      ctx.putImageData(pixels,0,0);
      ctx.strokeStyle='#ffd993';
      ctx.fillStyle='#ffd993';
      ctx.font=w/27+'px sans-serif';
      for(const sign of [-1,1]){
        const x=w/2+sign*R/(2*unit);
        ctx.beginPath();ctx.arc(x,h/2,w/80,0,Math.PI*2);ctx.stroke();
        ctx.fillText('H⁺',x+(sign<0?-w/16:0),h/2-w/23);
      }
      stage.lastChild.textContent=`R = ${R} a₀ · ${state==='bonding'?'σg':'σu'} · z = 0，横向跨度 ${span.toFixed(2)} a₀。暗蓝 → 亮青按 √ρ 映射，ρ 从 0 至本帧采样峰值 ${max.toPrecision(4)} a₀⁻³。金圈为核，非相位图。`;
    }
    card.addEventListener('densitychange',draw);
    return {pause(){},quality:draw};
  }
  function chamber(stage,card){
    stage.innerHTML=`<canvas role="img" aria-label="定容封闭反应舱"></canvas>
      <div class="transport"><button>播放</button><button>归零</button><input aria-label="模拟时间" type="range" min="0" value="0"></div>
      <output></output><p>按当前摩尔分数取整抽样，双点 N₂O₄，单点 NO₂。固定图标总数，位置与容器尺寸仅作示意。全程约 15 秒播放。</p>`;
    const [play,reset]=stage.querySelectorAll('button'),slider=stage.querySelector('input');
    const canvas=stage.firstChild;
    let data,clock;
    function pause(){clearInterval(clock);clock=null;play.textContent='播放'}
    function draw(){
      if(!data||!stage.offsetWidth)return;
      const r=data.rows[+slider.value],eq=data.equilibrium;
      const count=low?40:80,n=Math.round(count*r.n4Mol/(r.n4Mol+r.n2Mol));
      const ctx=canvas.getContext('2d');
      canvas.width=low?400:800;canvas.height=canvas.width/2;
      ctx.scale(canvas.width/800,canvas.width/800);
      for(let j=0;j<count;j++){
        const k=j*37%count,x=40+k%10*80+14*Math.sin(k*5),y=(Math.floor(k/10)+.5)*4000/count+9*Math.cos(k);
        ctx.fillStyle=j<n?'#9de6fa':'#ffb97d';
        for(const dx of j<n?[-9,9]:[0]){
          ctx.beginPath();ctx.arc(x+dx,y,10,0,Math.PI*2);ctx.fill();
        }
      }
      const f=v=>Number(v.toPrecision(5)).toString();
      stage.querySelector('output').innerText=`t = ${f(r.timeSec)} s　ξ = ${f(r.extentMol*1000)} mmol　Q = ${f(r.Q)}　ΔᵣG = ${f(r.deltaGJMol/1000)} kJ/mol
N₂O₄　${f(r.n4Mol*1000)} mmol　${f(r.p4Pa/1e5)} bar　平衡 ${f(eq.n4Mol*1000)} mmol
NO₂　${f(r.n2Mol*1000)} mmol　${f(r.p2Pa/1e5)} bar　平衡 ${f(eq.n2Mol*1000)} mmol`;
    }
    card.addEventListener('trajectory',e=>{
      pause();
      stage.hidden=!e.detail;
      if(e.detail){
        if(JSON.stringify(data?.params)!==JSON.stringify(e.detail.params)||data?.final.timeSec!==e.detail.final.timeSec)slider.value=0;
        slider.max=e.detail.rows.length-1;
      }
      data=e.detail;draw();
    });
    slider.oninput=()=>{pause();draw()};
    reset.onclick=()=>{pause();slider.value=0;draw()};
    play.onclick=()=>{
      if(clock)return pause();
      if(slider.value===slider.max)slider.value=0;
      play.textContent='暂停';
      clock=setInterval(()=>{
        slider.stepUp(low?2:1);draw();
        if(slider.value===slider.max)pause();
      },low?100:50);
    };
    return {pause,quality(){pause();draw()}};
  }
})();
