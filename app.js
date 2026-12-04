window.__appOk = true;
// modo claro / noturno (só a tela do app; os slides e downloads não mudam)
function aplicarModo(m) {
  document.documentElement.dataset.modo = m;
  const b = document.getElementById('btn-modo'); if (b) b.textContent = m === 'escuro' ? '☀️ Modo claro' : '🌙 Modo noturno';
}
function modoAtual() { return document.documentElement.dataset.modo === 'escuro' ? 'escuro' : 'claro'; }

// Portfólio Fácil — aplicativo principal
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const S = { students: [], student: null, portfolio: null, photos: {}, idx: 0, view: 'home', saveT: null, lay: null };
const PERFIS_ALUNO = ['Não informado', 'TEA (autismo)', 'TOD', 'Deficiência visual (cegueira / baixa visão)', 'Surdez / deficiência auditiva', 'Deficiência intelectual', 'Deficiência física', 'Altas habilidades', 'Outro'];
const perfilPadraoPara = p => /TEA/.test(p || '') ? 'calmo' : /visual/.test(p || '') ? 'contraste' : 'padrao';
const COR = ['#e8719f', '#8e6bd1', '#4fb59a', '#e0a02b', '#5b9bd5', '#d4776b'];
const corDe = s => COR[[...String(s)].reduce((a, c) => a + c.charCodeAt(0), 0) % COR.length];
const sleep = ms => new Promise(r => setTimeout(r, ms));

function toast(msg, ms = 3200) { const t = $('#toast'); t.textContent = msg; t.classList.remove('hidden'); clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.add('hidden'), ms); }
function openModal(html, wide) { const m = $('#modal'); m.innerHTML = `<div class="box ${wide ? 'wide' : ''}">${html}</div>`; m.classList.remove('hidden'); }
function closeModal() { $('#modal').classList.add('hidden'); $('#modal').innerHTML = ''; R.open = false; }
function confirmBox(title, text, okLabel, danger) {
  return new Promise(res => {
    openModal(`<h2>${esc(title)}</h2><p>${text}</p><div class="row" style="margin-top:16px"><button class="btn ${danger ? 'danger' : 'pri'}" id="cf-ok">${esc(okLabel)}</button><button class="btn" id="cf-no">Cancelar</button></div>`);
    $('#cf-ok').onclick = () => { closeModal(); res(true); }; $('#cf-no').onclick = () => { closeModal(); res(false); };
  });
}

// ---------------- persistência ----------------
const photoRecord = p => ({ id: p.id, portfolioId: p.portfolioId, blob: p.blob, faces: (p.faces || []).map(({ desc, ...r }) => r), enq: p.enq || null, revisada: p.revisada, desc: p.desc, nomeArquivo: p.nomeArquivo, arquivada: !!p.arquivada });
const savePhoto = p => DB.put('photos', photoRecord(p));
function queueSave() { clearTimeout(S.saveT); S.saveT = setTimeout(savePortfolio, 500); }
async function savePortfolio() {
  const P = S.portfolio; if (!P) return;
  P.atualizado = Date.now();
  if (P.tipo === 'envio') { const f = S.photos[(P.fotos || [])[0]]; if (f) { const b = Faces.bakedCanvas(f), c = document.createElement('canvas'), k = 384 / b.width; c.width = 384; c.height = Math.max(1, Math.round(b.height * k)); c.getContext('2d').drawImage(b, 0, 0, c.width, c.height); P.thumb = c.toDataURL('image/jpeg', .7); } else P.thumb = null; }
  else try { P.thumb = Render.toCanvas(P.slides[0] || { layout: 'foto1' }, S.photos, P.temaId, P.perfil, .2, { placeholder: false }).toDataURL('image/jpeg', .7); } catch (e) { }
  await DB.put('portfolios', P);
}
async function gcPhotos() {
  const used = new Set(); if (S.portfolio.tipo === 'envio') (S.portfolio.fotos || []).forEach(id => used.add(id)); else S.portfolio.slides.forEach(s => (s.fotos || []).forEach(id => id && used.add(id)));
  for (const id of Object.keys(S.photos)) if (!used.has(id)) { delete S.photos[id]; await DB.del('photos', id); }
}

// ---------------- telas: alunos ----------------
async function showHome() {
  S.view = 'home'; S.portfolio = null; S.student = null;
  const [students, ports] = await Promise.all([DB.all('students'), DB.all('portfolios')]);
  students.sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')); S.students = students;
  const cnt = {}; ports.forEach(p => cnt[p.studentId] = (cnt[p.studentId] || 0) + 1);
  $('#app').innerHTML = `
    <div class="row"><h1>Alunos</h1><span class="grow"></span>
      <input type="search" id="q" placeholder="🔎 Buscar aluno ou turma" style="max-width:280px">
      <button class="btn pri" data-act="newStudent">+ Novo aluno</button></div>
    ${students.length ? '' : `<div class="card" style="margin-top:20px;text-align:center;padding:40px"><h2>Bem-vinda! 🧸</h2><p>Comece cadastrando o primeiro aluno. Depois é só criar o portfólio e arrastar as fotos.</p><button class="btn pri" data-act="newStudent">+ Cadastrar aluno</button></div>`}
    <div class="grid" id="stgrid">${students.map(s => `
      <div class="card click" data-act="openStudent" data-id="${s.id}" data-search="${esc((s.nome + ' ' + (s.turma || '')).toLowerCase())}">
        <div class="avatar" style="background:${corDe(s.nome)}">${esc(s.nome[0].toUpperCase())}</div>
        <h3>${esc(s.nome)}</h3>
        <div>${s.turma ? `<span class="pill">${esc(s.turma)}</span>` : ''}${s.ano ? `<span class="pill">${esc(s.ano)}</span>` : ''}</div>
        <p style="color:var(--mut);margin:8px 0 0;font-size:14px">${cnt[s.id] || 0} portfólio(s)</p>
      </div>`).join('')}</div>`;
  const q = $('#q'); q && q.addEventListener('input', () => { const v = q.value.toLowerCase(); document.querySelectorAll('#stgrid .card').forEach(c => c.style.display = c.dataset.search.includes(v) ? '' : 'none'); });
}
function studentModal(id) {
  const s = id ? S.students.find(x => x.id === id) : {};
  openModal(`<h2>${id ? 'Editar aluno' : 'Novo aluno'}</h2>
    <label>Nome completo</label><input type="text" id="s-nome" value="${esc(s.nome || '')}">
    <div class="row"><div class="grow"><label>Turma</label><input type="text" id="s-turma" placeholder="Ex.: 6º Ano B" value="${esc(s.turma || '')}"></div>
    <div class="grow"><label>Ano letivo</label><input type="text" id="s-ano" placeholder="2026" value="${esc(s.ano || new Date().getFullYear())}"></div></div>
    <label>Perfil / necessidade (ajuda a sugerir o modelo)</label>
    <select id="s-perfil">${PERFIS_ALUNO.map(p => `<option ${p === (s.perfil || '') ? 'selected' : ''}>${esc(p)}</option>`).join('')}</select>
    <label>Observações (só você vê)</label><textarea id="s-obs">${esc(s.obs || '')}</textarea>
    <div class="row" style="margin-top:16px"><button class="btn pri" id="s-ok">Salvar</button><button class="btn" data-act="closeModal">Cancelar</button></div>`);
  $('#s-ok').onclick = async () => {
    const nome = $('#s-nome').value.trim(); if (!nome) { toast('Escreva o nome do aluno'); return; }
    const o = Object.assign({ id: DB.uid(), criado: Date.now() }, s, { nome, turma: $('#s-turma').value.trim(), ano: $('#s-ano').value.trim(), perfil: $('#s-perfil').value, obs: $('#s-obs').value });
    await DB.put('students', o); closeModal(); if (id) { S.student = o; showStudent(id); } else showHome();
  };
}
async function showStudent(id) {
  S.view = 'student'; S.portfolio = null; S.photos = {};
  S.student = await DB.get('students', id);
  const ports = (await DB.byIndex('portfolios', 'studentId', id)).sort((a, b) => (b.ano || '').localeCompare(a.ano || '') || a.titulo.localeCompare(b.titulo, 'pt-BR', { numeric: true }));
  const s = S.student;
  $('#app').innerHTML = `
    <div class="row"><button class="btn" data-act="home">← Alunos</button></div>
    <div class="card" style="margin-top:14px"><div class="row"><div class="avatar" style="background:${corDe(s.nome)};margin:0">${esc(s.nome[0].toUpperCase())}</div>
      <div class="grow"><h1>${esc(s.nome)}</h1><div>${s.turma ? `<span class="pill">${esc(s.turma)}</span>` : ''}${s.ano ? `<span class="pill">${esc(s.ano)}</span>` : ''}${s.perfil && s.perfil !== 'Não informado' ? `<span class="pill">${esc(s.perfil)}</span>` : ''}</div>
      ${s.obs ? `<p style="margin:8px 0 0;color:var(--mut)">${esc(s.obs)}</p>` : ''}</div>
      <button class="btn sm" data-act="editStudent">✏️ Editar</button><button class="btn sm danger" data-act="delStudent">🗑 Excluir aluno</button></div></div>
    <div class="card" style="margin-top:14px"><div class="row"><div class="grow"><b>🧠 Reconhecimento do aluno nas fotos</b>
      <div style="color:var(--mut);font-size:14px;margin-top:2px">${(s.refs || []).length ? `O app guarda ${s.refs.length} referência(s) do rosto de ${esc(s.nome.split(' ')[0])} <b>só neste computador</b> para achá-lo sozinho nas fotos. Nunca guarda o rosto de outras crianças. ${s.reconhecer === false ? '<b>(desligado)</b>' : ''}` : 'Ainda sem referência. Na revisão das fotos, clique em “É o aluno” uma vez e o app passa a procurá-lo sozinho.'}</div></div>
      <button class="btn sm" data-act="toggleRec">${s.reconhecer === false ? 'Ligar' : 'Desligar'}</button>${(s.refs || []).length ? '<button class="btn sm danger" data-act="forgetRec">Esquecer</button>' : ''}</div></div>
    <div class="row" style="margin-top:22px"><h2>📁 Arquivo do aluno</h2><span class="grow"></span><button class="btn pri" data-act="newPortfolio">+ Novo portfólio</button><button class="btn" data-act="newLote">📷 Só desfocar fotos</button></div>
    ${ports.length ? '' : '<p style="color:var(--mut)">Nada por aqui ainda. Crie um “Novo portfólio” ou, se só precisa enviar fotos com os rostos das outras crianças protegidos, use “Só desfocar fotos”.</p>'}
    <div class="grid">${ports.map(p => `<div class="card">
      ${p.thumb ? `<img class="thumb" src="${p.thumb}">` : '<div class="thumb"></div>'}
      <h3>${esc(p.titulo)}</h3><div><span class="pill">${esc(p.ano || '')}</span>${p.tipo === 'envio' ? `<span class="pill">📷 ${(p.fotos || []).length} foto(s)</span><span class="pill">Só desfoque</span>` : `<span class="pill">${p.slides.length} slides</span><span class="pill">${esc(Themes.get(p.temaId).nome)}</span>`}</div>
      <div class="row" style="margin-top:12px"><button class="btn pri sm" data-act="openPortfolio" data-id="${p.id}">Abrir</button>
      ${p.tipo === 'envio' ? '' : `<button class="btn sm" data-act="dupPortfolio" data-id="${p.id}">⧉ Duplicar</button>`}
      <button class="btn sm danger" data-act="delPortfolio" data-id="${p.id}">🗑</button></div></div>`).join('')}</div>`;
}
function themeChips(sel) {
  const grp = (tipo, nome) => `<div class="sect">${nome}</div><div class="chips">${Themes.LIST.filter(t => t.tipo === tipo).map(t => { const c = Themes.previewColors(t.id); return `<div class="chip ${t.id === sel ? 'on' : ''}" data-theme="${t.id}"><i style="background:linear-gradient(135deg,${c[0]},${c[1]} 60%,${c[2]})"></i>${esc(t.nome)}</div>`; }).join('')}</div>`;
  return grp('base', '🎨 Só cores') + grp('tema', '✨ Temáticos');
}
function perfilSelect(sel) { return `<select id="p-perfil">${Object.entries(Themes.PERFIS).map(([k, v]) => `<option value="${k}" ${k === sel ? 'selected' : ''}>${esc(v.nome)}</option>`).join('')}</select>`; }
function chipClicks() { document.querySelectorAll('[data-theme]').forEach(c => c.onclick = () => { document.querySelectorAll('[data-theme]').forEach(x => x.classList.remove('on')); c.classList.add('on'); }); }
const chosenTheme = () => (document.querySelector('[data-theme].on') || {}).dataset?.theme || 'algodao';

