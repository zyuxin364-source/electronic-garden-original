import { rand, pick, cover, glow, hsla, TAU, simPerson, clamp } from '../core/utils.js';

const NODE_HUES = [48, 55, 68, 96, 112, 128, 318, 334, 348];
const CORE_HUES = [52, 64, 104, 118, 132, 326];
const WEB_EDGES = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [0, 9], [9, 10], [10, 11], [11, 12],
  [0, 13], [13, 14], [14, 15], [15, 16],
  [0, 17], [17, 18], [18, 19], [19, 20],
  [5, 9], [9, 13], [13, 17],
  [4, 8], [8, 12], [12, 16], [16, 20],
  [4, 12], [12, 20], [8, 16],
];

export function createNodeWeb(env) {
  const bursts = [];
  const handWebs = [];
  const pinchState = new Map();
  const erasers = [];
  let minimal = false;
  let elapsed = 0;
  let serial = 0;

  function makeSpoke(angle, radialIndex, radius, hue, symmetryId) {
    const filamentCount = radialIndex % 9 === 0 ? 4 : radialIndex % 4 === 0 ? 3 : 2;
    const start = rand(1, 14);
    const length = radius * rand(.62, .98);
    const nodeCount = 2 + ((rand(5)) | 0);
    const nodes = [];

    for (let i = 0; i < nodeCount; i++) {
      const t = rand(.18, 1);
      nodes.push({
        t,
        hue: Math.random() < .64 ? pick(CORE_HUES) : hue,
        size: rand(1.25, 3.35),
        halo: rand(5.5, 13),
        phase: rand(TAU),
        shape: Math.random() < .08 ? 'diamond' : 'circle',
      });
    }

    return {
      angle,
      start,
      length,
      filamentCount,
      filamentScale: Array.from({ length: filamentCount }, () => rand(.985, 1.015)),
      spread: rand(1.8, 5.6),
      width: rand(.46, .92),
      hue,
      nodes,
      symmetryId,
      delay: rand(0, .28),
      speed: rand(1.35, 2.45),
      alpha: rand(.5, .9),
    };
  }

  function burst(x, y, strength = 1) {
    const radius = Math.hypot(env.w, env.h) * rand(.54, .72) * strength;
    const spokes = [];
    const coreNodes = [];
    const half = 46;
    const rotation = rand(TAU);

    // Every spoke has an opposite partner. Small angular offsets create the
    // dense, organic symmetry visible in the original NODE prototype.
    for (let i = 0; i < half; i++) {
      const base = rotation + (i / half) * Math.PI;
      const jitter = rand(-.013, .013);
      const hue = pick(NODE_HUES);
      spokes.push(makeSpoke(base + jitter, i, radius, hue, i));
      spokes.push(makeSpoke(base + Math.PI - jitter, i, radius, hue, i));
    }

    for (let i = 0; i < 40; i++) {
      coreNodes.push({
        angle: rand(TAU),
        radius: rand(7, 66),
        hue: pick(CORE_HUES),
        size: rand(1.7, 4.25),
        phase: rand(TAU),
        speed: rand(.62, 1.4),
      });
    }

    // The reference NODE moment is a single symmetrical pinch explosion, not
    // an accumulation of independent suns from both hands. Replacing the live
    // burst keeps the person visible and prevents the all-white double center
    // seen in the reconstruction screenshot.
    bursts.length = 0;
    bursts.push({
      id: serial++,
      x,
      y,
      age: 0,
      life: rand(5.1, 6.4),
      spokes,
      coreNodes,
      pulse: rand(TAU),
      radius,
    });
  }

  function buildHandWeb(hand) {
    const pts = hand.pts?.length >= 21 ? hand.pts : [hand.palm, ...(hand.tips || [])];
    if (!pts.length) return null;
    const palm = hand.palm || pts[0];
    const speed = hand.speed || 0;
    const edges = [];

    if (pts.length >= 21) {
      for (const [a, b] of WEB_EDGES) edges.push([pts[a], pts[b]]);
      // Cross-finger chords turn the landmark skeleton into the triangular
      // hand-web seen in the reference rather than a plain tracking overlay.
      edges.push(
        [pts[4], pts[7]], [pts[4], pts[11]], [pts[4], pts[15]],
        [pts[8], pts[11]], [pts[8], pts[15]], [pts[8], pts[19]],
        [pts[12], pts[15]], [pts[12], pts[19]], [pts[16], pts[19]],
      );
    } else {
      for (let i = 1; i < pts.length; i++) {
        edges.push([palm, pts[i]]);
        if (i > 1) edges.push([pts[i - 1], pts[i]]);
      }
    }

    return { pts, palm, edges, speed, pinching: hand.pinching, pinchPoint: hand.pinchPoint };
  }

  function wipeAt(x, y) {
    bursts.length = 0;
    erasers.push({ x, y, age: 0, life: .52 });
  }

  function enter() {
    bursts.length = 0;
    handWebs.length = 0;
    erasers.length = 0;
    pinchState.clear();
    minimal = false;
    elapsed = 0;
  }

  function update(dt, e) {
    elapsed += dt;
    const hands = e.hands || [];
    const activeHands = new Set();

    for (const hand of hands) {
      const key = hand.handedness || hands.indexOf(hand);
      activeHands.add(key);
      const wasPinching = pinchState.get(key) || false;

      if (hand.pinching && !wasPinching) {
        const p = hand.pinchPoint || hand.indexTip || hand.palm;
        burst(p.x, p.y);
      }
      pinchState.set(key, Boolean(hand.pinching));
    }

    for (const key of pinchState.keys()) {
      if (!activeHands.has(key)) pinchState.delete(key);
    }

    if (e.fist) {
      const fist = hands.find((hand) => hand.fist) || hands[0];
      const p = fist?.palm || { x: env.w / 2, y: env.h / 2 };
      wipeAt(p.x, p.y);
    }

    for (const item of bursts) item.age += dt;
    for (let i = bursts.length - 1; i >= 0; i--) {
      if (bursts[i].age >= bursts[i].life) bursts.splice(i, 1);
    }

    for (const eraser of erasers) eraser.age += dt;
    for (let i = erasers.length - 1; i >= 0; i--) {
      if (erasers[i].age >= erasers[i].life) erasers.splice(i, 1);
    }

    handWebs.length = 0;
    for (const hand of hands) {
      const web = buildHandWeb(hand);
      if (web) handWebs.push(web);
    }
  }

  function drawBackground(ctx) {
    ctx.fillStyle = '#020304';
    ctx.fillRect(0, 0, env.w, env.h);

    if (!minimal && !cover(ctx, env.video, env.w, env.h, true, .88)) {
      simPerson(ctx, env.w, env.h, .76);
    }

    const shade = ctx.createRadialGradient(
      env.w * .5, env.h * .45, env.h * .08,
      env.w * .5, env.h * .48, Math.max(env.w, env.h) * .72,
    );
    shade.addColorStop(0, minimal ? 'rgba(3,7,7,.3)' : 'rgba(2,5,4,.08)');
    shade.addColorStop(.58, minimal ? 'rgba(0,0,0,.52)' : 'rgba(0,0,0,.16)');
    shade.addColorStop(1, 'rgba(0,0,0,.76)');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, env.w, env.h);
  }

  function drawNode(ctx, x, y, size, hue, alpha, halo, shape = 'circle') {
    if (alpha <= 0) return;
    glow(ctx, x, y, halo, hsla(hue, 96, 68, .86), alpha * .36);
    ctx.fillStyle = hsla(hue, 92, 72, alpha * .92);
    ctx.strokeStyle = `rgba(255,255,218,${alpha * .72})`;
    ctx.lineWidth = Math.max(.55, size * .24);
    ctx.beginPath();
    if (shape === 'diamond') {
      ctx.moveTo(x, y - size * 1.45);
      ctx.lineTo(x + size, y);
      ctx.lineTo(x, y + size * 1.45);
      ctx.lineTo(x - size, y);
      ctx.closePath();
    } else {
      ctx.arc(x, y, size, 0, TAU);
    }
    ctx.fill();
    ctx.stroke();

    if (shape === 'circle' && size > 1.75) {
      ctx.save();
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = `rgba(10,24,14,${alpha * .44})`;
      ctx.beginPath();
      ctx.arc(x, y, size * .34, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawPinchSeed(ctx, p, intensity) {
    glow(ctx, p.x, p.y, 37, 'rgba(105,255,143,.82)', intensity * .56);
    glow(ctx, p.x, p.y, 19, 'rgba(255,238,116,.68)', intensity * .42);

    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * TAU + elapsed * .46;
      const r = 7 + ((i * 11) % 23) + Math.sin(elapsed * 2.1 + i) * 2.4;
      const x = p.x + Math.cos(a) * r;
      const y = p.y + Math.sin(a) * r;
      drawNode(ctx, x, y, i % 5 === 0 ? 3.4 : 2.35, CORE_HUES[i % CORE_HUES.length], intensity * .86, 9);
    }

    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = `rgba(29,92,39,${intensity * .6})`;
    ctx.strokeStyle = `rgba(255,244,178,${intensity * .82})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 5.2 + Math.sin(elapsed * 8) * .9, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawBurst(ctx, item) {
    const grow = 1 - Math.pow(1 - clamp(item.age / 1.38), 2.35);
    const fadeIn = clamp(item.age / .13);
    const fadeOut = clamp((item.life - item.age) / 1.5);
    const alpha = fadeIn * fadeOut;
    if (alpha <= 0) return;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    for (const spoke of item.spokes) {
      const local = clamp((item.age - spoke.delay) * spoke.speed);
      if (local <= 0) continue;
      const extension = grow * local;
      const ca = Math.cos(spoke.angle);
      const sa = Math.sin(spoke.angle);
      const nx = -sa;
      const ny = ca;

      for (let j = 0; j < spoke.filamentCount; j++) {
        const offset = (j - (spoke.filamentCount - 1) / 2) * spoke.spread;
        const start = spoke.start + Math.abs(offset) * 1.5;
        const end = start + spoke.length * extension * spoke.filamentScale[j];
        const x1 = item.x + ca * start + nx * offset;
        const y1 = item.y + sa * start + ny * offset;
        const x2 = item.x + ca * end + nx * offset;
        const y2 = item.y + sa * end + ny * offset;
        const gradient = ctx.createLinearGradient(x1, y1, x2, y2);
        gradient.addColorStop(0, `rgba(255,230,232,${alpha * .72})`);
        gradient.addColorStop(.2, `rgba(255,247,211,${alpha * .64})`);
        gradient.addColorStop(.76, hsla(spoke.hue, 58, 82, alpha * spoke.alpha * .56));
        gradient.addColorStop(1, hsla(spoke.hue, 82, 72, alpha * .1));
        ctx.strokeStyle = gradient;
        ctx.lineWidth = spoke.width;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }

      for (const node of spoke.nodes) {
        if (node.t > extension + .025) continue;
        const shimmer = .78 + Math.sin(elapsed * 4.2 + node.phase) * .22;
        const d = spoke.start + spoke.length * node.t;
        const drift = Math.sin(elapsed * 1.7 + node.phase) * 1.8;
        const x = item.x + ca * d + nx * drift;
        const y = item.y + sa * d + ny * drift;
        const nodeAlpha = alpha * shimmer;
        drawNode(ctx, x, y, node.size, node.hue, nodeAlpha, node.halo, node.shape);
      }
    }

    const coreGrow = .24 + (1 - Math.pow(1 - clamp(item.age / 1.2), 2)) * .88;
    for (const node of item.coreNodes) {
      const a = node.angle + Math.sin(elapsed * node.speed + node.phase) * .12;
      const r = node.radius * coreGrow;
      const x = item.x + Math.cos(a) * r;
      const y = item.y + Math.sin(a) * r;
      const shimmer = .74 + Math.sin(elapsed * 4.8 + node.phase) * .26;
      drawNode(ctx, x, y, node.size, node.hue, alpha * shimmer, 10 + node.size * 2);
    }

    // The source clip keeps a pink pinch core instead of blooming into an
    // opaque white disk, so the face and the red center remain legible.
    const beat = 1 + Math.sin(elapsed * 8 + item.pulse) * .1;
    glow(ctx, item.x, item.y, 48 * beat, 'rgba(255,139,164,.82)', alpha * .7);
    glow(ctx, item.x, item.y, 21 * beat, 'rgba(255,236,154,.9)', alpha * .5);
    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    ctx.strokeStyle = `rgba(255,116,148,${alpha * .88})`;
    ctx.lineWidth = 2.1 * beat;
    ctx.beginPath();
    ctx.moveTo(item.x - 9 * beat, item.y);
    ctx.lineTo(item.x + 9 * beat, item.y);
    ctx.stroke();
    ctx.fillStyle = `rgba(152,28,67,${alpha * .62})`;
    ctx.beginPath();
    ctx.ellipse(item.x, item.y, 5.2 * beat, 2.9 * beat, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
    ctx.restore();
  }

  function drawWeb(ctx, web) {
    const intensity = clamp(.54 + web.speed / Math.max(env.w, 1) * .75, .54, 1);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < web.edges.length; i++) {
      const [a, b] = web.edges[i];
      const hue = i % 5 === 0 ? 326 : i % 3 === 0 ? 113 : 54;
      ctx.strokeStyle = hsla(hue, 68, 81, intensity * (i < 30 ? .46 : .3));
      ctx.lineWidth = i < 30 ? .82 : .58;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }

    for (let i = 0; i < web.pts.length; i++) {
      const p = web.pts[i];
      const hue = NODE_HUES[i % NODE_HUES.length];
      glow(ctx, p.x, p.y, i % 4 === 0 ? 12 : 8, hsla(hue, 95, 70, .9), intensity * .4);
      ctx.fillStyle = hsla(hue, 92, 76, intensity * .96);
      ctx.beginPath();
      ctx.arc(p.x, p.y, i % 4 === 0 ? 2.4 : 1.65, 0, TAU);
      ctx.fill();
    }

    glow(ctx, web.palm.x, web.palm.y, 38, 'rgba(111,255,165,.72)', intensity * .42);
    if (web.pinching && web.pinchPoint) {
      drawPinchSeed(ctx, web.pinchPoint, intensity);
      ctx.strokeStyle = 'rgba(255,255,224,.96)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(web.pinchPoint.x, web.pinchPoint.y, 25 + Math.sin(elapsed * 9) * 2, 0, TAU);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawErasers(ctx) {
    for (const eraser of erasers) {
      const t = clamp(eraser.age / eraser.life);
      const radius = Math.max(env.w, env.h) * (.06 + t * .72);
      ctx.save();
      ctx.strokeStyle = `rgba(218,255,232,${(1 - t) * .64})`;
      ctx.lineWidth = 2.4 * (1 - t);
      ctx.beginPath();
      ctx.arc(eraser.x, eraser.y, radius, 0, TAU);
      ctx.stroke();
      glow(ctx, eraser.x, eraser.y, 48 * (1 - t), 'rgba(157,255,194,.8)', 1 - t);
      ctx.restore();
    }
  }

  function render() {
    const ctx = env.ctx;
    drawBackground(ctx);
    for (const item of bursts) drawBurst(ctx, item);
    for (const web of handWebs) drawWeb(ctx, web);
    drawErasers(ctx);
  }

  return {
    enter,
    toggleMinimal() {
      minimal = !minimal;
      return minimal;
    },
    get minimal() {
      return minimal;
    },
    update,
    render,
    diagnostics: () => ({
      rays: bursts.reduce((sum, item) => (
        sum + item.spokes.reduce((count, spoke) => count + spoke.filamentCount, 0)
      ), 0),
      nodes: bursts.reduce((sum, item) => (
        sum + item.spokes.reduce((count, spoke) => count + spoke.nodes.length, 0)
      ), 0),
      bursts: bursts.length,
      webs: handWebs.reduce((sum, web) => sum + web.edges.length, 0),
      minimal,
    }),
  };
}
