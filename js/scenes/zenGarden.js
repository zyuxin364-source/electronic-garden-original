import { rand, pick, cover, glow, hsla, damp, TAU, clamp, simPerson } from '../core/utils.js';
import {
  HUES,
  plant,
  drawPlant,
  updatePlants,
  particle,
  updateParticles,
  drawParticles,
  drawButterfly,
  drawFaceGarden,
  cap,
} from './gardenShared.js';

export function createZenGarden(env) {
  const plants = [];
  const particles = [];
  const lightRain = [];
  const nightGlyphs = [];
  const ambientButterflies = [];
  const nocturneStars = [];
  const nocturneStems = [];
  let night = 0;
  let targetNight = 0;
  let nightPortal = 0;
  let mushroomClock = 0;
  let trailClock = 0;
  let sporeCooldown = 0;
  let lastMouth = false;
  let rightWasFast = false;
  let ringPulse = 0;
  let clearCount = 0;
  let targetMagic = 0;
  let smoothSway = 0;
  let nightCenterX = 0;
  let nightCenterY = 0;
  let nightCenterReady = false;
  let nightGap = 1;
  let strictNightGather = false;
  let gatherConfidence = 0;
  let nightCommitted = false;
  let lastEvents = null;

  function seed() {
    plants.length = 0;
    particles.length = 0;
    lightRain.length = 0;
    nightGlyphs.length = 0;
    ambientButterflies.length = 0;
    nocturneStars.length = 0;
    nocturneStems.length = 0;
    night = 0;
    targetNight = 0;
    nightPortal = 0;
    mushroomClock = 0;
    trailClock = 0;
    sporeCooldown = 0;
    lastMouth = false;
    rightWasFast = false;
    ringPulse = 0;
    clearCount = 0;
    targetMagic = 0;
    smoothSway = 0;
    nightCenterX = env.w * .5;
    nightCenterY = env.h * .36;
    nightCenterReady = false;
    nightGap = 1;
    strictNightGather = false;
    gatherConfidence = 0;
    nightCommitted = false;
    lastEvents = null;

    for (let i = 0; i < 132; i++) {
      const roll = Math.random();
      const type = roll < .18 ? 'dome' : roll < .48 ? 'flower' : roll < .84 ? 'linear' : 'grass';
      const cluster = Math.random();
      const x = cluster < .34
        ? rand(env.w * .03, env.w * .36)
        : cluster < .68
          ? rand(env.w * .38, env.w * .66)
          : rand(env.w * .68, env.w * .98);
      const p = plant(x, rand(env.h * .055, env.h * .36), type);
      p.growth = rand(.48, .99);
      p.target = rand(.82, 1.16);
      p.width = type === 'linear' || type === 'grass' ? rand(.34, .78) : rand(.58, 1.22);
      p.petals = type === 'flower' ? pick([5, 5, 6, 7, 8]) : p.petals;
      p.poseBias = rand(-.9, .9);
      p.videoStem = pick(['needle', 'arc', 'ladder', 'soft']);
      plants.push(p);
    }
    for (let i = 0; i < 154; i++) {
      lightRain.push({
        x: rand(env.w),
        y: rand(env.h * .04, env.h * .87),
        hue: pick(HUES),
        size: rand(3.5, 10),
        speed: rand(8, 30),
        drift: rand(-8, 8),
        alpha: rand(.22, .72),
        phase: rand(TAU),
        layer: rand(.55, 1.25),
      });
    }
    const columns = [env.w * .18, env.w * .35, env.w * .5, env.w * .64, env.w * .82];
    for (let i = 0; i < 58; i++) {
      const column = columns[i % columns.length] + rand(-env.w * .035, env.w * .035);
      nightGlyphs.push({
        x: column,
        y: rand(env.h * .08, env.h * .82),
        hue: pick([48, 58, 106, 164, 185, 205, 318, 338]),
        size: rand(4.5, 10.5),
        speed: rand(8, 24),
        phase: rand(TAU),
        alpha: rand(.25, .72),
      });
    }
    for (let i = 0; i < 26; i++) {
      ambientButterflies.push({
        x: rand(env.w),
        y: rand(env.h * .15, env.h * .75),
        hue: pick(HUES),
        size: rand(2.2, 5.5),
        phase: rand(TAU),
        speed: rand(.15, .45),
      });
    }
    for (let i = 0; i < 150; i++) {
      nocturneStars.push({
        x: rand(env.w),
        y: rand(env.h * .02, env.h * .88),
        r: rand(.45, 1.9),
        hue: pick([184, 194, 216, 260, 282]),
        alpha: rand(.22, .92),
        phase: rand(TAU),
      });
    }
    for (let i = 0; i < 58; i++) {
      const x = rand(env.w * .04, env.w * .96);
      nocturneStems.push({
        x,
        h: rand(env.h * .055, env.h * .36),
        hue: pick([184, 194, 260, 282, 306]),
        phase: rand(TAU),
        bend: rand(-36, 36),
        style: pick(['line', 'line', 'line', 'flower', 'cap', 'ghost']),
        layer: rand(.55, 1.15),
      });
    }
  }

  function growAt(x, kind = 'flower', y = null) {
    const ground = env.h * .88;
    const h = y == null
      ? rand(env.h * .075, env.h * .31)
      : Math.max(env.h * .07, Math.min(env.h * .34, ground - y + rand(-18, 28)));
    const p = plant(x + rand(-18, 18), h, kind, pick(HUES));
    p.growth = .02;
    p.target = rand(.74, 1.12);
    p.width = kind === 'linear' ? rand(.45, .82) : rand(.58, 1.05);
    plants.push(p);
    for (let i = 0; i < 14; i++) {
      const spark = particle(x + rand(-9, 9), (y ?? env.h * .66) + rand(-24, 24), p.hue, i % 5 ? 'pollen' : 'flowerlet');
      spark.vx = rand(-1.4, 1.4);
      spark.vy = rand(-2.9, -.35);
      spark.r = rand(1.7, 4.2);
      particles.push(spark);
    }
  }

  function sporeBurst(hand) {
    for (let i = 0; i < 78; i++) {
      const p = particle(hand.palm.x + rand(-28, 28), hand.palm.y + rand(-20, 20), pick([45, 52, 58, 66]), 'spore');
      p.vx = hand.vx * .0035 + rand(-4, 4);
      p.vy = hand.vy * .0025 + rand(-3.6, 1);
      p.r = rand(1.4, 4.2);
      particles.push(p);
    }
  }

  function tears(face) {
    for (let i = 0; i < 38; i++) {
      const eye = i % 2 ? face.anchors.leftEye : face.anchors.rightEye;
      const p = particle(eye.x + rand(-14, 14), eye.y + rand(2, 16), pick([178, 190, 204]), 'drop');
      p.vx = rand(-.5, .5);
      p.vy = rand(1.4, 3.8);
      particles.push(p);
    }
  }

  function mouthMagic(face) {
    const mouth = face.anchors.mouth;
    for (let i = 0; i < 42; i++) {
      const p = particle(mouth.x + rand(-12, 12), mouth.y + rand(-6, 7), pick(HUES), 'butterfly');
      p.vx = rand(-4.2, 4.2);
      p.vy = rand(-4.2, -.45);
      p.r = rand(2.4, 5.8);
      particles.push(p);
    }
    for (let i = 0; i < 22; i++) {
      const p = particle(mouth.x + rand(-13, 13), mouth.y + rand(-7, 9), pick(HUES), 'flowerlet');
      p.vx = rand(-2.7, 2.7);
      p.vy = rand(-3.4, -.25);
      p.r = rand(2.2, 5.5);
      p.life = rand(.75, 1.18);
      particles.push(p);
    }
    for (let i = 0; i < 8; i++) growAt(mouth.x + rand(-85, 85), 'flower');
  }

  return {
    enter: seed,
    pointer(x, y) {
      targetMagic++;
      for (let i = 0; i < 44; i++) {
        const p = particle(x + rand(-24, 24), y + rand(-24, 24), pick(HUES), i % 4 ? 'trail' : 'butterfly');
        p.vx = rand(-2.4, 2.4);
        p.vy = rand(-2.8, 1.2);
        particles.push(p);
      }
    },
    update(dt, e) {
      lastEvents = e;
      const safeDt = Math.min(Math.max(dt || 0, 0), 1 / 30);
      const gather = strictTwoHandGather(e, env.w, env.h, strictNightGather || gatherConfidence > .08);
      strictNightGather = gather.active;
      if (gather.active) {
        if (!nightCenterReady) {
          nightCenterX = gather.x;
          nightCenterY = gather.y;
          nightCenterReady = true;
        }
        nightCenterX = damp(nightCenterX, gather.x, 7.2, safeDt);
        nightCenterY = damp(nightCenterY, gather.y, 7.2, safeDt);
        nightGap = damp(nightGap, gather.gap, 6.5, safeDt);
      }
      gatherConfidence = clamp(
        gatherConfidence + (gather.active ? safeDt * 2.4 : -safeDt * (nightCommitted ? .16 : 1.42)),
        0,
        1,
      );
      if (gatherConfidence > .68) nightCommitted = true;
      const enteringNight = nightCommitted || gatherConfidence > .18;
      targetNight = enteringNight ? 1 : 0;
      night = damp(night, targetNight, enteringNight ? 4.4 : 1.18, safeDt);
      if (nightCommitted) night = Math.max(night, .88);
      ringPulse = damp(ringPulse, gather.active && nightPortal < .9 ? 1 : 0, gather.active ? 7.2 : 2.4, safeDt);
      nightPortal = damp(
        nightPortal,
        nightCommitted ? 1 : gatherConfidence > .32 ? .68 : 0,
        nightCommitted ? 6.2 : 2.9,
        safeDt,
      );
      if (nightCommitted) nightPortal = Math.max(nightPortal, .84);

      const rawSway = clamp(e.sway || 0, -env.w * 1.15, env.w * 1.15);
      smoothSway = damp(smoothSway, rawSway, rawSway ? 3.4 : 1.55, safeDt);
      updatePlants(plants, safeDt, smoothSway);
      mushroomClock -= dt;
      trailClock -= dt;
      sporeCooldown -= dt;

      if (e.left?.pinching && mushroomClock <= 0) {
        growAt(e.left.pinchPoint.x, 'dome', e.left.pinchPoint.y);
        mushroomClock = .12;
      }

      const right = e.right;
      const rightFast = Boolean(right && right.speed > env.w * .2);
      const rightPat = Boolean(right && right.vy > env.h * .14 && rightFast);
      if ((e.clap || rightPat || (rightFast && !rightWasFast)) && right && sporeCooldown <= 0) {
        sporeBurst(right);
        sporeCooldown = .22;
      }
      rightWasFast = rightFast;

      if (e.blink && e.face) tears(e.face);
      if (e.mouthOpen && !lastMouth && e.face) mouthMagic(e.face);
      lastMouth = e.mouthOpen;
      if (e.fist) {
        clearCount++;
        const fistHand = (e.hands || []).find((hand) => hand.fist) || e.right || e.left;
        const centerX = fistHand?.palm?.x ?? env.w * .5;
        for (let i = plants.length - 1; i >= 0; i--) {
          if (Math.abs(plants[i].x - centerX) < env.w * .16) plants.splice(i, 1);
        }
        for (let i = particles.length - 1; i >= 0; i--) {
          if (Math.abs(particles[i].x - centerX) < env.w * .2) particles.splice(i, 1);
        }
      }

      if (trailClock <= 0) {
        for (const hand of e.hands || []) {
          const moving = hand.speed > env.w * .018;
          if (!moving) continue;
          for (let i = 0; i < hand.tips.length; i++) {
            const tip = hand.tips[i];
            const count = hand.speed > env.w * .25 ? 2 : 1;
            for (let j = 0; j < count; j++) {
              const p = particle(tip.x + rand(-3, 3), tip.y + rand(-3, 3), HUES[(i + j * 2) % HUES.length], 'trail');
              p.vx = hand.vx * .0045 + rand(-1.1, 1.1);
              p.vy = hand.vy * .0045 + rand(-1.1, 1.1);
              p.r = rand(1.4, 3.7);
              p.life = rand(.72, 1);
              particles.push(p);
            }
          }
        }
        trailClock = .018;
      }

      for (const r of lightRain) {
        r.y += r.speed * safeDt * (.65 + r.layer * .35);
        r.x += (r.drift + Math.sin(performance.now() / 900 + r.phase) * 4) * safeDt;
        if (r.y > env.h * .9) {
          r.y = rand(-80, -8);
          r.x = rand(env.w);
        }
        if (r.x < -20) r.x = env.w + 20;
        if (r.x > env.w + 20) r.x = -20;
      }
      for (const g of nightGlyphs) {
        g.y += g.speed * safeDt * (.62 + night * .78);
        g.x += Math.sin(performance.now() / 850 + g.phase) * safeDt * (1.5 + night * 5.5);
        if (g.y > env.h * .9) {
          g.y = rand(-80, -8);
        }
      }
      const t = performance.now() / 1000;
      for (const b of ambientButterflies) {
        b.x += Math.cos(t * b.speed + b.phase) * safeDt * 8;
        b.y += Math.sin(t * b.speed * 1.7 + b.phase) * safeDt * 5;
      }

      updateParticles(particles, safeDt, env.w, env.h, plants);
      cap(plants, 190);
      cap(particles, 1900);
    },
    render() {
      const c = env.ctx;
      const renderEvents = lastEvents || env.events;
      c.fillStyle = '#04070b';
      c.fillRect(0, 0, env.w, env.h);
      const inNocturne = nightCommitted && nightPortal > .82;
      if (!inNocturne && !cover(c, env.video, env.w, env.h, true, .92 - night * .52)) {
        simPerson(c, env.w, env.h, .84 - night * .46);
      }

      if (!inNocturne) {
        const veil = c.createLinearGradient(0, 0, env.w, env.h);
        veil.addColorStop(0, `rgba(18,3,22,${.06 + night * .54})`);
        veil.addColorStop(.42, `rgba(3,13,22,${.08 + night * .58})`);
        veil.addColorStop(1, `rgba(0,3,13,${.19 + night * .66})`);
        c.fillStyle = veil;
        c.fillRect(0, 0, env.w, env.h);
        drawNightCameraDim(c, night, env.w, env.h, nightCenterReady ? { x: nightCenterX, y: nightCenterY } : null);
      }

      const ordered = [...plants].sort((a, b) => a.layer - b.layer);
      if (!inNocturne) {
        drawLightRain(c, lightRain, night);
        drawNightGlyphs(c, nightGlyphs, night * gatherConfidence * (1 - nightPortal * .86));
        const gradientDay = night < .16;
        if (gradientDay) {
          drawGradientGroundWash(c, env.w, env.h);
          for (const p of ordered) drawTrueGradientSurface(c, p, env.h, night);
        } else {
          for (const p of ordered) drawPlantAura(c, p, env.h, night);
          for (const p of ordered) {
            drawPlant(c, p, env.h, night, true);
            drawPlantGradientAccents(c, p, env.h, night);
            drawTrueGradientSurface(c, p, env.h, night);
          }
          drawParticleHalos(c, particles, night);
        }
        drawNightGrassLine(c, plants, night, env.w, env.h);
        drawGradientInteractionOverlay(c, renderEvents, env.w, env.h, night, gatherConfidence);
        drawParticles(c, particles);
      }
      if (nightPortal > .02) {
        drawNocturneScene(c, nocturneStars, nocturneStems, inNocturne ? 1 : nightPortal, env.w, env.h);
      }

      const t = performance.now() / 1000;
      if (nightPortal < .9) {
        c.save();
        c.globalCompositeOperation = 'lighter';
        for (const b of ambientButterflies) {
          drawButterfly(c, b.x, b.y, b.size, b.hue, .28 + night * .24, t * 4 + b.phase);
        }
        c.restore();
        drawFaceGarden(c, renderEvents.face, t, .62 + night * .26);
      }

      if (nightPortal < .9) {
        for (const hand of renderEvents.hands || []) {
          c.save();
          c.globalCompositeOperation = 'lighter';
          for (let i = 0; i < hand.tips.length; i++) {
            const tip = hand.tips[i];
            glow(c, tip.x, tip.y, 13, hsla(HUES[i * 2 % HUES.length], 96, 72, 1), .3);
          }
          if (hand.pinching) glow(c, hand.pinchPoint.x, hand.pinchPoint.y, 42, 'rgba(255,238,122,.68)', .45);
          c.restore();
        }
      }

      if (strictNightGather && ringPulse > .01 && nightCenterReady && nightPortal < .92) {
        drawMoonRing(c, { x: nightCenterX, y: nightCenterY, gap: nightGap }, ringPulse, night, env.w, env.h);
      }
    },
    diagnostics: () => ({
      plants: plants.length,
      flowers: plants.filter((p) => p.type === 'flower').length,
      mushrooms: plants.filter((p) => p.type === 'dome').length,
      lineGrass: plants.filter((p) => p.type === 'linear' || p.type === 'grass').length,
      particles: particles.length,
      spores: particles.filter((p) => p.kind === 'spore').length,
      drops: particles.filter((p) => p.kind === 'drop').length,
      butterflies: particles.filter((p) => p.kind === 'butterfly').length + ambientButterflies.length,
      trails: particles.filter((p) => p.kind === 'trail').length,
      rain: lightRain.length + nightGlyphs.length,
      night,
      moonRing: Math.max(ringPulse, gatherConfidence * .86),
      strictNightGather,
      gatherConfidence,
      nightCommitted,
      nightPortal,
      smoothSway,
      clears: clearCount,
      targetMagic,
    }),
  };
}