function newPortfolioModal() {
  const s = S.student;
  openModal(`<h2>Novo portfólio de ${esc(s.nome.split(' ')[0])}</h2>
    <label>Título</label><input type="text" id="p-tit" placeholder="Ex.: 4º Bimestre" value="">
    <label>Ano</label><input type="text" id="p-ano" value="${esc(s.ano || new Date().getFullYear())}">
    <label>Modelo de apresentação</label>${perfilSelect(perfilPadraoPara(s.perfil))}
    ${themeChips('algodao')}
    <div class="row" style="margin-top:16px"><button class="btn pri" id="p-ok">Criar</button><button class="btn" data-act="closeModal">Cancelar</button></div>`);
  chipClicks();
  $('#p-ok').onclick = async () => {
    const titulo = $('#p-tit').value.trim() || 'Portfólio';
    const P = { id: DB.uid(), studentId: s.id, titulo, ano: $('#p-ano').value.trim(), temaId: chosenTheme(), perfil: $('#p-perfil').value, criado: Date.now(),
      slides: [{ id: DB.uid(), layout: 'capa', titulo: s.nome, subtitulo: [titulo, s.turma].filter(Boolean).join(' - '), fotos: [], legendas: [] }] };
    await DB.put('portfolios', P); closeModal(); openPortfolio(P.id);
  };
}
async function dupPortfolio(id) {
  const P = await DB.get('portfolios', id);
  openModal(`<h2>Duplicar “${esc(P.titulo)}”</h2><p>O que você quer copiar?</p>
   <div class="row"><button class="btn pri" id="d1">Só a estrutura (sem as fotos)</button><button class="btn" id="d2">Estrutura e fotos</button><button class="btn" data-act="closeModal">Cancelar</button></div>
   <label style="margin-top:14px">Título da cópia</label><input type="text" id="d-tit" value="${esc(P.titulo)} (cópia)">`);
  const go = async withPhotos => {
    const tit = $('#d-tit').value.trim() || P.titulo + ' (cópia)', nid = DB.uid(), map = {};
    const photos = withPhotos ? await DB.byIndex('photos', 'portfolioId', id) : [];
    for (const ph of photos) { map[ph.id] = DB.uid(); await DB.put('photos', Object.assign({}, ph, { id: map[ph.id], portfolioId: nid })); }
    const N = JSON.parse(JSON.stringify(P)); N.id = nid; N.titulo = tit; N.criado = Date.now(); N.slides.forEach(s => { s.id = DB.uid(); s.fotos = withPhotos ? (s.fotos || []).map(f => map[f] || null) : []; if (!withPhotos) s.legendas = []; });
    if (S.student) { const st = S.student; if (N.slides[0] && N.slides[0].layout === 'capa') N.slides[0].subtitulo = [tit, st.turma].filter(Boolean).join(' - '); }
    await DB.put('portfolios', N); closeModal(); toast('Cópia criada'); showStudent(P.studentId);
  };
  $('#d1').onclick = () => go(false); $('#d2').onclick = () => go(true);
}
async function delPortfolio(id) {
  if (!await confirmBox('Excluir portfólio?', 'O portfólio e todas as fotos dele serão apagados deste computador.', 'Excluir', true)) return;
  for (const ph of await DB.byIndex('photos', 'portfolioId', id)) await DB.del('photos', ph.id);
  await DB.del('portfolios', id); showStudent(S.student.id);
}
async function delStudent() {
  if (!await confirmBox('Excluir aluno?', `Isso apaga <b>${esc(S.student.nome)}</b>, todos os portfólios e todas as fotos deste computador. Não dá para desfazer.`, 'Excluir tudo', true)) return;
  for (const p of await DB.byIndex('portfolios', 'studentId', S.student.id)) { for (const ph of await DB.byIndex('photos', 'portfolioId', p.id)) await DB.del('photos', ph.id); await DB.del('portfolios', p.id); }
  await DB.del('students', S.student.id); showHome();
}

// ---------------- editor ----------------
const R = { open: false, ids: [], i: 0, sel: null, drag: null };
const curSlide = () => S.portfolio.slides[S.idx];
const slotIds = s => (s.fotos || []).slice(0, Render.LAYOUTS[s.layout].fotos).filter(Boolean);
const orderedPhotoIds = () => { if (S.portfolio.tipo === 'envio') return (S.portfolio.fotos || []).filter(id => S.photos[id]); const out = []; S.portfolio.slides.forEach(s => slotIds(s).forEach(id => S.photos[id] && !out.includes(id) && out.push(id))); return out; };
const pendingIds = () => orderedPhotoIds().filter(id => !S.photos[id].revisada);

