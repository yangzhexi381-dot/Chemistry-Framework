// Idealized statistical mechanics, nucleation, and a three-state kinetic network.
((root) => {
  'use strict';

  const R = 0.00831446261815324; // kJ mol⁻¹ K⁻¹
  const kB = 1.380649e-23; // J K⁻¹
  const within = (x, min, max) => Number.isFinite(x) && x >= min && x <= max;
  function check(ok) {
    if (!ok) throw new RangeError('Outside model domain');
  }

  function ligandField(geometry, splitting, pairing) {
    check(['oct', 'tet'].includes(geometry) && [splitting, pairing].every(x => within(x, 0, 1000)));
    const oct = geometry === 'oct';
    const levels = oct
      ? [1, 1, 1, 0, 0].map(lower => splitting * (lower ? -0.4 : 0.6))
      : [1, 1, 0, 0, 0].map(lower => splitting * (lower ? -0.6 : 0.4));
    const occupancies = oct
      ? [[2, 2, 2, 0, 0], [2, 1, 1, 1, 1]]
      : [[2, 2, 1, 1, 0], [2, 1, 1, 1, 1]];
    const orbitalDegeneracies = oct ? [1, 3] : [3, 2];
    const states = occupancies.map((occupation, i) => {
      const pairs = occupation.filter(n => n === 2).length;
      const spin = occupation.filter(n => n === 1).length / 2;
      const energy = occupation.reduce((sum, n, j) => sum + n * levels[j], pairs * pairing);
      return { occupation, pairs, spin, energy, degeneracy: orbitalDegeneracies[i] * (2 * spin + 1) };
    });
    const gap = states[1].energy - states[0].energy;
    return { levels, states, gap, ground: Math.abs(gap) <= 1e-10 ? null : gap > 0 ? 0 : 1 };
  }

  function canonical(states, temperature) {
    check(Array.isArray(states) && states.length > 0 && within(temperature, 1, 10000));
    check(states.every(s => s && within(s.energy, -10000, 10000)
      && Number.isSafeInteger(s.degeneracy) && s.degeneracy > 0));
    const groundEnergy = states.reduce((minimum, s) => Math.min(minimum, s.energy), Infinity);
    const rt = R * temperature;
    const weights = states.map(s => s.degeneracy * Math.exp(-(s.energy - groundEnergy) / rt));
    const partition = weights.reduce((sum, w) => sum + w, 0);
    const probability = weights.map(w => w / partition);
    const excitation = probability.reduce((sum, p, i) => sum + p * (states[i].energy - groundEnergy), 0);
    const entropy = R * (Math.log(partition) + excitation / rt);
    return {
      probability, groundEnergy, partition, entropy,
      energy: excitation + groundEnergy,
      freeEnergy: groundEnergy - rt * Math.log(partition),
    };
  }

  function landscape(q, transverse, scale, bias) {
    check(within(q, -2, 2) && within(transverse, -2, 2)
      && within(scale, 0.1, 100) && within(bias, -4 * scale, 4 * scale));
    return scale * ((q * q - 1) ** 2 + 0.7 * transverse ** 2)
      + bias * (3 * q - q ** 3) / 4;
  }

  function nucleus(radius, gamma, driving, temperature = 300) {
    check(within(radius, 0, 10000) && within(gamma, 0.001, 10000)
      && within(driving, 0.001, 10000) && within(temperature, 1, 10000));
    const convert = 1e-21 / (kB * temperature);
    const critical = 2 * gamma / driving;
    const surface = 4 * Math.PI * gamma * radius ** 2 * convert;
    const bulk = -4 * Math.PI * driving * radius ** 3 / 3 * convert;
    const barrier = 4 * Math.PI * gamma * critical ** 2 / 3 * convert;
    return { critical, surface, bulk, barrier, total: surface + bulk };
  }

  function relaxSeed(ratio, duration) {
    check(within(ratio, 0, 1.7) && within(duration, 0, 100));
    // Bounded representative trajectory along the sign of −dG/dr.
    // Interior samples follow the nondimensional equation du/dτ = u(u−1).
    if (ratio === 0) return 0;
    const denominator = 1 - (1 - 1 / ratio) * Math.exp(duration);
    return denominator <= 0 ? 1.7 : Math.min(1.7, 1 / denominator);
  }

  function kinetics(temperature, barrierC, catalyst) {
    check(within(temperature, 100, 2000) && within(barrierC, 8, 70)
      && typeof catalyst === 'boolean');
    const rt = R * temperature;
    const energy = [0, -4, 2];
    const barriers = [20 - (catalyst ? 8 : 0), barrierC];
    const forward = barriers.map(z => 60 * Math.exp(-z / rt));
    const reverse = barriers.map((z, i) => 60 * Math.exp(-(z - energy[i + 1]) / rt));
    const equilibrium = canonical(energy.map(e => ({ energy: e, degeneracy: 1 })), temperature).probability;
    return { energy, barriers, forward, reverse, equilibrium, selectivity: forward[0] / (forward[0] + forward[1]) };
  }

  function evolve(network, initial, time) {
    check(network && ['forward', 'reverse'].every(key => Array.isArray(network[key])
      && network[key].length === 2 && network[key].every(x => within(x, 0, 60)))
      && Array.isArray(network.equilibrium) && network.equilibrium.length === 3
      && network.equilibrium.every(x => within(x, 0, 1))
      && Math.abs(network.equilibrium.reduce((a, b) => a + b) - 1) < 1e-9
      && Array.isArray(initial) && initial.length === 3 && initial.every(x => within(x, 0, 1))
      && Math.abs(initial.reduce((a, b) => a + b) - 1) < 1e-9 && within(time, 0, 1e9));
    if (time === 0) return initial.slice();
    const [fB, fC] = network.forward;
    const [rB, rC] = network.reverse;
    const [, eqB, eqC] = network.equilibrium;
    const b = initial[1] - eqB, c = initial[2] - eqC;
    const mB = fB + rB, mC = fC + rC;
    const spread = Math.hypot(mB - mC, 2 * Math.sqrt(fB * fC));
    const fast = -(mB + mC + spread) / 2;
    const determinant = rB * rC + fB * rC + fC * rB;
    const slow = fast === 0 ? 0 : determinant / fast;
    const factor = Math.exp(slow * time);
    const blend = spread === 0 ? 0 : factor * -Math.expm1(-spread * time) / spread;
    const nextB = eqB + factor * b + blend * ((-mB - slow) * b - fB * c);
    const nextC = eqC + factor * c + blend * (-fC * b + (-mC - slow) * c);
    const clean = [1 - nextB - nextC, nextB, nextC].map(x => Math.max(0, x));
    const sum = clean.reduce((a, b) => a + b);
    return clean.map(x => x / sum);
  }

  const api = { R, ligandField, canonical, landscape, nucleus, relaxSeed, kinetics, evolve };
  root.CFEnsemble = api;
  if (typeof module === 'object') module.exports = api;
})(globalThis);
