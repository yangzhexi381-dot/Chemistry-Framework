((root) => {
  const turn = 2 * Math.PI;
  const centerX = [-1.08, 1.08];
  const initialCamera = { yaw: .26, pitch: .18, zoom: 1 };
  const colors = {
    positive: { dust: '#65def5', bright: '#dffbff', glow: '29,196,255', line: '#85d7fc' },
    negative: { dust: '#fda66d', bright: '#fff0c9', glow: '255,127,56', line: '#ffc08b' },
    population: { dust: '#9aaffe', bright: '#eae9ff', glow: '110,114,255', line: '#acbcff' },
  };
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

  function projector(rect, { yaw, pitch, zoom }) {
    const cy = Math.cos(yaw);
    const sy = Math.sin(yaw);
    const cp = Math.cos(pitch);
    const sp = Math.sin(pitch);
    const eye = 6.8;
    const focal = Math.min(rect.width / 4.72, rect.height / 2.93) * eye * zoom;
    const cx = rect.x + .5 * rect.width;
    const cyScreen = rect.y + .5 * rect.height;
    return ([x, y, z]) => {
      const right = cy * x + sy * z;
      const distanceAxis = cy * z - sy * x;
      const up = cp * y - sp * distanceAxis;
      const depth = eye - (sp * y + cp * distanceAxis);
      if (depth <= .12) return null;
      const scale = focal / depth;
      return { x: cx + right * scale, y: cyScreen - up * scale, depth, scale };
    };
  }

  function glyphPlan(pair, upper, layer) {
    const values = layer === 0 ? (upper ? pair.upper : pair.lower) : layer === 2 ? pair.pop : [0, 0];
    const sites = centerX.map((x, i) => {
      const value = values[i];
      const phase = layer === 0 ? Math.sign(value) : 0;
      const radius = layer === 0 ? 1.13 * Math.abs(value) : layer === 2 ? .91 * Math.sqrt(value / 2) : 0;
      const tint = layer === 2 ? 'population' : phase < 0 ? 'negative' : 'positive';
      return { position: [x, 0, 0], value, phase, radius, tint };
    });
    return { sites, coupling: layer === 1 ? Math.abs(pair.v) : 0 };
  }

  function random(seed) {
    return () => {
      seed = (1664525 * seed + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }

  function specks(seed, count) {
    const rng = random(seed);
    return Array.from({ length: count }, (_, i) => {
      const z = 2 * rng() - 1;
      const angle = rng() * turn;
      const latitude = Math.sqrt(1 - z * z);
      const r = i % 5 === 0 ? Math.sqrt(rng()) : .61 + .39 * Math.sqrt(rng());
      return {
        p: [1.05 * r * latitude * Math.cos(angle), .92 * r * z, r * latitude * Math.sin(angle)],
        weight: rng(),
        shine: rng(),
      };
    });
  }

  const dust = [specks(510127, 1020), specks(780941, 1020)];
  const backdropRng = random(30269);
  const stars = Array.from({ length: 220 }, () => [
    backdropRng(), backdropRng(), backdropRng(), backdropRng(),
  ]);
  const hoops = [0, 1, 2].map(plane => Array.from({ length: 57 }, (_, step) => {
    const angle = turn * step / 56;
    if (plane === 0) return [Math.cos(angle), Math.sin(angle), 0];
    if (plane === 1) return [Math.cos(angle), 0, Math.sin(angle)];
    return [0, Math.cos(angle), Math.sin(angle)];
  }));

  function CFMatterView(canvas) {
    const ctx = canvas.getContext('2d');
    const camera = { ...initialCamera };
    const target = { ...initialCamera };
    const pointers = new Map();
    const motion = root.matchMedia('(prefers-reduced-motion: reduce)');
    const quality = root.CFSpatialResolution;
    const cache = canvas.ownerDocument.createElement('canvas');
    const cacheCtx = cache.getContext('2d');
    let skyKey = '';
    let latestRect;
    let handsOn = false;
    let lastClock = null;
    let slowFrames = 0;
    const uhd = quality.isUhd();

    function reset() {
      Object.assign(target, initialCamera);
      handsOn = false;
      if (motion.matches) Object.assign(camera, target);
    }

    function zoomBy(multiplier) {
      target.zoom = clamp(target.zoom * multiplier, .62, 2.5);
      handsOn = true;
    }

    function moveBy(dx, dy) {
      target.yaw -= .008 * dx;
      target.pitch = clamp(target.pitch + .008 * dy, -1.43, 1.43);
      handsOn = true;
    }

    function overStage(event) {
      if (!latestRect) return false;
      const { left, top } = canvas.getBoundingClientRect();
      const { x, y, width, height } = latestRect;
      const localX = event.clientX - left;
      const localY = event.clientY - top;
      return localX >= x && localX <= x + width && localY >= y && localY <= y + height;
    }

    if (!canvas.hasAttribute('tabindex')) canvas.tabIndex = 0;
    canvas.style.touchAction = 'none';
    canvas.addEventListener('pointerdown', event => {
      if (event.button > 0 || !overStage(event)) return;
      canvas.focus({ preventScroll: true });
      canvas.setPointerCapture(event.pointerId);
      pointers.set(event.pointerId, [event.clientX, event.clientY]);
      handsOn = true;
    });
    canvas.addEventListener('pointermove', event => {
      const before = pointers.get(event.pointerId);
      if (!before) return;
      const next = [event.clientX, event.clientY];
      const second = [...pointers.entries()].find(([id]) => id !== event.pointerId);
      if (second) {
        const [, [x, y]] = second;
        const separation = Math.hypot(before[0] - x, before[1] - y);
        if (separation > 8) zoomBy(Math.hypot(next[0] - x, next[1] - y) / separation);
      } else {
        moveBy(next[0] - before[0], next[1] - before[1]);
      }
      pointers.set(event.pointerId, next);
    });
    for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      canvas.addEventListener(event, e => pointers.delete(e.pointerId));
    }
    canvas.addEventListener('wheel', event => {
      if (!overStage(event)) return;
      event.preventDefault();
      const pixels = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 320 : 1);
      zoomBy(Math.exp(clamp(-.0015 * pixels, -.3, .3)));
    }, { passive: false });
    canvas.addEventListener('keydown', event => {
      const arrows = { ArrowLeft: [16, 0], ArrowRight: [-16, 0], ArrowUp: [0, 16], ArrowDown: [0, -16] };
      if (arrows[event.key]) moveBy(...arrows[event.key]);
      else if (event.key === '+' || event.key === '=') zoomBy(1.13);
      else if (event.key === '-') zoomBy(1 / 1.13);
      else if (event.key === 'Home' || event.key === '0') reset();
      else return;
      event.preventDefault();
    });

    function circle(context, x, y, radius, fill) {
      context.beginPath();
      context.arc(x, y, radius, 0, turn);
      context.fillStyle = fill;
      context.fill();
    }

    function line(points, color, width, context = ctx) {
      context.beginPath();
      points.forEach(({ x, y }, i) => {
        if (i === 0) context.moveTo(x, y);
        else context.lineTo(x, y);
      });
      context.lineWidth = width;
      context.strokeStyle = color;
      context.stroke();
    }

    function glow(context, x, y, radius, stops) {
      if (radius <= 0) return;
      const fade = context.createRadialGradient(x, y, 0, x, y, radius);
      for (const [fraction, color] of stops) fade.addColorStop(fraction, color);
      context.fillStyle = fade;
      context.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    }

    function backdrop(width, height, rect, origin) {
      const key = [width, height, rect.x, rect.y, rect.width, rect.height, !!origin].join(',');
      if (key === skyKey) return;
      skyKey = key;
      cache.width = width;
      cache.height = height;
      const cx = rect.x + rect.width * .50;
      const cy = rect.y + rect.height * .52;
      const base = cacheCtx.createLinearGradient(0, 0, width * .25, height);
      base.addColorStop(0, '#040711');
      base.addColorStop(.52, '#071122');
      base.addColorStop(1, '#040812');
      cacheCtx.fillStyle = base;
      cacheCtx.fillRect(0, 0, width, height);
      const bloom = Math.max(rect.width * .61, rect.height * .90);
      glow(cacheCtx, cx * .90, cy * .94, bloom, [
        [0, origin ? '#12445a70' : '#1a4d6868'],
        [.40, '#1831434a'], [1, '#0b182600'],
      ]);
      glow(cacheCtx, cx + rect.width * .34, cy - rect.height * .21, bloom * .81, [
        [0, '#3430504a'], [.48, '#2024402e'], [1, '#15182f00'],
      ]);
      for (const [i, star] of stars.entries()) {
        const [nx, ny, size, exposure] = star;
        const x = nx * width;
        const y = ny * height;
        const radius = .24 + .79 * size * size;
        cacheCtx.globalAlpha = .10 + .29 * exposure * exposure;
        circle(cacheCtx, x, y, radius, i % 5 === 0 ? '#f4c29c' : '#b1dcf4');
        if (size > .982) {
          cacheCtx.globalAlpha = .17;
          line([{ x: x - 2, y }, { x: x + 2, y }], '#b6d6ef', .7, cacheCtx);
        }
      }
      cacheCtx.globalAlpha = 1;
    }

    function floor(project, layer) {
      const y = -1.18;
      const grid = layer === 1 ? '#4f8ca224' : '#4f8ca218';
      for (let j = -4; j <= 4; j++) {
        const z = j * .37;
        line([project([-2.65, y, z]), project([2.65, y, z])], grid, .65);
      }
      for (let i = -6; i <= 6; i++) {
        const x = i * .42;
        line([project([x, y, -1.47]), project([x, y, 1.47])], grid, .65);
      }
      centerX.forEach(x => {
        const marker = project([x, y, 0]);
        const site = project([x, 0, 0]);
        ctx.setLineDash([1, 5]);
        line([marker, site], '#98c4d43b', .7);
        ctx.setLineDash([]);
        circle(ctx, marker.x, marker.y, 2, '#9cbacc54');
      });
    }

    function guides(project, site, radius, color, strong) {
      const [cx] = site.position;
      hoops.forEach((hoop, plane) => {
        const path = hoop.map(([x, y, z]) => project([
          cx + x * radius, y * radius * .92, z * radius,
        ]));
        line(path, color + (strong ? (plane === 0 ? '55' : '30') : '2a'), .7);
      });
    }

    function bond(project, coupling) {
      const a = project([centerX[0], 0, 0]);
      const b = project([centerX[1], 0, 0]);
      const strength = coupling / 2;
      ctx.setLineDash(coupling ? [] : [2, 6]);
      line([a, b], coupling ? '#70d6ef53' : '#a5cdd33e', .85 + strength);
      ctx.setLineDash([]);
      if (!coupling) return;
      const width = 1 + strength * 3.2;
      line([a, b], '#3da6ce1f', width * 5.3);
      line([a, b], '#76d5f053', width * 2.6);
      line([a, b], '#9beaffbc', width);
      const center = project([0, 0, 0]);
      glow(ctx, center.x, center.y, Math.max(10, center.scale * .34), [
        [0, '#b1f3ff78'], [.46, '#67daff29'], [1, '#67daff00'],
      ]);
      for (const x of [-.70, -.35, 0, .35, .70]) {
        const point = project([x, 0, 0]);
        circle(ctx, point.x, point.y, .8 + strength * .8, '#caefffcc');
      }
    }

    function siteSphere(point, layer) {
      const { x, y, scale } = point;
      const radius = clamp(scale * (layer === 1 ? .175 : .110), 6.5, 28);
      glow(ctx, x, y, radius * 2.55, [
        [0, '#dbfaff79'], [.34, '#91def94b'], [1, '#7ccbf000'],
      ]);
      const body = ctx.createRadialGradient(x - radius * .34, y - radius * .38, radius * .08, x, y, radius);
      body.addColorStop(0, '#ffffff');
      body.addColorStop(.25, '#edfaff');
      body.addColorStop(.61, '#9ebbd7');
      body.addColorStop(.88, '#466481');
      body.addColorStop(1, '#243a57');
      circle(ctx, x, y, radius, body);
      ctx.beginPath();
      ctx.arc(x, y, radius + .3, .15, 2.82);
      ctx.lineWidth = .8;
      ctx.strokeStyle = '#a9d8f57a';
      ctx.stroke();
    }

    function scene(project, plan, layer, clock, economy) {
      floor(project, layer);
      const rows = [];
      if (layer === 1) bond(project, plan.coupling);
      plan.sites.forEach((site, index) => {
        const { position, radius, tint } = site;
        const rendered = project(position);
        const pigment = colors[tint];
        if (radius > .015) {
          const haze = rendered.scale * radius * 1.27;
          glow(ctx, rendered.x, rendered.y, haze, [
            [0, 'rgba(' + pigment.glow + ',0.09)'],
            [.42, 'rgba(' + pigment.glow + ',0.19)'],
            [.70, 'rgba(' + pigment.glow + ',0.11)'],
            [1, 'rgba(' + pigment.glow + ',0)'],
          ]);
          guides(project, site, radius * .94, pigment.line, false);
          const spin = clock * (index ? -.043 : .036);
          const c = Math.cos(spin);
          const s = Math.sin(spin);
          const cloud = dust[index];
          for (let k = 0; k < cloud.length; k += economy ? 2 : 1) {
            const { p: [x, y, z], weight, shine } = cloud[k];
            if (weight > .61 + .38 * Math.min(radius, 1)) continue;
            const point = project([position[0] + radius * x, radius * (c * y - s * z), radius * (s * y + c * z)]);
            rows.push({ ...point, pigment, shine, weight, worldRadius: radius });
          }
        } else if (layer === 1) {
          guides(project, site, .57, '#a8d9f1', true);
          guides(project, site, .44, '#7ab7db', false);
        }
        rows.push(rendered);
      });

      rows.sort((a, b) => b.depth - a.depth);
      for (const point of rows) {
        if (!point.pigment) {
          ctx.globalAlpha = 1;
          siteSphere(point, layer);
          continue;
        }
        const { x, y, depth, scale, shine, weight, pigment, worldRadius } = point;
        const bright = shine > .89;
        const attenuation = clamp((7.9 - depth) * .34, .16, .72);
        ctx.globalAlpha = (.25 + attenuation + weight * .48) * (bright ? .81 : .48) * Math.min(1, .4 + worldRadius);
        const pix = clamp((.33 + shine * shine * .65) * Math.sqrt(scale / 95), .34, 1.9);
        if (bright) circle(ctx, x, y, pix * 1.55, pigment.dust + '44');
        circle(ctx, x, y, pix, bright ? pigment.bright : pigment.dust);
      }
      ctx.globalAlpha = 1;
    }

    function draw({ pair, upper, layer, clock, rect, origin }) {
      const width = canvas.clientWidth || root.innerWidth;
      const height = canvas.clientHeight || root.innerHeight;
      if (!width || !height || rect.width <= 0 || rect.height <= 0) return;
      latestRect = rect;
      const delta = lastClock === null ? 0 : Math.max(0, clock - lastClock);
      lastClock = clock;
      if (delta > .044 && delta < .24) slowFrames++;
      else slowFrames = Math.max(0, slowFrames - .12);
      const economy = slowFrames > 20;
      const dims = quality.bufferSize(width, height, root.devicePixelRatio, economy, uhd);
      if (canvas.width !== dims.width || canvas.height !== dims.height) {
        canvas.width = dims.width;
        canvas.height = dims.height;
      }
      ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
      backdrop(width, height, rect, origin);
      ctx.drawImage(cache, 0, 0, width, height);

      const blend = motion.matches ? 1 : 1 - Math.exp(-13 * clamp(delta || 1 / 60, 0, .12));
      for (const axis of ['yaw', 'pitch', 'zoom']) camera[axis] += (target[axis] - camera[axis]) * blend;
      const time = motion.matches ? 0 : clock;
      const idle = motion.matches || handsOn ? 0 : .075 * Math.sin(time * .31);
      const project = projector(rect, { ...camera, yaw: camera.yaw + idle });
      ctx.save();
      ctx.beginPath();
      ctx.rect(rect.x, rect.y, rect.width, rect.height);
      ctx.clip();
      scene(project, glyphPlan(pair, upper, layer), layer, time, economy);
      ctx.restore();
    }

    return { draw, camera, reset };
  }

  root.CFMatterView = CFMatterView;
  if (typeof module === 'object') module.exports = { CFMatterView, projector, glyphPlan };
})(globalThis);
