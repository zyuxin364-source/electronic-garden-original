import { rand, pick, cover, glow, hsla, TAU, clamp, simPerson } from '../core/utils.js';

const GREEN = [138, 145, 151, 156, 162];
const FLOWER_GREEN = [132, 144, 156, 168];
const MAX = { leaves: 2350, flowers: 520, vines: 120, mist: 340 };
const HAND_EDGES = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [0, 9], [9, 10], [10, 11], [11, 12],
  [0, 13], [13, 14], [14, 15], [15, 16],
  [0, 17], [17, 18], [18, 19], [19, 20],
  [5, 9], [9, 13], [13, 17],
];

export function createSpiritHand(env) {
  const leaves = [];
  const flowers = [];
  const vines = [];
  const mist = [];
  const emission = new Map();
  let fade = 1;
  let clearTimer = 0;
  let time = 0;
  function addLeaf(x, y, vx = rand(-80, 80), vy = rand(-65, 35), options = {}) {
    const white = options.white ?? Math.random() < .27;
    leaves.push({
      x, y, px: x, py: y, vx, vy,
      hue: options.hue ?? pick(GREEN),
      life: options.life ?? rand(1.35, 2.8),
      maxLife: options.life ?? 2.8,
      r: options.r ?? rand(4.2, 10.5),
      oval: options.oval ?? rand(.34, .52),
      white,
      spin: rand(TAU),
      spinV: rand(-3.2, 3.2),
      drag: rand(.965, .987),
      lift: rand(-5, 14),
      glow: options.glow ?? Math.random() < .14,
    });
  }

  function addFlower(x, y, vx = rand(-28, 28), vy = rand(-55, -8), size = rand(2.3, 5.2)) {
    flowers.push({
      x, y, px: x, py: y, vx, vy,
      life: rand(1.5, 3.1),
      maxLife: 3.1,
      r: size,
      hue: pick(FLOWER_GREEN),
      spin: rand(TAU),
      spinV: rand(-2.4, 2.4),
      petals: 5 + ((rand(3)) | 0),
    });
  }

  function addMist(x, y, mouthWidth = 28) {
    const a = rand(-Math.PI * .88, -Math.PI * .12);
    const speed = rand(18, 68);
    mist.push({
      x: x + rand(-mouthWidth * .25, mouthWidth * .25),
      y: y + rand(-3, 5),
      vx: Math.cos(a) * speed + rand(-14, 14),
      vy: Math.sin(a) * speed - rand(5, 22),
      life: rand(.7, 1.45),
      maxLife: 1.45,
      r: rand(11, 31),
      seed: rand(TAU),
    });
  }

  function addVine(x, y, angle = -Math.PI / 2, scale = 1) {
    const length = rand(72, 150) * scale;
    const segments = 5 + ((rand(4)) | 0);
    const nodes = [];
    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      const bend = Math.sin(t * Math.PI) * rand(-28, 28) * scale;
      nodes.push({
        x: x + Math.cos(angle) * length * t + Math.cos(angle + Math.PI / 2) * bend,
        y: y + Math.sin(angle) * length * t + Math.sin(angle + Math.PI / 2) * bend,
        branch: rand(-1, 1),
      });
    }
    vines.push({ nodes, life: rand(3.5, 6.5), maxLife: 6.5, phase: rand(TAU), hue: pick(GREEN) });
  }

  function spend(key, amount, emit) {
    const total = (emission.get(key) || 0) + amount;
    const count = total | 0;
    emission.set(key, total - count);
    for (let i = 0; i < count; i++) emit();
  }

  function emitPinch(h, dt, index) {
    const p = h.pinchPoint;
    spend(`pinch-orbit-${index}`, dt * 176, () => {
      const sweep = time * (index ? -3.2 : 3.2) + rand(TAU);
      const radius = rand(26, 132);
      const oval = .72 + rand(-.1, .11);
      addLeaf(
        p.x + Math.cos(sweep) * radius,
        p.y + Math.sin(sweep) * radius * oval,
        Math.cos(sweep + Math.PI / 2) * rand(52, 158) + h.vx * .052,
        Math.sin(sweep + Math.PI / 2) * rand(34, 118) + h.vy * .052,
        {
          r: rand(5.4, 14.2),
          life: rand(1.45, 2.8),
          white: Math.random() < .31,
          oval: rand(.32, .46),
          glow: Math.random() < .12,
        },
      );
    });
    spend(`pinch-flower-${index}`, dt * 12, () => {
      const a = rand(TAU);
      const radius = rand(2, 24);
      addFlower(p.x + Math.cos(a) * radius, p.y + Math.sin(a) * radius,
        Math.cos(a) * rand(12, 52) + h.vx * .055,
        Math.sin(a) * rand(12, 52) + h.vy * .055, rand(2.1, 4.4));
    });
    spend(`pinch-leaf-${index}`, dt * 82, () => {
      const a = rand(TAU);
      const radius = rand(12, 58);
      addLeaf(p.x + Math.cos(a) * radius, p.y + Math.sin(a) * radius,
        Math.cos(a + Math.PI / 2) * rand(24, 78) + h.vx * .06,
        Math.sin(a + Math.PI / 2) * rand(24, 78) + h.vy * .06,
        { r: rand(4.4, 10.4), life: rand(1.2, 2.25), white: Math.random() < .22, oval: rand(.34, .5) });
    });
    spend(`pinch-vine-${index}`, dt * 1.1, () => addVine(p.x, p.y, rand(-Math.PI * .9, -Math.PI * .1), rand(.42, .72)));
  }

  function emitWave(h, dt, index, waving) {
    const speedRatio = clamp(h.speed / Math.max(env.w * .55, 1), 0, 1.45);
    const rate = waving ? 1180 + speedRatio * 740 : 180 + speedRatio * 250;
    spend(`wave-${index}`, dt * rate, () => {
      const a = rand(TAU);
      const radius = rand(8, waving ? 104 : 54);
      const tangent = rand(42, waving ? 190 : 104) * (index ? -1 : 1);
      const outward = rand(18, waving ? 118 : 58);
      addLeaf(
        h.palm.x + Math.cos(a) * radius,
        h.palm.y + Math.sin(a) * radius,
        h.vx * .16 + Math.cos(a) * outward + Math.cos(a + Math.PI / 2) * tangent,
        h.vy * .16 + Math.sin(a) * outward + Math.sin(a + Math.PI / 2) * tangent,
        {
          r: rand(waving ? 6 : 4.4, waving ? 15.6 : 9.2),
          life: rand(waving ? 1.55 : 1.05, waving ? 3.1 : 2.15),
          white: Math.random() < (waving ? .29 : .21),
          oval: rand(.32, .48),
          glow: Math.random() < .1,
        },
      );
    });
  }

  function updateParticles(dt) {
    for (let i = leaves.length - 1; i >= 0; i--) {
      const p = leaves[i];
      p.px = p.x; p.py = p.y;
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.vx *= Math.pow(p.drag, dt * 60);
      p.vy = p.vy * Math.pow(p.drag, dt * 60) + p.lift * dt;
      p.spin += p.spinV * dt;
      p.life -= dt * (clearTimer > 0 ? 4.8 : 1);
      if (p.life <= 0) leaves.splice(i, 1);
    }
    for (let i = flowers.length - 1; i >= 0; i--) {
      const p = flowers[i];
      p.px = p.x; p.py = p.y;
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.vx *= Math.pow(.978, dt * 60);
      p.vy = p.vy * Math.pow(.978, dt * 60) - 3 * dt;
      p.spin += p.spinV * dt;
      p.life -= dt * (clearTimer > 0 ? 5.5 : 1);
      if (p.life <= 0) flowers.splice(i, 1);
    }
    for (let i = mist.length - 1; i >= 0; i--) {
      const p = mist[i];
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.vx *= Math.pow(.97, dt * 60);
      p.vy -= 4 * dt;
      p.r += dt * 13;
      p.life -= dt * (clearTimer > 0 ? 5 : 1);
      if (p.life <= 0) mist.splice(i, 1);
    }
    for (let i = vines.length - 1; i >= 0; i--) {
      vines[i].life -= dt * (clearTimer > 0 ? 7 : 1);
      if (vines[i].life <= 0) vines.splice(i, 1);
    }
    if (leaves.length > MAX.leaves) leaves.splice(0, leaves.length - MAX.leaves);
    if (flowers.length > MAX.flowers) flowers.splice(0, flowers.length - MAX.flowers);
    if (vines.length > MAX.vines) vines.splice(0, vines.length - MAX.vines);
    if (mist.length > MAX.mist) mist.splice(0, mist.length - MAX.mist);
  }

  function drawLeaf(c, p, alpha = 1) {
    const lifeAlpha = clamp(p.life / Math.min(p.maxLife, .55), 0, 1) * alpha;
    if (lifeAlpha <= 0) return;
    if (p.glow) glow(c, p.x, p.y, p.r * 3.1, p.white ? 'rgba(244,255,248,.28)' : 'rgba(18,232,126,.24)', lifeAlpha * .34);
    c.save();
    c.translate(p.x, p.y);
    c.rotate(p.spin);
    c.fillStyle = p.white ? `rgba(235,245,237,${lifeAlpha * .94})` : hsla(p.hue, 82, 43 + (p.r > 10 ? 3 : 0), lifeAlpha * .96);
    c.beginPath();
    c.ellipse(0, 0, p.r, p.r * (p.oval || .42), 0, 0, TAU);
    c.fill();
    if (p.r < 7 || p.white) {
      c.strokeStyle = p.white ? `rgba(59,174,103,${lifeAlpha * .18})` : `rgba(211,246,221,${lifeAlpha * .16})`;
      c.lineWidth = .6;
      c.beginPath(); c.moveTo(-p.r * .58, 0); c.lineTo(p.r * .58, 0); c.stroke();
    }
    c.restore();
  }

  function drawFlower(c, p, alpha = 1) {
    const lifeAlpha = clamp(p.life / Math.min(p.maxLife, .5), 0, 1) * alpha;
    glow(c, p.x, p.y, p.r * 5.4, hsla(p.hue, 92, 63, 1), lifeAlpha * .36);
    c.save();
    c.translate(p.x, p.y);
    c.rotate(p.spin);
    c.fillStyle = hsla(p.hue, 94, 67, lifeAlpha);
    for (let i = 0; i < p.petals; i++) {
      const a = i / p.petals * TAU;
      c.beginPath();
      c.ellipse(Math.cos(a) * p.r, Math.sin(a) * p.r, p.r * .82, p.r * .42, a, 0, TAU);
      c.fill();
    }
    c.fillStyle = `rgba(229,255,188,${lifeAlpha})`;
    c.beginPath(); c.arc(0, 0, p.r * .45, 0, TAU); c.fill();
    c.restore();
  }

  function drawVines(c) {
    c.lineCap = 'round';
    c.lineJoin = 'round';
    for (const vine of vines) {
      const a = clamp(vine.life / .65, 0, 1) * fade;
      if (a <= 0 || vine.nodes.length < 2) continue;
      c.strokeStyle = hsla(vine.hue, 82, 67, a * .66);
      c.lineWidth = 1.05;
      c.beginPath();
      c.moveTo(vine.nodes[0].x, vine.nodes[0].y);
      for (let i = 1; i < vine.nodes.length; i++) {
        const prev = vine.nodes[i - 1], n = vine.nodes[i];
        c.quadraticCurveTo((prev.x + n.x) / 2 + Math.sin(time * 1.4 + vine.phase + i) * 2, (prev.y + n.y) / 2, n.x, n.y);
      }
      c.stroke();
      for (let i = 1; i < vine.nodes.length; i++) {
        const n = vine.nodes[i], prev = vine.nodes[i - 1];
        const angle = Math.atan2(n.y - prev.y, n.x - prev.x) + (n.branch > 0 ? 1 : -1) * .85;
        const len = 8 + i * 1.5;
        c.strokeStyle = hsla(vine.hue, 76, 61, a * .52);
        c.beginPath(); c.moveTo(n.x, n.y); c.lineTo(n.x + Math.cos(angle) * len, n.y + Math.sin(angle) * len); c.stroke();
        drawAnchoredLeaf(c, n.x + Math.cos(angle) * len, n.y + Math.sin(angle) * len, angle, 4.2 + i * .3, a);
      }
      const tip = vine.nodes[vine.nodes.length - 1];
      drawAnchoredFlower(c, tip.x, tip.y, 4.4, a, vine.phase);
    }
  }

  function drawAnchoredLeaf(c, x, y, angle, size, alpha, white = false) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.fillStyle = white ? `rgba(235,246,238,${alpha})` : `rgba(21,196,111,${alpha})`;
    c.beginPath();
    c.ellipse(0, 0, size, size * .42, 0, 0, TAU);
    c.fill();
    c.restore();
  }

  function drawAnchoredFlower(c, x, y, size, alpha, phase = 0) {
    glow(c, x, y, size * 4.5, 'rgba(28,255,145,.44)', alpha * .42);
    c.save();
    c.translate(x, y);
    c.rotate(phase + time * .18);
    c.fillStyle = `rgba(32,244,139,${alpha})`;
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * TAU;
      c.beginPath();
      c.ellipse(Math.cos(a) * size, Math.sin(a) * size, size * .95, size * .48, a, 0, TAU);
      c.fill();
    }
    c.fillStyle = `rgba(229,255,195,${alpha})`;
    c.beginPath(); c.arc(0, 0, size * .42, 0, TAU); c.fill();
    c.restore();
  }

  function drawFingerGarden(c, h, handIndex) {
    const tips = h.tips || [];
    if (!tips.length || !h.palm) return;
    const wrist = h.pts?.[0] || { x: h.palm.x, y: h.palm.y + env.h * .09 };
    const palmScale = Math.max(34, Math.hypot((tips[2]?.x || h.palm.x) - wrist.x, (tips[2]?.y || h.palm.y) - wrist.y));
    const alpha = fade * .84;
    c.save();
    c.lineCap = 'round';
    c.lineJoin = 'round';
    for (let finger = 0; finger < tips.length; finger++) {
      const tip = tips[finger];
      const spread = (finger - 2) * palmScale * .16;
      const base = {
        x: wrist.x + (h.palm.x - wrist.x) * .38 + spread * .12,
        y: wrist.y + (h.palm.y - wrist.y) * .38,
      };
      const bend = (finger - 2) * palmScale * .1 + Math.sin(time * 1.2 + finger + handIndex) * 3;
      const cp1 = { x: base.x + (h.palm.x - base.x) * .68 + bend * .18, y: base.y + (h.palm.y - base.y) * .45 };
      const cp2 = { x: h.palm.x + (tip.x - h.palm.x) * .52 + bend, y: h.palm.y + (tip.y - h.palm.y) * .48 };
      c.strokeStyle = `rgba(117,255,193,${alpha * .5})`;
      c.lineWidth = finger === 2 ? 1.35 : .9;
      c.beginPath();
      c.moveTo(base.x, base.y);
      c.bezierCurveTo(cp1.x, cp1.y, cp2.x, cp2.y, tip.x, tip.y);
      c.stroke();
      for (let j = 1; j <= 4; j++) {
        const t = j / 5;
        const x = cubic(base.x, cp1.x, cp2.x, tip.x, t);
        const y = cubic(base.y, cp1.y, cp2.y, tip.y, t);
        const nx = cubic(base.x, cp1.x, cp2.x, tip.x, Math.min(1, t + .02)) - x;
        const ny = cubic(base.y, cp1.y, cp2.y, tip.y, Math.min(1, t + .02)) - y;
        const branchAngle = Math.atan2(ny, nx) + (j % 2 ? 1 : -1) * (1.02 + finger * .035);
        const branchLength = palmScale * (.07 + j * .009);
        const bx = x + Math.cos(branchAngle) * branchLength;
        const by = y + Math.sin(branchAngle) * branchLength;
        c.strokeStyle = `rgba(87,243,163,${alpha * .4})`;
        c.beginPath(); c.moveTo(x, y); c.lineTo(bx, by); c.stroke();
        drawAnchoredLeaf(c, bx, by, branchAngle, clamp(palmScale * .035, 3.2, 7), alpha * .8, (finger + j) % 6 === 0);
      }
      glow(c, tip.x, tip.y, clamp(palmScale * .09, 8, 18), 'rgba(30,255,143,.52)', alpha * .35);
      drawAnchoredFlower(c, tip.x, tip.y, clamp(palmScale * .038, 3.4, 7.2), alpha, finger + handIndex);
    }
    c.restore();
  }

  function syntheticHandPoints(h) {
    const wrist = h.pts?.[0] || { x: h.palm.x, y: h.palm.y + env.h * .09 };
    const tips = h.tips || [];
    if (!tips.length) return [];
    const pts = Array.from({ length: 21 }, () => ({ x: h.palm.x, y: h.palm.y }));
    pts[0] = wrist;
    for (let finger = 0; finger < 5; finger++) {
      const tip = tips[finger] || h.palm;
      const start = [1, 5, 9, 13, 17][finger];
      const baseSpread = (finger - 2) * Math.max(18, Math.hypot(tip.x - wrist.x, tip.y - wrist.y) * .16);
      const base = {
        x: wrist.x + (h.palm.x - wrist.x) * .52 + baseSpread * .22,
        y: wrist.y + (h.palm.y - wrist.y) * .55,
      };
      for (let j = 0; j < 4; j++) {
        const t = (j + 1) / 4;
        const bow = Math.sin(t * Math.PI) * (finger - 2) * 7;
        pts[start + j] = {
          x: base.x + (tip.x - base.x) * t + bow,
          y: base.y + (tip.y - base.y) * t - Math.sin(t * Math.PI) * 10,
        };
      }
    }
    return pts;
  }

  function drawHandWire(c, h, handIndex, alpha = 1) {
    const pts = h.pts?.length >= 21 ? h.pts : syntheticHandPoints(h);
    if (!pts.length) return;
    const palmScale = Math.max(34, Math.hypot((pts[9]?.x || h.palm.x) - pts[0].x, (pts[9]?.y || h.palm.y) - pts[0].y));
    c.save();
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.strokeStyle = `rgba(223,255,242,${fade * alpha * .36})`;
    c.lineWidth = clamp(palmScale * .008, .8, 1.55);
    for (const [a, b] of HAND_EDGES) {
      if (!pts[a] || !pts[b]) continue;
      c.beginPath();
      c.moveTo(pts[a].x, pts[a].y);
      c.lineTo(pts[b].x, pts[b].y);
      c.stroke();
    }
    for (let i = 0; i < pts.length; i++) {
      const tip = i === 4 || i === 8 || i === 12 || i === 16 || i === 20;
      const r = tip ? clamp(palmScale * .021, 2.2, 4.6) : clamp(palmScale * .009, 1.1, 2.1);
      if (tip) glow(c, pts[i].x, pts[i].y, r * 5.2, 'rgba(39,255,151,.56)', fade * alpha * .28);
      c.fillStyle = tip
        ? `rgba(54,255,152,${fade * alpha * .92})`
        : `rgba(236,255,247,${fade * alpha * .46})`;
      c.beginPath();
      c.arc(pts[i].x, pts[i].y, r, 0, TAU);
      c.fill();
    }
    if (h.pinching && h.pinchPoint) {
      glow(c, h.pinchPoint.x, h.pinchPoint.y, palmScale * .13, 'rgba(237,255,219,.72)', fade * alpha * .36);
      c.strokeStyle = `rgba(236,255,225,${fade * alpha * .55})`;
      c.lineWidth = clamp(palmScale * .01, .9, 1.8);
      c.beginPath();
      c.arc(h.pinchPoint.x, h.pinchPoint.y, clamp(palmScale * .045, 5, 12), 0, TAU);
      c.stroke();
    }
    c.restore();
  }

  function drawPinchOrbit(c, h, handIndex) {
    if (!h.pinching || !h.pinchPoint) return;
    const p = h.pinchPoint;
    const scale = Math.max(52, Math.hypot((h.indexTip?.x || p.x) - (h.thumbTip?.x || p.x), (h.indexTip?.y || p.y) - (h.thumbTip?.y || p.y)) * 4.8);
    const rx = clamp(scale, 54, 126);
    const ry = rx * .62;
    const alpha = fade * clamp((h.pinch || .75) + .25, .55, 1);
    c.save();
    c.globalCompositeOperation = 'lighter';
    c.strokeStyle = `rgba(102,255,176,${alpha * .22})`;
    c.lineWidth = 1;
    c.setLineDash([2, 8]);
    c.beginPath();
    c.ellipse(p.x, p.y, rx * .72, ry * .72, Math.sin(time + handIndex) * .22, 0, TAU);
    c.stroke();
    c.setLineDash([]);
    for (let i = 0; i < 38; i++) {
      const t = i / 38;
      const dir = handIndex ? -1 : 1;
      const a = t * TAU * 1.18 + time * dir * 1.35 + handIndex * 1.9;
      const pulse = .55 + t * .48 + Math.sin(time * 2.2 + i) * .025;
      const x = p.x + Math.cos(a) * rx * pulse;
      const y = p.y + Math.sin(a) * ry * pulse;
      const white = i % 5 === 0 || i % 11 === 0;
      drawAnchoredLeaf(c, x, y, a + Math.PI / 2, clamp(rx * (.035 + (i % 4) * .004), 3.4, 8.8), alpha * (.45 + t * .48), white);
    }
    for (let i = 0; i < 7; i++) {
      const a = i / 7 * TAU + time * .9;
      drawAnchoredFlower(c, p.x + Math.cos(a) * rx * .33, p.y + Math.sin(a) * ry * .33, clamp(rx * .033, 3.2, 5.7), alpha * .72, a);
    }
    c.restore();
  }

  function drawMist(c) {
    c.save();
    c.globalCompositeOperation = 'screen';
    for (const p of mist) {
      const alpha = clamp(p.life / .42, 0, 1) * fade;
      const wobbleX = Math.sin(time * 2 + p.seed) * p.r * .15;
      glow(c, p.x + wobbleX, p.y, p.r * 1.8, 'rgba(190,255,222,.2)', alpha * .44);
      c.fillStyle = `rgba(210,255,229,${alpha * .055})`;
      c.beginPath(); c.ellipse(p.x + wobbleX, p.y, p.r * 1.3, p.r * .62, p.seed, 0, TAU); c.fill();
    }
    c.restore();
  }

  function drawGlassBox(c, x, y, w, h, alpha = 1) {
    c.save();
    c.fillStyle = `rgba(0,10,7,${alpha * .56})`;
    c.strokeStyle = `rgba(107,255,178,${alpha * .22})`;
    c.lineWidth = 1;
    roundedRect(c, x, y, w, h, 7);
    c.fill();
    c.stroke();
    c.restore();
  }

  function drawSpiritHud(c) {
    const unit = Math.max(.78, Math.min(1.14, env.w / 1280));
    const pad = 18 * unit;
    c.save();
    c.globalCompositeOperation = 'source-over';
    c.textBaseline = 'top';
    c.shadowColor = 'rgba(54,255,151,.35)';
    c.shadowBlur = 8 * unit;

    drawGlassBox(c, pad, pad, 172 * unit, 56 * unit, .92);
    c.font = `800 ${15 * unit}px monospace`;
    c.fillStyle = 'rgba(75,255,151,.95)';
    c.fillText('灵感之手', pad + 12 * unit, pad + 12 * unit);
    c.shadowBlur = 0;
    c.font = `700 ${7.5 * unit}px monospace`;
    c.fillStyle = 'rgba(207,255,226,.62)';
    c.fillText('自然共生界面', pad + 12 * unit, pad + 34 * unit);

    const statusW = 136 * unit;
    const statusX = env.w - statusW - pad;
    drawGlassBox(c, statusX, pad, statusW, 30 * unit, .86);
    c.fillStyle = 'rgba(88,255,155,.92)';
    c.font = `800 ${8 * unit}px monospace`;
    c.fillText('● 视觉识别运行中', statusX + 12 * unit, pad + 10 * unit);
    c.fillStyle = 'rgba(203,255,224,.58)';
    c.font = `700 ${7 * unit}px monospace`;
    drawGlassBox(c, statusX - 16 * unit, pad + 38 * unit, 58 * unit, 24 * unit, .5);
    drawGlassBox(c, statusX + 50 * unit, pad + 38 * unit, 68 * unit, 24 * unit, .5);
    c.fillText('同步：68帧', statusX - 8 * unit, pad + 46 * unit);
    c.fillText('灵敏度：高', statusX + 59 * unit, pad + 46 * unit);

    const legend = ['捏合：诞生与生长', '握拳：安静并重置', '张嘴：呼出薄雾', '张掌：指挥叶雾'];
    const legendY = env.h - 132 * unit;
    drawGlassBox(c, pad, legendY, 150 * unit, 86 * unit, .72);
    c.font = `800 ${7.2 * unit}px monospace`;
    for (let i = 0; i < legend.length; i++) {
      const y = legendY + 12 * unit + i * 18 * unit;
      glow(c, pad + 12 * unit, y + 4 * unit, 8 * unit, 'rgba(63,255,137,.7)', .22);
      c.fillStyle = 'rgba(76,255,144,.95)';
      c.beginPath(); c.arc(pad + 12 * unit, y + 4 * unit, 2.4 * unit, 0, TAU); c.fill();
      c.fillStyle = 'rgba(226,255,235,.76)';
      c.fillText(legend[i], pad + 24 * unit, y);
    }

    const poem = '“从翡翠深处，摘下一缕太阳的金。”';
    c.font = `italic ${10 * unit}px Georgia, serif`;
    const poemW = c.measureText(poem).width + 38 * unit;
    const poemX = (env.w - poemW) / 2;
    const poemY = env.h - 82 * unit;
    drawGlassBox(c, poemX, poemY, poemW, 34 * unit, .75);
    c.fillStyle = 'rgba(248,255,244,.86)';
    c.fillText(poem, poemX + 19 * unit, poemY + 10 * unit);
    c.restore();
  }

  return {
    enter() {
      leaves.length = flowers.length = vines.length = mist.length = 0;
      emission.clear();
      fade = 1;
      clearTimer = 0;
      time = 0;
    },

    update(dt, e) {
      time += dt;
      if (e.fist && clearTimer <= 0) clearTimer = .78;
      if (clearTimer > 0) {
        clearTimer = Math.max(0, clearTimer - dt);
        fade = clamp(clearTimer / .78, 0, 1);
        if (clearTimer === 0) {
          leaves.length = flowers.length = vines.length = mist.length = 0;
          emission.clear();
        }
      } else {
        fade += (1 - fade) * Math.min(1, dt * 4.8);
        for (let index = 0; index < e.hands.length; index++) {
          const h = e.hands[index];
          if (h.pinching) emitPinch(h, dt, index);
          if (h.open) emitWave(h, dt, index, e.waving || h.speed > env.w * .22);
        }
        if (e.mouthOpen && e.face?.anchors?.mouth) {
          const eyeDistance = e.face.anchors.leftEye && e.face.anchors.rightEye
            ? Math.hypot(e.face.anchors.rightEye.x - e.face.anchors.leftEye.x, e.face.anchors.rightEye.y - e.face.anchors.leftEye.y)
            : 70;
          spend('mouth-mist', dt * 82, () => addMist(e.face.anchors.mouth.x, e.face.anchors.mouth.y, eyeDistance * .42));
          spend('mouth-flower', dt * 7, () => {
            const p = e.face.anchors.mouth;
            addFlower(p.x + rand(-16, 16), p.y + rand(-4, 8), rand(-38, 38), rand(-52, -12), rand(2, 3.8));
          });
        }
      }
      updateParticles(dt);
    },

    render() {
      const c = env.ctx;
      c.fillStyle = '#010805';
      c.fillRect(0, 0, env.w, env.h);
      if (!cover(c, env.video, env.w, env.h, true, .94)) simPerson(c, env.w, env.h, .88);
      const shade = c.createRadialGradient(env.w * .5, env.h * .45, env.h * .08, env.w * .5, env.h * .45, env.w * .68);
      shade.addColorStop(0, 'rgba(0,18,8,.01)');
      shade.addColorStop(.62, 'rgba(0,13,6,.11)');
      shade.addColorStop(1, 'rgba(0,7,3,.46)');
      c.fillStyle = shade;
      c.fillRect(0, 0, env.w, env.h);

      drawMist(c);
      c.save();
      c.globalCompositeOperation = 'lighter';
      drawVines(c);
      for (const h of env.events.hands || []) {
        const index = env.events.hands.indexOf(h);
        drawHandWire(c, h, index, .95);
        drawFingerGarden(c, h, index);
        drawPinchOrbit(c, h, index);
      }
      for (const p of leaves) drawLeaf(c, p, fade);
      for (const p of flowers) drawFlower(c, p, fade);
      for (const h of env.events.hands || []) drawHandWire(c, h, env.events.hands.indexOf(h), .42);
      c.restore();

      if (clearTimer > 0) {
        c.save();
        c.globalCompositeOperation = 'screen';
        c.fillStyle = `rgba(207,255,225,${(1 - fade) * .045})`;
        c.fillRect(0, 0, env.w, env.h);
        c.restore();
      }
      drawSpiritHud(c);
    },

    diagnostics: () => ({
      leaves: leaves.length,
      flowers: flowers.length,
      vines: vines.length,
      mist: mist.length,
      earBloom: 0,
      fade,
      clearing: clearTimer > 0,
    }),
  };
}

function cubic(a, b, c, d, t) {
  const mt = 1 - t;
  return mt * mt * mt * a + 3 * mt * mt * t * b + 3 * mt * t * t * c + t * t * t * d;
}

function roundedRect(c, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  c.beginPath();
  c.moveTo(x + radius, y);
  c.lineTo(x + w - radius, y);
  c.quadraticCurveTo(x + w, y, x + w, y + radius);
  c.lineTo(x + w, y + h - radius);
  c.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  c.lineTo(x + radius, y + h);
  c.quadraticCurveTo(x, y + h, x, y + h - radius);
  c.lineTo(x, y + radius);
  c.quadraticCurveTo(x, y, x + radius, y);
  c.closePath();
}
