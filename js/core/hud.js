const defs = {
  first: {
    brand: '清澈花园',
    sub: '第一次实验',
    top: ['左手捏合 · 长出小蘑菇', '右手轻拍 · 释放孢子', '眨眼 · 浇水', '张嘴 · 飞出蝴蝶'],
  },
  zen: {
    brand: '清澈花园',
    sub: '渐变花园',
    top: ['眨眼 · 水滴浇灌植物', '捏合 · 种下新种子', '拂动 · 花草随身摆动', '握拳 · 清出一片空间'],
  },
  celestial: {
    title: '星尘花海',
    top: ['捏合召唤花朵', '眨眼落下月泪', '挥手搅动星尘'],
  },
};

export function renderHUD(root, id, { minimal = false, onMinimal } = {}) {
  const d = defs[id] || {};
  if (id === 'spirit') {
    // SPIRIT HAND draws the video-reference HUD inside the canvas so it can
    // match the original frame layout without duplicate DOM overlays.
    root.innerHTML = '';
    return;
  }
  if (id === 'node') {
    root.innerHTML = `<button class="node-toggle">● ${minimal ? '摄像头层' : '极简模式'}</button><div class="node-label">节点式生成网络环境</div>`;
    root.querySelector('button').onclick = onMinimal;
    return;
  }
  root.innerHTML = `
    ${d.brand ? `<div class="hud-brand"><b>${d.brand}</b><small>${d.sub || ''}</small></div>` : ''}
    ${d.title ? `<div class="hud-title-center">${d.title}</div>` : ''}
    ${d.top ? `<div class="hud-top-legend">${d.top.map((x) => `<span>${x}</span>`).join('')}</div>` : ''}
    ${id === 'first' || id === 'zen' ? `<div class="hud-mode">${d.brand}</div>` : ''}`;
}
