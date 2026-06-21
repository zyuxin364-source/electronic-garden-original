import { rand, pick, cover, glow, hsla, simPerson, clamp } from '../core/utils.js';
import {
  HUES,
  plant,
  drawPlant,
  updatePlants,
  particle,
  updateParticles,
  drawParticles,
  drawFaceGarden,
  cap,
} from './gardenShared.js';

const HAND_EDGES = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [0, 9], [9, 10], [10, 11], [11, 12],
  [0, 13], [13, 14], [14, 15], [15, 16],
  [0, 17], [17, 18], [18, 19], [19, 20],
  [5, 9], [9, 13], [13, 17],
];
const TAU = Math.PI * 2;

export function createFirstGarden(env) {
  const plants = [];
  const particles = [];
  let lastMouth = false;
  let lastBlink = false;
  let tearClock = 0;
  let mushroomClock = 0;
  let trailClock = 0;
  let sporeCooldown = 0;
  let rightWasPat = false;
  let leftPinchPulse = 0;
  let rightPatPulse = 0;
  let targetMagic = 0;

  function seed() {
    plants.length = 0;
    particles.length = 0;
    lastMouth = false;
    lastBlink = false;
    tearClock = 0;
    mushroomClock = 0;
    trailClock = 0;
    sporeCooldown = 0;
    rightWasPat = false;
    leftPinchPulse = 0;
    rightPatPulse = 0;
    targetMagic = 0;
    for (let i = 0; i < 24; i++) {
      const type = i < 7 ? 'mushroom' : i < 15 ? 'flower' : i < 20 ? 'grass' : 'linear';
      const p = plant(rand(env.w * .018, env.w * .982), rand(env.h * .055, env.h * .245), type);
      p.growth = rand(.18, .72);
      p.target = rand(.5, .92);
      p.width = rand(.54, .95);
      plants.push(p);
    }
  }

  function growMushroom(hand) {
    const ground = env.h * .88;
    const alignedHeight = Math.max(env.h * .06, Math.min(env.h * .29, ground - hand.pinchPoint.y + rand(-14, 24)));
    const p = plant(hand.pinchPoint.x + rand(-15, 15), alignedHeight, 'mushroom', pick([48, 58, 106, 164, 318]));
    p.growth = .04;
    p.target = rand(.72, 1.08);
    p.width = rand(.78, 1.18);
    plants.push(p);
    for (let i = 0; i < 12; i++) {
      const mote = particle(hand.pinchPoint.x, hand.pinchPoint.y, p.hue, 'pollen');
      mote.vx = rand(-1.5, 1.5);
      mote.vy = rand(-2.5, -.4);
      mote.r = rand(1.2, 3.2);
      particles.push(mote);
    }
  }

  function releaseSpores(hand) {
    for (let i = 0; i < 68; i++) {
      const p = particle(hand.palm.x + rand(-24, 24), hand.palm.y + rand(-18, 18), pick([45, 52, 58, 66]), 'spore');
      p.vx = hand.vx * .0035 + rand(-4.2, 4.2);
      p.vy = hand.vy * .002 + rand(-3.4, .75);
      p.r = rand(1.4, 4.1);
      p.life = rand(.8, 1.15);
      particles.push(p);
    }
    for (let i = 0; i < 10; i++) {
      const p = particle(hand.indexTip.x + rand(-8, 8), hand.indexTip.y + rand(-8, 8), pick([185, 205, 58]), 'trail');
      p.vx = hand.vx * .004 + rand(-.8, .8);
      p.vy = hand.vy * .004 + rand(-.8, .8);
      p.r = rand(1.4, 2.8);
      particles.push(p);
    }
  }

  function releaseTears(face) {
    for (const eye of [face.anchors.leftEye, face.anchors.rightEye]) {
      for (let i = 0; i < 15; i++) {
        const p = particle(eye.x + rand(-9, 9), eye.y + rand(2, 12), pick([185, 194, 205]), 'drop');
        p.vx = rand(-.35, .35);
        p.vy = rand(.45, 1.45);
        p.life = rand(1.25, 1.8);
        particles.push(p);
      }
    }
  }

  function mouthBloom(face) {
    const mouth = face.anchors.mouth;
    for (let i = 0; i < 26; i++) {
      const p = particle(mouth.x + rand(-8, 8), mouth.y + rand(-5, 5), pick(HUES), 'butterfly');
      p.vx = rand(-3.4, 3.4);
      p.vy = rand(-3.4, -.4);
      p.r = rand(2.2, 5.2);
      particles.push(p);
    }
    for (let i = 0; i < 18; i++) {
      const p = particle(mouth.x + rand(-10, 10), mouth.y + rand(-6, 8), pick([48, 58, 106, 164, 318, 338]), 'flowerlet');
      p.vx = rand(-2.2, 2.2);
      p.vy = rand(-2.8, -.25);
      p.r = rand(2.4, 5.4);
      p.life = rand(.75, 1.2);
      particles.push(p);
    }
    for (let i = 0; i < 4; i++) {
      const ground = env.h * .88;
      const h = Math.max(env.h * .065, Math.min(env.h * .24, ground - mouth.y + rand(-18, 30)));
      const p = plant(mouth.x + rand(-62, 62), h, 'flower', pick(HUES));
      p.growth = .03;
      p.target = rand(.58, .92);
      p.width = rand(.6, .95);
      plants.push(p);
    }
  }

  return {
    enter: seed,
    pointer(x, y) {
      targetMagic++;
      for (let i = 0; i < 36; i++) {
        const p = particle(x + rand(-20, 20), y + rand(-20, 20), pick(HUES), i % 3 ? 'spore' : 'butterfly');
        p.vx = rand(-2.2, 2.2);
        p.vy = rand(-2.5, 1);
        particles.push(p);
      }
    },
    update(dt, e) {
      updatePlants(plants, dt, e.sway);
      mushroomClock -= dt;
      trailClock -= dt;
      sporeCooldown -= dt;
      tearClock -= dt;
      leftPinchPulse = Math.max(0, leftPinchPulse - dt * 2.8);
      rightPatPulse = Math.max(0, rightPatPulse - dt * 2.4);

      const left = e.left;
      const right = e.right;
      const leftPinch = Boolean(left?.pinching && (left.pinch == null || left.pinch > .42));
      if (leftPinch && mushroomClock <= 0) {
        growMushroom(left);
        mushroomClock = .32;
        leftPinchPulse = 1;
      }

      const rightFast = Boolean(right && right.speed > env.w * .24);
      const rightPat = Boolean(right && right.open && right.vy > env.h * .18 && rightFast);
      const deliberateRightBurst = Boolean(right && (e.clap || (rightPat && !rightWasPat)));
      if (deliberateRightBurst && sporeCooldown <= 0) {
        releaseSpores(right);
        sporeCooldown = .34;
        rightPatPulse = 1;
      }
      rightWasPat = rightPat;

      if (e.blink && e.face && (!lastBlink || tearClock <= 0)) {
        releaseTears(e.face);
        tearClock = .22;
      }
      if (e.mouthOpen && !lastMouth && e.face) mouthBloom(e.face);
      lastBlink = e.blink;
      lastMouth = e.mouthOpen;

      if (trailClock <= 0) {
        for (const hand of e.hands || []) {
          const deliberateTrail = hand.pinching || (hand.open && hand.speed > env.w * .16);
          if (!deliberateTrail) continue;
          for (const tip of hand.tips) {
            const p = particle(tip.x, tip.y, pick(HUES), 'trail');
            p.vx = hand.vx * .004 + rand(-.8, .8);
            p.vy = hand.vy * .004 + rand(-.8, .8);
            p.life = rand(.65, 1);
            particles.push(p);
          }
        }
        trailClock = .025;
      }

      updateParticles(particles, dt, env.w, env.h, plants);
      cap(plants, 95);
      cap(particles, 950);
    },
    render() {
      const c = env.ctx;
      c.fillStyle = '#111';
      c.fillRect(0, 0, env.w, env.h);
      if (!cover(c, env.video, env.w, env.h, true, .88)) simPerson(c, env.w, env.h, .82);
      const wash = c.createLinearGradient(0, 0, 0, env.h);
      wash.addColorStop(0, 'rgba(12,8,10,.05)');
      wash.addColorStop(.55, 'rgba(8,10,10,.09)');
      wash.addColorStop(1, 'rgba(2,6,4,.28)');
      c.fillStyle = wash;
      c.fillRect(0, 0, env.w, env.h);

      const ordered = [...plants].sort((a, b) => a.layer - b.layer);
      for (const p of ordered) drawPlant(c, p, env.h, 0, false);
      drawParticles(c, particles);
      drawFaceGarden(c, env.events.face, performance.now() / 1000, (env.events.mouthOpen || env.events.blink) ? .58 : .28);

      c.save();
      c.globalCompositeOperation = 'lighter';
      for (const hand of env.events.hands || []) {
        const isLeft = hand.role === 'Left' || hand === env.events.left;
        const accent = isLeft ? 'rgba(79,255,182,.9)' : 'rgba(255,232,92,.92)';
        drawHandGuide(c, hand, isLeft, env.w, env.h, isLeft ? leftPinchPulse : rightPatPulse);
        for (const tip of hand.tips) glow(c, tip.x, tip.y, 8, accent, .16);
        if (isLeft && hand.pinching) glow(c, hand.pinchPoint.x, hand.pinchPoint.y, 34, 'rgba(105,255,180,.72)', .45);
        if (!isLeft && rightPatPulse > .05) glow(c, hand.palm.x, hand.palm.y, 54, 'rgba(255,226,89,.58)', rightPatPulse * .44);
      }
      c.restore();
    },
    diagnostics: () => ({
      plants: plants.length,
      particles: particles.length,
      mushrooms: plants.filter((p) => p.type === 'mushroom').length,
      lineGrass: plants.filter((p) => p.type === 'linear' || p.type === 'grass').length,
      butterflies: particles.filter((p) => p.kind === 'butterfly').length,
      drops: particles.filter((p) => p.kind === 'drop').length,
      spores: particles.filter((p) => p.kind === 'spore').length,
      trails: particles.filter((p) => p.kind === 'trail').length,
      targetMagic,
    }),
  };
}

