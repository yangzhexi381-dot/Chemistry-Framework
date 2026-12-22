const test = require('node:test');
const assert = require('node:assert/strict');
const { projector, glyphPlan } = require('../src/matter-view.js');
const { bond } = require('../src/models/odyssey.js');

function near(actual, expected, tolerance = 1e-10) {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} vs ${expected}`);
}

const rect = { x: 38, y: 120, width: 375, height: 240 };
const level = { yaw: 0, pitch: 0, zoom: 1 };

test('XYZ projects with a stable viewport center, vertical orientation and perspective', () => {
  const project = projector(rect, level);
  const zero = project([0, 0, 0]);
  near(zero.x, rect.x + rect.width / 2);
  near(zero.y, rect.y + rect.height / 2);
  assert.ok(project([0, 1, 0]).y < zero.y);
  const nearPoint = project([1, 0, 1]);
  const farPoint = project([1, 0, -1]);
  assert.ok(nearPoint.x > farPoint.x);
  assert.ok(nearPoint.scale > farPoint.scale);
  assert.ok(nearPoint.depth < farPoint.depth);
  assert.equal(project([0, 0, 7]), null);
});

test('orbit rotates actual XYZ while zoom keeps the pivot fixed', () => {
  const front = projector(rect, level);
  const side = projector(rect, { ...level, yaw: Math.PI / 2 });
  const overhead = projector(rect, { ...level, pitch: Math.PI / 2 });
  const close = projector(rect, { ...level, zoom: 2 });
  const center = front([0, 0, 0]);
  near(side([1, 0, 0]).x, center.x);
  assert.ok(side([1, 0, 0]).depth > center.depth);
  assert.ok(overhead([0, 0, 1]).y > center.y);
  near(close([0, 0, 0]).x, center.x);
  near(close([1, 1, 0]).x - center.x, 2 * (front([1, 1, 0]).x - center.x));
  near(close([1, 1, 0]).y - center.y, 2 * (front([1, 1, 0]).y - center.y));
});

test('signed orbital glyphs preserve sign and scale linearly with coefficient magnitude', () => {
  const pair = bond(1.3, .8, 2);
  const lower = glyphPlan(pair, false, 0);
  const upper = glyphPlan(pair, true, 0);
  for (const [plan, vector] of [[lower, pair.lower], [upper, pair.upper]]) {
    assert.equal(plan.coupling, 0);
    for (let i = 0; i < vector.length; i++) {
      const site = plan.sites[i];
      assert.equal(site.value, vector[i]);
      assert.equal(site.phase, Math.sign(vector[i]));
      assert.equal(site.tint, vector[i] < 0 ? 'negative' : 'positive');
      near(site.radius, 1.13 * Math.abs(vector[i]));
    }
  }
  const localized = glyphPlan(bond(3, 0, 2), false, 0);
  assert.ok(localized.sites.some(site => site.radius === 0));
});

test('coupling and population layers give distinct encodings', () => {
  const pair = bond(1.2, .9, 3);
  const sites = glyphPlan(pair, false, 1);
  const populations = glyphPlan(pair, true, 2);
  assert.equal(sites.coupling, .9);
  assert.ok(sites.sites.every(site => !site.radius));
  assert.equal(glyphPlan(bond(1.2, .9, 3, 0), false, 1).coupling, 0);
  assert.deepEqual(populations.sites.map(site => site.value), pair.pop);
  assert.equal(populations.coupling, 0);
  for (const site of populations.sites) {
    assert.equal(site.tint, 'population');
    assert.equal(site.phase, 0);
    near(site.radius ** 2, .91 ** 2 * site.value / 2);
  }
  assert.deepEqual(populations, glyphPlan(pair, false, 2));
  assert.ok(glyphPlan(bond(0, 1, 0), true, 2).sites.every(site => site.radius === 0));
});