function drawLightRain(ctx, rain, night) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';
  for (const r of rain) {
    const s = r.size * r.layer;
    const alpha = r.alpha * (.62 - night * .44);
    if (alpha <= .018) continue;
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = hsla(r.hue, 92, 72 + night * 5, 1);
    ctx.lineWidth = Math.max(.65, r.layer);
    ctx.beginPath();
    ctx.moveTo(r.x - s, r.y - s * .25);
    ctx.lineTo(r.x, r.y + s * .62);
    ctx.lineTo(r.x + s, r.y - s * .25);
    ctx.stroke();
  }
  ctx.restore();
}

function drawNightGlyphs(ctx, glyphs, night) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';
  for (const g of glyphs) {
    const pulse = .72 + Math.sin(performance.now() / 420 + g.phase) * .28;
    const alpha = g.alpha * clamp(night * 1.15) * pulse;
    if (alpha <= .02) continue;
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = hsla(g.hue, 92, 72 + night * 8, 1);
    ctx.lineWidth = .8 + night * .55;
    const s = g.size * (1 + night * .18);
    ctx.beginPath();
    ctx.moveTo(g.x - s, g.y - s * .35);
    ctx.lineTo(g.x, g.y + s * .5);
    ctx.lineTo(g.x + s, g.y - s * .35);
    ctx.stroke();
  }
  ctx.restore();
}