async function openPortfolio(id) {
  S.view = 'editor'; S.portfolio = await DB.get('portfolios', id); S.student = await DB.get('students', S.portfolio.studentId); S.photos = {}; S.idx = 0;
  $('#app').innerHTML = '<p>Carregando…</p>';
  await Render.loadFonts();
  for (const r of await DB.byIndex('photos', 'portfolioId', id)) { const p = Object.assign({}, r); p.canvas = await Faces.blobToCanvas(r.blob); S.photos[p.id] = p; }
  if (S.portfolio.tipo === 'envio') showGaleria(); else renderEditor();
}
function renderEditor() {
  const P = S.portfolio, pend = pendingIds().length;
  $('#app').innerHTML = `
  <div class="edtop">
    <button class="btn" data-act="backToStudent">← ${esc(S.student.nome.split(' ')[0])}</button>
    <input type="text" id="p-titulo" value="${esc(P.titulo)}" title="Título do portfólio">
    <button class="btn" data-act="look">🎨 Tema</button>
    <span class="grow"></span>
    <button class="btn" data-act="addPhotos">📷 Adicionar fotos</button>
    <button class="btn ${pend ? 'warn' : 'ok'}" data-act="reviewAll" id="btn-rev">${pend ? `⚠ Revisar rostos (${pend})` : '✔ Rostos revisados'}</button>
    <button class="btn pri" data-act="download">⬇ Baixar</button>
  </div>
  <div class="ed"><div class="slides" id="slides"></div>
    <div class="prev"><canvas id="cv" width="1920" height="1080"></canvas><p style="margin:8px 4px 0;color:var(--mut);font-size:13px">Clique numa foto para selecioná-la: arraste para reposicionar e use a rodinha do mouse para dar zoom. Clique num espaço vazio para adicionar foto. Dá para arrastar fotos para a janela também.</p></div>
    <div class="panel" id="panel"></div></div>`;
  renderSlides(); drawPreview(); renderPanel();
  $('#p-titulo').oninput = e => { P.titulo = e.target.value; queueSave(); };
  const cv = $('#cv'); cv.style.touchAction = 'none'; cv.style.cursor = 'grab';
  cv.onpointerdown = e => {
    const { b, k } = boxAt(e);
    if (!b) { if (S.sel) { S.sel = null; drawPreview(); renderPanel(); } return; }
    const ph = S.photos[b.photoId]; if (!ph) { pickPhoto(b.idx); return; }
    const mudou = !S.sel || S.sel.idx !== b.idx || S.sel.slideId !== curSlide().id;
    S.sel = { slideId: curSlide().id, idx: b.idx }; cv.setPointerCapture(e.pointerId);
    const f = Render.focusOf(ph); S.pan = { b, ph, k, x0: e.clientX, y0: e.clientY, fx: f.x, fy: f.y, moved: false };
    drawPreview(); if (mudou) renderPanel();
  };
  cv.onpointermove = e => {
    const d = S.pan; if (!d) return; const dx = (e.clientX - d.x0) * d.k, dy = (e.clientY - d.y0) * d.k;
    if (Math.abs(dx) + Math.abs(dy) > 4) d.moved = true; if (!d.moved) return;
    const z = (d.ph.enq && d.ph.enq.zoom) || 1, c = Render.cropRect(d.ph.canvas, d.b.w, d.b.h, { x: d.fx, y: d.fy }, z);
    d.ph.enq = Object.assign({}, d.ph.enq, { zoom: z, fx: d.fx - dx * (c.cw / d.b.w) / c.sw, fy: d.fy - dy * (c.ch / d.b.h) / c.sh });
    clampEnq(d.ph, d.b); drawPreview();
  };
  cv.onpointerup = () => { const d = S.pan; S.pan = null; if (d && d.moved) { queuePhotoSave(d.ph); queueSave(); } };
  cv.addEventListener('wheel', e => {
    const { b } = boxAt(e); if (!b) return; const ph = S.photos[b.photoId]; if (!ph) return; e.preventDefault();
    const mudou = !S.sel || S.sel.idx !== b.idx; S.sel = { slideId: curSlide().id, idx: b.idx };
    setZoom(ph, b, ((ph.enq && ph.enq.zoom) || 1) * (e.deltaY < 0 ? 1.08 : 1 / 1.08)); if (mudou) renderPanel();
  }, { passive: false });
}
// ----- enquadramento (arrastar, zoom, girar) -----
S.sel = null; S.pan = null;
const _ps = {}; function queuePhotoSave(ph) { clearTimeout(_ps[ph.id]); _ps[ph.id] = setTimeout(() => savePhoto(ph), 400); }
function boxAt(e) { const r = $('#cv').getBoundingClientRect(), k = 1920 / r.width, x = (e.clientX - r.left) * k, y = (e.clientY - r.top) * k; return { b: (S.lay ? S.lay.boxes : []).find(b => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h), k }; }
function clampEnq(ph, b) { const z = (ph.enq && ph.enq.zoom) || 1, c = Render.cropRect(ph.canvas, b.w, b.h, Render.focusOf(ph), z); ph.enq = Object.assign({}, ph.enq, { zoom: z, fx: (c.sx + c.cw / 2) / c.sw, fy: (c.sy + c.ch / 2) / c.sh }); }
function setZoom(ph, b, z) {
  z = Math.max(1, Math.min(4, z)); const f = Render.focusOf(ph); ph.enq = Object.assign({}, ph.enq, { zoom: z, fx: f.x, fy: f.y });
  clampEnq(ph, b); const r = $('#zoom-r'); if (r) r.value = Math.round(z * 100); drawPreview(); queuePhotoSave(ph); queueSave();
}
async function rotatePhoto(ph) {
  const c = ph.canvas, n = document.createElement('canvas'); n.width = c.height; n.height = c.width; const x = n.getContext('2d'); x.translate(n.width, 0); x.rotate(Math.PI / 2); x.drawImage(c, 0, 0);
  ph.canvas = n; ph.faces = (ph.faces || []).map(f => Object.assign({}, f, { x: 1 - f.y - f.h, y: f.x, w: f.h, h: f.w, desc: undefined }));
  if (ph.enq && ph.enq.fx != null) { const fx = ph.enq.fx; ph.enq.fx = 1 - ph.enq.fy; ph.enq.fy = fx; }
  ph._bk = null; ph._tu = null; ph.blob = await Faces.canvasToBlob(n, .88); await savePhoto(ph);
}
function updateRevBtn() { const b = $('#btn-rev'); if (!b) return; const n = pendingIds().length; b.className = 'btn ' + (n ? 'warn' : 'ok'); b.textContent = n ? `⚠ Revisar rostos (${n})` : '✔ Rostos revisados'; }
function drawThumb(c, s) { const ctx = c.getContext('2d'); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, c.width, c.height); ctx.scale(c.width / 1920, c.width / 1920); Render.draw(ctx, s, S.photos, S.portfolio.temaId, S.portfolio.perfil, { placeholder: true }); }
function renderSlides() {
  const el = $('#slides'); if (!el) return; const P = S.portfolio;
  el.innerHTML = P.slides.map((s, i) => `<div class="sl ${i === S.idx ? 'on' : ''}" data-act="selSlide" data-i="${i}"><canvas width="384" height="216"></canvas>
    <div class="tools"><span>${i + 1}</span><button data-act="slUp" data-i="${i}" title="Subir">↑</button><button data-act="slDown" data-i="${i}" title="Descer">↓</button><button data-act="slDup" data-i="${i}" title="Duplicar">⧉</button><button data-act="slDel" data-i="${i}" title="Excluir">🗑</button></div></div>`).join('') +
    `<button class="btn" data-act="addSlide">+ Novo slide</button>`;
  el.querySelectorAll('canvas').forEach((c, i) => drawThumb(c, P.slides[i]));
}
function drawPreview() {
  const cv = $('#cv'); if (!cv) return; const P = S.portfolio, ctx = cv.getContext('2d');
  S.lay = Render.draw(ctx, curSlide(), S.photos, P.temaId, P.perfil, { placeholder: true });
  if (S.sel && S.sel.slideId === curSlide().id) { const b = S.lay.boxes.find(b => b.idx === S.sel.idx && b.photoId); if (b) { ctx.save(); ctx.lineWidth = 8; ctx.strokeStyle = '#e8719f'; ctx.setLineDash([22, 14]); Render.shapePath(ctx, b.x - 16, b.y - 16, b.w + 32, b.h + 32, b.shape, b.idx); ctx.stroke(); ctx.restore(); } }
  const t = document.querySelectorAll('#slides canvas')[S.idx]; if (t) drawThumb(t, curSlide());
}
const thumbURL = p => {
  const k = JSON.stringify(p.faces || []) + p.canvas.width; if (p._tu && p._tuk === k) return p._tu;
  const b = Faces.bakedCanvas(p), c = document.createElement('canvas'), s = 160 / Math.max(b.width, b.height); c.width = b.width * s; c.height = b.height * s; c.getContext('2d').drawImage(b, 0, 0, c.width, c.height);
  p._tuk = k; return p._tu = c.toDataURL('image/jpeg', .7);
};
function renderPanel() {
  const s = curSlide(), n = Render.LAYOUTS[s.layout].fotos, el = $('#panel'); if (!el) return;
  let h = `<h3>Slide ${S.idx + 1}</h3>
    <label>Modelo do slide</label><select id="f-layout">${Object.entries(Render.LAYOUTS).map(([k, v]) => `<option value="${k}" ${k === s.layout ? 'selected' : ''}>${esc(v.nome)}</option>`).join('')}</select>`;
  if (n > 0) h += `<label>Formato das fotos</label><select id="f-forma">${[['auto', 'Automático (combina com o tema)'], ['round', 'Cantos arredondados'], ['circle', 'Redondo / oval'], ['blob', 'Formas fofas']].map(([k, v]) => `<option value="${k}" ${k === (s.forma || 'auto') ? 'selected' : ''}>${v}</option>`).join('')}</select>`;
  h += `<label>${s.layout === 'capa' ? 'Nome do aluno' : 'Título do slide'}</label><input type="text" id="f-titulo" value="${esc(s.titulo || '')}">`;
  if (s.layout === 'capa') h += `<label>Subtítulo</label><input type="text" id="f-sub" value="${esc(s.subtitulo || '')}">`;
  if (s.layout === 'texto') h += `<label>Texto (uma linha com --- divide em 2 colunas)</label><textarea id="f-texto" style="min-height:220px">${esc(s.texto || '')}</textarea>`;
  for (let i = 0; i < n; i++) {
    const p = S.photos[(s.fotos || [])[i]];
    h += `<div class="sect" style="margin:14px 0 6px">Foto ${i + 1}</div><div class="slot ${p && S.sel && S.sel.slideId === s.id && S.sel.idx === i ? 'sel' : ''}">${p ? `<img src="${thumbURL(p)}">` : `<div class="empty" data-act="pick" data-i="${i}">+ foto</div>`}
      <div class="grow">${p ? `<div class="row"><button class="btn sm" data-act="pick" data-i="${i}">Trocar</button><button class="btn sm" data-act="rmPhoto" data-i="${i}">Tirar</button><button class="btn sm ${p.revisada ? 'ok' : 'warn'}" data-act="reviewOne" data-id="${p.id}">${p.revisada ? '✔ rostos' : '⚠ rostos'}</button></div>
      ${S.sel && S.sel.slideId === s.id && S.sel.idx === i ? `<div class="row" style="margin-top:6px;gap:6px">🔍<input type="range" id="zoom-r" min="100" max="400" value="${Math.round(((p.enq && p.enq.zoom) || 1) * 100)}" style="flex:1;min-width:60px;padding:0;border:0"><button class="btn sm" data-act="rotPhoto" data-i="${i}" title="Girar 90°">↻</button><button class="btn sm" data-act="centerPhoto" data-i="${i}" title="Voltar ao enquadramento automático">⌖ Auto</button></div>` : ''}
      <input type="text" data-cap="${i}" placeholder="Legenda (opcional)" value="${esc((s.legendas || [])[i] || '')}">
      <input type="text" data-desc="${i}" placeholder="Descrição para acessibilidade" value="${esc(p.desc || '')}">` : '<span style="font-size:13px;color:var(--mut)">Clique em “+ foto” para escolher.</span>'}</div></div>`;
  }
  el.innerHTML = h;
}
document.addEventListener('input', e => {
  if (S.view !== 'editor') return; const t = e.target, s = S.portfolio && curSlide(); if (!s) return;
  if (t.id === 'f-titulo') s.titulo = t.value; else if (t.id === 'f-sub') s.subtitulo = t.value; else if (t.id === 'f-texto') s.texto = t.value;
  else if (t.id === 'zoom-r') { const b = S.lay.boxes.find(b => b.idx === S.sel.idx), ph = b && S.photos[b.photoId]; if (ph) setZoom(ph, b, +t.value / 100); return; }
  else if (t.dataset.cap !== undefined) { s.legendas = s.legendas || []; s.legendas[+t.dataset.cap] = t.value; }
  else if (t.dataset.desc !== undefined) { const p = S.photos[s.fotos[+t.dataset.desc]]; if (p) { p.desc = t.value; savePhoto(p); } return; }
  else return;
  drawPreview(); queueSave();
});
document.addEventListener('change', e => {
  if (S.view !== 'editor' || !S.portfolio) return; const t = e.target, s = curSlide();
  if (t.id === 'f-layout') changeLayout(s, t.value);
  else if (t.id === 'f-forma') { s.forma = t.value; drawPreview(); queueSave(); }
});
function changeLayout(s, nl) {
  const n = Render.LAYOUTS[nl].fotos; s.layout = nl; s.fotos = s.fotos || []; s.legendas = s.legendas || [];
  if (s.fotos.length > n) {
    const extra = s.fotos.splice(n), ecap = s.legendas.splice(n); const fl = Math.min(5, extra.length);
    S.portfolio.slides.splice(S.idx + 1, 0, { id: DB.uid(), layout: 'foto' + fl, titulo: '', fotos: extra.slice(0, 5), legendas: ecap.slice(0, 5) });
    toast('As fotos que não cabem foram para um novo slide');
  }
  queueSave(); renderSlides(); drawPreview(); renderPanel();
}
function pickPhoto(i) {
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*';
  inp.onchange = async () => { if (!inp.files[0]) return; const [p] = await ingestWithModal([inp.files[0]]); if (p) { const s = curSlide(); s.fotos = s.fotos || []; s.fotos[i] = p.id; await gcPhotos(); queueSave(); renderSlides(); drawPreview(); renderPanel(); updateRevBtn(); openReview([p.id]); } };
  inp.click();
}

