// Detecção de rostos (no próprio navegador, sem enviar nada) e desfoque irreversível.
const Faces = (() => {
  const MAXSIDE = 1600;
  let ready = null;
  function ensureModels(onStatus) {
    if (ready) return ready;
    ready = (async () => {
      onStatus && onStatus('Carregando detector de rostos…');
      try { await faceapi.tf.setBackend('webgl'); } catch (e) { await faceapi.tf.setBackend('cpu'); }
      await faceapi.tf.ready();
      await faceapi.nets.ssdMobilenetv1.loadFromUri('.');
      await faceapi.nets.tinyFaceDetector.loadFromUri('.');
    })();
    ready.catch(() => { ready = null; });
    return ready;
  }

  // arquivo -> canvas reduzido (respeita a rotação do celular)
  async function fileToCanvas(file, maxSide) {
    let bmp;
    try { bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }); }
    catch (e) { throw new Error('Não consegui abrir "' + file.name + '". Fotos HEIC do iPhone precisam ser convertidas para JPG.'); }
    const k = Math.min(1, (maxSide || MAXSIDE) / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height); bmp.close && bmp.close(); return c;
  }
  const canvasToBlob = (c, q = .88) => new Promise(r => c.toBlob(r, 'image/jpeg', q));
  async function blobToCanvas(blob) {
    const bmp = await createImageBitmap(blob);
    const c = document.createElement('canvas'); c.width = bmp.width; c.height = bmp.height; c.getContext('2d').drawImage(bmp, 0, 0); bmp.close && bmp.close(); return c;
  }

  const iou = (a, b) => {
    const x1 = Math.max(a.x, b.x), y1 = Math.max(a.y, b.y), x2 = Math.min(a.x + a.w, b.x + b.w), y2 = Math.min(a.y + a.h, b.y + b.h);
    const i = Math.max(0, x2 - x1) * Math.max(0, y2 - y1); return { iou: i / (a.w * a.h + b.w * b.h - i), over: i / Math.min(a.w * a.h, b.w * b.h) };
  };
  function nms(list) {
    list.sort((a, b) => b.score - a.score); const keep = [];
    list.forEach(d => { if (!keep.some(k => { const o = iou(k, d); return o.iou > .3 || o.over > .55; })) keep.push(d); });
    return keep;
  }
  async function runOn(canvas, offX, offY, tileW, tileH, full) {
    const out = [];
    const a = await faceapi.detectAllFaces(canvas, new faceapi.SsdMobilenetv1Options({ minConfidence: .3 }));
    const b = await faceapi.detectAllFaces(canvas, new faceapi.TinyFaceDetectorOptions({ inputSize: 608, scoreThreshold: .35 }));
    [...a, ...b].forEach(d => out.push({ x: offX + d.box.x, y: offY + d.box.y, w: d.box.width, h: d.box.height, score: d.score }));
    return out;
  }
  // devolve caixas normalizadas (0..1)
  async function detect(canvas, onProgress) {
    await ensureModels();
    // fotos grandes: detecta numa cópia menor (as caixas são proporcionais, valem para a foto inteira)
    const big = Math.max(canvas.width, canvas.height);
    if (big > MAXSIDE) { const k = MAXSIDE / big, c = document.createElement('canvas'); c.width = Math.round(canvas.width * k); c.height = Math.round(canvas.height * k); c.getContext('2d').drawImage(canvas, 0, 0, c.width, c.height); canvas = c; }
    const W = canvas.width, H = canvas.height, all = [];
    all.push(...await runOn(canvas, 0, 0, W, H, true));
    const tw = Math.round(W * .6), th = Math.round(H * .6);
    const xs = [0, W - tw], ys = [0, H - th];
    let n = 0;
    for (const ty of ys) for (const tx of xs) {
      const t = document.createElement('canvas'); t.width = tw; t.height = th;
      t.getContext('2d').drawImage(canvas, tx, ty, tw, th, 0, 0, tw, th);
      all.push(...await runOn(t, tx, ty, tw, th, false)); onProgress && onProgress(++n / 4);
    }
    const minSide = Math.max(18, Math.min(W, H) * .015);
    // descarta caixas gigantes com pouca certeza (costumam ser objetos, não rostos)
    return nms(all.filter(d => d.w >= minSide && d.h >= minSide && d.w / d.h > .45 && d.w / d.h < 1.8 && !((d.w * d.h) / (W * H) > .1 && d.score < .85)))
      .map(d => ({ id: DB.uid(), x: Math.max(0, d.x / W), y: Math.max(0, d.y / H), w: Math.min(1, d.w / W), h: Math.min(1, d.h / H), modo: 'borrar', adesivo: '⭐', auto: true }));
  }

  // ---------- desfoque ----------
  const STICKER_BG = ['#ffe08a', '#f9c0d6', '#bfe3f5', '#cdeccb', '#e0d0f7'];
  function region(f, w, h) {
    const cx = (f.x + f.w / 2) * w, cy = (f.y + f.h / 2) * h - f.h * h * .06;
    return { cx, cy, rx: f.w * w * .72, ry: f.h * h * .82 };
  }
  function bake(src, faces) {
    const c = document.createElement('canvas'); c.width = src.width; c.height = src.height;
    const ctx = c.getContext('2d'); ctx.drawImage(src, 0, 0);
    (faces || []).forEach((f, i) => {
      if (f.modo === 'nenhum') return;
      const { cx, cy, rx, ry } = region(f, c.width, c.height);
      const bx = Math.max(0, cx - rx), by = Math.max(0, cy - ry), bw = Math.min(c.width - bx, rx * 2), bh = Math.min(c.height - by, ry * 2);
      if (bw < 2 || bh < 2) return;
      ctx.save(); ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, 7); ctx.clip();
      if (f.modo === 'adesivo') {
        ctx.fillStyle = STICKER_BG[i % STICKER_BG.length]; ctx.fillRect(bx, by, bw, bh);
        ctx.font = `${Math.round(Math.min(rx, ry) * 1.5)}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#000'; ctx.fillText(f.adesivo || '⭐', cx, cy + ry * .06);
      } else {
        // reduz a região para poucos pixels (perde a informação de verdade) e amplia de volta
        const tiny = document.createElement('canvas'), tw = f.modo === 'pixelar' ? 7 : 5, th = Math.max(2, Math.round(tw * bh / bw));
        tiny.width = tw; tiny.height = th; const tctx = tiny.getContext('2d'); tctx.imageSmoothingEnabled = true;
        tctx.drawImage(src, bx, by, bw, bh, 0, 0, tw, th);
        ctx.imageSmoothingEnabled = f.modo !== 'pixelar'; ctx.imageSmoothingQuality = 'high';
        if (f.modo !== 'pixelar') ctx.filter = `blur(${Math.max(4, Math.round(rx * .12))}px)`;
        ctx.drawImage(tiny, 0, 0, tw, th, bx - 10, by - 10, bw + 20, bh + 20);
        ctx.filter = 'none';
      }
      ctx.restore();
    });
    return c;
  }
  const keyOf = p => JSON.stringify((p.faces || []).map(f => [f.x, f.y, f.w, f.h, f.modo, f.adesivo]));
  function bakedCanvas(photo) {
    const k = keyOf(photo);
    if (photo._bk && photo._bkKey === k) return photo._bk;
    photo._bk = bake(photo.canvas, photo.faces); photo._bkKey = k; return photo._bk;
  }

  // ---------- reconhecimento do aluno (tudo local; só o aluno do portfólio guarda "referências") ----------
  let recReady = null;
  function ensureRecognition() {
    if (recReady) return recReady;
    recReady = (async () => { await ensureModels(); await faceapi.nets.faceLandmark68Net.loadFromUri('.'); await faceapi.nets.faceRecognitionNet.loadFromUri('.'); })();
    recReady.catch(() => { recReady = null; });
    return recReady;
  }
  // "impressão" numérica do rosto (128 números) — fica só na memória, nunca é salva para outras crianças
  async function descriptor(canvas, f) {
    const W = canvas.width, H = canvas.height;
    if (f.w * W < 38 || f.h * H < 38) return null; // rosto pequeno demais: não arrisca
    const cx = (f.x + f.w / 2) * W, cy = (f.y + f.h / 2) * H, side = Math.max(f.w * W, f.h * H) * 1.9;
    const x0 = Math.max(0, cx - side / 2), y0 = Math.max(0, cy - side / 2), x1 = Math.min(W, cx + side / 2), y1 = Math.min(H, cy + side / 2);
    const c = document.createElement('canvas'), k = Math.max(1, 220 / Math.min(x1 - x0, y1 - y0));
    c.width = Math.round((x1 - x0) * k); c.height = Math.round((y1 - y0) * k); c.getContext('2d').drawImage(canvas, x0, y0, x1 - x0, y1 - y0, 0, 0, c.width, c.height);
    let r = await faceapi.detectSingleFace(c, new faceapi.SsdMobilenetv1Options({ minConfidence: .3 })).withFaceLandmarks().withFaceDescriptor();
    if (!r) r = await faceapi.detectSingleFace(c, new faceapi.TinyFaceDetectorOptions({ inputSize: 416, scoreThreshold: .3 })).withFaceLandmarks().withFaceDescriptor();
    return r ? Array.from(r.descriptor) : null;
  }
  function dist(a, b) { let s = 0; for (let i = 0; i < a.length; i++) { const d = a[i] - b[i]; s += d * d; } return Math.sqrt(s); }
  const minDist = (d, refs) => refs.reduce((m, r) => Math.min(m, dist(d, r.d)), 9);
  return { ensureRecognition, descriptor, dist, minDist, ensureModels, fileToCanvas, canvasToBlob, blobToCanvas, detect, bake, bakedCanvas, region };
})();