function drawMoonRing(ctx, center, pulse, night, w, h) {
  const x = center.x ?? w * .5;
  const y = center.y ?? h * .38;
  const radius = Math.min(w, h) * (.135 + pulse * .06);
  const opacity = clamp(pulse * (.76 + night * .24));
  const t = performance.now() / 1000;

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  glow(ctx, x, y, radius * 1.75, 'rgba(205,225,255,.24)', opacity * .5);
  glow(ctx, x, y, radius * .18, 'rgba(255,246,184,.28)', opacity * .45);
  ctx.strokeStyle = `rgba(244,248,255,${opacity})`;
  ctx.lineWidth = 1.2 + pulse * 1.65;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, TAU);
  ctx.stroke();
  ctx.strokeStyle = `rgba(150,206,255,${opacity * .22})`;
  ctx.lineWidth = 6 + pulse * 2;
  ctx.beginPath();
  ctx.arc(x, y, radius * 1.035, 0, TAU);
  ctx.stroke();

  const moonA = -Math.PI * .66 + Math.sin(t * .42) * .035;
  const mx = x + Math.cos(moonA) * radius * .98;
  const my = y + Math.sin(moonA) * radius * .98;
  const mr = Math.min(w, h) * (.013 + pulse * .006);
  glow(ctx, mx, my, mr * 3.6, 'rgba(255,246,152,.7)', opacity * .58);
  const moon = ctx.createRadialGradient(mx - mr * .35, my - mr * .45, 0, mx, my, mr * 1.15);
  moon.addColorStop(0, 'rgba(255,255,224,.96)');
  moon.addColorStop(.62, 'rgba(255,240,117,.9)');
  moon.addColorStop(1, 'rgba(255,210,86,.08)');
  ctx.fillStyle = moon;
  ctx.beginPath();
  ctx.arc(mx, my, mr, Math.PI, TAU);
  ctx.fill();
  ctx.restore();
}