// ---------------- adicionar fotos ----------------
function addPhotosModal(preFiles) {
  openModal(`<h2>📷 Adicionar fotos</h2><p>Escolha as fotos de uma atividade. O app cria os slides sozinho e já procura os rostos.</p>
    <div ${S.portfolio.tipo === 'envio' ? 'style="display:none"' : ''}><label>Nome da atividade (opcional)</label><input type="text" id="a-tit" placeholder="Ex.: Semana das crianças"></div>
    <label>Fotos</label><div class="drop" id="a-drop">Clique aqui ou arraste as fotos<br><small id="a-n" style="font-weight:600;color:var(--mut)">${preFiles && preFiles.length ? preFiles.length + ' foto(s) escolhida(s)' : 'nenhuma foto escolhida'}</small></div>
    <input type="file" id="a-file" accept="image/*" multiple hidden>
    <div class="bar hidden" id="a-bar"><i></i></div><p id="a-st" style="color:var(--mut)"></p>
    <div class="row" style="margin-top:12px"><button class="btn pri" id="a-ok">Criar slides</button><button class="btn" data-act="closeModal">Cancelar</button></div>`);
  let files = preFiles ? [...preFiles] : [];
  const setF = l => { files = [...l].filter(f => /^image\//.test(f.type) || /\.(jpe?g|png|webp|gif|bmp)$/i.test(f.name)); $('#a-n').textContent = files.length + ' foto(s) escolhida(s)'; };
  const dz = $('#a-drop'); dz.onclick = () => $('#a-file').click(); $('#a-file').onchange = e => setF(e.target.files);
  dz.ondragover = e => { e.preventDefault(); dz.classList.add('over'); }; dz.ondragleave = () => dz.classList.remove('over');
  dz.ondrop = e => { e.preventDefault(); e.stopPropagation(); dz.classList.remove('over'); setF(e.dataTransfer.files); };
  $('#a-ok').onclick = async () => {
    if (!files.length) { toast('Escolha pelo menos uma foto'); return; }
    $('#a-ok').disabled = true; const titulo = $('#a-tit').value.trim(), lote = S.portfolio.tipo === 'envio';
    const photos = await ingest(files, (m, f) => { $('#a-bar').classList.remove('hidden'); $('#a-bar i').style.width = Math.round(f * 100) + '%'; $('#a-st').textContent = m; });
    if (lote) { S.portfolio.fotos = [...(S.portfolio.fotos || []), ...photos.map(p => p.id)]; await savePortfolio(); showGaleria(); closeModal(); openReview(photos.map(p => p.id)); return; }
    for (let i = 0; i < photos.length; i += 5) {
      const ch = photos.slice(i, i + 5);
      S.portfolio.slides.push({ id: DB.uid(), layout: 'foto' + ch.length, titulo: titulo ? (i ? titulo + ' (continuação)' : titulo) : '', fotos: ch.map(p => p.id), legendas: [] });
    }
    S.idx = S.portfolio.slides.length - 1; await savePortfolio(); renderEditor(); closeModal(); openReview(photos.map(p => p.id));
  };
}
// ---------------- reconhecimento do aluno ----------------
// Conservador: na dúvida, o rosto continua borrado. Só o aluno do portfólio guarda "referências" (neste computador).
const LIM_AUTO = 0.45, LIM_TALVEZ = 0.58;
const refsDoAluno = () => (S.student && S.student.reconhecer !== false && S.student.refs) || [];
async function ensureDesc(p, f) { if (f.desc === undefined) { try { f.desc = await Faces.descriptor(p.canvas, f); } catch (e) { f.desc = null; } } return f.desc; }
async function reconhecer(p) {
  const refs = refsDoAluno(); if (!refs.length || p.arquivada) return 0;
  await Faces.ensureRecognition();
  const cands = [];
  for (const f of p.faces) { if (f.userSet || f.modo === 'nenhum') continue; const d = await ensureDesc(p, f); if (d) cands.push({ f, dist: Faces.minDist(d, refs) }); }
  cands.sort((a, b) => a.dist - b.dist);
  const jaTem = p.faces.some(f => f.modo === 'nenhum'), ambiguo = cands.length > 1 && cands[1].dist <= LIM_AUTO && cands[1].dist - cands[0].dist < 0.05;
  let n = 0, mudou = false;
  cands.forEach((c, i) => {
    const antes = !!c.f.talvez; delete c.f.talvez;
    if (i === 0 && !jaTem && !ambiguo && c.dist <= LIM_AUTO) { c.f.modo = 'nenhum'; c.f.reconhecido = true; n = 1; mudou = true; }
    else if (c.dist <= LIM_TALVEZ) { c.f.talvez = true; mudou = mudou || !antes; }
  });
  if (mudou) { p.revisada = false; await savePhoto(p); }
  return n;
}
async function registrarReferencia(p, f) {
  const d = await ensureDesc(p, f); if (!d || !S.student) return false;
  const st = S.student; st.refs = st.refs || [];
  if (st.refs.length < 3 || Faces.minDist(d, st.refs) > .25) { st.refs.push({ d: d.map(v => +v.toFixed(4)), t: Date.now() }); if (st.refs.length > 20) st.refs.shift(); await DB.put('students', st); }
  return true;
}
const setRvStatus = m => { const e = $('#rv-status'); if (e) e.textContent = m || ''; };
async function aprenderEPropagar(p, f) {
  if (!S.student || S.student.reconhecer === false) return;
  setRvStatus('Aprendendo o rosto do aluno…');
  try {
    await Faces.ensureRecognition();
    if (!await registrarReferencia(p, f)) { setRvStatus('Rosto pequeno demais para o app reconhecer sozinho em outras fotos.'); return; }
    const outros = R.ids.filter(id => id !== p.id && S.photos[id] && !S.photos[id].revisada); let total = 0;
    for (let k = 0; k < outros.length; k++) { setRvStatus(`Procurando o aluno nas outras fotos (${k + 1}/${outros.length})…`); total += await reconhecer(S.photos[outros[k]]); }
    setRvStatus(total ? `Reconheci o aluno em ${total} outra(s) foto(s). Confira cada uma.` : (outros.length ? 'Não encontrei o aluno com certeza nas outras fotos.' : ''));
    drawReview(); updateRevBtn();
  } catch (e) { console.error(e); setRvStatus('Não consegui reconhecer agora. Marque o aluno à mão.'); }
}

async function ingest(files, onStatus) {
  const out = []; let warned = false;
  for (let i = 0; i < files.length; i++) {
    onStatus && onStatus(`Foto ${i + 1} de ${files.length}: procurando rostos…`, i / files.length);
    let c; try { c = await Faces.fileToCanvas(files[i], S.portfolio.tipo === 'envio' ? 2200 : 1600); } catch (e) { toast(e.message, 6000); continue; }
    let faces = []; try { faces = await Faces.detect(c); } catch (e) { console.error(e); if (!warned) { warned = true; toast('Não consegui detectar rostos automaticamente. Marque-os à mão na revisão.', 6000); } }
    const p = { id: DB.uid(), portfolioId: S.portfolio.id, canvas: c, blob: await Faces.canvasToBlob(c), faces, revisada: false, desc: '', nomeArquivo: files[i].name };
    S.photos[p.id] = p;
    if (refsDoAluno().length) { onStatus && onStatus(`Foto ${i + 1} de ${files.length}: procurando o aluno…`, i / files.length); try { await reconhecer(p); } catch (e) { console.error(e); } }
    await savePhoto(p); out.push(p);
  }
  onStatus && onStatus('Pronto!', 1); return out;
}
function ingestWithModal(files) {
  return new Promise(async res => {
    openModal(`<h2>Analisando a foto…</h2><div class="bar"><i id="ig-b"></i></div><p id="ig-s" style="color:var(--mut)">Carregando…</p>`);
    const out = await ingest(files, (m, f) => { const b = $('#ig-b'); if (b) b.style.width = Math.round(f * 100) + '%'; const s = $('#ig-s'); if (s) s.textContent = m; });
    closeModal(); res(out);
  });
}

// ---------------- revisão de rostos ----------------
const STICKERS = ['⭐', '🌸', '🐱', '☀️', '🦋', '🍀', '❤️', '🐶'];
function openReview(ids, startId) {
  if (!ids || !ids.length) { toast('Nenhuma foto para revisar'); return; }
  R.open = true; R.ids = ids; R.i = startId ? Math.max(0, ids.indexOf(startId)) : Math.max(0, ids.findIndex(id => !S.photos[id].revisada)); R.sel = null;
  openModal(`<div class="row"><h2>🔍 Revisar rostos</h2><span class="grow"></span><span id="rv-prog" class="pill"></span><button class="btn sm" data-act="closeReview">Fechar</button></div>
    <p style="margin:4px 0 12px">Todos os rostos são <b>borrados</b>. Clique no rosto do <b>aluno do portfólio</b> e escolha “É o aluno”. Para marcar um rosto que ficou sem desfoque, arraste um quadrado em volta dele.</p>
    <div id="rv-status" style="font-weight:700;color:var(--lil);min-height:22px;margin-bottom:6px"></div><div class="rev"><div class="rvw"><canvas id="rv-cv"></canvas></div><div class="tools2" id="rv-tools"></div></div>
    <div class="row" style="margin-top:12px"><button class="btn" data-act="rvPrev">← Anterior</button><span id="rv-info" class="grow" style="text-align:center;font-weight:800"></span><button class="btn" data-act="rvNext">Próxima →</button><button class="btn ok" data-act="rvDone">✔ Revisada, próxima</button></div>`, true);
  bindReviewCanvas(); drawReview();
}
const rvPhoto = () => S.photos[R.ids[R.i]];
function rvChanged() { const p = rvPhoto(); p.revisada = false; savePhoto(p); drawReview(); updateRevBtn(); }
function drawReview() {
  const p = rvPhoto(), cv = $('#rv-cv'); if (!p || !cv) return;
  cv.width = p.canvas.width; cv.height = p.canvas.height; const ctx = cv.getContext('2d'); ctx.drawImage(Faces.bakedCanvas(p), 0, 0);
  const lw = Math.max(3, cv.width / 260);
  (p.faces || []).forEach(f => {
    const { cx, cy, rx, ry } = Faces.region(f, cv.width, cv.height), sel = f.id === R.sel;
    ctx.save(); ctx.lineWidth = sel ? lw * 1.8 : lw; const talv = f.talvez && f.modo !== 'nenhum', cor = f.modo === 'nenhum' ? '#2fd39b' : talv ? '#f2c230' : '#ff9a3d'; ctx.strokeStyle = cor; if (sel) ctx.setLineDash([lw * 3, lw * 2]);
    ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = 4; ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, 7); ctx.stroke(); ctx.restore();
    const lab = f.modo === 'nenhum' ? (f.reconhecido ? 'aluno ✓ reconhecido' : 'aluno') : talv ? 'talvez o aluno?' : f.modo === 'adesivo' ? 'adesivo' : f.modo === 'pixelar' ? 'pixel' : 'borrado', fs = Math.max(14, cv.width / 55);
    ctx.font = `800 ${fs}px Nunito`; const tw = ctx.measureText(lab).width + fs; ctx.fillStyle = cor; ctx.beginPath(); ctx.roundRect(cx - tw / 2, cy - ry - fs * 1.5, tw, fs * 1.4, fs / 2); ctx.fill();
    ctx.fillStyle = talv ? '#4a3a00' : '#fff'; ctx.textAlign = 'center'; ctx.fillText(lab, cx, cy - ry - fs * .45);
  });
  if (R.drag && R.drag.mode === 'draw') { ctx.strokeStyle = '#fff'; ctx.lineWidth = lw; ctx.setLineDash([lw * 3, lw * 2]); const d = R.drag; ctx.strokeRect(Math.min(d.u0, d.u1) * cv.width, Math.min(d.v0, d.v1) * cv.height, Math.abs(d.u1 - d.u0) * cv.width, Math.abs(d.v1 - d.v0) * cv.height); }
  const pend = pendingIds().length;
  $('#rv-prog').textContent = pend ? `${pend} foto(s) para revisar` : 'Tudo revisado ✔';
  $('#rv-info').innerHTML = `Foto ${R.i + 1} de ${R.ids.length} ${p.revisada ? '<span class="pill" style="background:var(--mint2);color:var(--mint-ink)">revisada</span>' : ''}<br><small style="font-weight:600;color:var(--mut)">${(p.faces || []).length ? (p.faces.length + ' rosto(s) marcado(s)') : 'Nenhum rosto marcado — confira se não há crianças na foto'}</small>`;
  const f = (p.faces || []).find(x => x.id === R.sel);
  $('#rv-tools').innerHTML = p.arquivada ? '<div class="okb">Esta foto foi arquivada sem o original; não dá mais para editar rostos.</div>' : (f ? `
    <div class="sect" style="margin:0">Rosto selecionado</div>
    ${f.talvez && f.modo !== 'nenhum' ? '<div class="warnb">O app acha que pode ser o aluno, mas não teve certeza. Confira e, se for, clique em “É o aluno”.</div>' : ''}${f.reconhecido && f.modo === 'nenhum' ? '<div class="okb">Reconhecido automaticamente. Confira se é mesmo o aluno.</div>' : ''}
    <button class="btn ok" data-act="rvMode" data-m="nenhum">✅ É o aluno (sem desfoque)</button>
    <button class="btn" data-act="rvMode" data-m="borrar">🌫 Borrar</button>
    <button class="btn" data-act="rvMode" data-m="pixelar">🔲 Pixelar</button>
    <button class="btn" data-act="rvMode" data-m="adesivo">😀 Cobrir com adesivo</button>
    <div class="emo">${STICKERS.map(e => `<button class="${f.modo === 'adesivo' && f.adesivo === e ? 'on' : ''}" data-act="rvSticker" data-e="${e}">${e}</button>`).join('')}</div>
    <div class="row"><button class="btn sm" data-act="rvSize" data-k="0.9">➖ menor</button><button class="btn sm" data-act="rvSize" data-k="1.1">➕ maior</button></div>
    <button class="btn sm danger" data-act="rvDel">🗑 Remover esta marcação</button>` : `
    <div class="okb">👆 Clique num rosto marcado para escolher o que fazer.</div>
    <div class="warnb">Rosto sem marcação? Arraste um quadrado em volta dele na foto.</div>
    <button class="btn sm" data-act="rvRedetect">🔄 Procurar rostos de novo</button>${refsDoAluno().length ? '<button class="btn sm" data-act="rvFind">🧠 Procurar o aluno nesta foto</button>' : ''}`);
}
function bindReviewCanvas() {
  const cv = $('#rv-cv'); const pos = e => { const r = cv.getBoundingClientRect(); return { u: (e.clientX - r.left) / r.width, v: (e.clientY - r.top) / r.height }; };
  cv.onpointerdown = e => {
    const p = rvPhoto(); if (p.arquivada) return; cv.setPointerCapture(e.pointerId); const { u, v } = pos(e);
    const hit = [...(p.faces || [])].reverse().find(f => { const g = Faces.region(f, 1, 1); const aspect = cv.width / cv.height; const dx = (u - g.cx) / g.rx, dy = (v - g.cy) / g.ry; return dx * dx + dy * dy <= 1; });
    if (hit) { R.sel = hit.id; R.drag = { mode: 'move', f: hit, u0: u, v0: v, fx: hit.x, fy: hit.y, moved: false }; } else { R.sel = null; R.drag = { mode: 'draw', u0: u, v0: v, u1: u, v1: v }; }
    drawReview();
  };
  cv.onpointermove = e => {
    const d = R.drag; if (!d) return; const { u, v } = pos(e);
    if (d.mode === 'move') { if (Math.abs(u - d.u0) + Math.abs(v - d.v0) > .004) d.moved = true; d.f.x = Math.max(0, Math.min(1 - d.f.w, d.fx + u - d.u0)); d.f.y = Math.max(0, Math.min(1 - d.f.h, d.fy + v - d.v0)); }
    else { d.u1 = u; d.v1 = v; } drawReview();
  };
  cv.onpointerup = e => {
    const d = R.drag; R.drag = null; if (!d) return;
    if (d.mode === 'draw') {
      const w = Math.abs(d.u1 - d.u0), h = Math.abs(d.v1 - d.v0), p = rvPhoto();
      if (w > .015 && h > .015) { const f = { id: DB.uid(), x: Math.min(d.u0, d.u1), y: Math.min(d.v0, d.v1), w, h, modo: 'borrar', adesivo: '⭐', manual: true }; p.faces.push(f); R.sel = f.id; rvChanged(); } else drawReview();
    } else if (d.moved) rvChanged(); else drawReview();
  };
}
function rvFace() { return (rvPhoto().faces || []).find(f => f.id === R.sel); }
async function rvGo(d) { R.i = Math.max(0, Math.min(R.ids.length - 1, R.i + d)); R.sel = null; drawReview(); }
document.addEventListener('keydown', e => { if (R.open && (e.key === 'Delete' || e.key === 'Backspace') && R.sel && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) { ACTS.rvDel(); } if (e.key === 'Escape' && !$('#modal').classList.contains('hidden') && R.open) ACTS.closeReview(); });

// ---------------- ações ----------------
async function leaveEditor() { if (S.portfolio) { clearTimeout(S.saveT); await savePortfolio(); } }
const ACTS = {
  home: async () => { await leaveEditor(); showHome(); },
  backToStudent: async () => { await leaveEditor(); showStudent(S.student.id); },
  closeModal: () => closeModal(),
  newStudent: () => studentModal(), editStudent: () => studentModal(S.student.id), delStudent,
  openStudent: el => showStudent(el.dataset.id),
  newPortfolio: newPortfolioModal, openPortfolio: el => openPortfolio(el.dataset.id), dupPortfolio: el => dupPortfolio(el.dataset.id), delPortfolio: el => delPortfolio(el.dataset.id),
  help: helpModal, backup: backupModal,
  modo: () => { const m = modoAtual() === 'escuro' ? 'claro' : 'escuro'; aplicarModo(m); try { localStorage.setItem('pf-modo', m); } catch (e) { } },
  look: () => {
    const P = S.portfolio;
    openModal(`<h2>🎨 Tema e modelo</h2><label>Modelo de apresentação</label>${perfilSelect(P.perfil)}${themeChips(P.temaId)}<div class="row" style="margin-top:16px"><button class="btn pri" id="lk-ok">Aplicar</button><button class="btn" data-act="closeModal">Cancelar</button></div>`);
    chipClicks(); $('#lk-ok').onclick = () => { P.temaId = chosenTheme(); P.perfil = $('#p-perfil').value; closeModal(); queueSave(); renderSlides(); drawPreview(); };
  },
  addPhotos: () => addPhotosModal(),
  reviewAll: () => { const ids = orderedPhotoIds(); if (!ids.length) { toast('Ainda não há fotos'); return; } openReview(ids); },
  reviewOne: el => openReview(orderedPhotoIds(), el.dataset.id),
  selSlide: el => { S.idx = +el.dataset.i; renderSlides(); drawPreview(); renderPanel(); },
  slUp: el => { const i = +el.dataset.i, a = S.portfolio.slides; if (i > 0) { [a[i - 1], a[i]] = [a[i], a[i - 1]]; S.idx = i - 1; queueSave(); renderSlides(); drawPreview(); renderPanel(); } },
  slDown: el => { const i = +el.dataset.i, a = S.portfolio.slides; if (i < a.length - 1) { [a[i + 1], a[i]] = [a[i], a[i + 1]]; S.idx = i + 1; queueSave(); renderSlides(); drawPreview(); renderPanel(); } },
  slDup: el => { const i = +el.dataset.i, c = JSON.parse(JSON.stringify(S.portfolio.slides[i])); c.id = DB.uid(); S.portfolio.slides.splice(i + 1, 0, c); S.idx = i + 1; queueSave(); renderSlides(); drawPreview(); renderPanel(); },
  slDel: async el => {
    const i = +el.dataset.i; if (!await confirmBox('Excluir slide?', 'Este slide será removido.', 'Excluir', true)) return;
    S.portfolio.slides.splice(i, 1); if (!S.portfolio.slides.length) S.portfolio.slides.push({ id: DB.uid(), layout: 'foto1', titulo: '', fotos: [], legendas: [] });
    S.idx = Math.min(S.idx, S.portfolio.slides.length - 1); await gcPhotos(); queueSave(); renderSlides(); drawPreview(); renderPanel(); updateRevBtn();
  },
  addSlide: () => {
    openModal(`<h2>Novo slide</h2><p>Qual modelo?</p><div class="row">${Object.entries(Render.LAYOUTS).map(([k, v]) => `<button class="btn" data-act="mkSlide" data-l="${k}">${esc(v.nome)}</button>`).join('')}</div>`);
  },
  mkSlide: el => { closeModal(); S.portfolio.slides.splice(S.idx + 1, 0, { id: DB.uid(), layout: el.dataset.l, titulo: '', fotos: [], legendas: [], texto: '' }); S.idx++; queueSave(); renderSlides(); drawPreview(); renderPanel(); },
  pick: el => pickPhoto(+el.dataset.i),
  rotPhoto: async el => { const ph = S.photos[curSlide().fotos[+el.dataset.i]]; if (!ph) return; await rotatePhoto(ph); drawPreview(); renderPanel(); renderSlides(); },
  centerPhoto: el => { const ph = S.photos[curSlide().fotos[+el.dataset.i]]; if (!ph) return; ph.enq = null; savePhoto(ph); queueSave(); drawPreview(); renderPanel(); },
  rmPhoto: async el => { const s = curSlide(), i = +el.dataset.i; s.fotos[i] = null; if (s.legendas) s.legendas[i] = ''; await gcPhotos(); queueSave(); renderSlides(); drawPreview(); renderPanel(); updateRevBtn(); },
  // revisão
  closeReview: () => { closeModal(); if (S.view === 'galeria') showGaleria(); else if (S.view === 'editor') { renderSlides(); drawPreview(); renderPanel(); updateRevBtn(); } },
  rvPrev: () => rvGo(-1), rvNext: () => rvGo(1),
  rvDone: () => { const p = rvPhoto(); p.revisada = true; savePhoto(p); if (R.i < R.ids.length - 1) { R.i++; R.sel = null; drawReview(); updateRevBtn(); } else { ACTS.closeReview(); toast(pendingIds().length ? 'Ainda há fotos para revisar' : 'Todos os rostos foram revisados ✔'); } },
  rvMode: el => { const f = rvFace(); if (!f) return; f.modo = el.dataset.m; f.userSet = true; delete f.talvez; delete f.reconhecido; rvChanged(); if (f.modo === 'nenhum') aprenderEPropagar(rvPhoto(), f); },
  rvFind: async () => { const p = rvPhoto(); setRvStatus('Procurando o aluno…'); try { const n = await reconhecer(p); setRvStatus(n ? 'Reconheci o aluno nesta foto. Confira.' : 'Não encontrei o aluno com certeza nesta foto.'); drawReview(); updateRevBtn(); } catch (e) { setRvStatus('Não consegui reconhecer agora.'); } },
  toggleRec: async () => { const st = S.student; st.reconhecer = st.reconhecer === false; await DB.put('students', st); showStudent(st.id); },
  forgetRec: async () => { if (!await confirmBox('Esquecer o reconhecimento?', 'O app apaga as referências do rosto deste aluno. Nas próximas fotos, você terá que marcar o aluno à mão de novo.', 'Esquecer', true)) return; S.student.refs = []; await DB.put('students', S.student); showStudent(S.student.id); },
  rvSticker: el => { const f = rvFace(); if (f) { f.userSet = true; delete f.talvez; delete f.reconhecido; f.modo = 'adesivo'; f.adesivo = el.dataset.e; rvChanged(); } },
  rvSize: el => { const f = rvFace(), k = +el.dataset.k; if (f) { const cx = f.x + f.w / 2, cy = f.y + f.h / 2; f.w *= k; f.h *= k; f.x = cx - f.w / 2; f.y = cy - f.h / 2; rvChanged(); } },
  rvDel: () => { const p = rvPhoto(); if (R.sel) { p.faces = p.faces.filter(f => f.id !== R.sel); R.sel = null; rvChanged(); } },
  rvRedetect: async () => {
    const p = rvPhoto(); toast('Procurando rostos…'); try { const nf = await Faces.detect(p.canvas); const keep = p.faces.filter(f => f.manual || f.modo === 'nenhum'); p.faces = [...keep, ...nf.filter(n => !keep.some(k => Math.abs(k.x - n.x) < .03 && Math.abs(k.y - n.y) < .03))]; rvChanged(); reconhecer(p).then(() => drawReview()).catch(() => { }); } catch (e) { toast('Não consegui detectar agora.'); }
  },
  download: () => downloadModal(),
};
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]'); if (!el) return; const a = ACTS[el.dataset.act]; if (a) a(el, e);
});

