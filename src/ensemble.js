/* Interactive stages 04–07. All numerical models live in models/ensemble.js. */
((root) => {
  'use strict';

  const m = root.CFEnsemble;
  const ice = '#83e3e0', warm = '#ffcf85', violet = '#c9aeff';
  const coral = '#f49069', paper = '#ebf6fa', grid = '#c5e7ee48';
  const mix = (a, b, p) => a + (b - a) * p;
  const percent = value => Math.round(100 * value) + '%';
  const ligand = s => m.ligandField(s.geometry, s.splitting, s.pairing);
  const thermal = api => ligand(api.all[4] || field.init());
  const phaseTemperature = api => api.all[5]?.temperature ?? 300;
  const speed = s => m.kinetics(s.temperature, s.barrier, s.catalyst);
  function thermalTarget(states) {
    const cold = m.canonical(states, 50).probability[0];
    const hot = m.canonical(states, 1800).probability[0];
    const best = (cold - 0.5) * (hot - 0.5) <= 0
      ? 0.5 : Math.max(Math.min(cold, 1 - cold), Math.min(hot, 1 - hot));
    return 0.8 * best;
  }

  function curve(api, count, point, color, width = 1) {
    const ctx = api.ctx;
    ctx.beginPath();
    for (let i = 0; i <= count; i++) {
      const [x, y] = point(i / count);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }

  function dot(api, x, y, radius, color, bright = false) {
    if (bright) api.glow(x, y, radius * 4, color + '72');
    api.oval(x, y, radius, radius, color, true);
  }

  function meter(api, x, y, span, amount, color, width = 5) {
    api.line(x, y, x + span, y, grid, width);
    api.line(x, y, x + span * amount, y, color, width);
  }

  const field = {
    init: () => ({ geometry: 'oct', splitting: 17, pairing: 23, seen: 0 }),
    controls(api) {
      const { s, tr } = api;
      api.button(tr('八面体', 'Octahedral'), () => { s.geometry = 'oct'; }, s.geometry === 'oct');
      api.button(tr('四面体', 'Tetrahedral'), () => { s.geometry = 'tet'; }, s.geometry === 'tet');
      api.range('splitting', tr('分裂 Δ / kJ·mol⁻¹', 'Splitting Δ / kJ·mol⁻¹'), 5, 45, 1);
      api.range('pairing', tr('成对能 P / kJ·mol⁻¹', 'Pairing P / kJ·mol⁻¹'), 5, 45, 1);
    },
    update({ s }) {
      const { ground } = ligand(s);
      if (ground !== null) s.seen |= 1 << ground;
    },
    draw(api) {
      const { s, t, R, H, tr, probe } = api;
      const { states, ground } = ligand(s);
      const oct = s.geometry === 'oct';
      const size = Math.min(H * 0.61, R * 0.31);
      const cx = -R * 0.61, cy = -H * 0.09;
      const ligands = oct
        ? [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]
        : [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]].map(v => v.map(n => n / Math.sqrt(3)));
      const angle = 0.42 + probe * 1.4 + t * 0.23;
      const vertices = ligands.map(([x, y, z]) => {
        const a = x * Math.cos(angle) + z * Math.sin(angle);
        const b = z * Math.cos(angle) - x * Math.sin(angle);
        return [cx + size * a, cy + size * (y * 0.84 - b * 0.54), b];
      }).sort((a, b) => a[2] - b[2]);
      api.oval(cx, cy + size * 0.12, size * 1.1, size * 0.37, grid, false, -0.2);
      for (let i = 0; i < vertices.length; i++) {
        const [x, y, depth] = vertices[i];
        for (const other of vertices.slice(i + 1)) {
          if (!oct || Math.abs(x - cx + other[0] - cx) > 0.01 || Math.abs(y - cy + other[1] - cy) > 0.01) {
            api.line(x, y, other[0], other[1], grid);
          }
        }
        api.line(cx, cy, x, y, depth < 0 ? grid : ice, 1.3);
      }
      dot(api, cx, cy, 5, warm, true);
      for (const [x, y, depth] of vertices) dot(api, x, y, 3.8 + depth * 1.3, ice, depth > 0);
      api.label(cx, H * 0.73, oct ? 'Oₕ' : 'Tᵈ', ice);

      const relativeSplitting = s.splitting / 45;
      const font = Math.min(13, R / 17, H / 6);
      const mode = ground === null ? tr('能量相等', 'Energy tie') :
        ground === 0 ? tr('较低自旋更稳定', 'Lower spin favored') : tr('高自旋更稳定', 'High spin favored');
      api.label(R * 0.35, -H * 0.81, mode, warm, font);
      for (let i = 0; i < states.length; i++) {
        const x = R * (i === 0 ? 0.035 : 0.65);
        const st = states[i];
        const color = ground === i ? warm : ice;
        const upper = -H * (0.16 + 0.20 * relativeSplitting);
        const lower = H * (0.18 + 0.24 * relativeSplitting);
        const startUpper = oct ? 3 : 2;
        api.label(x, -H * 0.55, i === 0 ? tr('较低自旋', 'Lower spin') : tr('高自旋', 'High spin'), color, font);
        for (let row = 0; row < 2; row++) {
          const start = row ? startUpper : 0;
          const end = row ? 5 : startUpper;
          const spread = Math.min(25, R * 0.15);
          const y = row ? upper : lower;
          for (let n = start; n < end; n++) {
            const lane = x + spread * (n - (start + end - 1) / 2);
            api.line(lane - spread * 0.4, y, lane + spread * 0.4, y, color, 2);
            if (st.occupation[n]) api.label(lane, y - 3, st.occupation[n] === 2 ? '↑↓' : '↑', paper, font);
          }
        }
        api.label(x, H * 0.64, 'S = ' + st.spin + '   E = ' + st.energy.toFixed(1), paper, font);
        api.label(x, H * 0.83, (oct ? 't₂g → e_g' : 'e → t₂') + '   ·   g = ' + st.degeneracy, color, font);
      }
    },
    info({ s, tr }) {
      return tr('高自旋减较低自旋', 'High minus lower spin') + '   ΔE = ' + ligand(s).gap.toFixed(1) + ' kJ/mol';
    },
    hint: ({ tr }) => tr('调整 Δ 与 P，让两种自旋态先后成为基态。', 'Change Δ and P until each spin state has been the ground state.'),
    complete: ({ s }) => s.seen === 3,
    notes: ({ tr }) => [
      tr('理想 d⁶ 配体场', 'Ideal d⁶ ligand field'),
      'E = Σ nᵢεᵢ + Npair P   ·   ΔE(Oₕ) = 2(Δ−P)   ·   ΔE(Tᵈ) = Δ−P',
      tr('轨道能量以重心为零点。Δ 为所选几何的分裂，P 为每对电子的简化代价。每种占据取最大自旋。', 'Orbital energies use the barycenter as zero. Δ belongs to the selected geometry. P is the cost per pair. Each occupation uses maximal spin.'),
      tr('仅比较两组占据，忽略其他项、共价性、振动和自旋轨道耦合。四面体的较低自旋态仍有两颗未成对电子。', 'Two occupations are compared. Other terms, covalency, vibrations and spin–orbit coupling are omitted. The lower-spin tetrahedral state still has two unpaired electrons.'),
    ],
  };

  const ensemble = {
    init: () => ({ temperature: 150, view: 'population', populated: false }),
    controls(api) {
      const { s, tr } = api;
      api.range('temperature', tr('温度 / K', 'Temperature / K'), 50, 1800, 10);
      api.button(tr('布居曲线', 'Population'), () => { s.view = 'population'; }, s.view === 'population');
      api.button(tr('熵曲线', 'Entropy'), () => { s.view = 'entropy'; }, s.view === 'entropy');
    },
    update(api) {
      const lf = thermal(api);
      const sample = m.canonical(lf.states, api.s.temperature);
      api.s.populated ||= api.s.temperature !== 150
        && Math.min(...sample.probability) >= thermalTarget(lf.states);
    },
    draw(api) {
      const { s, R, H, tr, probe } = api;
      const lf = thermal(api);
      const sample = m.canonical(lf.states, s.temperature);
      const font = Math.min(13, R / 15);
      const colors = [ice, violet], x1 = -R * 0.89, span = R * 0.65;
      const maxEntropy = m.R * Math.log(lf.states.reduce((sum, st) => sum + st.degeneracy, 0));
      const labels = [tr('较低自旋', 'Lower spin'), tr('高自旋', 'High spin')];
      for (let i = 0; i < 2; i++) {
        const y = H * (-0.44 + i * 0.52);
        api.label(x1 + span / 2, y - 12, labels[i] + '  ' + percent(sample.probability[i]), colors[i], font);
        meter(api, x1, y, span, sample.probability[i], colors[i], 8);
        api.label(x1 + span / 2, y + 19, 'S = ' + lf.states[i].spin + '    g = ' + lf.states[i].degeneracy, paper, font);
      }
      api.label(x1 + span / 2, H * 0.73, 'Z₀ = ' + sample.partition.toFixed(3), warm, font);
      const left = -0.07 * R, right = 0.95 * R, top = -0.58 * H, base = 0.52 * H;
      const x = p => mix(left, right, p);
      const y = p => mix(base, top, p);
      const at = p => m.canonical(lf.states, 50 + 1750 * p);
      api.line(left, base, right, base, grid);
      api.line(left, base, left, top, grid);
      api.line(left, y(0.5), right, y(0.5), grid, 0.7);
      const plot = s.view === 'entropy'
        ? [[value => value.entropy / maxEntropy, warm]]
        : colors.map((color, i) => [value => value.probability[i], color]);
      const now = (s.temperature - 50) / 1750;
      for (const [value, color] of plot) {
        curve(api, 64, p => [x(p), y(value(at(p)))], color, 2);
        dot(api, x(now), y(value(sample)), 4, color, true);
      }
      api.line(x(now), top, x(now), base, paper + '66');
      if (Math.abs(probe - now) > 0.04) {
        api.line(x(probe), top, x(probe), base, grid);
        for (const [value, color] of plot) dot(api, x(probe), y(value(at(probe))), 2.5, color);
      }
      api.label((left + right) / 2, -H * 0.79,
        s.view === 'entropy' ? tr('熵 / 高温极限', 'Entropy / high-T limit') : tr('自旋态布居', 'Spin-state populations'), paper, font);
      api.label(left + 9, base + 17, '50', paper, font);
      api.label(right - 15, base + 17, '1800 K', paper, font);
    },
    info(api) {
      const { states } = thermal(api);
      const sample = m.canonical(states, api.s.temperature);
      const goal = thermalTarget(states);
      return 'T = ' + api.s.temperature + ' K   ·   S = ' + (sample.entropy * 1000).toFixed(2) + ' J/(mol K)'
        + '   ·   ' + api.tr('低布居目标', 'Minority target') + ' ' + (100 * goal).toFixed(2) + '%';
    },
    hint: ({ tr }) => tr('调整温度，使较少占据的流形达到目标布居。', 'Adjust temperature until the less-populated manifold reaches its target.'),
    complete: ({ s }) => s.populated,
    notes: ({ tr }) => [
      tr('两组自旋流形的正则系综', 'Canonical ensemble of two spin manifolds'),
      'Z₀ = Σ gᵢ exp[−(Eᵢ−E₀)/(RT)]   ·   pᵢ = gᵢ exp[−(Eᵢ−E₀)/(RT)] / Z₀   ·   S/R = ln Z₀ + (⟨E⟩−E₀)/(RT)',
      tr('能量与简并度继承自上一章的配体场模型。E₀ 是最低能量。每组流形内部的微观状态等概率。', 'Energies and degeneracies come from the ligand-field model in the previous chapter. E₀ is the lowest energy. Microstates within a manifold are equiprobable.'),
      tr('温度变化表示不同平衡分布。振动、构型等未纳入此熵，实际配合物的热力学可能不同。', 'Each temperature represents a separate equilibrium. The entropy omits other contributions such as vibrations and conformations.'),
    ],
  };

  const phase = {
    init: () => ({ scale: 9, gamma: 10, driving: 10, ratio: 0, running: false, result: 0, advance: 0 }),
    controls(api) {
      const { s, tr } = api;
      api.range('scale', tr('能景标度 / kJ·mol⁻¹', 'Landscape scale / kJ·mol⁻¹'), 5, 18, 0.5);
      api.range('gamma', tr('界面能 γ / mJ·m⁻²', 'Interface γ / mJ·m⁻²'), 4, 24, 1);
      api.range('driving', tr('体相驱动力 / MJ·m⁻³', 'Bulk driving / MJ·m⁻³'), 5, 18, 1);
      api.button(tr('释放探针位置的晶核', 'Release seed at probe'), () => {
        s.ratio = 1.65 * api.probe;
        s.seedRadius = s.ratio * m.nucleus(0, s.gamma, s.driving).critical;
        s.running = true;
        s.advance = 0;
      }, false);
    },
    update({ s }, dt) {
      if (!s.running) return;
      const critical = m.nucleus(0, s.gamma, s.driving).critical;
      s.ratio = m.relaxSeed(Math.min(1.7, s.seedRadius / critical), Math.min(0.15, dt) * 1.55);
      s.seedRadius = critical * s.ratio;
      if (s.ratio > 1.03) s.advance = Math.min(1, s.advance + dt * 0.5);
      if (s.ratio <= 0.035) {
        s.result |= 1;
        s.running = false;
      }
      if (s.ratio >= 1.66 && s.advance >= 1) {
        s.result |= 2;
        s.running = false;
      }
    },
    draw(api) {
      const { s, R, H, tr, probe } = api;
      const font = Math.min(13, R / 15);
      const project = (q, v) => {
        const energy = m.landscape(q, v, s.scale, -0.65 * s.scale);
        return [-R * 0.52 + R * (0.264 * q + 0.115 * v), H * (0.30 + 0.24 * v - 0.47 * energy / 18)];
      };
      for (let j = 0; j <= 12; j++) {
        const v = -1 + j / 6;
        curve(api, 32, p => project(mix(-1.32, 1.32, p), v), ice + (j === 6 ? 'ed' : '60'), j === 6 ? 1.8 : 0.8);
      }
      for (let j = 0; j <= 16; j++) {
        const q = mix(-1.32, 1.32, j / 16);
        curve(api, 16, p => project(q, mix(-1, 1, p)), violet + '60', 0.8);
      }
      const a = project(-1, 0), b = project(1, 0), saddle = project(-0.65 * 3 / 16, 0);
      dot(api, ...a, 3.2, ice);
      dot(api, ...b, 3.2, violet);
      dot(api, ...saddle, 3, coral);
      dot(api, ...project(mix(-1, 1, s.advance), 0), 4.8, warm, true);
      api.label(-R * 0.53, -H * 0.80, tr('自由能面 G(q, v)', 'Free energy G(q, v)'), paper, font);
      api.label(-R * 0.53, H * 0.84, tr('亚稳  →  稳定', 'Metastable → stable'), paper, font);

      const x0 = R * 0.135, x1 = R * 0.95, top = -H * 0.64, bottom = H * 0.62;
      const temperature = phaseTemperature(api);
      const reference = m.nucleus(0, s.gamma, s.driving, temperature);
      const ordinate = ratio => m.nucleus(ratio * reference.critical, s.gamma, s.driving, temperature).total / reference.barrier;
      const x = u => mix(x0, x1, u / 1.7);
      const y = z => mix(bottom, top, (z + 1.3) / 2.55);
      api.line(x0, y(0), x1, y(0), grid);
      api.line(x0, bottom, x0, top, grid);
      api.line(x(1), top, x(1), bottom, warm + '75');
      curve(api, 48, p => [x(1.7 * p), y(ordinate(1.7 * p))], ice, 2);
      const rProbe = 1.65 * probe;
      api.line(x(rProbe), top, x(rProbe), bottom, paper + '62');
      dot(api, x(rProbe), y(ordinate(rProbe)), 3, paper);
      dot(api, x(s.ratio), y(ordinate(s.ratio)), 4.2, warm, true);
      api.label((x0 + x1) / 2, -H * 0.81, 'ΔG(r) / ΔG*', paper, font);
      api.label(x(1), bottom + Math.min(15, H * 0.34), 'r* ' + reference.critical.toFixed(1) + ' nm', warm, font);
      api.label(x1 - 5, bottom + Math.min(15, H * 0.34), 'r', paper, font);
    },
    info(api) {
      const { s, probe } = api;
      const temperature = phaseTemperature(api);
      const ref = m.nucleus(0, s.gamma, s.driving, temperature);
      const p = m.nucleus(1.65 * probe * ref.critical, s.gamma, s.driving, temperature);
      return 'r* = ' + ref.critical.toFixed(2) + ' nm   ·   ΔG* = ' + ref.barrier.toFixed(1) + ' kBT'
        + '   ·   ΔGγ / ΔGᵥ = ' + p.surface.toFixed(1) + ' / ' + p.bulk.toFixed(1) + ' kBT @ ' + temperature + ' K';
    },
    hint: ({ tr }) => tr('在 r* 两侧各释放一个晶核，观察收缩与长大。', 'Release one seed on each side of r* and watch them shrink or grow.'),
    complete: ({ s }) => s.result === 3,
    notes: ({ tr }) => [
      tr('亚稳态与球形均相成核', 'Metastability and spherical homogeneous nucleation'),
      'G(q,v) = A[(q²−1)² + 0.7v²] + b(3q−q³)/4   ·   ΔG(r) = 4πγr² − (4π/3)Δgᵥr³   ·   r* = 2γ/Δgᵥ',
      tr('左侧为独立的无量纲坐标示意，能量以 kJ/mol 表示。右侧继承上一章的温度，界面能各向同性，Δgᵥ 为正。', 'The left schematic uses dimensionless coordinates and molar energy. The right model takes temperature from the previous chapter and uses isotropic interfacial tension and positive bulk driving.'),
      tr('释放由探针指定的种子，无量纲时间下沿自由能下降。跨阱动画只示意超临界长大。忽略随机越垒、扩散场与曲率修正。', 'A prepared seed relaxes downhill in dimensionless time. The basin-to-basin animation illustrates supercritical growth. Thermal fluctuations, diffusion fields and curvature corrections are omitted.'),
    ],
  };

  const pathways = {
    init: () => ({ temperature: 420, barrier: 17, catalyst: false, time: 0, compared: false }),
    controls(api) {
      const { s, tr } = api;
      api.range('temperature', tr('温度 / K', 'Temperature / K'), 250, 650, 10);
      api.range('barrier', tr('C 势垒 / kJ·mol⁻¹', 'C barrier / kJ·mol⁻¹'), 14, 28, 0.5);
      api.button(tr('催化 A ⇌ B', 'Catalyze A ⇌ B'), () => {
        s.catalyst = !s.catalyst;
        s.compared = true;
        s.time = 0;
      }, s.catalyst);
      api.button(tr('从纯 A 重启', 'Restart from pure A'), () => { s.time = 0; }, false);
    },
    update({ s }, dt) {
      if (s.previousTemperature !== s.temperature || s.previousBarrier !== s.barrier) {
        s.time = 0;
        s.previousTemperature = s.temperature;
        s.previousBarrier = s.barrier;
      }
      s.time = Math.min(12, s.time + dt);
    },
    draw(api) {
      const { s, R, H, tr, probe } = api;
      const k = speed(s);
      const font = Math.min(13, R / 15);
      const profiles = [ice, violet];
      const xLeft = -R * 0.95, xRight = -R * 0.12;
      const x = p => mix(xLeft, xRight, p);
      const y = e => H * (0.51 - 0.034 * e);
      api.line(xLeft, y(0), xRight, y(0), grid);
      for (let i = 0; i < 2; i++) {
        const peakAt = i === 0 ? 0.39 : 0.63;
        const profile = (p, barrier) => {
          const q = p <= peakAt ? p / peakAt : (1 - p) / (1 - peakAt);
          const weight = q * q * (3 - 2 * q);
          return mix(p <= peakAt ? 0 : k.energy[i + 1], barrier, weight);
        };
        if (i === 0 && s.catalyst) {
          curve(api, 42, p => [x(p), y(profile(p, 20))], profiles[i] + '4a');
        }
        curve(api, 42, p => [x(p), y(profile(p, k.barriers[i]))], profiles[i], 2);
        dot(api, x(peakAt), y(k.barriers[i]), 3, profiles[i], true);
        dot(api, x(1), y(k.energy[i + 1]), 3, profiles[i]);
        api.label(x(1) - 6, y(k.energy[i + 1]) + (i === 0 ? 13 : -7), i === 0 ? 'B' : 'C', profiles[i], font);
      }
      dot(api, x(0), y(0), 3, warm);
      api.label(x(0) + 4, y(0) + 16, 'A', warm, font);
      api.label((xLeft + xRight) / 2, -H * 0.79, tr('路径能量 / kJ·mol⁻¹', 'Path energy / kJ·mol⁻¹'), paper, font);

      const plotX = p => mix(0.10 * R, 0.96 * R, p);
      const plotY = p => mix(0.61 * H, -0.55 * H, p);
      api.line(plotX(0), plotY(0), plotX(1), plotY(0), grid);
      api.line(plotX(0), plotY(0), plotX(0), plotY(1), grid);
      for (const step of [0.25, 0.5, 0.75]) api.line(plotX(0), plotY(step), plotX(1), plotY(step), grid, 0.7);
      const samples = Array.from({ length: 41 }, (_, i) => m.evolve(k, [1, 0, 0], i * 0.3));
      const cursor = Math.min(1, s.time / 12);
      const current = m.evolve(k, [1, 0, 0], s.time);
      const target = m.evolve(k, [1, 0, 0], 12 * probe);
      api.line(plotX(probe), plotY(0), plotX(probe), plotY(1), grid);
      for (const [i, color] of [warm, ...profiles].entries()) {
        api.line(plotX(0), plotY(k.equilibrium[i]), plotX(1), plotY(k.equilibrium[i]), color + '65');
        curve(api, 40, p => [plotX(p), plotY(samples[Math.round(p * 40)][i])], color, 2);
        dot(api, plotX(probe), plotY(target[i]), 2.4, color);
        dot(api, plotX(cursor), plotY(current[i]), 3.7, color, true);
        api.label(plotX(0.20 + 0.31 * i), H * 0.86, 'ABC'[i] + ' ' + percent(current[i]), color, font);
      }
      api.label(plotX(0.51), -H * 0.79, tr('布居随时间变化', 'Populations over time'), paper, font);
      api.label(plotX(1) - 11, plotY(0) + 13, '12 s', paper, font);
    },
    info({ s, tr }) {
      const k = speed(s);
      return tr('初始分流至 B', 'Initial branch to B') + ' ' + percent(k.selectivity) +
        '   ·   ' + tr('平衡 B', 'B at equilibrium') + ' ' + percent(k.equilibrium[1]);
    },
    hint: ({ tr }) => tr('切换催化，比较初始分流与平衡布居。', 'Toggle catalysis and compare initial branching with equilibrium populations.'),
    complete: ({ s }) => s.compared,
    notes: ({ tr }) => [
      tr('两条竞争可逆路径', 'Two competing reversible paths'),
      'kᵢⱼ = ν exp[−(E‡ᵢⱼ−Eᵢ)/(RT)]   ·   kᵢⱼ / kⱼᵢ = exp[−(Eⱼ−Eᵢ)/(RT)]   ·   fB(0) = kAB/(kAB+kAC)',
      tr('A、B、C 为均匀混合的一阶网络，E 分别为 0、−4、2 kJ/mol，共用 ν = 60 s⁻¹。催化同步降低 A ⇌ B 的正逆势垒。', 'The well-mixed first-order network uses energies 0, −4, and 2 kJ/mol and a shared prefactor ν = 60 s⁻¹. Catalysis lowers both barriers along A ⇌ B.'),
      tr('曲线从纯 A 开始。初始分流取初始通量比；平衡由端点能控制。路径形状用于示意，共用频率因子为简化近似。', 'The curves start from pure A. Initial branching is a flux ratio. Equilibrium depends on endpoint energies. Path shapes are schematic and the shared prefactor is a simplifying assumption.'),
    ],
  };

  root.CFEnsembleChapters = { 4: field, 5: ensemble, 6: phase, 7: pathways };
})(globalThis);