function strictTwoHandGather(events, w, h, wasActive = false) {
  const hands = (events.hands || []).filter((hand) => hand?.palm);
  const left = events.left?.palm
    ? events.left
    : hands.find((hand) => hand.role === 'Left')
      || hands.find((hand) => hand.screenSide === 'Left')
      || hands.find((hand) => hand.handedness === 'Left');
  const right = events.right?.palm
    ? events.right
    : hands.find((hand) => hand.role === 'Right')
      || hands.find((hand) => hand.screenSide === 'Right')
      || hands.find((hand) => hand.handedness === 'Right');
  if (!left || !right || left === right) {
    return { active: false, x: w * .5, y: h * .36, gap: 1 };
  }

  const dx = right.palm.x - left.palm.x;
  const dy = right.palm.y - left.palm.y;
  const measuredGap = Math.hypot(dx, dy) / Math.max(1, w);
  const eventGap = Number.isFinite(events.gap) ? events.gap : measuredGap;
  const gap = measuredGap;
  const measuredNear = measuredGap < (wasActive ? .36 : .245);
  const routedNear = eventGap < (wasActive ? .285 : .225) && measuredGap < (wasActive ? .43 : .34);
  const roughlyTogether = Math.abs(dy) < h * (wasActive ? .48 : .42);
  const crossingCenter = Math.min(left.palm.x, right.palm.x) < w * .56 && Math.max(left.palm.x, right.palm.x) > w * .44;
  const routedGather = Boolean(events.gather) && measuredGap < (wasActive ? .46 : .34);
  const x = (left.palm.x + right.palm.x) * .5;
  const y = (left.palm.y + right.palm.y) * .5;
  return {
    active: (measuredNear || routedNear || routedGather) && roughlyTogether && crossingCenter,
    x,
    y,
    gap,
  };
}

function plantGeometry(p, H) {
  const ground = H * (.88 + (p.layer - .9) * .035);
  const hh = p.h * p.growth;
  const t = performance.now() / 1000;
  const wind = Math.sin(t * .82 + p.seed) * (2.6 + p.layer * 3.2);
  const response = Math.sin(t * 5.2 + p.seed) * p.impact * 12;
  const lean = p.sway * hh * .15;
  const pose = (p.poseBias || 0) * hh * .032;
  const tx = p.baseX + wind + response + lean + pose;
  const ty = ground - hh;
  return { ground, hh, wind, lean, tx, ty };
}

function drawPlantAura(ctx, p, H, night) {
  const { ground, hh, wind, tx, ty } = plantGeometry(p, H);
  if (hh <= 1) return;
  const flowerLike = p.type === 'flower' || p.type === 'dome' || p.type === 'mushroom';
  const alpha = (.12 + night * .26) * (.72 + p.layer * .28);
  const r = (flowerLike ? 19 : 10) * p.width * (.75 + p.growth * .85);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  const stem = ctx.createLinearGradient(p.x, ground, tx, ty);
  stem.addColorStop(0, hsla(p.hue + 132, 95, 48 + night * 10, 0));
  stem.addColorStop(.45, hsla(p.hue + 92, 98, 62 + night * 9, alpha * .35));
  stem.addColorStop(1, hsla(p.hue + 36, 100, 76 + night * 7, alpha));
  ctx.strokeStyle = stem;
  ctx.lineWidth = Math.max(1.1, p.width * (flowerLike ? 2.2 : 1.55));
  ctx.beginPath();
  ctx.moveTo(p.x, ground);
  ctx.bezierCurveTo(
    p.x + p.sway * hh * .018,
    ground - hh * .28,
    tx - wind * .18,
    ground - hh * .72,
    tx,
    ty,
  );
  ctx.stroke();

  if (flowerLike) {
    glow(ctx, tx, ty, r * (2.7 + night * 1.35), hsla(p.hue + 18, 98, 72 + night * 8, 1), alpha * (.44 + night * .5));
  } else if (night > .04) {
    glow(ctx, tx, ty, r * 1.9, hsla(p.hue + 70, 95, 68 + night * 8, 1), alpha * .42);
  }
  ctx.restore();
}