function downloadModal() {
  if (S.portfolio.tipo === 'envio') return downloadLoteModal();
  const pend = pendingIds().length, P = S.portfolio;
  if (pend) { openModal(`<h2>Falta revisar os rostos</h2><p>Antes de baixar, confira os rostos de <b>${pend}</b> foto(s). Assim você garante que nenhuma outra criança aparece.</p><div class="row"><button class="btn pri" data-act="reviewAll">Revisar agora</button><button class="btn" data-act="closeModal">Fechar</button></div>`); return; }
  openModal(`<h2>⬇ Baixar portfólio</h2><p>${esc(S.student.nome)} — ${esc(P.titulo)} · ${P.slides.length} slides</p>
    <div class="row"><button class="btn pri" data-fmt="pdf">📄 PDF</button><button class="btn pri" data-fmt="pptx">📊 PowerPoint (editável)</button><button class="btn pri" data-fmt="png">🖼 Imagens PNG (zip)</button></div>
    <div class="bar hidden" id="dl-bar"><i></i></div><p id="dl-st" style="color:var(--mut)"></p>
    <p style="font-size:13px;color:var(--mut)">Os desfoques ficam gravados nas fotos baixadas. No PowerPoint, as fontes Fredoka e Nunito podem não estar instaladas; o texto continua editável com outra fonte.</p>
    <div class="sect">Segurança</div><button class="btn sm warn" data-act="archive">📦 Arquivar sem as fotos originais</button>
    <p style="font-size:13px;color:var(--mut);margin-top:6px">Guarda só as fotos já borradas e apaga as originais deste computador. Depois disso não dá mais para mudar os rostos.</p>
    <div class="row" style="margin-top:10px"><button class="btn" data-act="closeModal">Fechar</button></div>`);
  document.querySelectorAll('[data-fmt]').forEach(b => b.onclick = async () => {
    document.querySelectorAll('[data-fmt]').forEach(x => x.disabled = true); $('#dl-bar').classList.remove('hidden'); $('#dl-st').textContent = 'Gerando arquivo…';
    try { await Exporter[b.dataset.fmt](P, S.student, S.photos, f => { $('#dl-bar i').style.width = Math.round(f * 100) + '%'; }); $('#dl-st').textContent = 'Pronto! O arquivo foi baixado. ✔'; }
    catch (e) { console.error(e); $('#dl-st').textContent = 'Algo deu errado ao gerar o arquivo: ' + e.message; }
    document.querySelectorAll('[data-fmt]').forEach(x => x.disabled = false);
  });
}
ACTS.archive = async () => {
  if (!await confirmBox('Arquivar sem originais?', 'As fotos originais (sem desfoque) serão apagadas <b>deste computador</b>. Só ficam as versões já borradas. Não dá para desfazer.', 'Arquivar', true)) return;
  for (const p of Object.values(S.photos)) { if (p.arquivada) continue; const b = Faces.bake(p.canvas, p.faces); p.canvas = b; p.blob = await Faces.canvasToBlob(b, .9); p.faces = []; p.arquivada = true; p.revisada = true; p._bk = null; await savePhoto(p); }
  await savePortfolio(); toast('Arquivado sem as fotos originais'); if (S.view === 'galeria') showGaleria(); else renderEditor();
};


