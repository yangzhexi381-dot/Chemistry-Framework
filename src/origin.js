/* One living scene. Adapters own the camera and instrument DOM, never the scientific state. */
function CFOrigin({systems,go,translate:tr}){
  const $=s=>document.querySelector(s), text=(node,value)=>{if(node.textContent!==value)node.textContent=value};
  const dialog=$('#archive'),article=$('article'),canvas=$('#volume');
  const view=CFMatterView(canvas),modes=[...document.querySelectorAll('[data-mode]')];
  const captions=['Odyssey','Universe','Laboratory'];
  const modeNames=['chapter','world','lab'];
  const f=n=>Math.abs(n)<1e-7?'0.000':n.toFixed(3);
  const pair=systems.find(s=>s.id==='pair');
  const lang=value=>Array.isArray(value)?tr(...value):value;
  let current=pair,mode='origin',layer=0,resume=0,lastObject=3,device,previousDetails='';
  const node=(tag,content,host,cls='')=>{
    const n=document.createElement(tag);n.className=cls;n.textContent=content;host.append(n);return n;
  };
  function button(host,title,action,active=false){
    const n=node('button',title,host);n.onclick=action;n.classList.toggle('on',active);return n;
  }
  function link(host,title,href){
    const n=node('a',title+' ↗',host);n.href=href;n.target='_blank';n.rel='noopener';return n;
  }
  function launch(next){
    if(next==='chapter'&&mode==='origin')go(resume,next);
    else go(mode==='origin'?lastObject:systems.indexOf(current),next);
  }
  modes.forEach(b=>b.onclick=()=>launch(b.dataset.mode));
  function step(delta){
    const k=(systems.indexOf(current)+delta+systems.length)%systems.length;
    go(k,mode);
  }
  $('#prevSystem').onclick=()=>step(-1);
  $('#nextSystem').onclick=()=>step(1);
  $('#home').onclick=()=>go(3,'origin');
  $('#objects').onclick=()=>index();
  function index(scale=-1){
    article.replaceChildren();
    node('strong',tr('体系索引','Systems'),article);
    node('p',tr('按观察尺度筛选。尺度可重叠。','Filter by observation scale. Ranges can overlap.'),article);
    const shelf=node('div','',article,'shelf');
    ['All','Quantum','Molecular','Collective','Interface','Macro'].forEach((name,k)=>{
      const word=tr(['全部','量子','分子','集合体','界面','宏观'][k],name);
      button(shelf,(k?'L'+(k-1)+' ':'')+word,()=>index(k-1),scale===k-1);
    });
    const grid=node('div','',article,'grid');
    systems.forEach((entry,k)=>{
      if(scale>=0&&!entry.scales.includes(scale))return;
      button(grid,lang(entry.name),()=>{
        dialog.close();
        go(k,mode==='origin'?'world':mode);
      },entry===current);
    });
    node('hr','',article);
    link(article,tr('五尺度全景','Scale atlas'),'index.html#universe');
    link(article,tr('原有模型工作台','Model workbench'),'index.html#workbench');
    if(!dialog.open)dialog.showModal();
  }
  function evidence(entries,record={}){
    article.replaceChildren();
    node('strong',lang(current.name)+'  ·  '+current.composition,article);
    node('p',current.scales.map(x=>'L'+x).join(' / ')+'   ·   '+current.tags.join(' · '),article,'tags');
    if(current.chapter!==null){
      const readings=mode==='origin'?$('#signature').textContent:$('output').textContent;
      node('p',readings,article,'tags');
      const number=v=>v==null?'—':Number(v.toPrecision(6)).toString();
      const rows=Object.entries(record).map(([symbol,value])=>symbol+'   '+(Array.isArray(value)?value.map(number).join('   '):number(value)));
      if(rows.length){
        const details=node('details','',article);
        node('summary',tr('当前读数','Current readings'),details);
        node('pre',rows.join('\n'),details);
        details.open=mode==='lab';
      }
    }
    if(current.id==='chain'){
      const readings=device?.contentWindow.CFSpace?.chainReadings?.();
      if(readings)node('pre',readings,article);
      node('p',tr('紫色是位点测量概率，金色是能级热布居。热容只计此单粒子自由度。','Violet shows site probabilities, gold shows thermal level populations. Heat capacity covers this single particle only.'),article);
      node('pre','Pⱼ = Σₖ pₖ |cⱼₖ|²\nC / k_B = Var(ε) / τ²   ·   τ = k_B T / E*',article);
    }
    for(const [j,line] of entries.entries())node(j?'p':'h3',line,article);
    const legend=CFMatterRegistry.grades;
    node('h3',tr('依据与边界','Evidence and scope'),article);
    node('p',[...current.grade].map(c=>c+' · '+lang(legend[c])).join('   /   '),article,'tags');
    for(const item of [current.scope,current.assumptions,current.limit,current.mapping,current.verification])node('p',lang(item),article);
    const base='https://github.com/yangzhexi381-dot/Chemistry-Framework/blob/main/';
    link(article,tr('模型说明与推导','Derivation'),base+current.source);
    link(article,tr('计算来源','Model source'),base+current.model);
    link(article,tr('验证记录','Verification'),base+current.tests[0]);
    for(const file of current.related||[])link(article,file.split('/').at(-1),base+file);
    node('hr','',article);
    const related=['structure.infinite_well','qm.hamiltonian','structure.c2v_symmetry','structure.two_state_coupling',
      'structure.c2v_symmetry','stat.canonical','thermo.f_z','kinetics.reaction_rate','kinetics.reaction_rate',
      'analysis.xrd_phase_assignment','analysis.xrd_phase_assignment','structure.two_state_coupling'];
    const id=current.chapter===null?Object.values(current.concepts||{})[0]:related[current.chapter];
    if(id)link(article,tr('关联知识','Related knowledge'),'index.html#concept/'+id);
    link(article,tr('知识网络','Knowledge graph'),'index.html#explore');
    link(article,tr('教材与理论','Curriculum'),'index.html#theory');
    link(article,tr('模型与公式','Models and equations'),'index.html#workbench');
    link(article,'CF Literature','literature/read.html');
    node('p',tr('外部资料在新标签打开，关闭本层可继续观察。','References open separately. Close to resume the scene.'),article,'note');
    dialog.scrollTop=0;dialog.showModal();
  }
  function origin(){
    text($('#kicker'),tr('THE ORIGIN  /  起源','THE ORIGIN'));
    text($('#headline'),tr('物质的语言','The Language of Matter'));
    text($('#ethos'),tr('探索物质，发现规律，在规律之中创造。','Explore matter. Discover its rules. Create within them.'));
    text($('#atlasLink'),tr('五尺度全景 ↗','Scale atlas ↗'));
    const paths=$('#paths');paths.replaceChildren();
    modeNames.forEach((key,k)=>{
      const b=button(paths,'',()=>launch(key));
      node('em','0'+(k+1),b);
      b.append(tr(['引导探索','自由探索','定量探索'][k],['Begin the Odyssey','Enter the Universe','Open the Laboratory'][k]));
      node('span',tr(captions[k],''),b);node('i','→',b);
    });
  }
  function focus(){
    if(!device?.contentDocument?.body)return;
    if(current.chapter!==null)return;
    const body=device.contentDocument.body;
    body.dataset.focus=mode;
    body.dataset.language=tr('zh','en');
    device.contentWindow.CFUniverse?.select?.(current.id);
    device.contentWindow.dispatchEvent(new Event('cf-mode'));
    device.contentWindow.dispatchEvent(new Event('resize'));
  }
  function instrument(hosted){
    const host=$('#instrument');host.hidden=!hosted;
    if(!hosted){
      if(device)device.contentWindow.CFUniverse?.suspend?.();
      return;
    }
    const hash='#system/'+current.id;
    if(!device){
      device=node('iframe','',host);device.onload=focus;
      device.src='index.html?context=system'+(CFSpatialResolution.isUhd()?'&quality=4k':'')+hash;
    }
    device.title=lang(current.name);focus();
  }
  function render(next,k){
    current=systems[k];mode=next;
    if(mode==='chapter')resume=k;
    if(mode!=='origin')lastObject=k;
    const hosted=current.chapter===null,landing=mode==='origin',spatial=current===pair&&mode!=='chapter';
    document.body.dataset.mode=mode;
    document.body.toggleAttribute('data-hosted',hosted);
    $('#objects').textContent=tr('体系','Systems');
    $('#notes').textContent=tr('档案','Archive');
    $('#map').hidden=mode!=='chapter';
    $('#origin').hidden=!landing;
    $('#stage').hidden=hosted||spatial;
    canvas.hidden=!spatial;
    canvas.setAttribute('aria-label',tr('双位点示意，拖动旋转，双指缩放','Two sites. Drag to rotate, pinch to zoom.'));
    modes.forEach((b,j)=>{
      b.setAttribute('aria-pressed',String(mode===modeNames[j]));
      b.textContent=tr(['引导','宇宙','实验室'][j],captions[j]);

    });
    for(const [id,delta] of [['prevSystem',-1],['nextSystem',1]]){
      const btn=$('#'+id);
      btn.title=(delta<0?tr('上一体系','Previous'):tr('下一体系','Next'))+' · '+lang(systems[(k+delta+systems.length)%systems.length].name);
      btn.setAttribute('aria-label',btn.title);
    }
    instrument(hosted);
    $('#inspect').hidden=!(mode==='lab'&&spatial);
    $('#layers').hidden=!spatial||landing;
    if(landing){origin();return}
    if(hosted)return;
    if(mode==='chapter'){
      $('small').textContent+='   ·   '+lang(current.name);
      return;
    }
    text($('small'),current.scales.map(x=>'L'+x).join(' · ')+'   /   '+current.id.toUpperCase());
    text($('h1'),lang(current.name));
    text($('#hint'),spatial?tr('拖动旋转 · 双指或滚轮缩放','Drag to rotate · Pinch or wheel to zoom'):lang(current.limit));
    if(spatial){
      const layers=$('#layers');layers.replaceChildren();
      const names=tr(['L0 系数','L1 位点','位点占据'],['L0 Coefficients','L1 Sites','Occupancy']);
      function choose(j){
        layer=j;
        [...layers.children].forEach((b,n)=>b.classList.toggle('on',j===n));
        text($('#hint'),[
          tr('青正、橙负 · 点云表示系数，非空间电子密度','Cyan + / amber − · Coefficient glyphs, not electron density'),
          tr('位点间距为示意 · 连线表示非零耦合','Schematic spacing · Link indicates nonzero coupling'),
          tr('紫色表示位点电子数 · 由占据与系数计算','Violet encodes electron counts from occupations and coefficients')
        ][j]);
      }
      names.forEach((name,j)=>button(layers,name,()=>choose(j)));
      button(layers,tr('复位视角','Recenter'),()=>view.reset());
      choose(layer);
    }
  }
  function draw(frame){
    const b=frame.pair,w=innerWidth,h=innerHeight,portrait=w/h<=.8;
    const landing=mode==='origin',lab=mode==='lab';
    const foot=$('footer'),panel=$('#inspect');
    let rect;
    if(landing){
      const note=$('#signature');
      text(note,tr('双位点  /  轨道系数示意','TWO SITES  /  COEFFICIENT GLYPHS')+'    ΔE '+b.gap.toFixed(2)+' E*\n'+
        tr('青正 · 橙负    拖动旋转','CYAN +   AMBER −    DRAG TO ROTATE'));
      const y=$('#ethos').getBoundingClientRect().bottom;
      rect=portrait?{x:0,y,width:w,height:Math.max(90,note.offsetTop-y)}:
        {x:w*.38,y:h*.08,width:w*.60,height:h*.76};
    }else{
      if(lab){
        const coeff=frame.upper?b.upper:b.lower;
        const readout=['H / E*    '+tr('正交基','Orthogonal basis'),
          '[ '+[b.matrix[0],b.matrix[1]].map(f).join('    ' )+' ]',
          '[ '+[b.matrix[2],b.matrix[3]].map(f).join('    ' )+' ]',
          'ε₋, ε₊    '+[b.low,b.high].map(f).join('   '),
          (frame.upper?'ψ₊':'ψ₋')+'       '+coeff.map(f).join('   '),
          'A, B      '+b.pop.map(f).join('   ')+' e⁻'].join('\n');
        if(previousDetails!==readout){panel.replaceChildren();node('pre',readout,panel);previousDetails=readout}
        document.body.style.setProperty('--controls',(h-foot.offsetTop)+'px');
      }
      const top=h<=540?49:$('section').getBoundingClientRect().bottom+4;
      const bottom=lab&&portrait?panel.offsetTop:foot.offsetTop;
      rect={x:0,y:top,width:lab&&!portrait?w*.64:w,height:Math.max(70,bottom-top)};
    }
    view.draw({pair:b,upper:frame.upper,layer:landing?0:layer,clock:frame.clock,rect,origin:landing});
  }
  return {render,draw,evidence,index};
}
