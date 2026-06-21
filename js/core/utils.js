export const TAU = Math.PI * 2;
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const rand = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
export const pick = (a) => a[(Math.random() * a.length) | 0];
export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const damp = (a, b, l, dt) => lerp(a, b, 1 - Math.exp(-l * dt));
export const hsla = (h, s, l, a = 1) => `hsla(${h},${s}%,${l}%,${a})`;
export function glow(ctx, x, y, r, color, alpha = 1) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(.18, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save(); ctx.globalAlpha = alpha; ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); ctx.restore();
}
export function cover(ctx, source, w, h, mirror = true, alpha = 1) {
  if (!source?.videoWidth) return false;
  const s = Math.max(w / source.videoWidth, h / source.videoHeight);
  const dw = source.videoWidth * s, dh = source.videoHeight * s;
  ctx.save(); ctx.globalAlpha = alpha;
  if (mirror) { ctx.translate(w, 0); ctx.scale(-1, 1); }
  ctx.drawImage(source, (w - dw) / 2, (h - dh) / 2, dw, dh);
  ctx.restore(); return true;
}
export function simPerson(ctx,w,h,alpha=.72){
  ctx.save();ctx.globalAlpha=alpha;
  const bg=ctx.createLinearGradient(0,0,w,h);
  bg.addColorStop(0,'#4a3431');
  bg.addColorStop(.42,'#3a2527');
  bg.addColorStop(.74,'#211b20');
  bg.addColorStop(1,'#101617');
  ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);

  // Warm room-like blocks make the no-camera fallback closer to the source
  // webcam footage, while staying abstract enough not to impersonate anyone.
  ctx.globalAlpha=alpha*.36;
  ctx.fillStyle='#72554b';ctx.fillRect(w*.08,h*.12,w*.16,h*.32);
  ctx.fillStyle='#2a3034';ctx.fillRect(w*.72,h*.15,w*.18,h*.42);
  ctx.fillStyle='#c6b09a';ctx.fillRect(w*.16,h*.2,w*.07,h*.06);
  ctx.fillStyle='#4f5e65';ctx.fillRect(w*.76,h*.24,w*.08,h*.05);
  ctx.fillStyle='#7b655a';ctx.beginPath();ctx.ellipse(w*.24,h*.78,w*.22,h*.11,0,0,TAU);ctx.fill();

  ctx.globalAlpha=alpha;
  const hair=ctx.createRadialGradient(w*.5,h*.34,h*.04,w*.5,h*.35,h*.24);
  hair.addColorStop(0,'#201315');
  hair.addColorStop(.72,'#120c0d');
  hair.addColorStop(1,'rgba(10,7,8,0)');
  ctx.fillStyle=hair;ctx.beginPath();ctx.ellipse(w*.5,h*.33,h*.155,h*.21,0,0,TAU);ctx.fill();
  ctx.fillStyle='#171011';ctx.beginPath();ctx.ellipse(w*.5,h*.31,h*.15,h*.18,0,Math.PI,TAU);ctx.fill();

  const skin=ctx.createRadialGradient(w*.5,h*.37,5,w*.5,h*.37,h*.25);
  skin.addColorStop(0,'#ffd2bd');
  skin.addColorStop(.55,'#d49484');
  skin.addColorStop(1,'rgba(83,42,45,0)');
  ctx.fillStyle=skin;ctx.beginPath();ctx.ellipse(w*.5,h*.39,h*.11,h*.155,0,0,TAU);ctx.fill();
  ctx.fillStyle='rgba(32,16,18,.46)';
  ctx.beginPath();ctx.ellipse(w*.455,h*.375,h*.012,h*.006,0,0,TAU);ctx.fill();
  ctx.beginPath();ctx.ellipse(w*.545,h*.375,h*.012,h*.006,0,0,TAU);ctx.fill();
  ctx.strokeStyle='rgba(94,43,45,.35)';ctx.lineWidth=Math.max(1,w*.001);
  ctx.beginPath();ctx.arc(w*.5,h*.435,w*.026,0,Math.PI);ctx.stroke();

  const cloth=ctx.createLinearGradient(w*.36,h*.58,w*.64,h);
  cloth.addColorStop(0,'#2b2a31');cloth.addColorStop(1,'#161921');
  ctx.fillStyle=cloth;ctx.beginPath();ctx.moveTo(w*.33,h);ctx.quadraticCurveTo(w*.37,h*.58,w*.5,h*.56);ctx.quadraticCurveTo(w*.66,h*.58,w*.70,h);ctx.fill();
  ctx.restore();
}
export class Edge { constructor(){ this.v=false; } rose(v){ const r=v&&!this.v; this.v=v; return r; } }