// ---------------- lote de fotos (só desfocar, sem portfólio) ----------------
function newLoteModal() {
  const s = S.student;
  openModal(`<h2>📷 Só desfocar fotos de ${esc(s.nome.split(' ')[0])}</h2>
    <p>Para quando você só precisa <b>enviar fotos</b> (por exemplo, para a coordenação) com os rostos das outras crianças protegidos, sem montar um portfólio.</p>
    <label>Nome do lote</label><input type="text" id="l-tit" placeholder="Ex.: Passeio ao zoológico">
    <div class="row" style="margin-top:16px"><button class="btn pri" id="l-ok">Criar</button><button class="btn" data-act="closeModal">Cancelar</button></div>`);
  $('#l-ok').onclick = async () => {
    const P = { id: DB.uid(), studentId: s.id, tipo: 'envio', titulo: $('#l-tit').value.trim() || 'Fotos', ano: String(s.ano || new Date().getFullYear()), criado: Date.now(), slides: [], fotos: [] };
    await DB.put('portfolios', P); closeModal(); openPortfolio(P.id);
  };
}
function galThumb(p) {
  const k = JSON.stringify(p.faces || []) + p.canvas.width; if (p._gt && p._gtk === k) return p._gt;
  const b = Faces.bakedCanvas(p), c = document.createElement('canvas'), sc = 420 / Math.max(b.width, b.height); c.width = Math.round(b.width * sc); c.height = Math.round(b.height * sc);
  c.getContext('2d').drawImage(b, 0, 0, c.width, c.height); p._gtk = k; return p._gt = c.toDataURL('image/jpeg', .75);
}
function showGaleria() {
  S.view = 'galeria'; const P = S.portfolio, ids = orderedPhotoIds(), pend = pendingIds().length;
  $('#app').innerHTML = `
  <div class="edtop"><button class="btn" data-act="backToStudent">← ${esc(S.student.nome.split(' ')[0])}</button>
    <input type="text" id="g-titulo" value="${esc(P.titulo)}" title="Nome do lote"><span class="grow"></span>
    <button class="btn" data-act="addPhotos">📷 Adicionar fotos</button>
    <button class="btn ${pend ? 'warn' : 'ok'}" data-act="reviewAll" id="btn-rev">${pend ? `⚠ Revisar rostos (${pend})` : '✔ Rostos revisados'}</button>
    <button class="btn pri" data-act="download">⬇ Baixar</button></div>
  <div class="okb">Adicione as fotos, confira os rostos (o aluno fica sem desfoque e os outros ficam protegidos) e baixe. As fotos baixadas já saem com os rostos protegidos.</div>
  ${ids.length ? `<div class="grid">${ids.map(id => { const p = S.photos[id]; return `<div class="card">
    <img class="thumb" style="aspect-ratio:4/3;object-fit:contain" src="${galThumb(p)}">
    <div class="row"><span class="pill" style="${p.revisada ? 'background:var(--mint2);color:var(--mint-ink)' : 'background:var(--warn2);color:var(--warn-ink)'}">${p.revisada ? '✔ revisada' : '⚠ revisar'}</span><span style="font-size:12px;color:var(--mut);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1">${esc(p.nomeArquivo || '')}</span></div>
    <div class="row" style="margin-top:8px"><button class="btn sm" data-act="reviewOne" data-id="${id}">🔍 Rostos</button><button class="btn sm" data-act="galRot" data-id="${id}" title="Girar 90°">↻</button><button class="btn sm" data-act="galDl" data-id="${id}" title="Baixar esta foto">⬇</button><button class="btn sm danger" data-act="galDel" data-id="${id}" title="Tirar do lote">🗑</button></div></div>`; }).join('')}</div>`
    : '<div class="card" style="text-align:center;padding:36px;margin-top:14px"><h2>Nenhuma foto ainda</h2><p>Clique em “Adicionar fotos” ou arraste as fotos para esta janela.</p></div>'}`;
  $('#g-titulo').oninput = e => { P.titulo = e.target.value; queueSave(); };
}
const nomeJpg = (p, usados) => {
  let base = Exporter.safe(String(p.nomeArquivo || 'foto').replace(/\.[^.]+$/, '')) || 'foto', n = base + ' (rostos protegidos)', k = 2;
  while (usados.has(n)) n = `${base} ${k++} (rostos protegidos)`; usados.add(n); return n + '.jpg';
};
const jpgBlob = p => new Promise(r => Faces.bakedCanvas(p).toBlob(r, 'image/jpeg', .92));
function downloadLoteModal() {
  const ids = orderedPhotoIds(), pend = pendingIds().length;
  if (!ids.length) { toast('Ainda não há fotos'); return; }
  if (pend) { openModal(`<h2>Falta revisar os rostos</h2><p>Antes de baixar, confira os rostos de <b>${pend}</b> foto(s). Assim você garante que nenhuma outra criança aparece.</p><div class="row"><button class="btn pri" data-act="reviewAll">Revisar agora</button><button class="btn" data-act="closeModal">Fechar</button></div>`); return; }
  openModal(`<h2>⬇ Baixar fotos</h2><p>${ids.length} foto(s) com os rostos protegidos, em JPG.</p>
    <div class="row"><button class="btn pri" id="dl-zip">🗜 Todas num arquivo ZIP</button></div>
    <div class="bar hidden" id="dl-bar"><i></i></div><p id="dl-st" style="color:var(--mut)">Dica: para baixar uma foto só, use o botão ⬇ em cada foto.</p>
    <div class="sect">Segurança</div><button class="btn sm warn" data-act="archive">📦 Arquivar sem as fotos originais</button>
    <p style="font-size:13px;color:var(--mut);margin-top:6px">Guarda só as fotos já borradas e apaga as originais deste computador. Depois disso não dá mais para mudar os rostos.</p>
    <div class="row" style="margin-top:10px"><button class="btn" data-act="closeModal">Fechar</button></div>`);
  $('#dl-zip').onclick = async () => {
    $('#dl-zip').disabled = true; $('#dl-bar').classList.remove('hidden'); $('#dl-st').textContent = 'Gerando o ZIP…';
    try {
      const zip = new JSZip(), usados = new Set();
      for (let i = 0; i < ids.length; i++) { const p = S.photos[ids[i]]; zip.file(nomeJpg(p, usados), await jpgBlob(p)); $('#dl-bar i').style.width = Math.round((i + 1) / ids.length * 100) + '%'; await new Promise(r => setTimeout(r, 0)); }
      Exporter.download(await zip.generateAsync({ type: 'blob', compression: 'STORE' }), `${Exporter.safe(S.student.nome)} - ${Exporter.safe(S.portfolio.titulo)}.zip`);
      $('#dl-st').textContent = 'Pronto! O arquivo foi baixado. ✔';
    } catch (e) { console.error(e); $('#dl-st').textContent = 'Algo deu errado: ' + e.message; }
    $('#dl-zip').disabled = false;
  };
}
Object.assign(ACTS, {
  newLote: newLoteModal,
  galRot: async el => { const p = S.photos[el.dataset.id]; if (!p) return; await rotatePhoto(p); showGaleria(); },
  galDel: async el => {
    if (!await confirmBox('Tirar a foto do lote?', 'A foto será apagada deste computador.', 'Apagar', true)) return;
    S.portfolio.fotos = (S.portfolio.fotos || []).filter(id => id !== el.dataset.id); await gcPhotos(); await savePortfolio(); showGaleria();
  },
  galDl: async el => {
    const p = S.photos[el.dataset.id]; if (!p) return;
    if (!p.revisada) { toast('Revise os rostos desta foto antes de baixar'); openReview(orderedPhotoIds(), p.id); return; }
    Exporter.download(await jpgBlob(p), nomeJpg(p, new Set()));
  },
});

