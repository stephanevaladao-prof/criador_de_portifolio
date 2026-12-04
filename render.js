// Motor de slides: calcula o layout e desenha tudo em canvas 1920x1080.
const Render = (() => {
  const W = Themes.W, H = Themes.H;
  const LAYOUTS = {
    capa: { nome: 'Capa (nome + 1 foto)', fotos: 1 },
    foto1: { nome: '1 foto grande', fotos: 1 },
    foto2: { nome: '2 fotos', fotos: 2 },
    foto3: { nome: '3 fotos', fotos: 3 },
    foto4: { nome: '4 fotos', fotos: 4 },
    foto5: { nome: '5 fotos (colagem)', fotos: 5 },
    texto: { nome: 'Texto / música (1 ou 2 colunas)', fotos: 0 },
  };
  const FONT_T = 'Fredoka, "Trebuchet MS", sans-serif', FONT_B = 'Nunito, Arial, sans-serif';

  function wrapLines(ctx, text, maxW) {
    const out = [];
    String(text || '').split('\n').forEach(par => {
      if (!par.trim()) { out.push(''); return; }
      let line = '';
      par.split(/\s+/).forEach(w => {
        const t = line ? line + ' ' + w : w;
        if (ctx.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t;
      });
      out.push(line);
    });
    return out;
  }
  function fit(ctx, text, family, weight, maxW, maxH, size, min, lh = 1.18) {
    for (let s = size; s >= min; s -= 2) {
      ctx.font = `${weight} ${s}px ${family}`;
      const lines = wrapLines(ctx, text, maxW);
      if (lines.length * s * lh <= maxH || s <= min) return { size: s, lines, lh };
    }
  }

  function layout(slide, themeId, perfilId) {
    const T = Themes.get(themeId), P = Themes.PERFIS[perfilId] || Themes.PERFIS.padrao;
    const k = P.escala, dy = P.contraste ? 0 : (T.dy || 0), mx = P.contraste ? 90 : T.margem, x0 = mx, cw = W - 2 * mx, cx = W / 2;
    const tc = P.contraste ? '#111' : T.titulo, bc = P.contraste ? '#111' : T.texto;
    const shape = slide.forma && slide.forma !== 'auto' ? slide.forma : (T.tipo === 'tema' ? 'blob' : 'round');
    const texts = [], boxes = [];
    const caps = slide.legendas || [];
    const addBox = (i, x, y, w, h, sh) => boxes.push({ idx: i, x: Math.round(x), y: Math.round(y + dy), w: Math.round(w), h: Math.round(h), shape: sh || shape, photoId: (slide.fotos || [])[i] || null, caption: caps[i] || '' });
    const title = (t, y, size, maxH = 130) => t && texts.push({ kind: 'title', text: t, x: x0, y: y + dy, w: cw, h: maxH, size: size * k, min: 40, color: tc, family: FONT_T, weight: 700, align: 'center' });
    const L = slide.layout;
    if (L === 'capa') {
      title(slide.titulo, 60, 118, 150);
      texts.push({ kind: 'sub', text: slide.subtitulo, x: x0, y: 215 + dy, w: cw, h: 70, size: 58 * k, min: 30, color: P.contraste ? '#111' : T.acento === '#c8b6ee' ? '#7a4fb5' : (T.tipo === 'base' ? T.titulo : T.acento), family: FONT_T, weight: 500, align: 'center' });
      const bh = 740 - dy, bw = 640 * bh / 740; addBox(0, cx - bw / 2, 300, bw, bh, shape === 'blob' ? 'round' : shape);
    } else if (L === 'foto1') {
      title(slide.titulo, 50, 88, 120);
      addBox(0, cx - 560, 185, 1120, 810);
    } else if (L === 'foto2') {
      title(slide.titulo, 50, 88, 120);
      const w = (cw - 70) / 2; addBox(0, x0, 215, w, 760); addBox(1, x0 + w + 70, 215, w, 760);
    } else if (L === 'foto3') {
      title(slide.titulo, 50, 88, 120);
      const g = 50, w = (cw - 2 * g) / 3; for (let i = 0; i < 3; i++) addBox(i, x0 + i * (w + g), 220, w, 760);
    } else if (L === 'foto4') {
      title(slide.titulo, 40, 80, 110);
      const g = 40, w = (cw - g) / 2, h = 392; for (let i = 0; i < 4; i++) addBox(i, x0 + (i % 2) * (w + g), 165 + Math.floor(i / 2) * (h + g), w, h);
    } else if (L === 'foto5') {
      title(slide.titulo, 30, 72, 100);
      const g = 36, s = Math.min(400, (cw - 2 * g) / 3); const ts = 3 * s + 2 * g, ty = 150;
      for (let i = 0; i < 3; i++) addBox(i, cx - ts / 2 + i * (s + g), ty, s, s, shape === 'round' ? 'round' : 'blob');
      const bs = 2 * s + g; for (let i = 0; i < 2; i++) addBox(3 + i, cx - bs / 2 + i * (s + g), ty + s + g, s, s, shape === 'round' ? 'round' : 'blob');
    } else if (L === 'texto') {
      title(slide.titulo, 50, 88, 120);
      const cols = String(slide.texto || '').split(/\n-{3,}\n/).slice(0, 2);
      const gap = 50, w = cols.length === 2 ? (cw - gap) / 2 : Math.min(cw, 1200);
      cols.forEach((c, i) => { const x = cols.length === 2 ? x0 + i * (w + gap) : cx - w / 2; texts.push({ kind: 'card', text: c.trim(), x, y: 210 + dy, w, h: 770 - dy, size: 50 * k, min: 22, color: bc, family: FONT_B, weight: 700, align: 'left', card: true }); });
    }
    return { texts, boxes, themeId, perfilId };
  }

  function blobPath(ctx, x, y, w, h, idx) {
    const n = 9, pts = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, r = 0.93 + 0.07 * Math.sin(i * 2.1 + idx * 1.9) - 0.03 * Math.cos(i * 3.3 + idx);
      pts.push([x + w / 2 + Math.cos(a) * (w / 2) * r, y + h / 2 + Math.sin(a) * (h / 2) * r]);
    }
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const p0 = pts[(i + n - 1) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
      if (!i) ctx.moveTo(p1[0], p1[1]);
      ctx.bezierCurveTo(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6, p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, p2[0], p2[1]);
    }
    ctx.closePath();
  }
  function shapePath(ctx, x, y, w, h, shape, idx) {
    if (shape === 'circle') { ctx.beginPath(); ctx.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, 7); }
    else if (shape === 'blob') blobPath(ctx, x, y, w, h, idx);
    else { ctx.beginPath(); ctx.roundRect(x, y, w, h, Math.min(w, h) * 0.12); }
  }

  function focusOf(photo) {
    const e = photo.enq; if (e && e.fx != null) return { x: e.fx, y: e.fy };
    const f = (photo.faces || []).filter(f => f.modo === 'nenhum').sort((a, b) => b.w * b.h - a.w * a.h)[0];
    return f ? { x: f.x + f.w / 2, y: f.y + f.h / 2 } : { x: .5, y: .5 };
  }
  // área da foto que aparece na moldura (cobre a moldura; zoom >= 1 aproxima)
  function cropRect(src, w, h, focus, zoom) {
    const sw = src.width, sh = src.height, r = w / h;
    let cw = sw, ch = sw / r; if (ch > sh) { ch = sh; cw = sh * r; }
    const z = Math.max(1, zoom || 1); cw /= z; ch /= z;
    let sx = focus.x * sw - cw / 2, sy = focus.y * sh - ch / 2;
    sx = Math.max(0, Math.min(sw - cw, sx)); sy = Math.max(0, Math.min(sh - ch, sy));
    return { sx, sy, cw, ch, sw, sh };
  }
  function drawCover(ctx, src, x, y, w, h, focus, zoom) {
    const c = cropRect(src, w, h, focus, zoom);
    ctx.drawImage(src, c.sx, c.sy, c.cw, c.ch, x, y, w, h);
  }

  function drawBox(ctx, box, photo, perfilId, placeholder) {
    const { x, y, w, h, shape, idx } = box, P = Themes.PERFIS[perfilId] || Themes.PERFIS.padrao;
    if (!photo) {
      if (!placeholder) return;
      ctx.save(); shapePath(ctx, x, y, w, h, shape, idx); ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.fill();
      ctx.setLineDash([16, 12]); ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.font = `600 40px ${FONT_T}`; ctx.textAlign = 'center'; ctx.fillText('+ foto', x + w / 2, y + h / 2 + 14); ctx.restore(); return;
    }
    const baked = Faces.bakedCanvas(photo);
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,.20)'; ctx.shadowBlur = 26; ctx.shadowOffsetY = 8;
    shapePath(ctx, x - 9, y - 9, w + 18, h + 18, shape, idx); ctx.fillStyle = P.contraste ? '#111' : '#fff'; ctx.fill();
    ctx.restore(); ctx.save();
    shapePath(ctx, x, y, w, h, shape, idx); ctx.clip();
    drawCover(ctx, baked, x, y, w, h, focusOf(photo), photo.enq && photo.enq.zoom);
    ctx.restore();
  }
  function drawText(ctx, t) {
    ctx.save();
    if (t.card) { ctx.fillStyle = 'rgba(255,255,255,.82)'; ctx.beginPath(); ctx.roundRect(t.x, t.y, t.w, t.h, 36); ctx.fill(); }
    const pad = t.card ? 40 : 0;
    const f = fit(ctx, t.text, t.family, t.weight, t.w - 2 * pad, t.h - 2 * pad, Math.round(t.size), t.min);
    if (!f) { ctx.restore(); return; }
    ctx.font = `${t.weight} ${f.size}px ${t.family}`; ctx.fillStyle = t.color; ctx.textBaseline = 'top'; ctx.textAlign = t.align;
    const total = f.lines.length * f.size * f.lh; let y = t.card ? t.y + pad : t.y + Math.max(0, (t.h - total) / 2);
    const x = t.align === 'center' ? t.x + t.w / 2 : t.x + pad;
    f.lines.forEach(l => { ctx.fillText(l, x, y); y += f.size * f.lh; });
    ctx.restore();
    t._fit = f;
  }
  function drawCaption(ctx, box, perfilId) {
    if (!box.caption) return;
    const P = Themes.PERFIS[perfilId] || Themes.PERFIS.padrao, size = Math.round(36 * P.escala);
    ctx.save(); ctx.font = `700 ${size}px ${FONT_B}`;
    const maxW = box.w - 40, tw = Math.min(maxW, ctx.measureText(box.caption).width + 56);
    const f = fit(ctx, box.caption, FONT_B, 700, maxW - 56, size * 2.4, size, 20);
    const lines = f.lines, ph = lines.length * f.size * 1.2 + 26, px = box.x + box.w / 2 - Math.max(tw, 120) / 2, py = box.y + box.h - ph - 26;
    ctx.fillStyle = P.contraste ? '#111' : 'rgba(255,255,255,.88)'; ctx.beginPath(); ctx.roundRect(box.x + box.w / 2 - (Math.min(maxW, Math.max(...lines.map(l => ctx.measureText(l).width)) + 56)) / 2, py, Math.min(maxW, Math.max(...lines.map(l => ctx.measureText(l).width)) + 56), ph, 30); ctx.fill();
    ctx.fillStyle = P.contraste ? '#fff' : '#4a4458'; ctx.font = `700 ${f.size}px ${FONT_B}`; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    lines.forEach((l, i) => ctx.fillText(l, box.x + box.w / 2, py + 13 + i * f.size * 1.2));
    ctx.restore();
  }

  // layers: {bg, photos, text}
  function draw(ctx, slide, photos, themeId, perfilId, opt = {}) {
    const L = layout(slide, themeId, perfilId), layers = Object.assign({ bg: true, photos: true, text: true, placeholder: false }, opt);
    if (layers.bg) Themes.paintBackground(ctx, themeId, perfilId);
    if (layers.photos) L.boxes.forEach(b => drawBox(ctx, b, b.photoId ? photos[b.photoId] : null, perfilId, layers.placeholder));
    if (layers.text) { L.texts.forEach(t => drawText(ctx, t)); L.boxes.forEach(b => b.photoId && drawCaption(ctx, b, perfilId)); }
    return L;
  }
  function toCanvas(slide, photos, themeId, perfilId, scale = 1, opt) {
    const c = document.createElement('canvas'); c.width = Math.round(W * scale); c.height = Math.round(H * scale);
    const ctx = c.getContext('2d'); ctx.scale(scale, scale); draw(ctx, slide, photos, themeId, perfilId, opt); return c;
  }
  // foto recortada na forma (com borda), para PPTX
  function boxToCanvas(box, photo, perfilId) {
    const pad = 30, c = document.createElement('canvas'); c.width = box.w + pad * 2; c.height = box.h + pad * 2;
    const ctx = c.getContext('2d'); drawBox(ctx, Object.assign({}, box, { x: pad, y: pad }), photo, perfilId, false); return c;
  }
  async function loadFonts() {
    const fs = ['500 40px Fredoka', '700 40px Fredoka', '400 40px Nunito', '700 40px Nunito', '800 40px Nunito'];
    await Promise.all(fs.map(f => document.fonts.load(f, 'Aáãç')));
  }
  return { cropRect, focusOf, LAYOUTS, layout, draw, toCanvas, boxToCanvas, loadFonts, FONT_T, FONT_B, fit, shapePath };
})();
