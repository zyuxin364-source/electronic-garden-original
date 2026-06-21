import { TAU, rand, pick, clamp, damp, hsla, glow } from '../core/utils.js';

export const HUES = [48, 58, 106, 164, 185, 205, 272, 318, 338, 352];

export function plant(x, h, type = 'flower', hue = pick(HUES)) {
  return {
    x,
    baseX: x,
    h,
    type,
    hue,
    growth: rand(.04, .14),
    target: rand(.62, 1),
    seed: rand(1000),
    petals: 5 + ((rand(4)) | 0),
    sway: 0,
    impact: 0,
    bloom: 0,
    age: 0,
    width: rand(.75, 1.35),
    layer: rand(.65, 1.15),
  };
}

export function updatePlants(plants, dt, sway = 0) {
  const bodyLean = clamp(sway / 900, -.85, .85);
  for (const p of plants) {
    p.age += dt;
    p.growth = damp(p.growth, p.target, 2.8, dt);
    p.sway = damp(p.sway, bodyLean, 4.2, dt);
    p.impact = damp(p.impact, 0, 3.2, dt);
    p.bloom = damp(p.bloom, 0, 2.4, dt);
  }
}

export function drawPlant(ctx, p, H, night = 0, gradient = true) {
  const ground = H * (.88 + (p.layer - .9) * .035);
  const hh = p.h * p.growth;
  const t = performance.now() / 1000;
  const wind = Math.sin(t * 1.15 + p.seed) * (3 + p.layer * 3);
  const response = Math.sin(t * 8 + p.seed) * p.impact * 16;
  const lean = p.sway * hh * .15;
  const tx = p.baseX + wind + response + lean;
  const ty = ground - hh;
  const alpha = .62 + p.layer * .25;

  ctx.save();
  ctx.globalCompositeOperation = gradient ? 'lighter' : 'source-over';
  ctx.globalAlpha = alpha;
  ctx.lineCap = 'round';
  ctx.strokeStyle = gradient
    ? hsla(p.hue + 48, 82, 70 + night * 8, .76)
    : hsla(p.hue + 45, 58, 46, .84);
  ctx.lineWidth = Math.max(.75, p.width * (gradient ? 1.15 : 1.45));
  ctx.beginPath();
  ctx.moveTo(p.x, ground);
  ctx.bezierCurveTo(
    p.x + lean * .12,
    ground - hh * .28,
    tx - wind * .35,
    ground - hh * .72,
    tx,
    ty,
  );
  ctx.stroke();

  if (p.type === 'grass' || p.type === 'linear') {
    drawLineGrass(ctx, p, tx, ty, ground, hh, gradient, night);
  } else if (p.type === 'dome' || p.type === 'mushroom') {
    drawMushroom(ctx, p, tx, ty, night, gradient);
  } else {
    drawFlower(ctx, p, tx, ty, night, gradient);
  }

  if (p.impact > .05 || p.bloom > .05) {
    drawPlantResponse(ctx, p, tx, ty, night, gradient);
  }
  ctx.restore();
}

function drawPlantResponse(ctx, p, x, y, night, gradient) {
  const pulse = Math.max(p.impact, p.bloom);
  const r = (10 + 22 * pulse) * p.width;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  glow(ctx, x, y, r * 2.3, hsla(p.hue + 24, 98, 74 + night * 8, 1), pulse * (.24 + night * .12));
  ctx.strokeStyle = gradient
    ? hsla(p.hue + 54, 98, 78 + night * 6, .45 * pulse)
    : hsla(p.hue + 54, 72, 68, .5 * pulse);
  ctx.lineWidth = .8 + pulse * 1.1;
  for (let i = 0; i < 3; i++) {
    const a = p.seed + i * TAU / 3 + performance.now() / 700;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * r * .22, y + Math.sin(a) * r * .16, r * (.38 + i * .1), 0, TAU);
    ctx.stroke();
  }
  ctx.restore();
}

function drawLineGrass(ctx, p, tx, ty, ground, hh, gradient, night) {
  const branches = p.type === 'linear' ? 5 : 3;
  ctx.strokeStyle = gradient
    ? hsla(p.hue, 90, 72 + night * 8, .78)
    : hsla(p.hue, 62, 52, .82);
  ctx.lineWidth = p.type === 'linear' ? .9 : 1.1;
  for (let i = 1; i <= branches; i++) {
    const q = i / (branches + 1);
    const y = ground - hh * q;
    const x = p.x + (tx - p.x) * q;
    const span = (7 + q * 15) * p.width;
    ctx.beginPath();
    ctx.moveTo(x, y + span * .55);
    ctx.lineTo(x - span, y);
    ctx.lineTo(x, y + span * .28);
    ctx.lineTo(x + span, y);
    ctx.stroke();
  }
  if (p.type === 'grass') {
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(p.x, ground);
      ctx.quadraticCurveTo(p.x + side * 10, ground - hh * .45, tx + side * 18, ty + 13);
      ctx.stroke();
    }
  }
}

