const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../src/models/assembly.js');

const rates = { initiation: 1.4, propagation: 6, transfer: .25, termination: .26 };
const near = (actual, expected, tolerance = 1e-10) =>
  assert.ok(Math.abs(actual - expected) < tolerance, `${actual} vs ${expected}`);

test('propensities distinguish one radical from an unordered pair', () => {
  assert.deepEqual(M.polymerRates(rates, 0), [1.4, 0, 0, 0]);
  assert.deepEqual(M.polymerRates(rates, 1), [1.4, 6, .25, 0]);
  assert.deepEqual(M.polymerRates(rates, 3), [1.4, 18, .75, .78]);
});

test('simulation conserves repeat units and accounts for chain fates', () => {
  const initial = M.createPolymer();
  const state = M.polymerStep(initial, rates, 30, M.seeded(571));
  const [initiation, propagation, transfer, termination] = state.events;
  assert.ok(state.events.every(n => n > 0));
  assert.equal(state.active.length, initiation - 2 * termination);
  assert.equal(state.count, transfer + termination);
  assert.equal(state.bins.reduce((a, b) => a + b, 0), state.count);
  assert.equal(state.sum + state.active.reduce((a, b) => a + b, 0), initiation + propagation + transfer);
  assert.deepEqual(initial, M.createPolymer());
});

test('dividing a trajectory into animation steps preserves event draws', () => {
  const one = M.polymerStep(M.createPolymer(), rates, 20, M.seeded(843));
  const rng = M.seeded(843);
  let many = M.createPolymer();
  for (let i = 0; i < 80; i++) many = M.polymerStep(many, rates, .25, rng);
  near(one.hazard, many.hazard);
  assert.deepEqual({ ...one, hazard: null }, { ...many, hazard: null });
});

test('pure initiation matches the Poisson expectation and quiescence is exact', () => {
  const initiationOnly = { initiation: 2, propagation: 0, transfer: 0, termination: 0 };
  const rng = M.seeded(887);
  const populations = Array.from({ length: 1200 }, () =>
    M.polymerStep(M.createPolymer(), initiationOnly, 2, rng).active.length);
  const mean = populations.reduce((a, b) => a + b, 0) / populations.length;
  const variance = populations.reduce((sum, value) => sum + (value - mean) ** 2, 0) / populations.length;
  near(mean, 4, .18);
  near(variance, 4, .5);
  const empty = M.polymerStep(M.createPolymer(), { ...initiationOnly, initiation: 0 }, 5);
  assert.deepEqual(empty, { ...M.createPolymer(), time: 5 });
  assert.deepEqual(M.polymerStats(empty), { count: 0, dpNumber: null, dpWeight: null, dispersity: null });
  assert.deepEqual(M.polymerStats({ count: 2, sum: 4, sumSquares: 10 }),
    { count: 2, dpNumber: 2, dpWeight: 2.5, dispersity: 1.25 });
});

test('freely jointed model has unit steps and the expected mean-square end-to-end distance', () => {
  const rng = M.seeded(821);
  let r2 = 0;
  for (let i = 0; i < 1700; i++) {
    const chain = M.conformation(20, Math.floor(rng() * 4294967296));
    for (let k = 1; k < chain.length; k++) near(Math.hypot(...chain[k].map((p, j) => p - chain[k - 1][j])), 1);
    r2 += chain[20].reduce((sum, x) => sum + x * x, 0);
  }
  near(r2 / 1700, 20, 1.2);
});

test('independent links preserve connected-component endpoints and nested edge sets', () => {
  const small = M.network(9, .25, 50);
  const large = M.network(9, .5, 50);
  assert.ok(small.links.every(edge => large.links.some(other => String(other) === String(edge))));
  assert.ok(small.largest <= large.largest);
  assert.equal(M.network(9, 0).largest, 1);
  assert.equal(M.network(9, 1).largest, 9);
  assert.equal(M.network(9, 1).links.length, 36);
});

test('material limits recover the reference and isolate the modeled tradeoffs', () => {
  const reference = M.material({ vacancy: .01, impurity: 0, grain: 0 });
  near(reference.diffusion, 1);
  near(reference.strength, .96);
  const clean = M.material({ vacancy: 0, impurity: 0, grain: 0 });
  near(clean.diffusion, 0);
  near(clean.strength, 1);
  const solute = M.material({ vacancy: .01, impurity: .04, grain: 0 });
  near(solute.diffusion, 1 / 1.8);
  assert.ok(solute.strength > reference.strength);
  const fine = M.material({ vacancy: 0, impurity: 0, grain: 1 });
  near(fine.diffusion, .8);
  near(fine.boundaryFraction, .001);
  near(fine.strength, 1.4);
  const goal = M.material({ vacancy: .025, impurity: .045, grain: .75 });
  assert.ok(goal.diffusion >= 1.5 && goal.strength >= 1.45);
});

test('bad rates, model times, random values and site fractions are rejected', () => {
  for (const call of [
    () => M.polymerRates({ ...rates, propagation: NaN }, 3),
    () => M.polymerRates(rates, -1),
    () => M.polymerStep(M.createPolymer(), rates, -1),
    () => M.polymerStep(M.createPolymer(), rates, 1, () => 1),
    () => M.seeded(-1),
    () => M.conformation(1.2),
    () => M.network(0, .5),
    () => M.network(9, 1.2),
    () => M.material({ vacancy: -.001, impurity: 0, grain: 0 }),
    () => M.material({ vacancy: 0, impurity: .081, grain: 0 }),
    () => M.material({ vacancy: 0, impurity: 0, grain: Infinity }),
  ]) assert.throws(call, RangeError);
  near(M.material({ vacancy: 0, impurity: 0, grain: 0 }).strength, 1);
});

test('chapter goals can be reached through state updates', () => {
  require('../src/assembly.js');
  const { 8: polymer, 9: defects } = globalThis.CFAssemblyChapters;
  const p = { s: polymer.init() };
  assert.equal(polymer.complete(p), false);
  p.s.propagation = 8;
  p.s.transfer = .3;
  for (let i = 0; i < 120; i++) polymer.update(p, .06);
  assert.equal(polymer.complete(p), true);
  const d = { s: defects.init() };
  assert.equal(defects.complete(d), false);
  Object.assign(d.s, { vacancy: .025, impurity: .045, grain: .75 });
  defects.update(d);
  assert.equal(defects.complete(d), true);
});
