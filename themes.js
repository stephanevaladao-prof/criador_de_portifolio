// Temas: cores (bases) e temáticos. Tudo desenhado em código (sem imagens com direitos autorais).
const Themes = (() => {
  const W = 1920, H = 1080;
  function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  function star(ctx, x, y, r, col, pts = 5, inner = 0.45, rot = -Math.PI / 2) {
    ctx.beginPath();
    for (let i = 0; i < pts * 2; i++) {
      const rr = i % 2 ? r * inner : r, a = rot + (i * Math.PI) / pts;
      ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    ctx.closePath(); ctx.fillStyle = col; ctx.fill();
  }
  function circ(ctx, x, y, r, col, a = 1) { ctx.globalAlpha = a; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = col; ctx.fill(); ctx.globalAlpha = 1; }
  function snow(ctx, x, y, r, col = '#fff', a = .9) {
    ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = col; ctx.lineWidth = Math.max(2, r / 7); ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) { const an = i * Math.PI / 3; ctx.beginPath(); ctx.moveTo(x + Math.cos(an) * r, y + Math.sin(an) * r); ctx.lineTo(x - Math.cos(an) * r, y - Math.sin(an) * r); ctx.stroke(); }
    ctx.restore();
  }
  function confetti(ctx, cols, n, seed, nivel, xs = [0, W], ys = [0, H], rmax = 9) {
    const r = rng(seed); n = Math.round(n * nivel);
    for (let i = 0; i < n; i++) {
      const x = xs[0] + r() * (xs[1] - xs[0]), y = ys[0] + r() * (ys[1] - ys[0]);
      circ(ctx, x, y, 3 + r() * rmax, cols[i % cols.length], .55);
    }
  }
  function tree(ctx, cx, by, h, seed) {
    const r = rng(seed), w = h * 0.62;
    ctx.fillStyle = '#8a5a3c'; ctx.fillRect(cx - h * .04, by - h * .12, h * .08, h * .12);
    const tiers = [[.12, .46, 1], [.34, .70, .78], [.56, .92, .56]];
    tiers.forEach(([y0, y1, k], i) => {
      const gr = ctx.createLinearGradient(0, by - h * y1, 0, by - h * y0);
      gr.addColorStop(0, '#3f7a63'); gr.addColorStop(1, '#2f5d50');
      ctx.fillStyle = gr; ctx.beginPath();
      ctx.moveTo(cx, by - h * (y1 + .1)); ctx.lineTo(cx + w * k / 2, by - h * y0); ctx.lineTo(cx - w * k / 2, by - h * y0); ctx.closePath(); ctx.fill();
    });
    const cols = ['#f4a6a0', '#f7d36b', '#ffffff', '#e98a8a'];
    for (let i = 0; i < 16; i++) {
      const t = r(), y = by - h * (.2 + t * .65), half = (w / 2) * (1 - t * .85) * .8;
      circ(ctx, cx + (r() * 2 - 1) * half, y, h * .018, cols[i % 4], 1);
    }
    star(ctx, cx, by - h * 1.03, h * .06, '#f7d36b');
  }
  function gift(ctx, x, y, s, c1, c2) {
    ctx.fillStyle = c1; ctx.fillRect(x, y - s, s, s);
    ctx.fillStyle = c2; ctx.fillRect(x + s * .42, y - s, s * .16, s); ctx.fillRect(x, y - s * .58, s, s * .16);
    ctx.beginPath(); ctx.ellipse(x + s * .36, y - s * 1.08, s * .18, s * .12, -.5, 0, 7); ctx.ellipse(x + s * .64, y - s * 1.08, s * .18, s * .12, .5, 0, 7); ctx.fill();
  }
  function flower(ctx, x, y, r, col, center = '#ffd96b', petals = 6) {
    ctx.fillStyle = col;
    for (let i = 0; i < petals; i++) { const a = i * 2 * Math.PI / petals; ctx.beginPath(); ctx.arc(x + Math.cos(a) * r * .62, y + Math.sin(a) * r * .62, r * .46, 0, 7); ctx.fill(); }
    circ(ctx, x, y, r * .38, center);
  }
  function cloud(ctx, x, y, s, col = '#fff', a = .9) {
    ctx.globalAlpha = a; ctx.fillStyle = col; ctx.beginPath();
    ctx.arc(x, y, s * .5, 0, 7); ctx.arc(x + s * .5, y - s * .2, s * .6, 0, 7); ctx.arc(x + s * 1.1, y, s * .5, 0, 7); ctx.rect(x, y, s * 1.1, s * .5); ctx.fill(); ctx.globalAlpha = 1;
  }
  function egg(ctx, x, y, s, c1, c2) {
    ctx.save(); ctx.translate(x, y); ctx.beginPath();
    ctx.moveTo(0, -s * 1.1);
    ctx.bezierCurveTo(s * .85, -s * 1.1, s * .95, s * .5, 0, s * .95);
    ctx.bezierCurveTo(-s * .95, s * .5, -s * .85, -s * 1.1, 0, -s * 1.1);
    ctx.closePath(); ctx.fillStyle = c1; ctx.fill(); ctx.clip();
    ctx.strokeStyle = c2; ctx.lineWidth = s * .12; ctx.beginPath();
    for (let i = -4; i <= 4; i++) { const xx = i * s * .25; ctx.lineTo(xx, s * .05 + (i % 2 ? s * .12 : -s * .12)); }
    ctx.stroke();
    for (let i = 0; i < 4; i++) circ(ctx, (i - 1.5) * s * .4, -s * .45, s * .07, c2);
    ctx.restore();
  }
  function fish(ctx, x, y, s, col, dir = 1) {
    ctx.save(); ctx.translate(x, y); ctx.scale(dir, 1); ctx.fillStyle = col;
    ctx.beginPath(); ctx.ellipse(0, 0, s, s * .6, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.moveTo(s * .8, 0); ctx.lineTo(s * 1.5, -s * .55); ctx.lineTo(s * 1.5, s * .55); ctx.closePath(); ctx.fill();
    circ(ctx, -s * .45, -s * .12, s * .12, '#fff'); circ(ctx, -s * .45, -s * .12, s * .05, '#355');
    ctx.restore();
  }
  function wave(ctx, y0, amp, len, col, a = 1, ph = 0) {
    ctx.globalAlpha = a; ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, H);
    for (let x = 0; x <= W; x += 10) ctx.lineTo(x, y0 + Math.sin((x / len) * Math.PI * 2 + ph) * amp);
    ctx.lineTo(W, H); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
  }
  function bunting(ctx, x0, y0, x1, y1, sag, cols, n) {
    const pt = t => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + Math.sin(Math.PI * t) * sag];
    ctx.strokeStyle = '#8a6b4a'; ctx.lineWidth = 4; ctx.beginPath();
    for (let i = 0; i <= 40; i++) { const [x, y] = pt(i / 40); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
    ctx.stroke();
    for (let i = 0; i < n; i++) {
      const [x, y] = pt((i + .5) / n); ctx.fillStyle = cols[i % cols.length];
      ctx.beginPath(); ctx.moveTo(x - 24, y); ctx.lineTo(x + 24, y); ctx.lineTo(x, y + 48); ctx.closePath(); ctx.fill();
    }
  }
  function balloon(ctx, x, y, r, col) {
    ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(x, y, r * .82, r, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x - 8, y + r - 2); ctx.lineTo(x + 8, y + r - 2); ctx.lineTo(x, y + r + 12); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, y + r + 12); ctx.bezierCurveTo(x - 14, y + r + 50, x + 14, y + r + 80, x, y + r + 120); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.beginPath(); ctx.ellipse(x - r * .3, y - r * .35, r * .14, r * .26, .5, 0, 7); ctx.fill();
  }

  // ---------- decorações ----------
  function decorBase(c) {
    return (ctx, nivel) => {
      if (nivel <= 0) return;
      ctx.globalAlpha = .38 * Math.min(1, nivel + .2); ctx.fillStyle = '#fff';
      [[0, 0, 260], [W, 0, 200], [0, H, 210], [W, H, 280]].forEach(([x, y, r]) => { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); });
      ctx.globalAlpha = 1;
      confetti(ctx, c.pontos, 46, 11, nivel, [0, W], [0, H], 8);
      ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 10;
      ctx.beginPath(); ctx.roundRect(26, 26, W - 52, H - 52, 44); ctx.stroke();
    };
  }
  const decorNatal = (ctx, nivel) => {
    if (nivel <= 0) return;
    confetti(ctx, ['#f3c7c1', '#ffffff', '#f7d36b'], 36, 5, nivel, [0, W], [0, H], 7);
    for (let i = 0; i < 14 * nivel; i++) { const r = rng(40 + i); snow(ctx, r() * W, r() * H, 14 + r() * 20, '#fff', .8); }
    // luzinhas (cantos superiores)
    [[0, 1], [W, -1]].forEach(([x0, dir]) => {
      const x1 = x0 + dir * 300, cols = ['#f4a6a0', '#f7d36b', '#8cc5a8', '#fff'];
      ctx.strokeStyle = '#c0777a'; ctx.lineWidth = 4; ctx.beginPath();
      for (let i = 0; i <= 30; i++) { const t = i / 30, x = x0 + (x1 - x0) * t, y = 14 + t * 36 + Math.sin(Math.PI * t) * 26; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
      ctx.stroke();
      for (let i = 0; i < 5; i++) { const t = (i + .5) / 5, x = x0 + (x1 - x0) * t, y = 14 + t * 36 + Math.sin(Math.PI * t) * 26 + 12; circ(ctx, x, y, 12, cols[i % 4]); }
    });
    tree(ctx, 150, H - 40, 760, 1); tree(ctx, 250, H - 20, 440, 2);
    tree(ctx, W - 150, H - 40, 760, 3); tree(ctx, W - 250, H - 20, 440, 4);
    gift(ctx, 60, H - 10, 90, '#c98b6b', '#f3d9c6'); gift(ctx, W - 160, H - 10, 90, '#e8a0a0', '#fff3e0');
  };
  const decorJunina = (ctx, nivel) => {
    if (nivel <= 0) return;
    const cols = ['#e8624f', '#f7c548', '#4fa3d1', '#76b86a', '#e88fb4'];
    bunting(ctx, -20, 14, W * .52, 22, 34, cols, 14); bunting(ctx, W * .48, 22, W + 20, 14, 34, cols.slice().reverse(), 14);
    confetti(ctx, cols, 40, 21, nivel, [0, W], [120, H], 7);
    balloon(ctx, 90, H - 270, 62, '#e8624f'); balloon(ctx, 210, H - 210, 48, '#f7c548'); balloon(ctx, W - 100, H - 280, 64, '#4fa3d1'); balloon(ctx, W - 225, H - 200, 46, '#76b86a');
    ctx.fillStyle = '#8bc27a'; ctx.beginPath(); ctx.moveTo(0, H); for (let x = 0; x <= W; x += 20) ctx.lineTo(x, H - 26 - Math.abs(Math.sin(x / 38)) * 14); ctx.lineTo(W, H); ctx.fill();
  };
  const decorPrimavera = (ctx, nivel) => {
    if (nivel <= 0) return;
    cloud(ctx, 60, 90, 90); cloud(ctx, W - 260, 70, 100); cloud(ctx, W * .6, 60, 60, '#fff', .6);
    confetti(ctx, ['#fff', '#ffe08a', '#f7b6c8'], 30, 9, nivel, [0, W], [0, H], 6);
    const r = rng(77), cols = ['#f48fb1', '#ffb74d', '#ba68c8', '#ff8a80', '#fff176', '#90caf9'];
    ctx.fillStyle = '#9ccf88'; ctx.beginPath(); ctx.moveTo(0, H); for (let x = 0; x <= W; x += 20) ctx.lineTo(x, H - 38 - Math.sin(x / 90) * 16); ctx.lineTo(W, H); ctx.fill();
    for (let i = 0; i < 26; i++) {
      const x = (i + .3 + r() * .4) * (W / 26), h = 70 + r() * 150, big = i < 4 || i > 21;
      const hh = big ? h * 1.6 : h * .75;
      ctx.strokeStyle = '#6fae63'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x, H - 20); ctx.quadraticCurveTo(x + 12, H - hh / 2, x, H - hh); ctx.stroke();
      flower(ctx, x, H - hh, big ? 34 : 24, cols[i % cols.length]);
    }
  };
  const decorPascoa = (ctx, nivel) => {
    if (nivel <= 0) return;
    confetti(ctx, ['#fff', '#fbd3e0', '#cde8c5', '#fff1a8'], 40, 31, nivel, [0, W], [0, H], 8);
    ctx.fillStyle = '#b8e0b0'; ctx.beginPath(); ctx.moveTo(0, H); for (let x = 0; x <= W; x += 20) ctx.lineTo(x, H - 46 - Math.abs(Math.sin(x / 50)) * 20); ctx.lineTo(W, H); ctx.fill();
    const pal = [['#f6b8cb', '#fff'], ['#a9d6f5', '#fff'], ['#fbe28a', '#fff'], ['#c8b6ee', '#fff'], ['#b5e2b0', '#fff']];
    [[90, H - 120, 62], [210, H - 100, 50], [330, H - 85, 40], [W - 90, H - 120, 62], [W - 210, H - 100, 50], [W - 330, H - 85, 40], [150, 150, 40], [W - 150, 150, 40]].forEach(([x, y, s], i) => egg(ctx, x, y, s, pal[i % 5][0], pal[i % 5][1]));
  };
  const decorMar = (ctx, nivel) => {
    if (nivel <= 0) return;
    const r = rng(5);
    for (let i = 0; i < 26 * nivel; i++) { ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(r() * W, r() * H, 6 + r() * 16, 0, 7); ctx.stroke(); }
    wave(ctx, H - 70, 14, 260, '#8ed1e6', .75, 0); wave(ctx, H - 44, 12, 200, '#5fb8d8', .9, 1.5); wave(ctx, H - 20, 8, 150, '#3f9fc4', 1, 3);
    fish(ctx, 110, 220, 38, '#ff9f7a', 1); fish(ctx, 200, 340, 26, '#ffd36b', 1); fish(ctx, W - 110, 250, 38, '#f48fb1', -1); fish(ctx, W - 200, 380, 26, '#9ad07a', -1);
    star(ctx, 80, H - 120, 38, '#ffb08a', 5, .5); star(ctx, W - 90, H - 130, 38, '#ffb08a', 5, .5);
  };

  const base = (id, nome, c1, c2, titulo, acento, pontos) => ({
    id, nome, tipo: 'base', bg: [c1, c2], titulo, texto: '#4a4458', acento, margem: 90, decor: decorBase({ pontos }),
  });
  const LIST = [
    base('algodao', 'Algodão-doce', '#ffeef4', '#f6e6ff', '#c2467a', '#e88ab0', ['#f7b6d0', '#d9b8f2', '#fff']),
    base('menta', 'Menta', '#e9fbf2', '#dff4ff', '#2f8f74', '#7fd1b4', ['#a8e6cf', '#bfe3f5', '#fff']),
    base('ceu', 'Céu azul', '#eaf6ff', '#f4eaff', '#3a74b8', '#7db4e6', ['#b9dcf7', '#d6c8f5', '#fff']),
    base('sol', 'Raio de sol', '#fff8df', '#ffe9dc', '#c9702a', '#f5b85a', ['#ffd88a', '#ffc2a4', '#fff']),
    base('lavanda', 'Lavanda', '#f3edff', '#ffeefa', '#7a4fb5', '#b79be6', ['#d6c8f5', '#f5c6e4', '#fff']),
    base('pessego', 'Pêssego', '#fff1ea', '#fff9e8', '#c4583f', '#f2a58e', ['#ffcab8', '#ffe2a8', '#fff']),
    { id: 'natal', nome: 'Natal', tipo: 'tema', bg: ['#fdf5ea', '#fbefe2'], titulo: '#2f5d50', texto: '#5a3d36', acento: '#b5533c', margem: 400, decor: decorNatal },
    { id: 'junina', nome: 'Festa Junina', tipo: 'tema', bg: ['#fff4d6', '#ffe6c9'], titulo: '#b5412f', texto: '#5b3a2a', acento: '#e8624f', margem: 120, dy: 50, decor: decorJunina },
    { id: 'primavera', nome: 'Primavera', tipo: 'tema', bg: ['#e6f6ff', '#fff6e8'], titulo: '#c2467a', texto: '#4a4458', acento: '#f48fb1', margem: 100, decor: decorPrimavera },
    { id: 'pascoa', nome: 'Páscoa', tipo: 'tema', bg: ['#fff0f6', '#effbea'], titulo: '#7a4fb5', texto: '#4a4458', acento: '#c8b6ee', margem: 120, decor: decorPascoa },
    { id: 'mar', nome: 'Fundo do mar', tipo: 'tema', bg: ['#e2f6ff', '#c9ecfa'], titulo: '#1f6f99', texto: '#2f4a5a', acento: '#5fb8d8', margem: 120, decor: decorMar },
  ];
  const get = id => LIST.find(t => t.id === id) || LIST[0];

  // Perfis de apresentação: ajustam enfeites, contraste e tamanho do texto
  const PERFIS = {
    padrao: { nome: 'Padrão', nivel: 1, escala: 1, contraste: false },
    calmo: { nome: 'Calmo (poucos enfeites)', nivel: 0.3, escala: 1.05, contraste: false },
    contraste: { nome: 'Alto contraste e letra grande', nivel: 0, escala: 1.2, contraste: true },
  };

  function paintBackground(ctx, themeId, perfilId) {
    const T = get(themeId), P = PERFIS[perfilId] || PERFIS.padrao;
    if (P.contraste) { ctx.fillStyle = '#fffbe6'; ctx.fillRect(0, 0, W, H); ctx.strokeStyle = '#111'; ctx.lineWidth = 14; ctx.strokeRect(20, 20, W - 40, H - 40); return; }
    const g = ctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, T.bg[0]); g.addColorStop(1, T.bg[1]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    T.decor(ctx, P.nivel);
  }
  function previewColors(id) { const T = get(id); return [T.bg[0], T.bg[1], T.acento]; }
  return { W, H, LIST, get, PERFIS, paintBackground, previewColors };
})();