function drawMushroom(ctx, p, x, y, night, gradient) {
  const r = (6 + 13 * p.growth) * p.width;
  if (gradient) glow(ctx, x, y, r * 3.6, hsla(p.hue, 98, 68, 1), .28 + night * .38 + p.impact * .2);
  ctx.strokeStyle = gradient ? 'rgba(235,255,230,.6)' : 'rgba(47,91,61,.75)';
  ctx.lineWidth = Math.max(.8, p.width);
  ctx.beginPath();
  ctx.moveTo(x, y + 2);
  ctx.lineTo(x, y + r * 1.7);
  ctx.stroke();
  const g = ctx.createRadialGradient(x - r * .25, y - r * .55, 1, x, y, r * 1.35);
  g.addColorStop(0, '#fffbd0');
  g.addColorStop(.34, hsla(p.hue, 95, 77, .98));
  g.addColorStop(1, hsla(p.hue + 12, 88, 45, .7));
  ctx.fillStyle = gradient ? g : hsla(p.hue, 73, 62, .94);
  ctx.beginPath();
  ctx.moveTo(x - r, y);
  ctx.quadraticCurveTo(x, y - r * 1.2, x + r, y);
  ctx.quadraticCurveTo(x, y + r * .28, x - r, y);
  ctx.fill();
}

function drawFlower(ctx, p, x, y, night, gradient) {
  const r = (4.5 + 10.5 * p.growth) * p.width;
  if (gradient) glow(ctx, x, y, r * 3.8, hsla(p.hue, 98, 72, 1), .22 + night * .42 + p.impact * .25);
  for (let i = 0; i < p.petals; i++) {
    const a = i / p.petals * TAU + p.seed;
    ctx.fillStyle = gradient
      ? hsla(p.hue + i * 5, 94, 72 + night * 7, .9)
      : hsla(p.hue + i * 3, 73, 62, .9);
    ctx.beginPath();
    ctx.ellipse(
      x + Math.cos(a) * r,
      y + Math.sin(a) * r,
      r * .62,
      r * .25,
      a,
      0,
      TAU,
    );
    ctx.fill();
  }
  ctx.fillStyle = gradient ? '#fff7af' : hsla(p.hue + 35, 86, 69, .95);
  ctx.beginPath();
  ctx.arc(x, y, r * .3, 0, TAU);
  ctx.fill();
}

export function particle(x, y, hue = pick(HUES), kind = 'spark') {
  const a = rand(TAU);
  const speed = kind === 'spore' ? rand(.7, 3.2) : rand(.45, 2.8);
  return {
    x,
    y,
    px: x,
    py: y,
    vx: Math.cos(a) * speed,
    vy: Math.sin(a) * speed,
    hue,
    kind,
    life: 1,
    r: rand(1.4, 4.2),
    spin: rand(TAU),
    seed: rand(100),
  };
}

export function updateParticles(items, dt, w, h, plants = []) {
  const step = Math.min(2.2, dt * 60);
  for (let i = items.length - 1; i >= 0; i--) {
    const p = items[i];
    p.px = p.x;
    p.py = p.y;
    p.x += p.vx * step;
    p.y += p.vy * step;
    p.vx *= Math.pow(.984, step);
    p.vy *= Math.pow(.984, step);
    if (p.kind === 'drop') p.vy += .14 * step;
    if (p.kind === 'spore' || p.kind === 'pollen') p.vy += .018 * step;
    if (p.kind === 'butterfly') {
      p.x += Math.sin(p.seed + p.life * 18) * 1.5 * step;
      p.y -= .25 * step;
    }

    const decay = p.kind === 'trail' ? .17 : p.kind === 'spore' ? .15 : p.kind === 'butterfly' ? .18 : .42;
    p.life -= dt * decay;

    if ((p.kind === 'drop' || p.kind === 'spore' || p.kind === 'trail') && plants.length) {
      let touched = false;
      for (const target of plants) {
        const ground = h * (.88 + (target.layer - .9) * .035);
        const topY = ground - target.h * target.growth;
        const radius = p.kind === 'trail' ? 34 : p.kind === 'spore' ? 52 : 45;
        if (Math.abs(target.x - p.x) < radius && Math.abs(topY - p.y) < radius * 1.2) {
          const wet = p.kind === 'drop';
          target.impact = Math.max(target.impact, wet ? 1.2 : .88);
          target.bloom = Math.max(target.bloom, wet ? .72 : 1);
          target.target = clamp(target.target + (wet ? .14 : .038), 0, 1.22);
          p.vx += (p.x - target.x) * .012;
          p.vy -= p.kind === 'spore' ? .55 : .35;
          touched = true;
        }
      }
      if (touched && p.kind === 'drop') {
        items.splice(i, 1);
        continue;
      }
    }

    if (p.kind === 'drop' && p.y > h * .88) {
      for (const target of plants) {
        if (Math.abs(target.x - p.x) < 70) {
          target.target = clamp(target.target + .16, 0, 1.18);
          target.impact = 1;
        }
      }
      items.splice(i, 1);
      continue;
    }
    if (p.life <= 0 || p.x < -80 || p.x > w + 80 || p.y < -100 || p.y > h + 80) items.splice(i, 1);
  }
}

