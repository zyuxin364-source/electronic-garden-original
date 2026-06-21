import { rand, pick, glow, hsla, TAU, clamp, damp, cover, simPerson } from '../core/utils.js';

const FLOWER_HUES = [174, 184, 194, 252, 268, 282, 300];
const STAR_HUES = [176, 190, 216, 258, 278, 300];
const GROUND = .925;

export function createCelestial(env) {
  const flowers = [];
  const stars = [];
  const dust = [];
  const ether = [];
  const snow = [];
  const tears = [];
  const ripples = [];
  const pulses = [];
  const skyGlyphs = [];
  const fanCurtains = [];

  let heartbreak = false;
  let heartbeat = 1;
  let etherForce = 0;
  let bloomEnergy = .18;
  let elapsed = 0;
  let blinkCount = 0;
  let waveCount = 0;
  let blinkDown = false;
  let fistDown = false;
  let smoothBodySway = 0;
  let smoothWave = 0;
  let smoothMovement = 0;

  const groundY = () => env.h * GROUND;

  function makeFlower(x = rand(env.w), initial = rand(.04, .3), options = {}) {
    const layer = options.layer ?? Math.random();
    const style = options.style ?? pick(['star', 'star', 'daisy', 'cap', 'fan']);
    const tall = style === 'fan' ? rand(.2, .5) : rand(.12, .52);
    const target = options.target ?? rand(.62, 1);
    const hue = options.hue ?? pick(FLOWER_HUES);
    const flower = {
      x,
      baseX: x,
      layer,
      style,
      growth: initial,
      target,
      height: env.h * tall * (.68 + layer * .42),
      hue,
      hue2: pick(FLOWER_HUES),
      phase: rand(TAU),
      bend: rand(-.18, .18),
      sway: 0,
      petals: style === 'star' ? 5 : 6 + ((rand(3)) | 0),
      bloom: rand(.55, 1),
      droop: 0,
      watered: 0,
      branches: style === 'fan' ? 5 + ((rand(5)) | 0) : 1,
      satellites: Math.random() < .28 ? 1 + ((rand(3)) | 0) : 0
    };
    flowers.push(flower);
    return flower;
  }

  function makeDust(count, foreground = false) {
    for (let i = 0; i < count; i++) {
      dust.push({
        x: rand(env.w),
        y: rand(env.h),
        px: 0,
        py: 0,
        vx: rand(-3, 3),
        vy: rand(-7, -1),
        r: foreground ? rand(1.1, 3.1) : rand(.35, 1.55),
        alpha: foreground ? rand(.28, .82) : rand(.12, .62),
        hue: pick(STAR_HUES),
        phase: rand(TAU),
        foreground
      });
    }
  }

  function makeSkyGlyphs() {
    skyGlyphs.length = 0;
    for (let i = 0; i < 30; i++) {
      const side = Math.random() < .5 ? -1 : 1;
      const x = i < 12
        ? rand(env.w * .02, env.w * .98)
        : side < 0 ? rand(env.w * .02, env.w * .42) : rand(env.w * .58, env.w * .98);
      const segments = 3 + ((rand(4)) | 0);
      const points = [{ x, y: groundY() - rand(env.h * .08, env.h * .36) }];
      let px = x;
      let py = points[0].y;
      for (let j = 0; j < segments; j++) {
        px += rand(-26, 26) + side * rand(-9, 14);
        py -= rand(18, 54);
        points.push({ x: px, y: py });
      }
      skyGlyphs.push({
        points,
        hue: pick([178, 188, 204, 264]),
        alpha: rand(.18, .48),
        phase: rand(TAU),
        dot: Math.random() < .62
      });
    }
  }

  function makeFanCurtains() {
    fanCurtains.length = 0;
    const anchors = [
      { x: .18, y: .92, spread: .11, height: .48, lines: 17, hue: 190 },
      { x: .42, y: .91, spread: .16, height: .62, lines: 24, hue: 258 },
      { x: .68, y: .91, spread: .15, height: .6, lines: 23, hue: 188 },
      { x: .86, y: .93, spread: .1, height: .43, lines: 15, hue: 282 }
    ];
    for (const a of anchors) {
      fanCurtains.push({
        x: env.w * (a.x + rand(-.025, .025)),
        y: env.h * (a.y + rand(-.012, .012)),
        spread: env.w * a.spread,
        height: env.h * a.height,
        lines: a.lines,
        hue: a.hue,
        phase: rand(TAU)
      });
    }
  }

  function seed() {
    flowers.length = 0;
    stars.length = 0;
    dust.length = 0;
    ether.length = 0;
    snow.length = 0;
    tears.length = 0;
    ripples.length = 0;
    pulses.length = 0;
    skyGlyphs.length = 0;
    fanCurtains.length = 0;
    heartbreak = false;
    heartbeat = 1;
    etherForce = 0;
    bloomEnergy = .18;
    elapsed = 0;
    blinkCount = 0;
    waveCount = 0;
    blinkDown = false;
    fistDown = false;
    smoothBodySway = 0;
    smoothWave = 0;
    smoothMovement = 0;

    for (let i = 0; i < 150; i++) {
      stars.push({
        x: rand(env.w),
        y: rand(env.h * .88),
        r: rand(.3, 1.75),
        alpha: rand(.14, .92),
        phase: rand(TAU),
        speed: rand(.55, 2.2),
        hue: pick(STAR_HUES)
      });
    }
    makeDust(210);
    makeDust(42, true);
    makeSkyGlyphs();
    makeFanCurtains();

    // The 48-52s reference starts as a sparse black star field.  Seed only a
    // few low stems; later movement/heartbeat fills in the tall glowing garden.
    for (let i = 0; i < 30; i++) {
      const layer = i < 12 ? rand(.05, .28) : i < 23 ? rand(.3, .68) : rand(.68, .96);
      const edgeBias = Math.random() < .5
        ? rand(env.w * .02, env.w * .34)
        : rand(env.w * .66, env.w * .98);
      const x = Math.random() < .64 ? edgeBias : rand(env.w * .12, env.w * .88);
      makeFlower(x, rand(.045, .24), {
        layer,
        style: i % 10 === 0 ? 'fan' : i % 5 === 0 ? 'cap' : pick(['star', 'star', 'daisy']),
        target: rand(.32, .72)
      });
    }
  }

  function addEther(x, y, vx = 0, vy = 0, amount = 1) {
    const count = Math.max(1, Math.round(amount));
    for (let i = 0; i < count; i++) {
      ether.push({
        x: x + rand(-14, 14),
        y: y + rand(-14, 14),
        px: x,
        py: y,
        vx: vx + rand(-26, 26),
        vy: vy + rand(-26, 26),
        life: rand(.65, 1),
        decay: rand(.18, .42),
        r: rand(.55, 2.3),
        hue: pick(STAR_HUES)
      });
    }
  }

  function addTears(eye, side) {
    for (let i = 0; i < 15; i++) {
      tears.push({
        x: eye.x + rand(-10, 10),
        y: eye.y + rand(3, 17),
        px: eye.x,
        py: eye.y,
        vx: side * rand(1, 9),
        vy: rand(56, 112),
        r: rand(1.3, 3.4),
        life: rand(.8, 1.2),
        hue: pick([184, 192, 205, 258])
      });
    }
  }

  function waterAt(x, strength = 1) {
    let nearest = null;
    let nearestDistance = Infinity;
    for (const f of flowers) {
      const distance = Math.abs(f.baseX - x);
      if (distance < nearestDistance) {
        nearestDistance = distance;
        nearest = f;
      }
      if (distance < env.w * .11) {
        f.target = clamp(f.target + .1 * strength, 0, 1.25);
        f.watered = 1;
        f.bloom = clamp(f.bloom + .08, .45, 1.25);
      }
    }
    if (nearest && nearestDistance < env.w * .2) nearest.watered = 1;
    if (flowers.length < 118 && Math.random() < .7 * strength) {
      makeFlower(x + rand(-36, 36), .025, {
        layer: rand(.46, 1),
        target: rand(.78, 1.12),
        style: pick(['star', 'star', 'daisy', 'fan'])
      });
    }
    ripples.push({ x, y: groundY() - 2, r: 3, life: 1, hue: pick([184, 194, 268]) });
    for (let i = 0; i < 12; i++) addEther(x, groundY() - rand(3, 18), rand(-35, 35), rand(-75, -18));
  }

  function toggleHeartbreak() {
    heartbreak = !heartbreak;
    heartbeat = heartbreak ? 0 : 1;
    pulses.push({ x: env.w * .5, y: env.h * .45, r: 10, life: 1, hue: heartbreak ? 210 : 300 });
    if (heartbreak) {
      for (let i = 0; i < 210; i++) {
        snow.push({
          x: rand(env.w),
          y: rand(-env.h * 1.15, env.h * .2),
          vx: rand(-10, 10),
          vy: rand(18, 62),
          r: rand(.65, 3.25),
          phase: rand(TAU),
          spin: rand(-2, 2),
          life: rand(.72, 1)
        });
      }
    } else {
      bloomEnergy = Math.max(bloomEnergy, .7);
      for (const f of flowers) f.target = clamp(f.target + rand(.05, .16), 0, 1.2);
    }
  }

  function updateFlowers(dt, e, movement) {
    const bodySway = clamp(smoothBodySway / Math.max(1, env.w * .34), -1, 1);
    const wavePush = smoothWave;
    const sceneBloom = clamp((elapsed - 2.8) / 12, 0, 1);
    for (const f of flowers) {
      const depthSpeed = .8 + f.layer * 1.4;
      const growing = heartbeat * (movement * .085 + .008 + sceneBloom * .018) + f.watered * .055;
      f.target = clamp(f.target + dt * growing, .08, 1.24);
      if (!heartbreak && sceneBloom > 0) {
        f.target = Math.max(f.target, clamp(.34 + sceneBloom * (.38 + f.layer * .42), .08, 1.18));
      }
      f.growth = damp(f.growth, f.target, depthSpeed + f.watered * 2.2, dt);
      const swayTarget = bodySway * (10 + f.height * .026) + wavePush * Math.sin(elapsed * 2.25 + f.phase) * (4.5 + f.layer * 4.5);
      f.sway = damp(f.sway, swayTarget, 1.45 + f.layer * .7, dt);
      f.droop = damp(f.droop, heartbreak ? .72 : 0, heartbreak ? 1.1 : .65, dt);
      f.watered = Math.max(0, f.watered - dt * .24);
    }

    // "Flowers will grow when I'm moved": movement grows the existing field
    // and continuously adds new stems, instead of firing a one-shot animation.
    if (!heartbreak && movement > .08 && flowers.length < 118 && Math.random() < dt * (3 + movement * 10)) {
      const hand = e.hands?.length ? pick(e.hands) : null;
      makeFlower(hand ? hand.palm.x + rand(-65, 65) : rand(env.w * .05, env.w * .95), .018, {
        layer: rand(.25, 1),
        target: rand(.72, 1.15),
        style: pick(['star', 'star', 'daisy', 'cap', 'fan'])
      });
    }

    // The subtitle sequence shows cumulative growth even between gestures:
    // sparse bottom stems at 48s, a richer field by 51s, then tall luminous
    // structures once the camera/person layer appears.
    if (!heartbreak && flowers.length < 98 && Math.random() < dt * (.45 + sceneBloom * 3.8)) {
      const cluster = Math.random() < .72
        ? pick([rand(env.w * .06, env.w * .32), rand(env.w * .38, env.w * .52), rand(env.w * .62, env.w * .88)])
        : rand(env.w * .04, env.w * .96);
      makeFlower(cluster + rand(-42, 42), .012, {
        layer: rand(.38, 1),
        target: rand(.64, 1.14),
        style: sceneBloom > .55 && Math.random() < .28 ? 'fan' : pick(['star', 'star', 'daisy', 'cap'])
      });
    }
  }

  function updateParticles(dt, e) {
    etherForce = Math.max(0, etherForce - dt * .72);
    bloomEnergy = damp(bloomEnergy, heartbreak ? .08 : .34, .45, dt);

    for (const d of dust) {
      d.px = d.x;
      d.py = d.y;
      const drift = d.foreground ? 1.6 : .75;
      d.vx += Math.sin(elapsed * .36 + d.phase) * dt * 3.5;
      d.vy += Math.cos(elapsed * .29 + d.phase) * dt * 1.8;
      if (e.waving && e.hands?.length) {
        for (const h of e.hands) {
          const dx = d.x - h.palm.x;
          const dy = d.y - h.palm.y;
          const rr = dx * dx + dy * dy + 1800;
          const influence = Math.min(1, env.w * env.w * .055 / rr);
          d.vx += (-dy * .46 + h.vx * .018) * influence * dt * 3;
          d.vy += (dx * .46 + h.vy * .018) * influence * dt * 3;
        }
      }
      d.vx *= Math.pow(.985, dt * 60);
      d.vy *= Math.pow(.992, dt * 60);
      d.x += d.vx * dt * drift;
      d.y += d.vy * dt * drift;
      if (d.x < -12) d.x = env.w + 10;
      if (d.x > env.w + 12) d.x = -10;
      if (d.y < -12) d.y = env.h + 10;
      if (d.y > env.h + 12) d.y = -10;
    }

    for (let i = ether.length - 1; i >= 0; i--) {
      const p = ether[i];
      p.px = p.x;
      p.py = p.y;
      p.vx += Math.sin(elapsed * 3.1 + p.y * .012) * 8 * dt;
      p.vy -= 4 * dt;
      p.vx *= Math.pow(.976, dt * 60);
      p.vy *= Math.pow(.982, dt * 60);
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= p.decay * dt;
      if (p.life <= 0 || p.x < -80 || p.x > env.w + 80 || p.y < -80 || p.y > env.h + 80) ether.splice(i, 1);
    }

    for (let i = tears.length - 1; i >= 0; i--) {
      const t = tears[i];
      t.px = t.x;
      t.py = t.y;
      t.vy += 150 * dt;
      t.x += t.vx * dt + Math.sin(elapsed * 5 + i) * .35;
      t.y += t.vy * dt;
      t.life -= dt * .16;
      if (t.y >= groundY()) {
        waterAt(t.x, .7);
        tears.splice(i, 1);
      } else if (t.life <= 0) tears.splice(i, 1);
    }

    if (heartbreak && snow.length < 300 && Math.random() < dt * 22) {
      snow.push({
        x: rand(env.w), y: -10, vx: rand(-12, 12), vy: rand(18, 52),
        r: rand(.7, 3.2), phase: rand(TAU), spin: rand(-2, 2), life: 1
      });
    }
    for (let i = snow.length - 1; i >= 0; i--) {
      const s = snow[i];
      s.phase += s.spin * dt;
      s.x += (s.vx + Math.sin(elapsed * 1.2 + s.phase) * 9) * dt;
      s.y += s.vy * dt;
      if (!heartbreak) s.life -= dt * .34;
      if (s.y > env.h + 14 || s.life <= 0) snow.splice(i, 1);
    }

    for (let i = ripples.length - 1; i >= 0; i--) {
      ripples[i].r += dt * 70;
      ripples[i].life -= dt * .9;
      if (ripples[i].life <= 0) ripples.splice(i, 1);
    }
    for (let i = pulses.length - 1; i >= 0; i--) {
      pulses[i].r += dt * env.w * .24;
      pulses[i].life -= dt * .58;
      if (pulses[i].life <= 0) pulses.splice(i, 1);
    }

    if (ether.length > 760) ether.splice(0, ether.length - 760);
    if (tears.length > 170) tears.splice(0, tears.length - 170);
    if (ripples.length > 90) ripples.splice(0, ripples.length - 90);
  }

  function drawBackground(c) {
    c.fillStyle = '#000006';
    c.fillRect(0, 0, env.w, env.h);

    const vertical = c.createLinearGradient(0, 0, 0, env.h);
    vertical.addColorStop(0, 'rgba(5,2,20,.72)');
    vertical.addColorStop(.48, 'rgba(1,4,18,.34)');
    vertical.addColorStop(1, 'rgba(17,2,30,.7)');
    c.fillStyle = vertical;
    c.fillRect(0, 0, env.w, env.h);

    c.save();
    c.globalCompositeOperation = 'lighter';
    glow(c, env.w * .18, env.h * .86, env.w * .28, 'rgba(40,30,155,.18)', .58);
    glow(c, env.w * .78, env.h * .78, env.w * .34, 'rgba(10,155,170,.12)', .54);
    glow(c, env.w * .52, env.h * .97, env.w * .42, 'rgba(132,20,170,.12)', .52);
    c.restore();

    for (const s of stars) {
      const twinkle = .5 + .5 * Math.sin(elapsed * s.speed + s.phase);
      c.fillStyle = hsla(s.hue, 70, 88, s.alpha * (.35 + twinkle * .65));
      c.beginPath();
      c.arc(s.x, s.y, s.r * (.7 + twinkle * .45), 0, TAU);
      c.fill();
      if (s.r > 1.35 && twinkle > .72) {
        c.strokeStyle = hsla(s.hue, 75, 86, twinkle * .38);
        c.lineWidth = .55;
        c.beginPath();
        c.moveTo(s.x - s.r * 3, s.y);
        c.lineTo(s.x + s.r * 3, s.y);
        c.moveTo(s.x, s.y - s.r * 3);
        c.lineTo(s.x, s.y + s.r * 3);
        c.stroke();
      }
    }
  }

  function drawCameraLayer(c) {
    const reveal = clamp((elapsed - 4.6) / 2.6, 0, 1);
    if (reveal <= 0) return;

    c.save();
    c.globalCompositeOperation = 'source-over';
    if (!cover(c, env.video, env.w, env.h, true, .54 * reveal)) {
      simPerson(c, env.w, env.h, .45 * reveal);
    }
    const veil = c.createRadialGradient(env.w * .5, env.h * .42, env.h * .08, env.w * .5, env.h * .42, env.w * .72);
    veil.addColorStop(0, `rgba(36,12,26,${.12 * reveal})`);
    veil.addColorStop(.52, `rgba(3,5,18,${.34 * reveal})`);
    veil.addColorStop(1, `rgba(0,0,8,${.72 * reveal})`);
    c.fillStyle = veil;
    c.fillRect(0, 0, env.w, env.h);
    c.restore();
  }

  function drawSkyGlyphs(c) {
    const reveal = clamp((elapsed - .55) / 2.1, 0, 1) * (heartbreak ? .55 : 1);
    if (reveal <= 0) return;
    c.save();
    c.globalCompositeOperation = 'lighter';
    c.lineCap = 'round';
    c.lineJoin = 'round';
    for (const g of skyGlyphs) {
      const shimmer = .72 + Math.sin(elapsed * 1.1 + g.phase) * .28;
      const alpha = g.alpha * reveal * shimmer;
      c.strokeStyle = hsla(g.hue, 86, 78, alpha);
      c.lineWidth = .55 + alpha;
      c.beginPath();
      c.moveTo(g.points[0].x, g.points[0].y);
      for (let i = 1; i < g.points.length; i++) {
        const p = g.points[i];
        c.lineTo(p.x + Math.sin(elapsed * .32 + i + g.phase) * 2.2, p.y);
      }
      c.stroke();
      if (g.dot) {
        const p = g.points[g.points.length - 1];
        glow(c, p.x, p.y, 12, hsla(g.hue, 96, 72, 1), alpha * .22);
        c.fillStyle = hsla(g.hue, 96, 86, alpha * 1.4);
        c.beginPath();
        c.arc(p.x, p.y, 1.2, 0, TAU);
        c.fill();
      }
    }
    c.restore();
  }

  function drawFanCurtains(c) {
    const gestureLift = env.events?.waving ? .86 : 0;
    const reveal = clamp((elapsed - 9.2) / 4.8, 0, 1);
    const alphaBase = clamp(reveal + gestureLift, 0, 1) * (heartbreak ? .48 : 1);
    if (alphaBase <= .02) return;

    c.save();
    c.globalCompositeOperation = 'lighter';
    c.lineCap = 'round';
    for (const fan of fanCurtains) {
      const breathing = Math.sin(elapsed * .45 + fan.phase) * .08;
      for (let i = 0; i < fan.lines; i++) {
        const t = fan.lines === 1 ? .5 : i / (fan.lines - 1);
        const n = t - .5;
        const topX = fan.x + n * fan.spread * (2.25 + breathing);
        const topY = fan.y - fan.height * (.82 + .2 * Math.cos(fan.phase + t * TAU));
        const hue = fan.hue + n * 56;
        const alpha = alphaBase * (.22 + .38 * (1 - Math.abs(n)));
        c.strokeStyle = hsla(hue, 96, 76, alpha);
        c.lineWidth = .62 + (1 - Math.abs(n)) * .92;
        c.beginPath();
        c.moveTo(fan.x, fan.y);
        c.bezierCurveTo(
          fan.x + n * fan.spread * .18,
          fan.y - fan.height * .28,
          topX - n * fan.spread * .12,
          fan.y - fan.height * .64,
          topX,
          topY
        );
        c.stroke();
        if (i % 4 === 0) {
          glow(c, topX, topY, 30, hsla(hue, 96, 72, 1), alpha * .95);
          c.fillStyle = hsla(hue, 96, 88, alphaBase * .92);
          c.beginPath();
          c.arc(topX, topY, 1.5 + (1 - Math.abs(n)) * 1.8, 0, TAU);
          c.fill();
        }
      }
    }
    c.restore();
  }

  function drawDust(c, foreground) {
    c.save();
    c.globalCompositeOperation = 'lighter';
    for (const d of dust) {
      if (d.foreground !== foreground) continue;
      const twinkle = .55 + Math.sin(elapsed * 2.2 + d.phase) * .35;
      const alpha = d.alpha * twinkle * (heartbreak ? .62 : 1);
      if (etherForce > .08 || foreground) {
        c.strokeStyle = hsla(d.hue, 92, 76, alpha * .32);
        c.lineWidth = Math.max(.35, d.r * .45);
        c.beginPath();
        c.moveTo(d.px, d.py);
        c.lineTo(d.x, d.y);
        c.stroke();
      }
      c.fillStyle = hsla(d.hue, 92, 82, alpha);
      c.beginPath();
      c.arc(d.x, d.y, d.r, 0, TAU);
      c.fill();
      if (d.foreground && d.r > 2.1) glow(c, d.x, d.y, d.r * 5, hsla(d.hue, 95, 72, .8), .28);
    }
    c.restore();
  }

  function flowerGeometry(f) {
    const height = f.height * f.growth;
    const t = elapsed * (heartbreak ? .28 : .48) + f.phase;
    const natural = (
      Math.sin(t) * (1.4 + f.layer * 3.1)
      + Math.sin(t * .43 + f.phase * .7) * (1.1 + f.layer * 2.2)
    );
    const bend = f.bend * height + f.sway + natural;
    const x = f.baseX + bend;
    const y = groundY() - height + f.droop * height * .12;
    return { height, x, y, bend };
  }

  function drawStem(c, f, g, alpha) {
    const y0 = groundY() + 4;
    const lineWidth = .45 + f.layer * 1.15;
    const stem = c.createLinearGradient(f.baseX, y0, g.x, g.y);
    stem.addColorStop(0, hsla(f.hue2, 72, 42, alpha * .22));
    stem.addColorStop(.45, hsla(f.hue, 88, 68, alpha * .62));
    stem.addColorStop(1, hsla(f.hue2, 98, 80, alpha));
    c.strokeStyle = stem;
    c.lineWidth = lineWidth;
    c.beginPath();
    c.moveTo(f.baseX, y0);
    c.bezierCurveTo(
      f.baseX - g.bend * .34,
      y0 - g.height * .34,
      f.baseX + g.bend * .16,
      y0 - g.height * .72,
      g.x,
      g.y
    );
    c.stroke();

    // Angular vein fragments reproduce the thin constellation-like stems
    // visible in the black opening shot.
    if (f.style !== 'fan' && g.height > env.h * .13) {
      c.strokeStyle = hsla(f.hue2, 86, 76, alpha * .45);
      c.lineWidth = Math.max(.45, lineWidth * .55);
      const side = Math.sin(f.phase) > 0 ? 1 : -1;
      const sy = y0 - g.height * .48;
      const sx = f.baseX + g.bend * .05;
      c.beginPath();
      c.moveTo(sx, sy);
      c.lineTo(sx + side * (10 + f.layer * 18), sy - 13);
      c.lineTo(sx + side * (15 + f.layer * 24), sy - 31);
      c.stroke();
      c.fillStyle = hsla(f.hue2, 95, 82, alpha * .8);
      c.beginPath();
      c.arc(sx + side * (15 + f.layer * 24), sy - 31, 1.25 + f.layer, 0, TAU);
      c.fill();
    }
  }

  function drawPetalFlower(c, f, x, y, alpha, scale = 1) {
    const baseRadius = (4.2 + f.layer * 10.8) * f.bloom * scale;
    const pulse = 1 + Math.sin(elapsed * 1.7 + f.phase) * .045;
    const radius = baseRadius * pulse;
    glow(c, x, y, radius * 4.8, hsla(f.hue, 98, 68, .9), alpha * (.26 + bloomEnergy * .32));

    c.save();
    c.translate(x, y);
    c.rotate(Math.sin(elapsed * .3 + f.phase) * .08 + f.droop * .35);
    for (let i = 0; i < f.petals; i++) {
      const a = i / f.petals * TAU;
      const petal = c.createRadialGradient(
        Math.cos(a) * radius * .25,
        Math.sin(a) * radius * .25,
        0,
        Math.cos(a) * radius * .54,
        Math.sin(a) * radius * .54,
        radius
      );
      petal.addColorStop(0, hsla(f.hue2, 92, 94, alpha));
      petal.addColorStop(.26, hsla(f.hue, 98, 74, alpha * .98));
      petal.addColorStop(1, hsla(f.hue + 14, 92, 50, 0));
      c.fillStyle = petal;
      c.beginPath();
      const length = f.style === 'star' ? radius * 1.16 : radius;
      c.ellipse(
        Math.cos(a) * radius * .68,
        Math.sin(a) * radius * .68,
        length * .72,
        radius * (f.style === 'star' ? .28 : .42),
        a,
        0,
        TAU
      );
      c.fill();
    }
    c.fillStyle = `rgba(245,249,255,${alpha})`;
    c.beginPath();
    c.arc(0, 0, Math.max(1.4, radius * .19), 0, TAU);
    c.fill();
    c.restore();
  }

  function drawCap(c, f, x, y, alpha, scale = 1) {
    const r = (5 + f.layer * 12) * f.bloom * scale;
    glow(c, x, y, r * 4.7, hsla(f.hue, 98, 70, 1), alpha * .38);
    const cap = c.createLinearGradient(x, y - r, x, y + r * .25);
    cap.addColorStop(0, hsla(f.hue2, 88, 94, alpha));
    cap.addColorStop(.4, hsla(f.hue, 98, 70, alpha));
    cap.addColorStop(1, hsla(f.hue + 20, 88, 48, alpha * .25));
    c.fillStyle = cap;
    c.beginPath();
    c.moveTo(x - r, y + r * .15);
    c.quadraticCurveTo(x, y - r * 1.05, x + r, y + r * .15);
    c.quadraticCurveTo(x, y + r * .42, x - r, y + r * .15);
    c.fill();
    c.fillStyle = `rgba(244,250,255,${alpha * .82})`;
    c.beginPath();
    c.arc(x, y - r * .15, Math.max(1.2, r * .14), 0, TAU);
    c.fill();
  }

  function drawFan(c, f, g, alpha) {
    const spread = (15 + f.layer * 34) * f.growth;
    for (let i = 0; i < f.branches; i++) {
      const n = f.branches === 1 ? 0 : i / (f.branches - 1) - .5;
      const x = g.x + n * spread * 2;
      const y = g.y + Math.abs(n) * spread * .22 + Math.sin(i + f.phase) * 3;
      c.strokeStyle = hsla(i % 2 ? f.hue : f.hue2, 92, 74, alpha * .66);
      c.lineWidth = .55 + f.layer * .48;
      c.beginPath();
      c.moveTo(f.baseX, groundY());
      c.bezierCurveTo(
        f.baseX + n * spread * .2,
        groundY() - g.height * .44,
        x - n * spread * .15,
        y + g.height * .2,
        x,
        y
      );
      c.stroke();
      if (i % 3 === 0) drawCap(c, f, x, y, alpha * .82, .52);
      else drawPetalFlower(c, f, x, y, alpha * .72, .42);
    }
  }

  function drawFlower(c, f) {
    if (f.growth < .012) return;
    const g = flowerGeometry(f);
    const alpha = (.38 + f.layer * .62) * (heartbreak ? .58 : 1);
    c.save();
    c.globalCompositeOperation = 'lighter';
    if (f.style === 'fan') {
      drawFan(c, f, g, alpha);
    } else {
      drawStem(c, f, g, alpha);
      if (f.style === 'cap') drawCap(c, f, g.x, g.y, alpha);
      else drawPetalFlower(c, f, g.x, g.y, alpha);

      for (let i = 0; i < f.satellites; i++) {
        const side = i % 2 ? 1 : -1;
        const yy = groundY() - g.height * (.42 + i * .12);
        const xx = f.baseX + side * (8 + i * 5) + g.bend * .2;
        c.strokeStyle = hsla(f.hue2, 90, 72, alpha * .48);
        c.lineWidth = .65;
        c.beginPath();
        c.moveTo(f.baseX, yy + 18);
        c.quadraticCurveTo(xx - side * 5, yy + 7, xx, yy);
        c.stroke();
        drawPetalFlower(c, f, xx, yy, alpha * .64, .3);
      }
    }
    c.restore();
  }

  function drawEther(c) {
    c.save();
    c.globalCompositeOperation = 'lighter';
    for (const p of ether) {
      c.strokeStyle = hsla(p.hue, 96, 75, p.life * .52);
      c.lineWidth = Math.max(.4, p.r * .72);
      c.beginPath();
      c.moveTo(p.px, p.py);
      c.lineTo(p.x, p.y);
      c.stroke();
      c.fillStyle = hsla(p.hue, 96, 83, p.life * .88);
      c.beginPath();
      c.arc(p.x, p.y, p.r * p.life, 0, TAU);
      c.fill();
    }
    c.restore();
  }

  function drawWeather(c) {
    c.save();
    c.globalCompositeOperation = 'lighter';
    for (const t of tears) {
      c.strokeStyle = hsla(t.hue, 95, 78, t.life * .68);
      c.lineWidth = t.r * .72;
      c.beginPath();
      c.moveTo(t.px, t.py);
      c.lineTo(t.x, t.y);
      c.stroke();
      glow(c, t.x, t.y, t.r * 5, hsla(t.hue, 98, 75, .9), t.life * .34);
      c.fillStyle = hsla(t.hue, 95, 90, t.life);
      c.beginPath();
      c.ellipse(t.x, t.y, t.r * .72, t.r * 1.55, 0, 0, TAU);
      c.fill();
    }
    for (const s of snow) {
      c.globalAlpha = s.life;
      c.strokeStyle = 'rgba(220,235,255,.86)';
      c.lineWidth = Math.max(.45, s.r * .25);
      if (s.r < 1.5) {
        c.fillStyle = 'rgba(231,241,255,.92)';
        c.beginPath();
        c.arc(s.x, s.y, s.r, 0, TAU);
        c.fill();
      } else {
        for (let a = 0; a < 3; a++) {
          const angle = s.phase + a / 3 * Math.PI;
          c.beginPath();
          c.moveTo(s.x - Math.cos(angle) * s.r, s.y - Math.sin(angle) * s.r);
          c.lineTo(s.x + Math.cos(angle) * s.r, s.y + Math.sin(angle) * s.r);
          c.stroke();
        }
      }
    }
    c.globalAlpha = 1;
    for (const r of ripples) {
      c.strokeStyle = hsla(r.hue, 95, 76, r.life * .62);
      c.lineWidth = 1.15;
      c.beginPath();
      c.ellipse(r.x, r.y, r.r * 1.7, r.r * .25, 0, 0, TAU);
      c.stroke();
    }
    for (const p of pulses) {
      c.strokeStyle = hsla(p.hue, 92, 74, p.life * .13);
      c.lineWidth = .75;
      c.beginPath();
      c.arc(p.x, p.y, p.r, 0, TAU);
      c.stroke();
    }
    c.restore();
  }

  function drawHands(c, e) {
    if (!e.hands?.length) return;
    c.save();
    c.globalCompositeOperation = 'lighter';
    for (const h of e.hands) {
      const active = h.pinching || (e.waving && h.open);
      if (!active) continue;
      const p = h.pinching ? h.pinchPoint : h.palm;
      const hue = h.pinching ? 286 : 184;
      glow(c, p.x, p.y, h.pinching ? 38 : 62, hsla(hue, 95, 66, .7), .28);
      c.strokeStyle = hsla(hue, 96, 80, .48);
      c.lineWidth = 1;
      c.beginPath();
      c.arc(p.x, p.y, h.pinching ? 12 : 28 + Math.sin(elapsed * 5) * 5, 0, TAU);
      c.stroke();
    }
    c.restore();
  }

  return {
    enter: seed,

    update(dt, e) {
      const safeDt = Math.min(Math.max(dt || 0, 0), .05);
      elapsed += safeDt;
      const hands = e.hands || [];
      const handMotion = hands.reduce((sum, h) => sum + Math.min(1.5, (h.speed || 0) / Math.max(1, env.w * .24)), 0);
      const bodyMotion = Math.min(1.5, Math.abs(e.sway || 0) / Math.max(1, env.w * .16));
      const movement = clamp(handMotion * .42 + bodyMotion * .7, 0, 1.5);
      smoothBodySway = damp(smoothBodySway, clamp(e.sway || 0, -env.w * 1.1, env.w * 1.1), 1.75, safeDt);
      smoothWave = damp(smoothWave, e.waving ? 1 : 0, e.waving ? 2.4 : 1.35, safeDt);
      smoothMovement = damp(smoothMovement, movement, movement > smoothMovement ? 2.6 : 1.35, safeDt);
      heartbeat = heartbreak ? 0 : damp(heartbeat, .72 + smoothMovement * .28, 2.4, safeDt);
      bloomEnergy = Math.max(bloomEnergy, smoothMovement * .72);

      if (e.pinching) {
        for (const h of hands.filter((hand) => hand.pinching)) {
          if (Math.random() < safeDt * 11 && flowers.length < 122) {
            makeFlower(h.pinchPoint.x + rand(-24, 24), .018, {
              layer: rand(.48, 1),
              target: rand(.8, 1.18),
              style: pick(['star', 'star', 'daisy', 'fan'])
            });
          }
          addEther(h.pinchPoint.x, h.pinchPoint.y, h.vx * .045, h.vy * .045, 2.4);
        }
      }

      if (e.blink && !blinkDown && e.face?.anchors) {
        blinkCount++;
        addTears(e.face.anchors.leftEye, -1);
        addTears(e.face.anchors.rightEye, 1);
        pulses.push({
          x: (e.face.anchors.leftEye.x + e.face.anchors.rightEye.x) * .5,
          y: (e.face.anchors.leftEye.y + e.face.anchors.rightEye.y) * .5,
          r: 8,
          life: .72,
          hue: 190
        });
      }
      blinkDown = Boolean(e.blink);

      if (e.waving) {
        waveCount++;
        etherForce = 1;
        bloomEnergy = Math.max(bloomEnergy, .82);
        for (const h of hands) {
          const amount = Math.min(10, 3 + (h.speed || 0) / Math.max(1, env.w * .07));
          addEther(h.palm.x, h.palm.y, h.vx * .08, h.vy * .08, amount);
        }
      }

      if (e.fist && !fistDown) toggleHeartbreak();
      fistDown = Boolean(e.fist);

      updateFlowers(safeDt, e, smoothMovement);
      updateParticles(safeDt, e);
    },

    render() {
      const c = env.ctx;
      drawBackground(c);
      drawCameraLayer(c);
      drawDust(c, false);
      drawSkyGlyphs(c);
      drawEther(c);

      const ordered = [...flowers].sort((a, b) => a.layer - b.layer);
      for (const f of ordered) drawFlower(c, f);

      drawFanCurtains(c);
      drawWeather(c);
      drawDust(c, true);
      drawHands(c, env.events);

      if (heartbreak) {
        const frost = c.createLinearGradient(0, 0, 0, env.h);
        frost.addColorStop(0, 'rgba(22,35,70,.035)');
        frost.addColorStop(1, 'rgba(80,110,160,.105)');
        c.fillStyle = frost;
        c.fillRect(0, 0, env.w, env.h);
      }
    },

    diagnostics: () => ({
      flowers: flowers.length,
      stars: stars.length,
      dust: dust.length,
      ether: ether.length,
      snow: snow.length,
      tears: tears.length,
      ripples: ripples.length,
      heartbreak,
      heartbeat,
      bloomEnergy,
      smoothBodySway,
      smoothMovement,
      blinkCount,
      waveCount
    })
  };
}