// ---------------- backup / ajuda ----------------
function backupModal() {
  openModal(`<h2>💾 Backup</h2><p>Os dados ficam guardados no navegador deste computador. Se você limpar os dados do navegador, eles somem. Por isso, faça um backup de vez em quando e guarde em lugar seguro (pen drive ou pasta protegida).</p>
   <div class="warnb">O backup contém fotos e dados de alunos. Não envie por WhatsApp nem e-mail.</div>
   <div class="row"><button class="btn pri" id="bk-save">⬇ Salvar backup</button><button class="btn" id="bk-load">⬆ Restaurar backup</button><button class="btn" data-act="closeModal">Fechar</button></div><p id="bk-st" style="color:var(--mut)"></p><input type="file" id="bk-file" accept=".zip" hidden>`);
  $('#bk-save').onclick = async () => {
    $('#bk-st').textContent = 'Gerando backup…'; const zip = new JSZip(), [st, po, ph] = await Promise.all([DB.all('students'), DB.all('portfolios'), DB.all('photos')]);
    zip.file('dados.json', JSON.stringify({ versao: 1, alunos: st, portfolios: po, fotos: ph.map(({ blob, ...r }) => r) })); ph.forEach(p => zip.file(`fotos/${p.id}.jpg`, p.blob));
    Exporter.download(await zip.generateAsync({ type: 'blob', compression: 'STORE' }), `backup-portfolio-facil-${new Date().toISOString().slice(0, 10)}.zip`); $('#bk-st').textContent = 'Backup salvo ✔';
  };
  $('#bk-load').onclick = () => $('#bk-file').click();
  $('#bk-file').onchange = async e => {
    const f = e.target.files[0]; if (!f) return; $('#bk-st').textContent = 'Restaurando…';
    try {
      const zip = await JSZip.loadAsync(f), d = JSON.parse(await zip.file('dados.json').async('string'));
      for (const s of d.alunos) await DB.put('students', s); for (const p of d.portfolios) await DB.put('portfolios', p);
      for (const m of d.fotos) { const z = zip.file(`fotos/${m.id}.jpg`); if (z) await DB.put('photos', Object.assign(m, { blob: new Blob([await z.async('arraybuffer')], { type: 'image/jpeg' }) })); }
      $('#bk-st').textContent = 'Backup restaurado ✔'; showHome();
    } catch (err) { $('#bk-st').textContent = 'Não consegui ler esse arquivo de backup.'; }
  };
}
function helpModal() {
  openModal(`<h2>❓ Como usar</h2><ol class="help"><li><b>Alunos</b> → “Novo aluno” e cadastre nome e turma.</li><li>Dentro do aluno, “Novo portfólio” (ex.: 4º Bimestre) e escolha um tema.</li><li>“📷 Adicionar fotos”: escolha as fotos de uma atividade. Os slides são criados sozinhos.</li><li><b>Revisar rostos</b>: todos os rostos ficam borrados. Clique no rosto do aluno e marque “É o aluno”. Confira cada foto e clique em “Revisada”.</li><li><b>Reconhecimento:</b> depois que você clica em “É o aluno” uma vez, o app procura o aluno sozinho nas outras fotos (e nas próximas). Rostos com “talvez o aluno?” precisam da sua confirmação. Na dúvida, o rosto continua borrado.</li><li><b>Enquadramento:</b> clique numa foto no slide, arraste para reposicionar, use a rodinha do mouse (ou o controle de zoom) e o botão ↻ para girar.</li><li>“⬇ Baixar”: PDF, PowerPoint editável ou imagens.</li><li>Só precisa <b>enviar fotos</b> (ex.: para a coordenação)? No perfil do aluno, use <b>“Só desfocar fotos”</b>: adicione as fotos, confira os rostos e baixe em ZIP ou foto por foto.</li><li>Para o próximo bimestre, use <b>Duplicar</b> no arquivo do aluno e troque só as fotos.</li></ol>
   <div class="okb">🔒 As fotos e os dados ficam somente neste computador, dentro do navegador. Nada é enviado pela internet.</div>
   <div class="warnb">A detecção automática de rostos ajuda, mas pode errar (rostos de lado, pequenos ou cobertos). Sempre confira cada foto na revisão.</div>
   <div class="row" style="margin-top:12px"><button class="btn pri" data-act="closeModal">Entendi</button></div>`);
}

// ---------------- arrastar fotos para a janela ----------------
window.addEventListener('dragover', e => e.preventDefault());
window.addEventListener('drop', e => {
  e.preventDefault(); if ((S.view !== 'editor' && S.view !== 'galeria') || !$('#modal').classList.contains('hidden')) return;
  const f = [...e.dataTransfer.files].filter(f => /^image\//.test(f.type)); if (f.length) addPhotosModal(f);
});

// ---------------- início ----------------
(async () => {
  try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) { }
  aplicarModo(modoAtual());
  await Render.loadFonts(); showHome();
  setTimeout(() => Faces.ensureModels().catch(() => { }), 1500);
})();
