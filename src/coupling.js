/* One shared chain state for the world and the detailed inspector. */
(() => {
  const state={n:1,k:1,b:1,tau:.5};
  let cache,key;
  function solve(){
    const signature=Object.values(state).join('/');
    if(key!==signature){cache=CFChain(state.n,state.k,state.b,state.tau);key=signature}
    return cache;
  }
  function glyph(low,layer=0){
    const m=solve();
    return CFSpace.chain(m.coefficients,state.b,low,layer===1?m.pure:layer>=2?m.thermal:null);
  }
  function chainReadings(){
    const m=solve(),{n,k,b,tau}=state;
    const row=v=>v.map(x=>x.toFixed(4)).join('  ');
    return 'N = '+n+'   k = '+k+'   |β|/E* = '+b+'   τ = '+tau+
      '\nU/E* = '+m.mean.toFixed(5)+'   C/k_B = '+m.capacity.toFixed(5)+
      '\n|cⱼₖ|²   '+row(m.pure)+'\nPⱼ(T)   '+row(m.thermal)+'\npₖ(T)   '+row(m.probabilities);
  }
  function controls(host,onChange,diagram){
    let layer=0,probe,bars,readout,caption;
    const en=()=>document.body.dataset.language==='en';
    if(diagram){
      diagram.innerHTML='<div></div><output></output><input type="range" min="1" value="1" aria-label="位点或能级 / Site or level"><small></small>';
      [bars,readout,probe,caption]=diagram.children;
      for(const j of [0,1,2,4]){
        const b=document.createElement('button');
        b.dataset.scale=j;
        b.onclick=()=>{layer=j;refresh()};
        bars.append(b);
      }
      probe.oninput=describe;
      window.addEventListener('cf-mode',describe);
    }
    function describe(){
      if(!diagram)return;
      const m=solve(),{n,k,tau}=state;
      const names=en()?['Orbitals','Sites','Bath','Response']:['轨道','位点','热浴','响应'];
      [...bars.children].forEach((b,i)=>{
        b.textContent='L'+b.dataset.scale+' '+names[i];
        b.setAttribute('aria-pressed',+b.dataset.scale===layer);
      });
      probe.max=n;probe.disabled=n===1;
      const j=probe.value-1;
      const value=[m.coefficients,m.pure,m.thermal,null,m.response][layer][j];
      const quantity=['cⱼₖ','|cⱼₖ|²','Pⱼ(T)',null,'pᵢ(εᵢ−⟨ε⟩)²/τ²'][layer];
      readout.textContent='N '+n+' · k '+k+' · τ '+tau+'   /   '+(layer===4?'i':'j')+' '+(j+1)+'   '+quantity+' = '+value.toFixed(5)+
        (layer===4?'   ·   C/k_B = '+m.capacity.toFixed(5):'');
      caption.textContent=(en()?[
        'Signed coefficients · cyan +, amber −. Select a site with the slider.',
        'Violet height = site probability in the selected eigenstate.',
        'Violet height = thermal site probability. Changing k alone leaves it unchanged.',null,
        'Violet = thermal site probabilities. Probe each energy level’s contribution to the single-particle heat capacity.'
      ]:[
        '青正、橙负为系数符号。滑动读取位点，图形不代表空间密度。',
        '紫柱高度为选定本征态的位点概率。滑动读取各位点。',
        '紫柱高度为热平均位点概率。只改变所选 k，热平均不变。',null,
        '紫柱仍为热平均位点概率。滑动读取各能级对单粒子热容的贡献。'
      ])[layer];
      diagram.parentElement.querySelector('p').hidden=layer!==0;
    }
    host.innerHTML=`<div class="chain-steps"><button data-n="1">局域</button><button data-n="2">双中心</button><button data-n="4">四中心</button><button data-n="12">长链</button><button data-n="32">32 位点</button></div>
      <div class="knobs">${[['n','位点数 N',1,32,1],['k','本征态 k',1,32,1],['b','耦合 |β| / E*',0,2,.05],['tau','热浴 k<sub>B</sub>T / E*',.05,4,.05]].map(([field,label,min,max,step])=>`<label>${label} <b></b><input data-field="${field}" type="range" min="${min}" max="${max}" step="${step}"></label>`).join('')}</div>
      <div class="spectrum" aria-label="各本征态能量及正则概率"></div>
      <div class="energy"></div><p class="interpretation"></p>
      <details class="matrix-panel"><summary>查看 Hc = Ec · 矩阵与本征矢</summary>
      <p>行列均按位点顺序编号，矩阵以 E* 为单位。高亮格表示相邻耦合。末列是所选态在每个位点的带符号系数。</p>
      <div class="matrix-scroll" tabindex="0"></div></details>
      <details><summary>从 Ĥ 到正则系综 · 模型与边界</summary>
      <p>每个位点一个正交基函数。对角元 α = 0，相邻元 β ≤ 0，其余为零。能量单位 E* 自选。开链的 Eₖ = 2β cos[kπ/(N+1)]。</p>
      <p>青色 + 与橙色 − 是轨道相位。白点标记位点，连接表示非零耦合，叶瓣长度按相对系数绝对值的平方根绘制。它们是系数示意，非实空间密度。整体反号等价。</p>
      <p>固定 N 表示位点数。仅考虑一个无自旋粒子，在弱耦合热浴中达到热平衡。Z = Σ exp(−Eₖ/k<sub>B</sub>T)，pₖ = exp(−Eₖ/k<sub>B</sub>T)/Z，F = −k<sub>B</sub>T ln Z。改变选态仅切换观察对象。未求多电子填充、晶体能带或真实材料性质。</p></details>`;
    const matrixPanel=host.querySelector('.matrix-panel');
    function matrix(model){
      if(!matrixPanel.open)return;
      const rows=model.matrix.map((row,i)=>`<tr><th>${i+1}</th>${row.map(v=>v?`<td class="hop">${v}</td>`:'<td>0</td>').join('')}<th>${model.coefficients[i].toFixed(4)}</th></tr>`);
      matrixPanel.querySelector('.matrix-scroll').innerHTML=`<table><thead><tr><th>H</th>${model.matrix.map((_,i)=>'<th>'+(i+1)+'</th>').join('')}<th>c</th></tr></thead><tbody>${rows.join('')}</tbody></table>`;
    }
    matrixPanel.ontoggle=()=>matrix(solve());
    function refresh(){
      const {n,k,b}=state,model=solve(),i=k-1;
      for(const slider of host.querySelectorAll('input')){
        const field=slider.dataset.field;
        if(field==='k')slider.max=n;
        slider.value=state[field];
        slider.previousElementSibling.textContent=state[field];
      }
      for(const btn of host.querySelectorAll('[data-n]'))btn.setAttribute('aria-pressed',+btn.dataset.n===n);
      host.querySelector('.spectrum').innerHTML=model.energies.map((e,j)=>
        `<button data-state="${j+1}" aria-pressed="${j===i}" aria-label="k=${j+1} E=${e.toFixed(3)} p=${model.probabilities[j].toFixed(3)}"><i style="bottom:${50+e*11}%"></i><em style="height:${model.probabilities[j]*100}%"></em></button>`).join('');
      const fixed=x=>Math.abs(x)<.0005?'0.000':x.toFixed(3);
      host.querySelector('.energy').innerHTML=`<small>横轴 k　横线 E / E*（−4 至 4）　柱高 p（0 至 1）</small><br>
        E<sub>${k}</sub> = ${fixed(model.energies[i])} E*　p<sub>${k}</sub> = ${(model.probabilities[i]*100).toFixed(2)}%<br>
        ln Z = ${fixed(model.logZ)}　F / E* = ${fixed(model.free)}　U / E* = ${fixed(model.mean)}`;
      host.querySelector('.interpretation').textContent=n===1?'只有一个局域态，尚无近邻。':!b?'耦合为零，能级简并。图中正弦基只是可选基底之一。':
        `${n} 个位点 · ${n} 个能级 · 第 ${k} 态有 ${k-1} 个内部节点。带宽 ${fixed(model.energies.at(-1)-model.energies[0])} E*。`;
      matrix(model);
      describe();
      onChange(layer);
    }
    host.oninput=e=>{
      state[e.target.dataset.field]=+e.target.value;
      state.k=Math.min(state.k,state.n);refresh();
    };
    host.onclick=e=>{
      const button=e.target.closest('button');
      if(!button)return;
      if(button.dataset.n){state.n=+button.dataset.n;state.k=Math.min(state.k,state.n)}
      else if(button.dataset.state)state.k=+button.dataset.state;
      refresh();
      if(button.dataset.state)host.querySelector('[data-state="'+state.k+'"]').focus({preventScroll:true});
    };
    refresh();
    return refresh;
  }
  Object.assign(CFSpace,{controls,glyph,chainReadings});
})();
