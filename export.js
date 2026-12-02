// Exportação: PDF, PowerPoint editável e imagens PNG (zip). Os desfoques já vão "gravados" nas fotos.
const Exporter = (() => {
  const W = Themes.W, H = Themes.H;
  const safe = s => String(s || 'portfolio').replace(/º/g, 'o').replace(/ª/g, 'a').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[\\/:*?"<>|]+/g, '').replace(/\s+/g, ' ').trim().slice(0, 80);
  function download(blob, name) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
  }
  const tick = () => new Promise(r => setTimeout(r, 0));
  const toBlob = (c, type, q) => new Promise(r => c.toBlob(r, type, q));

  async function pdf(P, student, photos, onProg) {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ orientation: 'landscape', unit: 'px', format: [W, H], compress: true, hotfixes: ['px_scaling'] });
    for (let i = 0; i < P.slides.length; i++) {
      const c = Render.toCanvas(P.slides[i], photos, P.temaId, P.perfil, 1, {});
      if (i) doc.addPage([W, H], 'landscape');
      doc.addImage(c.toDataURL('image/jpeg', .92), 'JPEG', 0, 0, W, H);
      onProg && onProg((i + 1) / P.slides.length); await tick();
    }
    doc.setProperties({ title: `${student.nome} - ${P.titulo}` });
    download(doc.output('blob'), `${safe(student.nome)} - ${safe(P.titulo)}.pdf`);
  }

  async function png(P, student, photos, onProg) {
    const zip = new JSZip();
    for (let i = 0; i < P.slides.length; i++) {
      const c = Render.toCanvas(P.slides[i], photos, P.temaId, P.perfil, 1, {});
      zip.file(`slide-${String(i + 1).padStart(2, '0')}.png`, await toBlob(c, 'image/png'));
      onProg && onProg((i + 1) / P.slides.length);
    }
    download(await zip.generateAsync({ type: 'blob' }), `${safe(student.nome)} - ${safe(P.titulo)} (imagens).zip`);
  }

  async function pptx(P, student, photos, onProg) {
    const pres = new PptxGenJS(); pres.layout = 'LAYOUT_16x9'; pres.title = `${student.nome} - ${P.titulo}`;
    const k = 10 / W, pt = 10 / W * 72; // px -> polegadas / pontos
    const m = document.createElement('canvas').getContext('2d');
    for (let i = 0; i < P.slides.length; i++) {
      const s = P.slides[i], sl = pres.addSlide();
      const bg = Render.toCanvas(s, photos, P.temaId, P.perfil, 1, { photos: false, text: false });
      sl.background = { data: bg.toDataURL('image/jpeg', .92).replace('data:', '') };
      const full = document.createElement('canvas'); full.width = W; full.height = H;
      const L = Render.draw(full.getContext('2d'), s, photos, P.temaId, P.perfil, { bg: false, photos: false, text: true });
      L.boxes.forEach(b => {
        const ph = b.photoId && photos[b.photoId]; if (!ph) return;
        const cv = Render.boxToCanvas(b, ph, P.perfil);
        sl.addImage({ data: cv.toDataURL('image/png').replace('data:', ''), x: (b.x - 30) * k, y: (b.y - 30) * k, w: (b.w + 60) * k, h: (b.h + 60) * k, altText: ph.desc || ph.nomeArquivo || 'foto' });
      });
      L.texts.forEach(t => {
        if (!t._fit) return;
        if (t.card) sl.addShape(pres.ShapeType.roundRect, { x: t.x * k, y: t.y * k, w: t.w * k, h: t.h * k, fill: { color: 'FFFFFF', transparency: 15 }, line: { color: 'FFFFFF', transparency: 100 }, rectRadius: .2 });
        sl.addText(t.text, { x: t.x * k, y: t.y * k, w: t.w * k, h: t.h * k, fontFace: t.family.split(',')[0], fontSize: Math.round(t._fit.size * pt), bold: t.weight >= 700, color: t.color.replace('#', ''), align: t.align, valign: t.card ? 'top' : 'middle', margin: t.card ? 14 : 0, fit: 'shrink' });
      });
      L.boxes.forEach(b => {
        if (!b.photoId || !b.caption) return;
        const size = Math.round(36 * (Themes.PERFIS[P.perfil] || Themes.PERFIS.padrao).escala);
        m.font = `700 ${size}px ${Render.FONT_B}`;
        const f = Render.fit(m, b.caption, Render.FONT_B, 700, b.w - 96, size * 2.4, size, 20), hh = f.lines.length * f.size * 1.2 + 26;
        sl.addText(b.caption, { shape: pres.ShapeType.roundRect, x: (b.x + 20) * k, y: (b.y + b.h - hh - 26) * k, w: (b.w - 40) * k, h: hh * k, fill: { color: 'FFFFFF', transparency: 12 }, line: { color: 'FFFFFF', transparency: 100 }, rectRadius: .15, fontFace: 'Nunito', fontSize: Math.round(f.size * pt), bold: true, color: '4A4458', align: 'center', valign: 'middle' });
      });
      onProg && onProg((i + 1) / P.slides.length); await tick();
    }
    const blob = await pres.write({ outputType: 'blob' });
    download(blob, `${safe(student.nome)} - ${safe(P.titulo)}.pptx`);
  }
  return { pdf, png, pptx, download, safe };
})();