export function drawParticles(ctx, items) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';
  for (const p of items) {
    const color = hsla(p.hue, 96, 72, 1);
    ctx.globalAlpha = clamp(p.life);
    if (p.kind === 'butterfly') {
      drawButterfly(ctx, p.x, p.y, p.r * 1.5, p.hue, p.life, p.spin + p.life * 7);
    } else if (p.kind === 'flowerlet') {
      drawMiniFlower(ctx, p.x, p.y, p.r * 1.55, p.hue, p.life, p.spin + p.life * 7);
    } else if (p.kind === 'drop') {
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - 3);
      ctx.quadraticCurveTo(p.x - 3, p.y + 5, p.x, p.y + 10);
      ctx.quadraticCurveTo(p.x + 3, p.y + 5, p.x, p.y - 3);
      ctx.stroke();
    } else if (p.kind === 'trail') {
      ctx.strokeStyle = color;
      ctx.lineWidth = Math.max(.8, p.r * .6);
      ctx.beginPath();
      ctx.moveTo(p.px, p.py);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
      glow(ctx, p.x, p.y, p.r * 3.5, color, p.life * .36);
    } else if (p.kind === 'spore' || p.kind === 'pollen') {
      glow(ctx, p.x, p.y, p.r * 4, color, p.life * .52);
      ctx.fillStyle = p.kind === 'spore' ? '#fff08a' : '#fff4a8';
      ctx.beginPath();
      if (p.kind === 'spore') {
        const a = p.spin;
        ctx.moveTo(p.x + Math.cos(a) * p.r, p.y + Math.sin(a) * p.r);
        ctx.lineTo(p.x + Math.cos(a + TAU / 3) * p.r, p.y + Math.sin(a + TAU / 3) * p.r);
        ctx.lineTo(p.x + Math.cos(a + TAU * 2 / 3) * p.r, p.y + Math.sin(a + TAU * 2 / 3) * p.r);
        ctx.closePath();
      } else {
        ctx.arc(p.x, p.y, p.r * .42, 0, TAU);
      }
      ctx.fill();
    } else {
      glow(ctx, p.x, p.y, p.r * 3, color, p.life * .58);
    }
  }
  ctx.restore();
}

export function drawMiniFlower(ctx, x, y, r, hue, alpha = 1, phase = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(phase * .2);
  ctx.globalAlpha = alpha;
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * TAU;
    ctx.fillStyle = hsla(hue + i * 5, 94, 72, .82);
    ctx.beginPath();
    ctx.ellipse(Math.cos(a) * r * .72, Math.sin(a) * r * .72, r * .44, r * .18, a, 0, TAU);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,249,180,.9)';
  ctx.beginPath();
  ctx.arc(0, 0, r * .22, 0, TAU);
  ctx.fill();
  ctx.restore();
}

export function drawButterfly(ctx, x, y, r, hue, alpha = 1, phase = 0) {
  const flap = .35 + Math.abs(Math.sin(phase)) * .7;
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = hsla(hue, 94, 72, .9);
  ctx.beginPath();
  ctx.ellipse(-r * .62, 0, r * flap, r * .48, -.4, 0, TAU);
  ctx.ellipse(r * .62, 0, r * flap, r * .48, .4, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,225,.75)';
  ctx.lineWidth = .7;
  ctx.beginPath();
  ctx.moveTo(0, -r * .1);
  ctx.lineTo(0, r * .85);
  ctx.stroke();
  ctx.restore();
}

export function drawFaceGarden(ctx, face, time = 0, intensity = 1) {
  if (!face?.anchors) return;
  const anchors = [
    [face.anchors.leftEye, 0],
    [face.anchors.rightEye, 185],
    [face.anchors.mouth, 318],
  ];
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const [a, hue] of anchors) {
    if (!a) continue;
    const r = a === face.anchors.mouth ? 6 : 4.2;
    for (let i = 0; i < 5; i++) {
      const angle = i / 5 * TAU + time * .25;
      ctx.fillStyle = hsla(hue + i * 8, 94, 72, .55 * intensity);
      ctx.beginPath();
      ctx.ellipse(
        a.x + Math.cos(angle) * r,
        a.y + Math.sin(angle) * r,
        r * .65,
        r * .22,
        angle,
        0,
        TAU,
      );
      ctx.fill();
    }
  }
  ctx.restore();
}

export function cap(items, n) {
  if (items.length > n) items.splice(0, items.length - n);
}
