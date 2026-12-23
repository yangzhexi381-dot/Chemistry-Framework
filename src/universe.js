/* Registry adapter. Keep the original instruments alive during theory excursions. */
(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const main = byId('cosmos'), atlas = byId('atlas'), inspector = byId('inspector');
  const panels = new Map(), positions = new Map();
  let registry, last, active, pendingNode, low = false;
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
  window.CFUniverse = {linkNode,select(id){
    if(!document.body.classList.contains('in-world'))return;
    const hash='#system/'+id;
    if(location.hash===hash)return;
    history.replaceState(null,'',hash);
    if(registry)route();
  },suspend(){world?.pause();if(active)panels.get(active.id)?.pause()}};

  // These positions are navigation anchors, independent of physical coordinates.
  const sites=[[-5,2.45,-2],[4.65,2.45,1],[0,0,0],[-4.6,-2.85,1.3],[5.15,-3.2,-.6]];
  const atlasMesh=sites.flatMap(([a,b,c],group)=>CFSpace.setting(group).map(face=>({
    ...face,group,vertices:face.vertices.map(([x,y,z])=>[x+a,y+b,z+c])
  })));
  let world,refreshChain,water,volume,vessel,previous;
  function scene(){
    if(!world||atlas.hidden||main.hidden)return;
    const clouds=[volume??=CFSpace.density(2,'bonding',true),water||[],CFSpace.glyph(low),
      CFSpace.surface(),vessel??=CFSpace.gas(36,40)];
    const points=[];
    clouds.forEach((group,i)=>{
      const [a,b,c]=sites[i];
      for(const [x,y,z,...tail] of group)points.push([x+a,y+b,z+c,tail[0],tail[1],tail[2]??1,i]);
    });
    world.set(points,atlasMesh);
  }
  function overview(i) {
    const {realms,systems}=registry;
    if(!world){
      atlas.innerHTML=`<div class="scale-strip">${realms.map((v,j)=>`<a href="#universe/${j}"><small>L${j}</small>${v.name}</a>`).join('')}</div>
        <div class="world-layout"><div><div id="scope" class="volume"></div>
          <div class="world-key"></div></div><section class="console"><div class="readout"></div><div id="chain-controls"></div></section></div>
        <div class="rail"><small>体系直达</small>${systems.map(entry).join('')}</div>
        <p>拖动旋转 · 捏合缩放 · 双指平移 · 全景中点选体系。空间间距仅用于导航，各模型独立设定边界。</p>`;
      world=CFSpace.viewer(byId('scope'),true);
      world.quality(low);
      world.labels(sites.map(([x,y,z],j)=>[x,y-1.53,z,['H₂⁺','H₂O','π 链','界面','反应舱'][j],'#universe/'+j]));
      refreshChain=CFSpace.controls(byId('chain-controls'),scene);
      const controls=byId('chain-controls');
      controls.addEventListener('input',()=>world.closeUp());
      controls.addEventListener('click',e=>{if(e.target.closest('button'))world.closeUp()});
      import('./models/molecular-symmetry.mjs?v=phase-b').then(({molecules})=>{
        water=CFSpace.water(molecules.water);scene();
      }).catch(()=>{atlas.querySelector('.world-key').textContent='水分子资源未加载，请重试或打开完整实验室。'});
    }

    atlas.dataset.scale=i;
    atlas.querySelectorAll('.scale-strip a').forEach((a,j)=>{
      if(i===j)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');
    });
    const r=realms[i];
    const primary=['h2plus','water','chain',null,'gas'][i];
    const object=systems.find(s=>s.id===primary);
    atlas.querySelector('.readout').innerHTML=`<small>L${i} / ${r.title}</small><h1>${['双核 · 电子云','水分子 · C₂ᵥ','从一个哈密顿算符出发','电极与溶液','封闭反应舱'][i]}</h1>
      <p>${r.focus}</p>${object?entry(object):''}<div class="references">${links(r.links)}</div>`;
    const key=[
      '青 · 三维概率密度抽样　金 · 两个质子。核间距与选态跟随观察器。',
      '红 O · 白 H · C₂ 轴　理想刚性构型',
      '青 +　橙 −　白点 · 局域基函数中心　叶瓣表示本征矢系数',
      '界面分层示意 · 无真实晶格、电势或双电层计算',
      '双点 N₂O₄ · 单点 NO₂　位置示意，组成随反应舱更新'
    ][i];
    atlas.querySelector('.world-key').textContent=key;
    byId('chain-controls').hidden=i!==2;
    if(i===2)refreshChain();else scene();
    const panorama=!location.hash||location.hash==='#universe';
    if(previous!==i||!panorama)world.look([...sites[i],i===1?4.4:5.75,i],previous!==undefined&&!panorama);
    world.onFocus=wide=>{
      byId('scope').dataset.setting=wide?'atlas':String(i);
      atlas.querySelector('.world-key').textContent=wide?'全景 · 点击对象标签靠近，或直接调节位点数。青 + 与橙 − 表示 π 链轨道相位。':key;
    };
    if(panorama)world.panorama(previous!==undefined);
    else world.onFocus(false);
    previous=i;
  }
  function inspect(s) {
    byId('identity').innerHTML=`<div class="references">${s.scales.map(i=>`<a href="#universe/${i}">L${i} ${registry.realms[i].name}</a>`).join('')}<span>${s.status}</span><a href="#evidence" id="jump">理论与证据 ↓</a></div>
      <h1>${s.composition}　${s.name}</h1><p>${s.boundary} ${s.limit}</p>`;
    const prompts={
      water:['旋转或镜映后，哪些原子交换了位置？','Rotate or reflect. Which atoms exchanged places?'],
      gas:['播放反应，对照 Q 和 ΔᵣG 随时间的变化。','Play the reaction. Compare Q and ΔᵣG over time.'],
      h2plus:['切换成键与反键态，观察两核中点的密度。','Switch bonding and antibonding states. Check the midpoint density.'],
      chain:['从双中心开始，拉长链，再升温。比较选态与热平均的位点概率。','Start with two sites. Extend the chain and warm it. Compare pure and thermal site probabilities.']
    };
    const guide=document.createElement('p');guide.className='guided-question';
    for(const line of prompts[s.id]){
      const span=document.createElement('span');span.textContent=line;guide.append(span);
    }
    byId('identity').prepend(guide);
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
    if(s||study)world?.pause();
    active=s;
    main.hidden=study;
    byId('study').hidden=!study;
    document.body.classList.toggle('observing',!study);
    atlas.hidden=!!s;
    inspector.hidden=!s;
    if(s) {last=s;inspect(s)}
    else if(!study){last=null;overview(Number(map?.[1]??2))}
    byId('universe-return').href=last?'#system/'+last.id:'#universe';
    byId('universe-return').textContent=last?'返回'+last.name:'化学宇宙';
    if(study && h==='#explore') window.scrollTo(0,0);
    if(!study) requestAnimationFrame(()=>{if(h===location.hash)scrollTo(0,positions.get(s?.id)||0)});
  }
  byId('quality').onclick=e=>{
    low=!low;
    e.currentTarget.setAttribute('aria-pressed',String(low));
    main.classList.toggle('low',low);
    world?.quality(low);
    if(active)panels.get(active.id).quality(low);
    else scene();
  };
  document.addEventListener('visibilitychange',()=>{if(document.hidden){world?.pause();if(active)panels.get(active.id).pause()}});
  fetch('data/systems.v1.json?v=080').then(r=>r.json()).then(data=>{
    registry=data;
    if(pendingNode)linkNode(pendingNode);
    window.addEventListener('hashchange',route,true);
    route();
  }).catch(()=>{main.hidden=true;byId('study').hidden=false;document.body.classList.remove('observing');byId('universe-return').textContent='探索加载失败 · 学习模式';byId('universe-return').href='#explore'});

  function createInstrument(s) {
    const host=document.createElement('div');
    byId('instruments').append(host);
    if(s.view==='chain'){
      host.innerHTML='<div class="world-layout"><div><div class="volume" data-setting="2"></div><p>青 + · 橙 − · 白点为位点。拖动旋转，捏合缩放。</p></div><div class="console"></div></div>';
      const view=CFSpace.viewer(host.querySelector('.volume'));
      const consolePanel=host.querySelector('.console');
      consolePanel.classList.add('chain-console');
      const diagram=document.createElement('div');
      diagram.className='chain-scales';
      host.querySelector('.volume').before(diagram);
      const refresh=CFSpace.controls(consolePanel,layer=>view.set(CFSpace.glyph(low,layer),CFSpace.setting(2)),diagram);
      return {pause:view.pause,quality(v){view.quality(v);refresh()},show(v){host.hidden=false;view.quality(v);refresh()},hide(){view.pause();host.hidden=true}};
    }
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
      frame.src='symmetry/?molecule=water&embedded=1&quality='+(CFSpatialResolution.isUhd()?'4k':'auto');
      return {pause,quality,show(value){host.hidden=false;quality(value)},hide(){pause();host.hidden=true}};
    }
    const gas=s.view==='chamber';
    const card=byId(gas?'n2o4-physical-model':'h2plus-calculation');
    const slot=document.createComment(s.id);
    card.before(slot);
    const corridor=gas?null:CFCorridor.mount(host,low);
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
      pause(){device.pause();corridor?.pause()},
      quality(v){device.quality(v);corridor?.quality(v)},
      show(value){
        host.hidden=false;
        host.append(card);
        device.quality(value);
        corridor?.quality(value);
        byId(gas?'phys-run':'h2-run').click();
      },
      hide(){
        clearTimeout(timer);
        device.pause();
        corridor?.pause();
        slot.after(card);
        host.hidden=true;
      }};
  }
  function density(stage,card) {
    stage.innerHTML='<div class="volume" data-setting="0"></div><details class="slice"><summary>定量对照 · z = 0 截面</summary><canvas aria-label="核间轴平面"></canvas><p></p></details><output></output>';
    const slice=stage.querySelector('.slice');
    function section(R,state){
      const canvas=slice.querySelector('canvas');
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
      slice.querySelector('p').textContent=`横向跨度 ${span.toFixed(2)} a₀。暗蓝 → 亮青按 √ρ 映射，ρ 从 0 至本帧采样峰值 ${max.toPrecision(4)} a₀⁻³。金圈标核。`;
    }
    slice.ontoggle=()=>{if(slice.open)draw()};
    const view=CFSpace.viewer(stage.firstChild);
    function draw(){
      const R=Number(byId('h2-R').value),state=byId('h2-state').value;
      stage.hidden=!byId('h2-error').hidden;
      if(stage.hidden||!stage.offsetWidth)return;
      if(slice.open)section(R,state);
      volume=CFSpace.density(R,state,low);
      view.set(volume,CFSpace.setting(0));
      const center=CFModels.h2plus.density({R,state,x:0});
      stage.lastChild.textContent=`R = ${R} a₀ · ${state==='bonding'?'σg':'σu'} · 中点 ρ = ${center.toPrecision(4)} a₀⁻³。金色为核，青点按三维 |ψ|² 网格权重抽样。有限窗口与像素会模糊节点，点不表示轨迹。定量截面见下方。`;
    }
    card.addEventListener('densitychange',draw);
    return {pause:view.pause,quality(v){view.quality(v);draw()}};
  }
  function chamber(stage,card){
    stage.innerHTML=`<div class="volume" data-setting="4"></div>
      <div class="transport"><button>播放</button><button>归零</button><input aria-label="模拟时间" type="range" min="0" value="0"></div>
      <output></output><p>按当前摩尔分数取整抽样，双点 N₂O₄，单点 NO₂。固定图标总数，位置与容器尺寸仅作示意。全程约 15 秒播放。</p>`;
    const [play,reset]=stage.querySelectorAll('.transport button'),slider=stage.querySelector('input');
    const view=CFSpace.viewer(stage.firstChild);
    let data,clock;
    function pause(){clearInterval(clock);clock=null;play.textContent='播放'}
    function draw(){
      if(!data||!stage.offsetWidth)return;
      const r=data.rows[+slider.value],eq=data.equilibrium;
      const count=low?40:80,n=Math.round(count*r.n4Mol/(r.n4Mol+r.n2Mol));
      vessel=CFSpace.gas(n,count);
      view.set(vessel,CFSpace.setting(4));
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
    return {pause(){view.pause();pause()},quality(v){view.quality(v);pause();draw()}};
  }
})();
