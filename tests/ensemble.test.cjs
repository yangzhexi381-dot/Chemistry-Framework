const test = require('node:test');
const assert = require('node:assert/strict');
const m = require('../src/models/ensemble.js');
require('../src/ensemble.js');

function near(actual, expected, tolerance = 1e-10) {
  assert.ok(Math.abs(actual - expected) < tolerance, actual + ' vs ' + expected);
}

test('ideal d6 fields preserve the barycenter and recover analytic spin crossings', () => {
  for (const geometry of ['oct', 'tet']) {
    for (const splitting of [5, 20, 45]) {
      const result = m.ligandField(geometry, splitting, 20);
      const oct = geometry === 'oct';
      near(result.levels.reduce((sum, energy) => sum + energy), 0);
      near(result.gap, (oct ? 2 : 1) * (splitting - 20));
      assert.equal(result.ground, splitting === 20 ? null : Number(splitting < 20));
      assert.deepEqual(result.states.map(st => st.degeneracy), oct ? [1, 15] : [9, 10]);
      assert.deepEqual(result.states.map(st => st.spin), oct ? [0, 2] : [1, 2]);
      result.states.forEach(st => assert.equal(st.occupation.reduce((sum, n) => sum + n), 6));
    }
  }
});

test('canonical degeneracy, entropy and free energy respect the microstate counting', () => {
  const states = [{ energy: -4, degeneracy: 1 }, { energy: -4, degeneracy: 15 }];
  const value = m.canonical(states, 300);
  assert.deepEqual(value.probability, [1 / 16, 15 / 16]);
  near(value.partition, 16);
  near(value.entropy, m.R * Math.log(16));
  near(value.energy, -4);
  near(value.freeEnergy, value.energy - 300 * value.entropy);
  const cold = m.canonical([{ energy: -10000, degeneracy: 3 }, { energy: 10000, degeneracy: 5 }], 1);
  near(cold.probability[0], 1);
  near(cold.entropy, m.R * Math.log(3));
});

test('populations obey Boltzmann odds and thermodynamic entropy increases with T', () => {
  const { states } = m.ligandField('oct', 30, 18);
  const low = m.canonical(states, 250);
  const high = m.canonical(states, 700);
  near(high.probability[1] / high.probability[0], 15 * Math.exp(-24 / (700 * m.R)));
  assert.ok(high.entropy > low.entropy);
  assert.ok(high.energy > low.energy);
  const left = m.canonical(states, 699.98), right = m.canonical(states, 700.02);
  near(-(right.freeEnergy - left.freeEnergy) / 0.04, high.entropy, 1e-9);
});

test('free energy has two basins and a distinct saddle', () => {
  const scale = 9, bias = -0.65 * scale;
  const saddle = 3 * bias / (16 * scale);
  near(m.landscape(-1, 0, scale, bias), -bias / 2);
  near(m.landscape(1, 0, scale, bias), bias / 2);
  for (const q of [-1, 1, saddle]) {
    const center = m.landscape(q, 0, scale, bias);
    const left = m.landscape(q - 0.001, 0, scale, bias);
    const right = m.landscape(q + 0.001, 0, scale, bias);
    near((right - left) / 0.002, 0, 0.0001);
    assert.equal(center < Math.min(left, right), q !== saddle);
    assert.ok(center < m.landscape(q, 0.1, scale, bias));
  }
});

test('spherical nucleation admits an analytic critical radius and barrier', () => {
  const peak = m.nucleus(2, 10, 10);
  near(peak.critical, 2);
  near(peak.barrier, (16 * Math.PI / 3) * 10 ** 3 / 10 ** 2 / (1.380649e-23 * 300) * 1e-21);
  near(peak.total, peak.barrier);
  near(peak.total, peak.surface + peak.bulk);
  near(m.nucleus(3, 10, 10).total, 0);
  assert.ok(m.nucleus(1.9, 10, 10).total < peak.total);
  assert.ok(m.nucleus(2.1, 10, 10).total < peak.total);
  near(m.relaxSeed(1, 2), 1);
  near(m.relaxSeed(0.5, Math.log(3)), 0.25);
  near(m.relaxSeed(1.1, 0.1), m.relaxSeed(m.relaxSeed(1.1, 0.04), 0.06));
  assert.ok(m.relaxSeed(1.1, 0.1) > 1.1);
  assert.ok(m.relaxSeed(1.1, 0.1) < 1.7);
});

