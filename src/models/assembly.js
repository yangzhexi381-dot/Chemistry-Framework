((root) => {
  const LIMITS = { initiation: 4, propagation: 12, transfer: 4, termination: 2 };
  const BINS = [5, 10, 20, 40, 80, Infinity];
  const finiteBetween = (value, low, high) => Number.isFinite(value) && value >= low && value <= high;

  function check(condition, message) {
    if (!condition) throw new RangeError(message);
  }

  function seeded(seed) {
    check(Number.isInteger(seed) && seed >= 0 && seed <= 0xffffffff, 'Invalid random seed');
    return () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return (seed + 0.5) / 4294967296;
    };
  }

  function randomUnit(rng) {
    const value = rng();
    check(Number.isFinite(value) && value >= 0 && value < 1, 'Invalid random draw');
    return value;
  }

  function createPolymer() {
    return {
      time: 0, hazard: null, active: [], recent: [], bins: BINS.map(() => 0),
      events: [0, 0, 0, 0], count: 0, sum: 0, sumSquares: 0, last: null,
    };
  }

  function polymerRates(params, live) {
    check(params && Object.entries(LIMITS).every(([key, max]) => finiteBetween(params[key], 0, max)),
      'Invalid polymerization rates');
    check(Number.isSafeInteger(live) && live >= 0, 'Invalid radical count');
    return [params.initiation, params.propagation * live, params.transfer * live,
      params.termination * live * Math.max(0, live - 1) / 2];
  }

  function polymerStep(previous, params, seconds, rng = Math.random) {
    check(finiteBetween(seconds, 0, 30), 'Invalid elapsed model time');
    check(typeof rng === 'function', 'Invalid random source');
    check(previous && Array.isArray(previous.active) && previous.active.every(n => Number.isSafeInteger(n) && n >= 1),
      'Invalid polymer state');
    let rates = polymerRates(params, previous.active.length);
    const state = { ...previous, time: previous.time + seconds, active: [...previous.active], recent: [...previous.recent],
      bins: [...previous.bins], events: [...previous.events] };
    function finish(length) {
      state.count++;
      state.sum += length;
      state.sumSquares += length * length;
      state.bins[BINS.findIndex(edge => length < edge)]++;
      state.recent.push(length);
      if (state.recent.length > 12) state.recent.shift();
    }
    for (let count = 0; seconds > 0; count++) {
      check(count < 100000, 'Too many events in one step');
      const total = rates.reduce((sum, rate) => sum + rate, 0);
      if (!total) break;
      if (state.hazard === null) state.hazard = -Math.log(1 - randomUnit(rng));
      const wait = state.hazard / total;
      if (wait > seconds) {
        state.hazard -= total * seconds;
        break;
      }
      seconds -= wait;
      state.hazard = null;

      let draw = randomUnit(rng) * total;
      let event = rates.findLastIndex(rate => rate > 0);
      for (let type = 0; type < rates.length; type++) {
        if (draw < rates[type]) {
          event = type;
          break;
        }
        draw -= rates[type];
      }
      const live = state.active;
      if (event === 0) {
        live.push(1);
      } else {
        const a = Math.floor(randomUnit(rng) * live.length);
        if (event === 1) live[a]++;
        if (event === 2) {
          finish(live[a]);
          live[a] = 1;
        }
        if (event === 3) {
          const second = Math.floor(randomUnit(rng) * (live.length - 1));
          const b = second >= a ? second + 1 : second;
          finish(live[a] + live[b]);
          live.splice(Math.max(a, b), 1);
          live.splice(Math.min(a, b), 1);
        }
      }
      state.events[event]++;
      state.last = event;
      rates = polymerRates(params, live.length);
    }
    return state;
  }

  function polymerStats(state) {
    const dpNumber = state.count ? state.sum / state.count : null;
    const dpWeight = state.sum ? state.sumSquares / state.sum : null;
    return { count: state.count, dpNumber, dpWeight,
      dispersity: dpNumber === null ? null : dpWeight / dpNumber };
  }

  function conformation(segments, seed = 1) {
    check(Number.isInteger(segments) && finiteBetween(segments, 0, 10000), 'Invalid segment count');
    const rng = seeded(seed);
    const points = [[0, 0, 0]];
    for (let i = 0; i < segments; i++) {
      const z = 2 * rng() - 1;
      const phi = 2 * Math.PI * rng();
      const radius = Math.sqrt(1 - z * z);
      const [x0, y0, z0] = points[i];
      points.push([x0 + radius * Math.cos(phi), y0 + radius * Math.sin(phi), z0 + z]);
    }
    return points;
  }

  function network(chainCount, probability, seed = 1) {
    check(Number.isInteger(chainCount) && finiteBetween(chainCount, 1, 64), 'Invalid chain count');
    check(finiteBetween(probability, 0, 1), 'Invalid bridge probability');
    const rng = seeded(seed);
    const links = [];
    const parents = Array.from({ length: chainCount }, (_, index) => index);
    function find(index) {
      while (index !== parents[index]) index = parents[index];
      return index;
    }
    for (let i = 0; i < chainCount; i++) {
      for (let j = i + 1; j < chainCount; j++) {
        if (rng() >= probability) continue;
        links.push([i, j]);
        parents[find(j)] = find(i);
      }
    }
    const components = parents.map((_, i) => find(i));
    const counts = parents.map((_, i) => components.filter(component => component === i).length);
    const largest = Math.max(...counts);
    return { links, components, largest, cluster: counts.indexOf(largest) };
  }

  function material({ vacancy, impurity, grain } = {}) {
    check(finiteBetween(vacancy, 0, 0.03), 'Invalid vacancy site fraction');
    check(finiteBetween(impurity, 0, 0.08), 'Invalid substitutional site fraction');
    check(finiteBetween(grain, 0, 1), 'Invalid inverse grain size');
    const boundaryFraction = 0.001 * grain;
    const bulk = (1 - boundaryFraction) * (vacancy / 0.01) / (1 + 20 * impurity);
    const boundary = 800 * boundaryFraction;
    const diffusion = bulk + boundary;
    const strength = 1 + 0.40 * Math.sqrt(grain) + 0.22 * Math.sqrt(impurity / 0.04) - 4 * vacancy;
    return { bulk, boundary, boundaryFraction, diffusion, strength };
  }

  const api = { seeded, createPolymer, polymerRates, polymerStep, polymerStats, conformation, network, material };
  root.CFAssembly = api;
  if (typeof module === 'object') module.exports = api;
})(globalThis);