function syntheticHandPoints(h, w, hgt) {
  const wrist = h.pts?.[0] || { x: h.palm.x, y: h.palm.y + hgt * .085 };
  const tips = h.tips || [];
  if (!tips.length) return [];
  const pts = Array.from({ length: 21 }, () => ({ x: h.palm.x, y: h.palm.y }));
  pts[0] = wrist;
  for (let finger = 0; finger < 5; finger++) {
    const tip = tips[finger] || h.palm;
    const start = [1, 5, 9, 13, 17][finger];
    const spread = (finger - 2) * Math.max(16, w * .018);
    const base = {
      x: wrist.x + (h.palm.x - wrist.x) * .55 + spread * .38,
      y: wrist.y + (h.palm.y - wrist.y) * .55,
    };
    for (let j = 0; j < 4; j++) {
      const t = (j + 1) / 4;
      pts[start + j] = {
        x: base.x + (tip.x - base.x) * t + Math.sin(t * Math.PI) * spread * .16,
        y: base.y + (tip.y - base.y) * t - Math.sin(t * Math.PI) * 8,
      };
    }
  }
  return pts;
}

function drawHandGuide(c, hand, isLeft, w, h, pulse = 0) {
  if (!hand?.palm) return;
  const pts = hand.pts?.length >= 21 ? hand.pts : syntheticHandPoints(hand, w, h);
  if (!pts.length) return;
  const baseHue = isLeft ? 154 : 50;
  const label = isLeft ? '左手捏合：种下小蘑菇' : '右手拍击：释放孢子';
  const palmScale = Math.max(34, Math.hypot((pts[9]?.x || hand.palm.x) - pts[0].x, (pts[9]?.y || hand.palm.y) - pts[0].y));

  c.save();
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.strokeStyle = hsla(baseHue, 95, 74, .46 + pulse * .28);
  c.lineWidth = clamp(palmScale * .008, .8, 1.8);
  for (const [a, b] of HAND_EDGES) {
    if (!pts[a] || !pts[b]) continue;
    c.beginPath();
    c.moveTo(pts[a].x, pts[a].y);
    c.lineTo(pts[b].x, pts[b].y);
    c.stroke();
  }
  for (let i = 0; i < pts.length; i++) {
    const tip = i === 4 || i === 8 || i === 12 || i === 16 || i === 20;
    const r = tip ? clamp(palmScale * .019, 2.1, 4.5) : clamp(palmScale * .008, 1, 2.1);
    if (tip) glow(c, pts[i].x, pts[i].y, r * 5.2, hsla(baseHue, 98, 72, 1), .18 + pulse * .14);
    c.fillStyle = tip ? hsla(baseHue, 98, 72, .86) : `rgba(244,255,240,${.42 + pulse * .22})`;
    c.beginPath();
    c.arc(pts[i].x, pts[i].y, r, 0, TAU);
    c.fill();
  }
  if (isLeft && hand.pinching && hand.pinchPoint) {
    c.strokeStyle = 'rgba(217,255,198,.7)';
    c.lineWidth = 1.2;
    c.beginPath();
    c.arc(hand.pinchPoint.x, hand.pinchPoint.y, clamp(palmScale * .052, 6, 14), 0, TAU);
    c.stroke();
  }
  if (!isLeft && pulse > .04) {
    c.strokeStyle = `rgba(255,241,137,${pulse * .62})`;
    c.lineWidth = 1 + pulse * 1.4;
    for (let i = 0; i < 7; i++) {
      const a = -Math.PI / 2 + (i - 3) * .23;
      c.beginPath();
      c.moveTo(hand.palm.x, hand.palm.y);
      c.lineTo(hand.palm.x + Math.cos(a) * palmScale * (1.1 + pulse), hand.palm.y + Math.sin(a) * palmScale * (1.1 + pulse));
      c.stroke();
    }
  }

  c.globalCompositeOperation = 'source-over';
  c.font = '700 12px system-ui, sans-serif';
  c.textAlign = 'center';
  c.fillStyle = isLeft ? 'rgba(159,255,211,.92)' : 'rgba(255,235,142,.92)';
  c.shadowColor = isLeft ? 'rgba(37,255,159,.42)' : 'rgba(255,219,72,.42)';
  c.shadowBlur = 8;
  const y = clamp(hand.palm.y + palmScale * .72, 28, h - 28);
  c.fillText(label, clamp(hand.palm.x, 82, w - 82), y);
  c.restore();
}
