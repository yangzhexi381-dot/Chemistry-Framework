/* One shared chain state for the world and the detailed inspector. */
(() => {
  const state={n:1,k:1,b:1,tau:.5};
  const solve=()=>CFChain(state.n,state.k,state.b,state.tau);
  const glyph=low=>CFSpace.chain(solve().coefficients,state.b,low);
  function controls(host,onChange){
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
      onChange();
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
  Object.assign(CFSpace,{controls,glyph});
})();
