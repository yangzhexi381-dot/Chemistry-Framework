((root) => {
  const M = root.CFAssembly;
  const ice = '#83e3e0';
  const warm = '#ffcf85';
  const paper = '#ebf6fa';
  const lavender = '#c9aeff';
  const coral = '#f49069';
  const eventColors = [warm, ice, lavender, coral];
  const rateKeys = ['initiation', 'propagation', 'transfer', 'termination'];
  const dpTarget = 5;
  const diffusionTarget = 1.5;
  const strengthTarget = 1.45;

  function trace(api, points, color, width) {
    const { ctx } = api;
    ctx.beginPath();
    points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }

  function polymerAdvance({ s }, dt) {
    const rateSignature = rateKeys.map(key => s[key]).join('/');
    if (rateSignature !== s.rateSignature) {
      s.polymer = M.createPolymer();
      s.stats = M.polymerStats(s.polymer);
      s.seed = 7319;
      s.rateSignature = rateSignature;
      s.accumulator = 0;
      s.lastEventAt = 0;
    }
    s.accumulator += Math.min(Math.max(dt, 0), 0.1);
    if (s.accumulator >= .04) {
      const next = M.seeded(s.seed);
      const rng = () => {
        const draw = next();
        s.seed = Math.floor(draw * 4294967296);
        return draw;
      };
      const eventsBefore = s.polymer.events.reduce((a, b) => a + b, 0);
      s.polymer = M.polymerStep(s.polymer, s, 7 * s.accumulator, rng);
      if (s.polymer.events.reduce((a, b) => a + b, 0) > eventsBefore) s.lastEventAt = s.polymer.time;
      s.stats = M.polymerStats(s.polymer);
      s.accumulator = 0;
    }
  }

  function drawCoil(api, x) {
    const { s, t, R, H, tr, label, oval, glow } = api;
    const fromProducts = s.polymer.recent.length > 0;
    const pool = fromProducts ? s.polymer.recent : s.polymer.active;
    if (!pool.length) {
      label(x, 0, tr('正在等待第一个自由基', 'Waiting for a radical'), paper, 10);
      return;
    }
    const index = Math.min(pool.length - 1, Math.floor(api.probe * pool.length));
    const length = pool[index];
    const segments = Math.min(1000, length - 1);
    const points = M.conformation(segments, (11 + 887 * index + 31 * length) >>> 0);
    const phi = t * .44;
    const projected = points.map(([a, b, c]) => [a * Math.cos(phi) + c * Math.sin(phi), b + .22 * c]);
    const xs = projected.map(p => p[0]);
    const ys = projected.map(p => p[1]);
    const spanX = Math.max(...xs) - Math.min(...xs);
    const spanY = Math.max(...ys) - Math.min(...ys);
    const centerX = Math.min(...xs) + spanX / 2;
    const centerY = Math.min(...ys) + spanY / 2;
    const scale = Math.min(.68 * R / Math.max(1, spanX), .98 * H / Math.max(1, spanY), 24);
    const chart = projected.map(([a, b]) => [x + (a - centerX) * scale, (b - centerY) * scale]);
    const color = fromProducts ? ice : warm;
    glow(x, 0, Math.min(R * .33, H * .65), color + '28');
    trace(api, chart, color + '35', 7);
    trace(api, chart, color, 1.65);
    for (let i = 0; i < chart.length; i += Math.max(1, Math.ceil(chart.length / 28))) {
      oval(...chart[i], 2.3, 2.3, paper, true);
    }
    const point = chart[chart.length - 1];
    oval(...point, 3.4, 3.4, fromProducts ? lavender : warm, true);
    const labelText = fromProducts ? tr('死链', 'Dead chain') : tr('活链', 'Live chain');
    label(x, H * .69, labelText + '  DP ' + length + '  ·  ⟨Rₑ²⟩/b² ' + (length - 1), paper, 10);
  }

  function drawNetwork(api, x) {
    const { R, H, t, tr, label, line, oval, glow } = api;
    const net = M.network(9, api.probe, 48576);
    const positions = Array.from({ length: 9 }, (_, i) => [
      x + (i % 3 - 1) * R * .28 + R * .028 * Math.sin(31 * i),
      (Math.floor(i / 3) - 1) * H * .37 + H * .065 * Math.cos(19 * i),
    ]);
    net.links.forEach(([a, b]) => {
      line(...positions[a], ...positions[b], lavender + (net.components[a] === net.cluster ? '77' : '35'));
    });
    positions.forEach(([cx, cy], i) => {
      const connected = net.components[i] === net.cluster && net.largest > 1;
      const color = connected ? warm : ice;
      if (connected) glow(cx, cy, 12, warm + '35');
      const points = Array.from({ length: 13 }, (_, k) => [
        cx + (k - 6) * 1.5,
        cy + 4 * Math.sin(k * .95 + i * 5 + t * .7),
      ]);
      trace(api, points, color, 1.8);
      oval(cx, cy, 1.8, 1.8, paper, true);
    });
    label(x, H * .69, 'p ' + api.probe.toFixed(2) + '  ·  ' + tr('最大簇', 'Largest cluster') + ' ' + net.largest + '/9', paper, 10);
  }

  function drawDistribution(api) {
    const { s, R, H, ctx, line, label, tr } = api;
    const x0 = R * .03;
    const x1 = R * .94;
    const y = H * .35;
    const h = H * .84;
    const barWidth = (x1 - x0) / 6;
    label((x0 + x1) / 2, -H * .81, tr('死链链长分布', 'Dead-chain DP'), ice, 11);
    for (const fraction of [0, .5, 1]) {
      line(x0, y - h * fraction, x1, y - h * fraction, paper + '2b');
    }
    const names = ['1', '5', '10', '20', '40', '80+'];
    s.polymer.bins.forEach((count, i) => {
      const value = count / (s.polymer.count || 1);
      const x = x0 + i * barWidth;
      const color = i < 1 ? lavender : ice;
      const gradient = ctx.createLinearGradient(x, y - h, x, y);
      gradient.addColorStop(0, color);
      gradient.addColorStop(1, color + '55');
      ctx.fillStyle = gradient;
      ctx.fillRect(x + 2, y - h * value, barWidth - 4, h * value);
      label(x + barWidth / 2, y + 12, names[i], paper + 'c0', Math.min(10, barWidth / 2.4));
    });
    if (s.stats.count) {
      label((x0 + x1) / 2, H * .69, 'DPₙ ' + s.stats.dpNumber.toFixed(1) + '  ·  Đ ' + s.stats.dispersity.toFixed(2) + '  ·  n ' + s.stats.count, paper, 10);
    } else {
      label((x0 + x1) / 2, H * .69, tr('等待生成死链', 'Waiting for products'), paper, 10);
    }
  }

  function drawPolymer(api) {
    const { s, R, H, label, line, glow, oval, tr } = api;
    const left = -R * .51;
    line(-R * .03, -H * .73, -R * .03, H * .58, paper + '25');
    label(left, -H * .81, s.view ? tr('独立交联模型', 'Random bridges') : tr('理想链构象', 'Ideal-chain coil'), warm, 11);
    if (s.view) drawNetwork(api, left);
    else drawCoil(api, left);
    drawDistribution(api);
    const names = [tr('引发', 'Initiate'), tr('增长', 'Propagate'), tr('转移', 'Transfer'), tr('终止', 'Terminate')];
    names.forEach((name, i) => {
      const x = R * (.47 * i - .70);
      const y = H * .90;
      const active = s.polymer.last === i && s.polymer.time - s.lastEventAt < 2.75;
      if (active) glow(x - 20, y - 3, 12, eventColors[i] + '7a');
      oval(x - 20, y - 3, 2, 2, eventColors[i], true);
      label(x + 8, y, name, active ? paper : eventColors[i] + 'b8', 9);
    });
  }

  const polymer = {
    init() {
      const result = M.createPolymer();
      return {
        initiation: 1.4, propagation: 2.5, transfer: 1.5, termination: .26,
        view: false, polymer: result, stats: M.polymerStats(result),
        seed: 7319, rateSignature: '', accumulator: 0, lastEventAt: 0,
      };
    },
    controls(api) {
      const { range, button, s, tr } = api;
      range('initiation', tr('引发通量 / s⁻¹', 'Initiation flux / s⁻¹'), .1, 4, .1);
      range('propagation', tr('增长频率 / s⁻¹', 'Propagation rate / s⁻¹'), .5, 12, .1);
      range('transfer', tr('转移频率 / s⁻¹', 'Transfer rate / s⁻¹'), 0, 4, .05);
      range('termination', tr('链对终止频率 / s⁻¹', 'Pair termination / s⁻¹'), .04, 2, .01);
      button(s.view ? tr('查看理想链', 'Show ideal chain') : tr('查看交联', 'Show bridges'), () => { s.view = !s.view; }, s.view);
    },
    update: polymerAdvance,
    draw: drawPolymer,
    info({ s, tr }) {
      return tr('活链', 'Live chains') + ' ' + s.polymer.active.length + '  ·  ' +
        tr('完成', 'Products') + ' ' + s.stats.count + (s.stats.count ? '  ·  DPₙ ' + s.stats.dpNumber.toFixed(1) : '');
    },
    hint({ s, tr }) {
      if (s.view) return tr('移动探针调节桥接概率。积累至少 16 条死链，并使 DPₙ ≥ 5。', 'Move the probe to vary the bridge probability. Collect at least 16 dead chains with DPₙ ≥ 5.');
      return tr('调节增长或转移。在至少 16 条死链中达到 DPₙ ≥ 5。', 'Adjust propagation or transfer. Reach DPₙ ≥ 5 across at least 16 dead chains.');
    },
    complete({ s }) {
      return s.stats.count >= 16 && s.stats.dpNumber >= dpTarget;
    },
    notes({ tr }) {
      return [
        tr('自由基聚合的事件与链长', 'Radical events and chain length'),
        'aᵢ = Jᵢ, aₚ = kₚ′r, aₜᵣ = kₜᵣ′r, aₜ = kₜ′r(r−1)/2 · DPₙ = ΣnᵢNᵢ/Σnᵢ',
        tr('恒定单体浓度。转移后立即再引发。两条随机活链以偶合方式终止。', 'Constant monomer concentration. Transfer immediately reinitiates. Termination combines two randomly selected live chains.'),
        tr('柱状图标签为各组下界。链构象采用自由连接模型。随机桥接仅展示有限链簇。', 'Histogram labels are lower bin bounds. Conformations use freely jointed chains. Independent random bridges illustrate finite connectivity.'),
      ];
    },
  };

  function defectLattice(api, left, right, top, bottom) {
    const { s, t, H, line, oval, glow, label, tr } = api;
    const columns = Math.min(25, Math.max(14, Math.floor((right - left) / 8)));
    const rows = Math.min(12, Math.max(7, Math.floor((bottom - top) / 9)));
    const dx = (right - left) / (columns - 1);
    const dy = (bottom - top) / (rows - 1);
    const rng = M.seeded(618405);
    const boundaries = Array.from({ length: Math.ceil(3 * s.grain) }, (_, i) => i);
    const boundaryAt = (i, fraction) => left + (right - left) * (
      (i + 1) / (boundaries.length + 1) + .034 * Math.sin(fraction * 6.9 + i * 2) + .055 * fraction
    );
    const points = [];
    for (let row = 0; row < rows; row++) {
      const y = top + row * dy;
      for (let col = 0; col < columns; col++) {
        const nominalX = left + col * dx;
        const fraction = row / (rows - 1);
        const grainIndex = boundaries.filter(i => nominalX > boundaryAt(i, fraction)).length;
        const adjacent = boundaries.some(i => Math.abs(nominalX - boundaryAt(i, fraction)) < dx * .45);
        const value = rng();
        const x = nominalX + (grainIndex % 2 ? .23 * dx * Math.sin(1.3 * row) : 0);
        const kind = value < s.vacancy ? 'vacancy' : value < s.vacancy + s.impurity ? 'impurity' : 'host';
        points.push({ x, y, kind, grainIndex, adjacent });
      }
    }

    points.forEach((point, i) => {
      for (const offset of [1, columns]) {
        if (offset === 1 && (i + 1) % columns === 0) continue;
        const neighbor = points[i + offset];
        if (!neighbor || point.grainIndex !== neighbor.grainIndex) continue;
        const occupied = point.kind !== 'vacancy' && neighbor.kind !== 'vacancy';
        line(point.x, point.y, neighbor.x, neighbor.y, ice + (occupied ? '35' : '12'));
      }
    });
    boundaries.forEach(i => {
      const path = Array.from({ length: 21 }, (_, j) => [boundaryAt(i, j / 20), top + (bottom - top) * j / 20]);
      trace(api, path, lavender + '2d', 9);
      trace(api, path, lavender + 'ad', 1.25);
      const fraction = ((t * (.18 + .14 * s.grain) + i / 3) % 1 + 1) % 1;
      const x = boundaryAt(i, fraction);
      const y = top + (bottom - top) * fraction;
      glow(x, y, 12, lavender + 'a0');
      oval(x, y, 2.5, 2.5, lavender, true);
    });
    points.forEach(({ x, y, kind, adjacent }) => {
      if (kind === 'vacancy') {
        oval(x, y, 4, 4, warm);
        return;
      }
      if (kind === 'impurity') glow(x, y, 9, coral + '56');
      const radius = kind === 'impurity' ? 3.4 : adjacent ? 2 : 1.6;
      oval(x, y, radius, radius, kind === 'impurity' ? coral : ice + (adjacent ? 'd0' : 'a0'), true);
    });

    const vacancies = points.filter(point => point.kind === 'vacancy');
    const probeX = left + (right - left) * api.probe;
    const row = points[Math.floor(rows / 2) * columns];
    const selected = (vacancies.length ? vacancies : points).reduce((nearest, point) => {
      const distance = candidate => Math.hypot(candidate.x - probeX, .25 * (candidate.y - row.y));
      return distance(point) < distance(nearest) ? point : nearest;
    });
    const accent = selected.kind === 'vacancy' ? warm : selected.kind === 'impurity' ? coral : ice;
    oval(selected.x, selected.y, 7, 7, accent + 'd0');
    if (selected.kind === 'vacancy') {
      const host = points.find(point => point.kind === 'host' && point.grainIndex === selected.grainIndex &&
        Math.hypot(point.x - selected.x, point.y - selected.y) <= Math.max(dx, dy) * 1.14);
      if (host) {
        const phase = (t * .65) % 1;
        const x = host.x + (selected.x - host.x) * phase;
        const y = host.y + (selected.y - host.y) * phase - Math.sin(Math.PI * phase) * 5;
        line(host.x, host.y, selected.x, selected.y, warm + '8c', 1.5);
        glow(x, y, 9, warm + '9a');
        oval(x, y, 2.9, 2.9, paper, true);
      }
    }
    const legend = [[warm, tr('空位', 'Vacancy')], [coral, tr('杂质', 'Solute')], [lavender, tr('晶界', 'Boundary')]];
    legend.forEach(([color, text], i) => {
      const x = left + (right - left) * (i / 3 + .16);
      label(x, H * .78, text, color, 9);
    });
  }

  function drawMaterial(api) {
    const { s, R, H, tr, label, line } = api;
    const left = -R * .92;
    const right = -R * .08;
    label((left + right) / 2, -H * .81, tr('二维晶格示意', '2D lattice schematic'), warm, 11);
    defectLattice(api, left, right, -H * .58, H * .56);
    const a = R * .11;
    const b = R * .92;
    const mid = (a + b) / 2;
    label(mid, -H * .81, tr('归一化性能', 'Normalized properties'), ice, 11);
    const g = s.metrics;
    function bar(y, value, max, goal, name, parts) {
      const length = b - a;
      label(mid, y - 12, name + '  ' + value.toFixed(2), paper, 11);
      line(a, y, b, y, paper + '28', 7);
      let start = a;
      for (const [contribution, color] of parts) {
        const width = length * contribution / max;
        if (width > 0) line(start, y, start + width, y, color, 7);
        start += width;
      }
      const targetX = a + length * goal / max;
      line(targetX, y - 6, targetX, y + 6, paper + 'e5', 1);
      label(targetX, y + 17, goal.toFixed(2), paper + 'b6', 9);
    }
    bar(-H * .33, g.diffusion, 4, diffusionTarget, tr('输运', 'Transport') + ' D/D₀', [[g.bulk, ice], [g.boundary, lavender]]);
    bar(H * .29, g.strength, 1.8, strengthTarget, tr('强度', 'Strength') + ' σ/σ₀', [[g.strength, warm]]);
    label(mid, H * .79, tr('体相', 'Bulk') + ' ' + g.bulk.toFixed(2) + '  ·  ' + tr('晶界', 'GB') + ' ' + g.boundary.toFixed(2), lavender, 9);
  }

  const defects = {
    init() {
      const initial = { vacancy: .008, impurity: .018, grain: .10 };
      return { ...initial, metrics: M.material(initial) };
    },
    controls({ range, tr }) {
      range('vacancy', tr('空位比例', 'Vacancy fraction'), 0, .03, .001);
      range('impurity', tr('置换杂质比例', 'Substitutional solute fraction'), 0, .08, .001);
      range('grain', tr('晶粒尺寸倒数 / μm⁻¹', 'Inverse grain size / μm⁻¹'), 0, 1, .01);
    },
    update({ s }) {
      s.metrics = M.material(s);
    },
    draw: drawMaterial,
    info({ s, tr }) {
      return tr('体相扩散', 'Bulk diffusion') + ' ' + s.metrics.bulk.toFixed(2) + '  ·  ' +
        tr('晶界扩散', 'Boundary diffusion') + ' ' + s.metrics.boundary.toFixed(2) + '  ·  σ/σ₀ ' + s.metrics.strength.toFixed(2);
    },
    hint({ tr }) {
      return tr('调节三种缺陷，同时达到 D/D₀ ≥ 1.50 和 σ/σ₀ ≥ 1.45。', 'Tune the defects to reach both D/D₀ ≥ 1.50 and σ/σ₀ ≥ 1.45.');
    },
    complete({ s }) {
      return s.metrics.diffusion >= diffusionTarget && s.metrics.strength >= strengthTarget;
    },
    notes({ tr }) {
      return [
        tr('同一组缺陷，两种材料性能', 'Two properties of a defective solid'),
        'D/D₀ = (1−f)(cᵥ/0.01)/(1+20cₛ) + 800f · σ/σ₀ = 1+0.40√g+0.22√(cₛ/0.04)−4cᵥ',
        tr('温度固定。f = δ/d，δ = 1 nm。晶界与体相在平行路径近似下贡献输运。g = (1/d)/(1 μm⁻¹)。', 'Fixed temperature. f = δ/d with δ = 1 nm. Grain boundaries and bulk conduct along parallel paths. g = (1/d)/(1 μm⁻¹).'),
        tr('参数为示例值。强度用 Hall–Petch 与固溶强化趋势，加上假设的空位软化项。晶格仅示意缺陷类型。', 'Coefficients are illustrative. Strength combines Hall–Petch and solid-solution trends with assumed vacancy softening. The lattice sketches defect types.'),
      ];
    },
  };

  root.CFAssemblyChapters = { 8: polymer, 9: defects };
})(globalThis);