function drawPlantGradientAccents(ctx, p, H, night) {
  const { ground, hh, wind, tx, ty } = plantGeometry(p, H);
  if (hh <= 1) return;

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';
  const stem = ctx.createLinearGradient(p.x, ground, tx, ty);
  stem.addColorStop(0, hsla(p.hue + 168, 88, 58, .12 + night * .08));
  stem.addColorStop(.5, hsla(p.hue + 74, 96, 66 + night * 6, .42 + night * .18));
  stem.addColorStop(1, hsla(p.hue + 22, 100, 78 + night * 6, .72 + night * .18));
  ctx.strokeStyle = stem;
  ctx.lineWidth = Math.max(.45, p.width * .7);
  ctx.beginPath();
  ctx.moveTo(p.x, ground);
  ctx.bezierCurveTo(
    p.x + p.sway * hh * .018,
    ground - hh * .3,
    tx - wind * .15,
    ground - hh * .73,
    tx,
    ty,
  );
  ctx.stroke();

  if (p.type === 'flower') {
    const r = (5.2 + 11.4 * p.growth) * p.width;
    const bloom = ctx.createRadialGradient(tx - r * .38, ty - r * .42, 0, tx, ty, r * 2.25);
    bloom.addColorStop(0, 'rgba(255,255,220,.9)');
    bloom.addColorStop(.23, hsla(p.hue + 44, 100, 78 + night * 6, .74));
    bloom.addColorStop(.58, hsla(p.hue, 96, 66 + night * 9, .34));
    bloom.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = bloom;
    ctx.beginPath();
    ctx.arc(tx, ty, r * 2.2, 0, TAU);
    ctx.fill();

    ctx.globalAlpha = .58 + night * .32;
    for (let i = 0; i < p.petals; i++) {
      const a = i / p.petals * TAU + p.seed;
      ctx.fillStyle = hsla(p.hue + 16 + i * 9, 100, 78 + night * 7, .38);
      ctx.beginPath();
      ctx.ellipse(
        tx + Math.cos(a) * r * 1.05,
        ty + Math.sin(a) * r * 1.05,
        r * .72,
        r * .2,
        a,
        0,
        TAU,
      );
      ctx.fill();
    }
  } else if (p.type === 'dome' || p.type === 'mushroom') {
    const r = (6 + 13 * p.growth) * p.width;
    const capGlow = ctx.createRadialGradient(tx - r * .4, ty - r * .65, 0, tx, ty, r * 1.7);
    capGlow.addColorStop(0, 'rgba(255,255,210,.82)');
    capGlow.addColorStop(.34, hsla(p.hue + 10, 98, 74 + night * 8, .62));
    capGlow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = capGlow;
    ctx.beginPath();
    ctx.ellipse(tx, ty - r * .08, r * 1.35, r * .95, 0, 0, TAU);
    ctx.fill();
  } else {
    const branches = p.type === 'linear' ? 5 : 3;
    ctx.lineWidth = Math.max(.45, p.width * .58);
    for (let i = 1; i <= branches; i++) {
      const q = i / (branches + 1);
      const y = ground - hh * q;
      const x = p.x + (tx - p.x) * q;
      const span = (5 + q * 13) * p.width;
      ctx.strokeStyle = hsla(p.hue + q * 55, 96, 70 + night * 8, .38 + night * .28);
      ctx.beginPath();
      ctx.moveTo(x, y + span * .22);
      ctx.lineTo(x - span * .72, y);
      ctx.moveTo(x, y + span * .22);
      ctx.lineTo(x + span * .72, y);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawTrueGradientSurface(ctx, p, H, night) {
  const { ground, hh, tx, ty, wind } = plantGeometry(p, H);
  if (hh <= 1 || night > .72) return;
  const t = performance.now() / 1000;
  const fade = clamp(1 - night * 1.2, 0, 1);
  const r = (p.type === 'flower' ? 11.5 : p.type === 'dome' || p.type === 'mushroom' ? 12.5 : 6.6) * p.width * clamp(.58 + p.growth, .45, 1.42);
  const palette = [
    hsla(p.hue + 112, 92, 68, .62 * fade),
    hsla(p.hue + 24, 96, 74, .66 * fade),
    hsla(p.hue + 190, 92, 80, .58 * fade),
    hsla(p.hue + 306, 92, 74, .52 * fade),
  ];

  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const stem = ctx.createLinearGradient(p.x, ground, tx, ty);
  stem.addColorStop(0, hsla(p.hue + 180, 88, 56, .12 * fade));
  stem.addColorStop(.36, palette[0]);
  stem.addColorStop(.72, palette[1]);
  stem.addColorStop(1, palette[3]);
  ctx.strokeStyle = stem;
  ctx.lineWidth = Math.max(.42, p.width * 1.12);
  ctx.beginPath();
  ctx.moveTo(p.x, ground + 1);
  ctx.bezierCurveTo(
    p.x + wind * .18,
    ground - hh * .32,
    tx - wind * .42,
    ground - hh * .72,
    tx,
    ty,
  );
  ctx.stroke();

  const core = ctx.createLinearGradient(p.x - 4, ground, tx + 4, ty);
  core.addColorStop(0, `rgba(255,255,255,${.04 * fade})`);
  core.addColorStop(.45, `rgba(210,255,236,${.18 * fade})`);
  core.addColorStop(1, `rgba(255,246,168,${.34 * fade})`);
  ctx.strokeStyle = core;
  ctx.lineWidth = .42;
  ctx.beginPath();
  ctx.moveTo(p.x, ground);
  ctx.bezierCurveTo(p.x + wind * .08, ground - hh * .36, tx - wind * .22, ground - hh * .76, tx, ty);
  ctx.stroke();

  if (p.type === 'linear' || p.type === 'grass') {
    drawReferenceGradientGrass(ctx, p, { ground, hh, tx, ty }, palette, fade);
    ctx.restore();
    return;
  }

  const head = ctx.createLinearGradient(tx - r * 1.2, ty - r, tx + r * 1.2, ty + r);
  head.addColorStop(0, palette[3]);
  head.addColorStop(.28, palette[2]);
  head.addColorStop(.56, palette[1]);
  head.addColorStop(1, palette[0]);
  ctx.fillStyle = head;
  ctx.globalAlpha = .72 * fade;
  if (p.type === 'dome' || p.type === 'mushroom') {
    const stemFill = ctx.createLinearGradient(tx - r * .16, ty, tx + r * .16, ty + r * 2.1);
    stemFill.addColorStop(0, `rgba(255,252,212,${.42 * fade})`);
    stemFill.addColorStop(1, `rgba(82,255,212,${.06 * fade})`);
    ctx.fillStyle = stemFill;
    ctx.beginPath();
    ctx.ellipse(tx, ty + r * .9, r * .18, r * 1.25, 0, 0, TAU);
    ctx.fill();

    const capGrad = ctx.createLinearGradient(tx - r * 1.25, ty - r * .9, tx + r * 1.28, ty + r * .42);
    capGrad.addColorStop(0, palette[3]);
    capGrad.addColorStop(.28, `rgba(210,255,244,${.72 * fade})`);
    capGrad.addColorStop(.56, palette[1]);
    capGrad.addColorStop(1, palette[0]);
    ctx.fillStyle = capGrad;
    ctx.beginPath();
    ctx.moveTo(tx - r * 1.2, ty + r * .1);
    ctx.quadraticCurveTo(tx - r * .25, ty - r * 1.25, tx + r * 1.2, ty + r * .1);
    ctx.quadraticCurveTo(tx, ty + r * .55, tx - r * 1.2, ty + r * .1);
    ctx.fill();
    ctx.strokeStyle = `rgba(255,255,245,${.38 * fade})`;
    ctx.lineWidth = .55;
    ctx.beginPath();
    ctx.moveTo(tx - r * .82, ty);
    ctx.quadraticCurveTo(tx, ty + r * .28, tx + r * .82, ty);
    ctx.stroke();
    ctx.globalAlpha = .38 * fade;
    for (let i = 0; i < 3; i++) {
      ctx.strokeStyle = palette[(i + 1) % palette.length];
      ctx.beginPath();
      ctx.moveTo(tx - r * (.72 - i * .18), ty + r * (.08 + i * .08));
      ctx.quadraticCurveTo(tx, ty + r * (.3 + i * .05), tx + r * (.72 - i * .18), ty + r * (.08 + i * .08));
      ctx.stroke();
    }
  } else {
    const petals = p.petals + (p.petals < 7 ? 1 : 0);
    for (let layer = 0; layer < 2; layer++) {
      ctx.globalAlpha = (layer ? .34 : .58) * fade;
      for (let i = 0; i < petals; i++) {
        const a = i / petals * TAU + p.seed + Math.sin(t * .72 + p.seed) * .035 + layer * .18;
        const petal = ctx.createLinearGradient(tx, ty, tx + Math.cos(a) * r * 2.15, ty + Math.sin(a) * r * 2.15);
        petal.addColorStop(0, 'rgba(255,255,238,.82)');
        petal.addColorStop(.42, palette[(i + layer) % palette.length]);
        petal.addColorStop(1, palette[(i + 2 + layer) % palette.length]);
        ctx.fillStyle = petal;
        ctx.beginPath();
        ctx.ellipse(
          tx + Math.cos(a) * r * (.88 + layer * .18),
          ty + Math.sin(a) * r * (.88 + layer * .18),
          r * (.72 - layer * .08),
          r * (.2 + layer * .03),
          a,
          0,
          TAU,
        );
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    glow(ctx, tx, ty, r * 2.4, hsla(p.hue + 38, 98, 76, 1), .11 * fade);
    ctx.fillStyle = `rgba(255,249,190,${.78 * fade})`;
    ctx.beginPath();
    ctx.arc(tx, ty, r * .26, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

function drawReferenceGradientGrass(ctx, p, geom, palette, fade) {
  const { ground, hh, tx, ty } = geom;
  const branches = p.videoStem === 'ladder' ? 6 : p.type === 'linear' ? 5 : 3;
  const t = performance.now() / 1000;
  for (let i = 1; i <= branches; i++) {
    const q = i / (branches + 1);
    const y = ground - hh * q;
    const x = p.x + (tx - p.x) * q;
    const side = i % 2 ? -1 : 1;
    const span = (6 + q * 17) * p.width * (p.videoStem === 'needle' ? .72 : 1);
    const lift = Math.sin(t * .6 + p.seed + i) * 1.2;
    const g = ctx.createLinearGradient(x - span, y, x + span, y);
    g.addColorStop(0, palette[3]);
    g.addColorStop(.48, `rgba(255,250,184,${.4 * fade})`);
    g.addColorStop(1, palette[2]);
    ctx.strokeStyle = g;
    ctx.lineWidth = p.videoStem === 'needle' ? .42 : .58;
    ctx.beginPath();
    ctx.moveTo(x, y + span * .16);
    ctx.quadraticCurveTo(x + side * span * .28, y - span * .08 + lift, x + side * span, y - span * .34 + lift);
    ctx.stroke();
    if (p.videoStem !== 'needle') {
      ctx.beginPath();
      ctx.moveTo(x, y + span * .12);
      ctx.quadraticCurveTo(x - side * span * .22, y - span * .02 - lift, x - side * span * .62, y - span * .18 - lift);
      ctx.stroke();
    }
  }
  if (p.type === 'grass') {
    ctx.strokeStyle = `rgba(218,255,232,${.2 * fade})`;
    ctx.lineWidth = .38;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(p.x, ground);
      ctx.bezierCurveTo(p.x + side * 12, ground - hh * .38, tx + side * 18, ty + 16, tx + side * 8, ty + 6);
      ctx.stroke();
    }
  }
}

function drawGradientGroundWash(ctx, w, h) {
  ctx.save();
  ctx.globalCompositeOperation = 'source-over';
  const wash = ctx.createLinearGradient(0, h * .44, w, h);
  wash.addColorStop(0, 'rgba(255,140,210,.035)');
  wash.addColorStop(.32, 'rgba(255,232,116,.032)');
  wash.addColorStop(.66, 'rgba(104,255,196,.032)');
  wash.addColorStop(1, 'rgba(120,210,255,.036)');
  ctx.fillStyle = wash;
  ctx.fillRect(0, h * .42, w, h * .58);
  ctx.restore();
}

function drawGradientInteractionOverlay(ctx, events, w, h, night, gatherConfidence = 0) {
  if (night > .78) return;
  const hands = events?.hands || [];
  const t = performance.now() / 1000;
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (const hand of hands) {
    if (!hand?.palm) continue;
    const tips = hand.tips || [];
    const role = hand.role || (hand === events.left ? 'Left' : hand === events.right ? 'Right' : hand.palm.x < w * .5 ? 'Left' : 'Right');
    const hue = role === 'Left' ? 156 : 48;
    const accent = role === 'Left' ? 'rgba(117,255,205,.72)' : 'rgba(255,238,130,.72)';
    ctx.globalAlpha = .68 * (1 - night * .52);
    ctx.strokeStyle = accent;
    ctx.lineWidth = .62;
    for (const tip of tips) {
      ctx.beginPath();
      ctx.moveTo(hand.palm.x, hand.palm.y);
      ctx.quadraticCurveTo(
        (hand.palm.x + tip.x) * .5 + Math.sin(t * 1.4 + tip.x * .01) * 7,
        (hand.palm.y + tip.y) * .5 - 11,
        tip.x,
        tip.y,
      );
      ctx.stroke();
      ctx.fillStyle = hsla(hue + tips.indexOf(tip) * 18, 92, 74, .64);
      ctx.beginPath();
      ctx.arc(tip.x, tip.y, 2.1, 0, TAU);
      ctx.fill();
    }

    const activePoint = hand.pinching && hand.pinchPoint ? hand.pinchPoint : tips[1] || hand.indexTip;
    if (hand.pinching && activePoint) {
      glow(ctx, activePoint.x, activePoint.y, 42, hsla(hue + 42, 96, 72, 1), .34);
      ctx.globalAlpha = .86 * (1 - night * .35);
      ctx.strokeStyle = hsla(hue + 62, 96, 76, .58);
      ctx.lineWidth = 1.05;
      ctx.beginPath();
      ctx.arc(activePoint.x, activePoint.y, 16 + Math.sin(t * 4.2) * 2, 0, TAU);
      ctx.stroke();
      for (let i = 0; i < 9; i++) {
        const q = i / 8;
        const fallX = activePoint.x + Math.sin(t * 1.6 + i) * 20 + (q - .5) * 28;
        const fallY = activePoint.y + q * (h * .22) + Math.sin(t * 2 + i) * 5;
        drawTinyGradientBloom(ctx, fallX, fallY, 3.2 + q * 4.5, hue + i * 16, .38 * (1 - q * .28));
      }
    }

    if (hand.open && hand.speed > w * .05) {
      ctx.globalAlpha = .32 * (1 - night * .55);
      for (let i = 0; i < tips.length; i++) {
        const tip = tips[i];
        const len = clamp((hand.speed || 0) / w, .08, .5) * 86;
        const dx = -(hand.vx || 0) / Math.max(1, hand.speed || 1) * len;
        const dy = -(hand.vy || 0) / Math.max(1, hand.speed || 1) * len;
        const trail = ctx.createLinearGradient(tip.x + dx, tip.y + dy, tip.x, tip.y);
        trail.addColorStop(0, 'rgba(0,0,0,0)');
        trail.addColorStop(.48, hsla(hue + i * 22, 96, 72, .34));
        trail.addColorStop(1, 'rgba(255,255,230,.42)');
        ctx.strokeStyle = trail;
        ctx.lineWidth = .8;
        ctx.beginPath();
        ctx.moveTo(tip.x + dx, tip.y + dy);
        ctx.quadraticCurveTo(tip.x + dx * .42, tip.y + dy * .28 - 10, tip.x, tip.y);
        ctx.stroke();
      }
    }
  }

  if (gatherConfidence > .04) {
    const a = clamp(gatherConfidence * 1.6) * (1 - night * .35);
    const centerX = events.left?.palm && events.right?.palm ? (events.left.palm.x + events.right.palm.x) * .5 : w * .5;
    const centerY = events.left?.palm && events.right?.palm ? (events.left.palm.y + events.right.palm.y) * .5 : h * .38;
    ctx.globalAlpha = a;
    ctx.strokeStyle = 'rgba(244,248,255,.68)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(centerX, centerY, Math.min(w, h) * (.095 + gatherConfidence * .075), 0, TAU);
    ctx.stroke();
  }
  ctx.restore();
}

function drawTinyGradientBloom(ctx, x, y, r, hue, alpha = .5) {
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.globalAlpha = alpha;
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * TAU + performance.now() / 1800;
    const g = ctx.createLinearGradient(x, y, x + Math.cos(a) * r * 2, y + Math.sin(a) * r * 2);
    g.addColorStop(0, 'rgba(255,255,232,.82)');
    g.addColorStop(.5, hsla(hue + i * 14, 94, 74, .72));
    g.addColorStop(1, hsla(hue + 120, 90, 72, .12));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(x + Math.cos(a) * r, y + Math.sin(a) * r, r * .62, r * .2, a, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

function drawParticleHalos(ctx, items, night) {
  if (!items.length) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < items.length; i += 3) {
    const p = items[i];
    if (!p || p.life <= .05) continue;
    const color = hsla(p.hue, 98, 72 + night * 8, 1);
    const scale = p.kind === 'flowerlet' ? 5.2 : p.kind === 'butterfly' ? 4.6 : p.kind === 'spore' ? 3.8 : 3;
    glow(ctx, p.x, p.y, p.r * scale, color, clamp(p.life) * (.11 + night * .16));
  }
  ctx.restore();
}

function drawNocturneScene(ctx, stars, stems, alpha, w, h) {
  const a = clamp(alpha, 0, 1);
  const t = performance.now() / 1000;
  ctx.save();
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = `rgba(0,0,8,${a > .82 ? 1 : .96 * a})`;
  ctx.fillRect(0, 0, w, h);

  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, `rgba(2,3,18,${a})`);
  sky.addColorStop(.62, `rgba(0,2,12,${a})`);
  sky.addColorStop(1, `rgba(8,1,18,${a})`);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const s of stars) {
    const tw = .82 + Math.sin(t * .45 + s.phase) * .1;
    ctx.fillStyle = hsla(s.hue, 70, 86, s.alpha * tw * a * .82);
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r * (.72 + tw * .26), 0, TAU);
    ctx.fill();
  }

  const ground = h * .91;
  const groundGlow = ctx.createLinearGradient(0, ground - h * .08, w, ground + h * .02);
  groundGlow.addColorStop(0, `rgba(0,0,0,0)`);
  groundGlow.addColorStop(.48, `rgba(88,152,255,${.035 * a})`);
  groundGlow.addColorStop(1, `rgba(220,88,255,${.018 * a})`);
  ctx.fillStyle = groundGlow;
  ctx.fillRect(0, ground - h * .1, w, h * .13);

  for (const stem of stems) {
    const grow = clamp(a * 1.25 - (stem.layer - .55) * .3, 0, 1);
    if (grow <= 0) continue;
    const hh = stem.h * grow;
    const sway = Math.sin(t * .42 + stem.phase) * (2 + stem.layer * 5);
    const topX = stem.x + stem.bend * grow + sway;
    const topY = ground - hh;
    const line = ctx.createLinearGradient(stem.x, ground, topX, topY);
    line.addColorStop(0, hsla(stem.hue + 90, 80, 45, 0));
    line.addColorStop(.42, hsla(stem.hue, 92, 70, .28 * a));
    line.addColorStop(1, hsla(stem.hue + 12, 96, 82, .82 * a));
    ctx.strokeStyle = line;
    ctx.lineWidth = .55 + stem.layer * .9;
    ctx.beginPath();
    ctx.moveTo(stem.x, ground);
    ctx.bezierCurveTo(stem.x - sway * .2, ground - hh * .35, topX - stem.bend * .12, ground - hh * .72, topX, topY);
    ctx.stroke();
    if (stem.style === 'line' || stem.style === 'ghost') {
      ctx.fillStyle = hsla(stem.hue, 95, 86, .78 * a);
      ctx.beginPath();
      ctx.arc(topX, topY, stem.style === 'ghost' ? .9 + stem.layer * .6 : 1.4 + stem.layer * 1.4, 0, TAU);
      ctx.fill();
      if (stem.style === 'ghost') {
        ctx.strokeStyle = hsla(stem.hue + 60, 88, 74, .22 * a);
        ctx.lineWidth = .42;
        for (let i = 0; i < 4; i++) {
          const q = (i + 1) / 5;
          const bx = stem.x + (topX - stem.x) * q;
          const by = ground - hh * q;
          const span = (5 + q * 18) * stem.layer;
          ctx.beginPath();
          ctx.moveTo(bx - span, by + span * .38);
          ctx.lineTo(bx, by);
          ctx.lineTo(bx + span, by + span * .38);
          ctx.stroke();
        }
      }
      continue;
    }
    const r = (stem.style === 'cap' ? 7 : 9) * stem.layer * grow;
    glow(ctx, topX, topY, r * 4.2, hsla(stem.hue, 96, 72, 1), .2 * a);
    if (stem.style === 'cap') {
      const cap = ctx.createRadialGradient(topX - r * .25, topY - r * .45, 0, topX, topY, r * 1.35);
      cap.addColorStop(0, 'rgba(235,255,255,.9)');
      cap.addColorStop(.35, hsla(stem.hue, 92, 78, .82 * a));
      cap.addColorStop(1, hsla(stem.hue + 60, 90, 50, .05 * a));
      ctx.fillStyle = cap;
      ctx.beginPath();
      ctx.moveTo(topX - r, topY);
      ctx.quadraticCurveTo(topX, topY - r * 1.05, topX + r, topY);
      ctx.quadraticCurveTo(topX, topY + r * .28, topX - r, topY);
      ctx.fill();
    } else {
      for (let i = 0; i < 5; i++) {
        const angle = i / 5 * TAU + stem.phase;
        ctx.fillStyle = hsla(stem.hue + i * 12, 94, 72, .72 * a);
        ctx.beginPath();
        ctx.ellipse(topX + Math.cos(angle) * r, topY + Math.sin(angle) * r, r * .72, r * .3, angle, 0, TAU);
        ctx.fill();
      }
      ctx.fillStyle = `rgba(244,252,255,${.82 * a})`;
      ctx.beginPath();
      ctx.arc(topX, topY, r * .22, 0, TAU);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawNightCameraDim(ctx, night, w, h, center = null) {
  if (night <= .01) return;
  const x = center?.x ?? w * .5;
  const y = center?.y ?? h * .38;
  ctx.save();
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = `rgba(0,0,0,${night * .24})`;
  ctx.fillRect(0, 0, w, h);

  const vignette = ctx.createRadialGradient(x, y, Math.min(w, h) * .08, x, y, Math.max(w, h) * .78);
  vignette.addColorStop(0, `rgba(2,8,15,${night * .04})`);
  vignette.addColorStop(.46, `rgba(0,4,13,${night * .25})`);
  vignette.addColorStop(1, `rgba(0,0,0,${night * .62})`);
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, w, h);

  const cool = ctx.createLinearGradient(0, h * .15, 0, h);
  cool.addColorStop(0, `rgba(19,25,36,${night * .18})`);
  cool.addColorStop(.58, `rgba(2,8,20,${night * .12})`);
  cool.addColorStop(1, `rgba(0,0,5,${night * .34})`);
  ctx.fillStyle = cool;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

function drawNightGrassLine(ctx, plants, night, w, h) {
  if (night <= .025) return;
  const t = performance.now() / 1000;
  const y = h * .885;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';

  const base = ctx.createLinearGradient(0, y, w, y);
  base.addColorStop(0, `rgba(88,210,255,${night * .12})`);
  base.addColorStop(.45, `rgba(252,246,142,${night * .22})`);
  base.addColorStop(1, `rgba(235,94,172,${night * .14})`);
  ctx.strokeStyle = base;
  ctx.lineWidth = .8;
  ctx.beginPath();
  ctx.moveTo(w * .03, y);
  ctx.lineTo(w * .97, y);
  ctx.stroke();

  const blades = 76;
  for (let i = 0; i < blades; i++) {
    const n = pseudo(i + 11);
    const x = (i + .5) / blades * w + (pseudo(i + 71) - .5) * w * .018;
    const len = h * (.018 + n * .072);
    const bend = Math.sin(t * 1.2 + i * .57) * (2.5 + n * 8);
    const hue = plants[i % Math.max(1, plants.length)]?.hue ?? HUES[i % HUES.length];
    ctx.globalAlpha = night * (.26 + n * .36);
    ctx.strokeStyle = hsla(hue + 18, 96, 68 + night * 8, 1);
    ctx.lineWidth = .45 + n * .65;
    ctx.beginPath();
    ctx.moveTo(x, y + h * .006);
    ctx.quadraticCurveTo(x + bend * .32, y - len * .52, x + bend, y - len);
    ctx.stroke();
  }
  ctx.restore();
}

function pseudo(n) {
  const x = Math.sin(n * 127.1) * 43758.5453123;
  return x - Math.floor(x);
}