test('catalysis preserves equilibrium and detailed balance while changing branching', () => {
  for (const T of [250, 420, 650]) {
    const base = m.kinetics(T, 17, false);
    const catalyst = m.kinetics(T, 17, true);
    assert.deepEqual(catalyst.equilibrium, base.equilibrium);
    near(catalyst.forward[0] / base.forward[0], Math.exp(8 / (m.R * T)));
    near(catalyst.reverse[0] / base.reverse[0], Math.exp(8 / (m.R * T)));
    assert.ok(catalyst.selectivity > base.selectivity);
    for (const k of [base, catalyst]) {
      for (let i = 0; i < 2; i++) near(k.forward[i] * k.equilibrium[0], k.reverse[i] * k.equilibrium[i + 1]);
      const initial = [1, 0, 0];
      const first = m.evolve(k, initial, 1e-6);
      near(first[1] / 1e-6, k.forward[0], 0.0001);
      near(first[2] / 1e-6, k.forward[1], 0.0001);
      const a = m.evolve(k, initial, 3);
      const b = m.evolve(k, m.evolve(k, initial, 1), 2);
      a.forEach((value, i) => near(value, b[i]));
      near(a.reduce((sum, p) => sum + p), 1);
      assert.ok(a.every(p => p > 0 && p < 1));
      m.evolve(k, initial, 1e6).forEach((value, i) => near(value, k.equilibrium[i]));
    }
  }
});

test('invalid physical parameters are rejected', () => {
  for (const invoke of [
    () => m.ligandField('square', 20, 25),
    () => m.ligandField('oct', -1, 25),
    () => m.canonical([], 300),
    () => m.canonical([{ energy: 1, degeneracy: 0 }], 300),
    () => m.canonical([{ energy: 1, degeneracy: 1 }], 0),
    () => m.landscape(3, 0, 9, -5),
    () => m.nucleus(1, 0, 10),
    () => m.nucleus(1, 10, Infinity),
    () => m.relaxSeed(0.5, -1),
    () => m.kinetics(300, 20, 1),
    () => m.evolve(m.kinetics(300, 20, false), [1, 1, 0], 1),
  ]) assert.throws(invoke, RangeError);
});

test('chapter activities run from independent initial states and draw at small size', () => {
  const chapters = globalThis.CFEnsembleChapters;
  const all = Object.fromEntries(Object.entries(chapters).map(([number, chapter]) => [number, chapter.init()]));
  const control = new Map();
  const api = {
    all, t: 0, probe: 0.3, R: 145, H: 75,
    tr: (_, en) => en,
    range: () => {},
    button: (name, callback) => control.set(name, callback),
    line: () => {}, oval: () => {}, glow: () => {}, label: () => {},
    ctx: { beginPath() {}, moveTo() {}, lineTo() {}, stroke() {} },
  };
  for (const id of [4, 5, 6, 7]) {
    api.s = all[id];
    const chapter = chapters[id];
    chapter.controls(api);
    chapter.update(api, 0.016);
    assert.equal(chapter.complete(api), false);
    chapter.draw(api);
    assert.ok(chapter.info(api));
    assert.equal(chapter.notes(api).length, 4);
  }
  api.s = all[5];
  api.s.temperature = 1800;
  chapters[5].update(api, 0.016);
  assert.equal(chapters[5].complete(api), true);

  api.s = all[4];
  api.s.splitting = 40;
  chapters[4].update(api, 0.016);
  assert.equal(chapters[4].complete(api), true);

  api.s = all[6];
  assert.match(chapters[6].info(api), /@ 1800 K$/);
  api.probe = 0.3;
  control.get('Release seed at probe')();
  for (let i = 0; i < 350; i++) chapters[6].update(api, 0.016);
  assert.equal(api.s.result, 1);
  api.probe = 0.82;
  control.get('Release seed at probe')();
  chapters[6].update(api, 0.016);
  assert.ok(api.s.advance < 1);
  for (let i = 0; i < 350; i++) chapters[6].update(api, 0.016);
  assert.equal(chapters[6].complete(api), true);

  api.s = all[7];
  control.get('Catalyze A ⇌ B')();
  assert.equal(chapters[7].complete(api), true);
});
