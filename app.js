/* =====================================================================
   Badminton NDP · diagnostic des espaces de jeu (leçon initiale)
   Deux observateurs en même temps sur une tablette en paysage :
   chacun dessine au doigt la trajectoire du volant (vue de profil),
   puis touche le terrain là où le volant arrive.
     1 doigt  : frappe qui fait durer l'échange
     2 doigts : frappe qui donne le point
     trajectoire descendante = Attaque · plate = Neutre · montante = Dégagé
   Limites du terrain : simple (couloir intérieur, ligne de fond).
   Échanges élève → prof (saisies, QR « R ») et prof → élèves
   (classe, code, adresse de l'appli, QR « S »), repris du kit N'EPS.
   ===================================================================== */

/* ---------------- Données ---------------- */
const ROOT_KEY = 'neps_app_' + CFG.id;
const TYPES = CFG.types;
const typeOf = id => TYPES.find(t => t.id === id) || TYPES[1];
let ROOT;
function loadRoot(){
  try { ROOT = JSON.parse(localStorage.getItem(ROOT_KEY) || 'null'); } catch(e){ ROOT = null; }
  ROOT = Object.assign({ role:null, pin:'0000', appUrl:'', seance:null, obs:{}, panes:{ g:null, d:null }, mir:{ g:false, d:true } }, ROOT || {});
  ROOT.panes = Object.assign({ g:null, d:null }, ROOT.panes); ROOT.mir = Object.assign({ g:false, d:true }, ROOT.mir);
}
function save(){ try { localStorage.setItem(ROOT_KEY, JSON.stringify(ROOT)); } catch(e){ toast('⚠️ Mémoire pleine'); } }
const UI = { view:'home', unlocked:false, res:{ cls:null, key:null, f:'all', tab:'joueur' } };
const isProf = () => ROOT.role === 'prof' && UI.unlocked;
const capName = s => String(s || '').trim().toLowerCase().replace(/(^|[\s\-'’])([a-zà-ÿ])/g, (m, a, b) => a + b.toUpperCase());
const normName = s => String(s || '').trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ');
const pct = (a, b) => b ? Math.round(a / b * 100) : 0;

/* ---------------- Terrain (en cm) ----------------
   x : 0 → 1340 (longueur), filet en 670 ; le joueur observé est toujours côté x < 670.
   y : 0 → 610 (largeur) ; simple : couloir intérieur 46 → 564. */
const C = { L:1340, W:610, NET:670, SI:46, SO:564, SSL:198, DLS:76, M:140 };
const PROF_TOP = -760, PROF_GROUND = -190, SPLIT = -165;   // bande de profil au-dessus du terrain
function faultOf(x, y){
  if (x < C.NET) return 2;                                     // le volant ne passe pas le filet
  if (x > C.L || y < C.SI || y > C.SO) return 1;               // dehors (lignes de simple)
  return 0;
}
const FAULT_N = ['Dans le terrain', 'Faute : dehors', 'Faute : filet'];

function courtSVG(opts = {}){
  const { M, L, W, NET, SI, SO, SSL, DLS } = C;
  const lines = [
    [0, 0, L, 0], [0, W, L, W], [0, 0, 0, W], [L, 0, L, W],      // cadre (double)
    [0, SI, L, SI], [0, SO, L, SO],                                  // couloirs de simple
    [NET - SSL, 0, NET - SSL, W], [NET + SSL, 0, NET + SSL, W],      // lignes de service court
    [DLS, 0, DLS, W], [L - DLS, 0, L - DLS, W],                      // service long double
    [0, W / 2, NET - SSL, W / 2], [NET + SSL, W / 2, L, W / 2],      // lignes médianes
  ].map(a => `<line x1="${a[0]}" y1="${a[1]}" x2="${a[2]}" y2="${a[3]}"/>`).join('');
  return `<rect x="${-M}" y="${-M}" width="${L + 2 * M}" height="${W + 2 * M}" fill="url(#out-h)"/>
    <rect x="0" y="0" width="${L}" height="${W}" fill="#2F8F5B"/>
    <rect x="0" y="0" width="${L}" height="${SI}" fill="url(#alley-h)"/><rect x="0" y="${SO}" width="${L}" height="${W - SO}" fill="url(#alley-h)"/>
    ${opts.hl ? `<rect x="${NET}" y="${SI}" width="${L - NET}" height="${SO - SI}" fill="#3AA56A"/>` : ''}
    <g stroke="#fff" stroke-width="5" stroke-linecap="square">${lines}</g>
    <rect x="${L - 3}" y="${SI - 3}" width="6" height="${SO - SI + 6}" fill="#FFD000"/>
    <rect x="${NET}" y="${SI - 3}" width="${L - NET}" height="6" fill="#FFD000"/><rect x="${NET}" y="${SO - 3}" width="${L - NET}" height="6" fill="#FFD000"/>
    <line x1="${NET}" y1="-20" x2="${NET}" y2="${W + 20}" stroke="#20242E" stroke-width="10"/>
    <circle cx="${NET}" cy="-20" r="12" fill="#20242E"/><circle cx="${NET}" cy="${W + 20}" r="12" fill="#20242E"/>`;
}
const SVG_DEFS = `<defs>
  <pattern id="out-h" width="28" height="28" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="28" height="28" fill="#E4ECE7"/><line x1="0" y1="0" x2="0" y2="28" stroke="#F3D4D2" stroke-width="10"/></pattern>
  <pattern id="alley-h" width="20" height="20" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="20" height="20" fill="#2A7D50"/><line x1="0" y1="0" x2="0" y2="20" stroke="#24683F" stroke-width="8"/></pattern>
  <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#DCEBFF"/><stop offset="1" stop-color="#F4F9FF"/></linearGradient></defs>`;
function profileSVG(){
  const g = PROF_GROUND, fig = (x, op) => `<g opacity="${op}" stroke="#13306B" stroke-width="12" stroke-linecap="round" fill="none">
      <circle cx="${x}" cy="${g - 260}" r="26" fill="#13306B" stroke="none"/><line x1="${x}" y1="${g - 232}" x2="${x}" y2="${g - 110}"/>
      <line x1="${x}" y1="${g - 110}" x2="${x - 40}" y2="${g}"/><line x1="${x}" y1="${g - 110}" x2="${x + 40}" y2="${g}"/>
      <line x1="${x}" y1="${g - 200}" x2="${x - 50}" y2="${g - 140}"/><line x1="${x}" y1="${g - 200}" x2="${x + 46}" y2="${g - 290}"/>
      <ellipse cx="${x + 58}" cy="${g - 322}" rx="22" ry="34" stroke-width="7"/></g>`;
  return `<rect x="${-C.M}" y="${PROF_TOP}" width="${C.L + 2 * C.M}" height="${g - PROF_TOP}" fill="url(#sky)"/>
    <rect x="${-C.M}" y="${g}" width="${C.L + 2 * C.M}" height="${SPLIT - g + 10}" fill="#2F8F5B"/>
    ${fig(190, 1)}${fig(1150, .25)}
    <line x1="${C.NET}" y1="${g}" x2="${C.NET}" y2="${g - 160}" stroke="#20242E" stroke-width="10"/>
    <rect x="${C.NET - 9}" y="${g - 158}" width="18" height="78" fill="#fff" stroke="#20242E" stroke-width="5"/>`;
}

/* ---------------- Lecture du tracé (vue de profil) ---------------- */
function classify(pts){
  let len = 0; for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
  if (len < 90) return null;
  const want = Math.max(70, len * 0.3); let acc = 0, k = 1;
  for (; k < pts.length; k++) { acc += Math.hypot(pts[k].x - pts[k - 1].x, pts[k].y - pts[k - 1].y); if (acc >= want) break; }
  const p0 = pts[0], p1 = pts[Math.min(k, pts.length - 1)];
  const a = Math.atan2(p0.y - p1.y, Math.abs(p1.x - p0.x) || 0.001) * 180 / Math.PI;   // + = vers le haut
  const t = a >= CFG.seuilMontant ? 'D' : a <= CFG.seuilDescendant ? 'A' : 'N';
  return { t, a:Math.round(a) };
}

/* ---------------- Observations ---------------- */
function newObs(j, o){
  const id = rnd(6), s = ROOT.seance || {};
  ROOT.obs[id] = { id, j:capName(j), o:capName(o), c:s.c || '', k:s.s || '', d:new Date().toISOString(), u:Date.now(), sh:[] };
  return id;
}
const paneObs = side => ROOT.obs[ROOT.panes[side]] || null;
const PANES = { g:{ pending:null, ptrs:new Map(), gest:null, msg:'' }, d:{ pending:null, ptrs:new Map(), gest:null, msg:'' } };

function shotDot(s, last){
  const T = typeOf(s.t), r = s.p ? 25 : 20;
  if (s.f) return `<g class="${last ? 'last' : ''}"><circle cx="${s.x}" cy="${s.y}" r="${r + 4}" fill="#fff" opacity=".85"/>
    <path d="M${s.x - r} ${s.y - r}L${s.x + r} ${s.y + r}M${s.x + r} ${s.y - r}L${s.x - r} ${s.y + r}" stroke="${T.c}" stroke-width="11" stroke-linecap="round"/></g>`;
  return `<g class="${last ? 'last' : ''}">${s.p ? `<circle cx="${s.x}" cy="${s.y}" r="${r + 11}" fill="none" stroke="#FFD000" stroke-width="8"/>` : ''}
    <circle cx="${s.x}" cy="${s.y}" r="${r}" fill="${T.c}" stroke="#fff" stroke-width="6"/></g>`;
}
const ptsAttr = pts => pts.map(p => `${Math.round(p.x)},${Math.round(p.y)}`).join(' ');

function paneSVG(side){
  const o = paneObs(side), P = PANES[side], mir = ROOT.mir[side];
  const sh = o ? o.sh : [], last = sh[sh.length - 1];
  const pend = P.pending ? `<polyline points="${ptsAttr(P.pending.pts)}" fill="none" stroke="${typeOf(P.pending.t).c}" stroke-width="${P.pending.two ? 24 : 14}" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="${P.pending.pts[0].x}" cy="${P.pending.pts[0].y}" r="16" fill="${typeOf(P.pending.t).c}"/>` : '';
  return `<svg class="pane-svg" data-side="${side}" viewBox="${-C.M} ${PROF_TOP} ${C.L + 2 * C.M} ${C.W + C.M - PROF_TOP}" preserveAspectRatio="xMidYMid meet">${SVG_DEFS}
    <g ${mir ? `transform="matrix(-1 0 0 1 ${C.L} 0)"` : ''}>
      ${profileSVG()}${courtSVG({ hl:true })}
      <g class="dots">${sh.map(s => shotDot(s, s === last)).join('')}</g>
      <g class="pend">${pend}</g>
      <polyline class="live" points="" fill="none" stroke="#13306B" stroke-width="12" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="2 22"/>
    </g></svg>`;
}
function paneHead(side){
  const o = paneObs(side), P = PANES[side];
  if (!o) return '';
  const n = t => o.sh.filter(s => s.t === t).length;
  return `<div class="pane-head">
    <div class="ph-name"><b>${esc(o.j)}</b>${o.o ? `<small>👀 ${esc(o.o)}</small>` : ''}</div>
    <div class="ph-cnt">${TYPES.map(T => `<span class="tchip" style="--c:${T.c}" title="${T.nom}">${n(T.id)}</span>`).join('')}
      <span class="tchip star" title="Points gagnants">⭐ ${o.sh.filter(s => s.p && !s.f).length}</span><span class="tchip flt" title="Fautes">✖ ${o.sh.filter(s => s.f).length}</span></div>
    <div class="ph-btns">
      <button class="btn ico-btn small" data-action="undo" data-side="${side}" aria-label="Annuler la dernière frappe" title="Annuler la dernière frappe" ${o.sh.length || P.pending ? '' : 'disabled'}>↶</button>
      <button class="btn ico-btn small" data-action="mirror" data-side="${side}" aria-label="Changer de côté" title="Changer de côté">⇄</button>
      <button class="btn ico-btn small" data-action="newPlayer" data-side="${side}" aria-label="Joueur suivant" title="Joueur suivant">👤</button>
    </div></div>
    <div class="pane-msg" id="msg-${side}">${P.pending ? `<span class="pend-chip" style="--c:${typeOf(P.pending.t).c}">${P.pending.two ? '⭐ ' : ''}${typeOf(P.pending.t).nom} ➜ 🎯</span>` : P.msg || '<span class="hint-ico">✍️ ➜ 🎯</span>'}</div>`;
}
function paneNameForm(side){
  return `<div class="pane-form">
    <label>🏸 Joueur observé<input id="j-${side}" type="text" autocomplete="off" autocapitalize="words" enterkeyhint="next" maxlength="30"></label>
    <label>👀 Observateur<input id="o-${side}" type="text" autocomplete="off" autocapitalize="words" enterkeyhint="go" maxlength="30"></label>
    <button class="btn primary big" data-action="startPane" data-side="${side}" aria-label="Commencer" title="Commencer">▶</button></div>`;
}
function paneHTML(side){
  const o = paneObs(side);
  return `<section class="pane" id="pane-${side}">${o ? paneHead(side) + `<div class="svg-box">${paneSVG(side)}</div>` : paneNameForm(side)}</section>`;
}
function refreshPane(side){
  const el = $('#pane-' + side); if (!el) return;
  el.outerHTML = paneHTML(side); bindPane(side);
}
function setMsg(side, html, ms = 1800){
  const P = PANES[side]; P.msg = html; const m = $('#msg-' + side); if (m) m.innerHTML = html;
  clearTimeout(P.mh); P.mh = setTimeout(() => { P.msg = ''; const mm = $('#msg-' + side); if (mm && !P.pending) mm.innerHTML = '<span class="hint-ico">✍️ ➜ 🎯</span>'; }, ms);
}

/* Gestes : un tracé dans la bande de profil, puis une touche sur le terrain.
   Un 2e doigt posé pendant le tracé ou pendant la touche = frappe qui donne le point. */
function toLocal(svg, e, side){
  const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY;
  const q = p.matrixTransform(svg.getScreenCTM().inverse());
  return { x: ROOT.mir[side] ? C.L - q.x : q.x, y: q.y };
}
function bindPane(side){
  const svg = $(`.pane-svg[data-side="${side}"]`); if (!svg) return;
  const P = PANES[side]; P.ptrs = new Map(); P.gest = null;
  const live = svg.querySelector('.live');
  svg.addEventListener('pointerdown', e => {
    e.preventDefault(); try { svg.setPointerCapture(e.pointerId); } catch(err){}
    const p = toLocal(svg, e, side); P.ptrs.set(e.pointerId, p);
    if (P.gest) { if (e.pointerId !== P.gest.id) P.gest.two = true; return; }
    P.gest = { id:e.pointerId, zone: p.y < SPLIT ? 'trace' : 'court', pts:[p], two:P.ptrs.size > 1, ended:false };
    if (P.gest.zone === 'trace') live.setAttribute('points', ptsAttr(P.gest.pts));
  });
  svg.addEventListener('pointermove', e => {
    const G = P.gest; if (!G || e.pointerId !== G.id || G.ended || G.zone !== 'trace') return;
    const p = toLocal(svg, e, side), l = G.pts[G.pts.length - 1];
    if (Math.hypot(p.x - l.x, p.y - l.y) < 6) return;
    p.y = Math.min(p.y, SPLIT); G.pts.push(p); live.setAttribute('points', ptsAttr(G.pts));
  });
  const up = e => {
    P.ptrs.delete(e.pointerId);
    const G = P.gest; if (!G) return;
    if (e.pointerId === G.id) G.ended = true;
    if (G.ended && P.ptrs.size === 0) { P.gest = null; live.setAttribute('points', ''); finishGesture(side, G, e.type === 'pointercancel' && G.pts.length < 3); }
  };
  svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', up);
  svg.addEventListener('contextmenu', e => e.preventDefault());
}
function finishGesture(side, G, cancelled){
  const P = PANES[side], o = paneObs(side); if (!o || cancelled) return;
  if (G.zone === 'trace') {
    const c = classify(G.pts);
    if (!c) { setMsg(side, '<span class="warn">✍️ ↔</span>'); return; }
    P.pending = { t:c.t, a:c.a, two:G.two, pts:G.pts.filter((_, i) => i % 2 === 0 || i === G.pts.length - 1) };
    if (navigator.vibrate) navigator.vibrate(20);
    refreshPane(side); return;
  }
  if (!P.pending) { setMsg(side, '<span class="warn">✍️ ➜ 🎯</span>'); flash(side); return; }
  const p = G.pts[0];
  const x = Math.round(Math.max(-C.M, Math.min(C.L + C.M, p.x))), y = Math.round(Math.max(-C.M, Math.min(C.W + C.M, p.y)));
  const f = faultOf(x, y), two = P.pending.two || G.two;
  const s = { x, y, t:P.pending.t, a:P.pending.a, p:two ? 1 : 0, f, h:Date.now() };
  o.sh.push(s); o.u = Date.now(); o.s = 0; P.pending = null; save();
  if (navigator.vibrate) navigator.vibrate(f ? [60, 60, 60] : 35);
  P.msg = f ? `<span class="fault">✖ ${FAULT_N[f]}</span>` : two ? `<span class="good">⭐ Point gagnant · ${typeOf(s.t).nom}</span>` : `<span class="ok" style="--c:${typeOf(s.t).c}">✓ ${typeOf(s.t).nom}</span>`;
  refreshPane(side); setMsg(side, P.msg, 2200);
}
function flash(side){ const el = $('#pane-' + side); if (!el) return; el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); }

/* ---------------- Statistiques et zones ---------------- */
function hull(pts){
  if (pts.length < 3) return pts;
  const a = [...pts].sort((p, q) => p.x === q.x ? p.y - q.y : p.x - q.x), cross = (o, p, q) => (p.x - o.x) * (q.y - o.y) - (p.y - o.y) * (q.x - o.x);
  const l = []; for (const p of a) { while (l.length >= 2 && cross(l[l.length - 2], l[l.length - 1], p) <= 0) l.pop(); l.push(p); }
  const u = []; for (let i = a.length - 1; i >= 0; i--) { const p = a[i]; while (u.length >= 2 && cross(u[u.length - 2], u[u.length - 1], p) <= 0) u.pop(); u.push(p); }
  u.pop(); l.pop(); return l.concat(u);
}
function area(poly){ if (poly.length < 3) return 0; let a = 0; for (let i = 0; i < poly.length; i++) { const j = (i + 1) % poly.length; a += poly[i].x * poly[j].y - poly[j].x * poly[i].y; } return Math.abs(a) / 2; }
const DEPTH = ['Avant', 'Milieu', 'Fond'], WIDTH = ['Gauche', 'Centre', 'Droite'];
const zoneOf = s => { const dx = (C.L - C.NET) / 3, dy = (C.SO - C.SI) / 3;
  return [Math.min(2, Math.max(0, Math.floor((s.x - C.NET) / dx))), Math.min(2, Math.max(0, Math.floor((s.y - C.SI) / dy)))]; };
function stats(sh){
  const ins = sh.filter(s => !s.f), n = sh.length;
  const z = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], dep = [0, 0, 0], wid = [0, 0, 0];
  ins.forEach(s => { const [i, j] = zoneOf(s); z[i][j]++; dep[i]++; wid[j]++; });
  const h = hull(ins), esp = Math.min(100, Math.round(area(h) / ((C.L - C.NET) * (C.SO - C.SI)) * 100));
  return { n, nin:ins.length, t:Object.fromEntries(TYPES.map(T => [T.id, sh.filter(s => s.t === T.id).length])),
    win:sh.filter(s => s.p && !s.f).length, out:sh.filter(s => s.f === 1).length, net:sh.filter(s => s.f === 2).length, z, dep, wid, hull:h, esp,
    zones:z.flat().filter(v => v > 0).length };
}
/* joueurs : regroupement des observations par classe + prénom */
function players(){
  const map = {};
  Object.values(ROOT.obs).forEach(o => { if (!o.sh.length) return; const key = (o.c || '') + '|' + normName(o.j);
    const P = map[key] = map[key] || { key, c:o.c || '', j:o.j, obsv:new Set(), sh:[], obs:[] };
    P.sh.push(...o.sh); P.obs.push(o.id); if (o.o) P.obsv.add(o.o); });
  return Object.values(map).sort((a, b) => a.j.localeCompare(b.j, 'fr'));
}
const classes = () => [...new Set(players().map(p => p.c))].sort((a, b) => a.localeCompare(b, 'fr'));

function resultCourt(sh, filt){
  const list = sh.filter(s => filt === 'all' || (filt === 'win' ? s.p && !s.f : filt === 'flt' ? s.f : s.t === filt));
  const st = stats(list), dx = (C.L - C.NET) / 3, dy = (C.SO - C.SI) / 3;
  const grid = [1, 2].map(k => `<line x1="${C.NET + k * dx}" y1="${C.SI}" x2="${C.NET + k * dx}" y2="${C.SO}"/><line x1="${C.NET}" y1="${C.SI + k * dy}" x2="${C.L}" y2="${C.SI + k * dy}"/>`).join('');
  const cells = st.nin ? st.z.map((row, i) => row.map((v, j) => { const p = pct(v, st.nin);
    return `<rect x="${C.NET + i * dx}" y="${C.SI + j * dy}" width="${dx}" height="${dy}" fill="#FFD000" opacity="${(p / 100 * .75).toFixed(2)}"/>
      <text x="${C.NET + (i + .5) * dx}" y="${C.SI + (j + .5) * dy + 14}">${p}%</text>`; }).join('')).join('') : '';
  return `<svg class="res-svg" viewBox="${-C.M} ${-C.M} ${C.L + 2 * C.M} ${C.W + 2 * C.M}">${SVG_DEFS}${courtSVG({ hl:true })}
    <g class="zcells">${cells}</g><g stroke="#fff" stroke-width="3" stroke-dasharray="14 12" opacity=".8">${grid}</g>
    ${st.hull.length >= 3 ? `<polygon points="${ptsAttr(st.hull)}" fill="#13306B" fill-opacity=".14" stroke="#13306B" stroke-width="7" stroke-linejoin="round"/>` : ''}
    <g>${list.map(s => shotDot(s)).join('')}</g>
    <g class="pl-mark" transform="translate(150 ${C.W / 2})"><circle r="46" fill="#13306B"/><text y="17" fill="#fff">🏸</text></g></svg>`;
}
function bar(label, v, tot, c){ const p = pct(v, tot); return `<div class="sbar"><span class="sl">${label}</span><span class="sb"><i style="width:${p}%;background:${c}"></i></span><b>${p}%</b><small>${v}</small></div>`; }
function statPanel(sh){
  const st = stats(sh);
  return `<div class="kpis"><div class="kpi"><b>${st.n}</b><span>🏸 frappes</span></div><div class="kpi"><b>${st.esp}%</b><span>📐 espace</span></div>
      <div class="kpi"><b>${st.zones}/9</b><span>▦ zones</span></div><div class="kpi"><b>${st.win}</b><span>⭐ points</span></div><div class="kpi"><b>${st.out + st.net}</b><span>✖ fautes</span></div></div>
    <h3>Trajectoires</h3>${TYPES.map(T => bar(T.nom, st.t[T.id], st.n, T.c)).join('')}
    <h3>Profondeur</h3>${DEPTH.map((d, i) => bar(d, st.dep[i], st.nin, ['#86DC96', '#3FB65C', '#0B4F1C'][i])).join('')}
    <h3>Largeur</h3>${WIDTH.map((d, i) => bar(d, st.wid[i], st.nin, ['#5EBA92', '#2C9468', '#5EBA92'][i])).join('')}
    <h3>Fautes</h3>${bar('Dehors', st.out, st.n, '#E8403B')}${bar('Filet', st.net, st.n, '#8A2BE2')}`;
}

/* ---------------- Écrans ---------------- */
const icoBtn = (ico, label, attrs = '', cls = '') => `<button class="btn ico-btn ${cls}" ${attrs} aria-label="${label}" title="${label}">${ico}</button>`;
function roleSwitch(){
  if (!ROOT.role) return '';
  const p = isProf();
  return `<button class="role-tg ${p ? 'is-prof' : 'is-el'}" data-action="swRole" aria-label="${p ? 'Passer en mode élève' : 'Passer en mode prof'}" title="${p ? 'Mode élève' : 'Mode prof'}"><span class="rt-a">${p ? '🧑‍🏫' : '🧒'}</span><span class="rt-arrow">➜</span><span class="rt-b">${p ? '🧒' : '🧑‍🏫'}</span></button>`;
}
function setTop(main, sub, right = ''){ $('#tb-main').textContent = main; $('#tb-sub').textContent = sub || ''; $('#tb-right').innerHTML = right + roleSwitch(); }
const homeBtn = () => icoBtn('⌂', 'Accueil', 'data-action="go" data-view="home"');
const seanceTxt = () => ROOT.seance && ROOT.seance.c ? ROOT.seance.c : '';
function go(view, o = {}){ Object.assign(UI, o); UI.view = view; render(); window.scrollTo(0, 0); }

function render(){
  stopScan(); clearInterval(qrTimer);
  const m = $('#main'); let v = UI.view;
  document.body.classList.toggle('obs-mode', v === 'obs' && !!ROOT.role);
  if (!ROOT.role) { setTop(CFG.name, CFG.sub); m.innerHTML = viewRole(); return; }
  const prof = isProf();
  const elViews = ['home', 'obs', 'send', 'receive', 'results'], profViews = ['home', 'obs', 'results', 'pSeance', 'pRecup', 'pReglages'];
  if (!(prof ? profViews : elViews).includes(v)) v = UI.view = 'home';
  if (v === 'home') { setTop(CFG.name, prof ? 'Espace enseignant' + (seanceTxt() ? ' · ' + seanceTxt() : '') : CFG.sub); m.innerHTML = prof ? viewProfHome() : viewHomeEleve(); }
  else if (v === 'obs') { setTop('🏸 Observation', seanceTxt(), icoBtn('⛶', 'Plein écran', 'data-action="fullscreen"') + homeBtn()); m.innerHTML = viewObs(); bindPane('g'); bindPane('d'); bindForms(); }
  else if (v === 'results') { setTop('📊 Espaces de jeu', prof ? 'Résultats de la classe' : 'Observations de cette tablette', icoBtn('🖨', 'Imprimer', 'data-action="print"') + homeBtn()); m.innerHTML = viewResults(); }
  else if (v === 'send') { setTop('📤 Envoyer', 'QR à scanner par l\'enseignant', homeBtn()); m.innerHTML = viewSend(); afterSend(); }
  else if (v === 'receive') { setTop('📷 Recevoir', 'QR de l\'enseignant', homeBtn()); m.innerHTML = viewReceive(); afterReceive(); }
  else if (v === 'pSeance') { setTop('📲 Envoyer la séance', 'QR à scanner par les tablettes élèves', homeBtn()); m.innerHTML = viewPSeance(); afterPSeance(); }
  else if (v === 'pRecup') { setTop('📥 Récupérer les saisies', 'QR des tablettes élèves', homeBtn()); m.innerHTML = viewPRecup(); afterPRecup(); }
  else if (v === 'pReglages') { setTop('⚙️ Réglages', '', homeBtn()); m.innerHTML = viewPReglages(); }
}
function viewRole(){
  return `<div class="home"><img class="home-logo" src="icons/icon-512.png" alt="">
    <div class="sec-head center-head"><div class="sec-title">${esc(CFG.name)}</div><div class="sec-sub">${esc(CFG.sub)}</div></div>
    <div class="home-grid two"><button class="home-btn prof" data-action="setRole" data-r="prof" aria-label="Tablette enseignant"><span class="ico">🧑‍🏫</span>Enseignant</button>
    <button class="home-btn saisie" data-action="setRole" data-r="eleve" aria-label="Tablette élève"><span class="ico">🧒</span>Élève</button></div></div>`;
}
function localCount(){ const o = Object.values(ROOT.obs).filter(x => x.sh.length); return { n:o.length, sh:o.reduce((a, x) => a + x.sh.length, 0), unsent:o.filter(x => !x.s).length }; }
function viewHomeEleve(){
  const c = localCount();
  return `<div class="home home-l"><img class="home-logo sm" src="icons/icon-512.png" alt="">
    <div class="home-lesson"><div class="big">${seanceTxt() ? esc(seanceTxt()) : '🏸 ' + esc(CFG.name)}</div>
      <div class="muted">👤 ${c.n} · 🏸 ${c.sh}${c.unsent ? ' · 📤 ' + c.unsent : ''}</div></div>
    <div class="home-grid four">
      <button class="home-btn saisie" data-action="go" data-view="obs"><span class="ico">🏸</span>Observer</button>
      <button class="home-btn tools" data-action="go" data-view="results" ${c.sh ? '' : 'disabled'}><span class="ico">📊</span>Bilan</button>
      <button class="home-btn send" data-action="go" data-view="send" ${c.sh ? '' : 'disabled'}><span class="ico">📤</span>Envoyer</button>
      <button class="home-btn stats" data-action="go" data-view="receive"><span class="ico">📷</span>Recevoir</button></div>
    <div class="btn-row center-row home-icons">${appURL() ? icoBtn('📲', 'QR d\'accès à l\'appli', 'data-action="appQR"') : ''}${c.n ? icoBtn('🗑', 'Effacer les observations de la tablette', 'data-action="wipe"') : ''}</div></div>`;
}
function viewProfHome(){
  const P = players(), c = localCount();
  return `<div class="home home-l">
    <div class="home-lesson"><div class="big">${seanceTxt() ? esc(seanceTxt()) : '🧑‍🏫'}</div><div class="muted">👤 ${P.length} · 🏸 ${P.reduce((a, p) => a + p.sh.length, 0)}</div></div>
    <div class="menu-grid wide5">
      <button class="menu-btn hl" data-action="go" data-view="pSeance"><span class="ico">📲</span>Envoyer la séance</button>
      <button class="menu-btn" data-action="go" data-view="pRecup"><span class="ico">📥</span>Récupérer</button>
      <button class="menu-btn" data-action="go" data-view="results" ${P.length ? '' : 'disabled'}><span class="ico">📊</span>Résultats</button>
      <button class="menu-btn" data-action="go" data-view="obs"><span class="ico">🏸</span>Observer</button>
      <button class="menu-btn" data-action="go" data-view="pReglages"><span class="ico">⚙️</span>Réglages</button></div>
    ${backupReminder(c)}</div>`;
}
function backupReminder(c){
  if (!c.n) return '';
  const last = ROOT.lastBackup ? Math.round((Date.now() - ROOT.lastBackup) / 864e5) : null;
  if (last != null && last < 7) return '';
  return `<div class="card warn-card center">💾 ${last == null ? 'Aucune sauvegarde' : 'Dernière sauvegarde : il y a ' + last + ' j'} ${icoBtn('💾', 'Sauvegarder', 'data-action="backup"', 'small')}</div>`;
}

/* --- Observation (2 observateurs) --- */
function viewObs(){
  return `<div class="rotate-hint"><span>📱</span><b>↻</b></div><div class="obs-wrap">${paneHTML('g')}${paneHTML('d')}</div>`;
}
function bindForms(){
  ['g', 'd'].forEach(side => { const j = $('#j-' + side), o = $('#o-' + side); if (!j) return;
    j.onkeydown = e => { if (e.key === 'Enter') o.focus(); };
    o.onkeydown = e => { if (e.key === 'Enter') ACT.startPane({ side }); }; });
}

/* --- Résultats --- */
function viewResults(){
  const prof = isProf(), all = players(), R = UI.res;
  const cls = classes(); if (R.cls != null && !cls.includes(R.cls)) R.cls = null;
  const list = all.filter(p => R.cls == null || p.c === R.cls);
  if (!list.length) return `<div class="card center"><b>🏸 0</b></div>`;
  if (R.tab === 'joueur' && !list.some(p => p.key === R.key)) R.key = list[0].key;
  const tabs = `<div class="stabs">${icoBtn('👤', 'Par joueur', 'data-action="resTab" data-t="joueur"', R.tab === 'joueur' ? 'on' : '')}${icoBtn('👥', 'Classe', 'data-action="resTab" data-t="classe"', R.tab === 'classe' ? 'on' : '')}
    ${prof ? icoBtn('📊', 'Exporter Excel', 'data-action="excel"') : ''}</div>`;
  const clsSel = cls.length > 1 || (cls.length === 1 && cls[0]) ? `<div class="filters"><b>🏫</b><button class="chip ${R.cls == null ? 'on' : ''}" data-action="resCls" data-c="">Toutes</button>${cls.map(c => `<button class="chip ${R.cls === c ? 'on' : ''}" data-action="resCls" data-c="${esc(c)}" data-set="1">${esc(c || 'Sans classe')}</button>`).join('')}</div>` : '';
  if (R.tab === 'classe') return tabs + clsSel + classTable(list);
  const P = list.find(p => p.key === R.key);
  const chips = `<div class="filters players">${list.map(p => `<button class="chip ${p.key === R.key ? 'on' : ''}" data-action="resKey" data-k="${esc(p.key)}">${esc(p.j)}${R.cls == null && cls.length > 1 ? ` <small>${esc(p.c)}</small>` : ''} <small>${p.sh.length}</small></button>`).join('')}</div>`;
  const F = [['all', 'Tout', '#13306B'], ...TYPES.map(T => [T.id, T.nom, T.c]), ['win', '⭐ Points', '#B8860B'], ['flt', '✖ Fautes', '#E8403B']];
  const filt = `<div class="filters">${F.map(([k, l, c]) => `<button class="chip ${R.f === k ? 'on' : ''}" data-action="resF" data-f="${k}" style="--c:${c}">${l}</button>`).join('')}</div>`;
  return `${tabs}${clsSel}${chips}
    <div class="res-grid"><div class="card res-court"><div class="res-title"><b>${esc(P.j)}</b>${P.c ? ` · ${esc(P.c)}` : ''}${P.obsv.size ? ` · 👀 ${esc([...P.obsv].join(', '))}` : ''}
      ${prof ? icoBtn('🗑', 'Supprimer ce joueur', `data-action="delPlayer" data-k="${esc(P.key)}"`, 'small') : ''}</div>${filt}${resultCourt(P.sh, R.f)}</div>
    <div class="card res-stats">${statPanel(P.sh)}</div></div>`;
}
function classTable(list){
  return `<div class="card scroll-x"><table class="tbl"><thead><tr><th>Joueur</th><th>🏸</th>${TYPES.map(T => `<th style="color:${T.c}">${T.nom}</th>`).join('')}
    <th>Avant</th><th>Milieu</th><th>Fond</th><th>📐 Espace</th><th>▦ Zones</th><th>⭐</th><th>✖</th></tr></thead><tbody>
    ${list.map(p => { const s = stats(p.sh); return `<tr data-action="resKey" data-k="${esc(p.key)}" data-tab="joueur"><td><b>${esc(p.j)}</b>${p.c ? ` <small>${esc(p.c)}</small>` : ''}</td><td>${s.n}</td>
      ${TYPES.map(T => `<td>${pct(s.t[T.id], s.n)}%</td>`).join('')}${s.dep.map(v => `<td>${pct(v, s.nin)}%</td>`).join('')}<td>${s.esp}%</td><td>${s.zones}/9</td><td>${s.win}</td><td>${s.out + s.net}</td></tr>`; }).join('')}
    </tbody></table></div>`;
}

/* --- Échanges : élève → prof (R) --- */
const packObs = o => [o.id, o.j, o.o, o.c, o.k, o.d, o.u, o.sh.map(s => [s.x, s.y, s.t, s.p, s.f, s.a ?? 0, s.h])];
const unpackObs = a => ({ id:a[0], j:a[1], o:a[2], c:a[3], k:a[4], d:a[5], u:a[6], sh:a[7].map(s => ({ x:s[0], y:s[1], t:s[2], p:s[3], f:s[4], a:s[5], h:s[6] })) });
function buildMine(){ const list = Object.values(ROOT.obs).filter(o => o.sh.length); return { a:CFG.id, k:'R', obs:list.map(packObs) }; }
function viewSend(){
  const c = localCount();
  return `<div class="card strong center"><b style="font-size:20px">👤 ${c.n} · 🏸 ${c.sh}</b></div><div id="qr-area" class="center">…</div>
    <div class="btn-row" style="justify-content:center;margin-top:12px">${icoBtn('📤', 'Partager en fichier', 'data-action="fileMine"')}</div>`;
}
async function afterSend(){
  const payload = await encodePacket(buildMine());
  Object.values(ROOT.obs).forEach(o => { if (o.sh.length) o.s = 1; }); save();
  const area = $('#qr-area'); if (area) showQRSeries(chunkQR(payload, 'R', 300), area, '');
}
function mergePacket(p){
  if (!p || p.a !== CFG.id) throw new Error('QR d\'une autre appli');
  if (p.k === 'R') {
    let nw = 0, up = 0;
    (p.obs || []).forEach(a => { const o = unpackObs(a), cur = ROOT.obs[o.id];
      if (!cur) { ROOT.obs[o.id] = o; nw++; } else if ((o.u || 0) > (cur.u || 0)) { ROOT.obs[o.id] = Object.assign(o, { s:cur.s }); up++; } });
    save(); return { nw, up, n:(p.obs || []).length };
  }
  if (p.k === 'S') {
    ROOT.seance = { c:p.c || '', s:p.s || '', at:Date.now() }; if (p.pin) ROOT.pin = p.pin; if (p.url) ROOT.appUrl = p.url;
    Object.values(ROOT.obs).forEach(o => { if (!o.c && !o.sh.length) { o.c = p.c || ''; o.k = p.s || ''; } });
    Object.values(ROOT.panes).forEach(id => { const o = ROOT.obs[id]; if (o && !o.c) { o.c = p.c || ''; o.k = p.s || ''; } });
    save(); return { seance:true };
  }
  throw new Error('QR non reconnu');
}

/* --- Échanges : prof → élèves (S) --- */
function buildSeance(){ const s = ROOT.seance || {}; return { a:CFG.id, k:'S', c:s.c || '', s:s.s || '', pin:ROOT.pin, url:appURL() }; }
function viewReceive(){
  return `<div id="scan-area"></div>
    <div class="btn-row" style="justify-content:center;margin-top:12px"><label class="btn">📂 Importer un fichier<input type="file" id="file-sync" accept=".json,application/json" hidden></label></div>`;
}
function afterReceive(){
  startScan($('#scan-area'), ['S'], async p => { mergePacket(p); toast('✓ ' + (p.c || 'Séance reçue')); go('home'); return 'stop'; });
  bindFileImport();
}
function viewPSeance(){
  const s = ROOT.seance || {};
  return `<div class="card strong"><div class="form-row"><label class="lbl">🏫 Classe / groupe</label>
      <input id="cls-in" type="text" value="${esc(s.c || '')}" maxlength="30" style="flex:1;max-width:420px">${icoBtn('✓', 'Valider', 'data-action="setClasse"', 'primary')}</div></div>
    <div id="qr-seance" class="center">…</div>${appQRCard()}`;
}
async function afterPSeance(){
  const area = $('#qr-seance'); if (!area) return;
  showQRSeries(chunkQR(await encodePacket(buildSeance()), 'S', QR_CHUNK), area, '');
  const i = $('#cls-in'); if (i) i.onkeydown = e => { if (e.key === 'Enter') ACT.setClasse(); };
}
function viewPRecup(){
  const P = players();
  return `<div class="recup-grid"><div><div id="scan-area"></div>
      <div class="btn-row" style="justify-content:center;margin-top:12px"><label class="btn">📂 Importer un fichier<input type="file" id="file-sync" accept=".json,application/json" hidden></label></div></div>
    <div class="card" id="recup-list">${recupList(P)}</div></div>`;
}
const recupList = P => `<h3>👤 ${P.length}</h3>${P.map(p => `<div class="rl"><b>${esc(p.j)}</b> <small>${esc(p.c)}</small><span>🏸 ${p.sh.length}</span></div>`).join('')}`;
function afterPRecup(){
  startScan($('#scan-area'), ['R'], async p => { const r = mergePacket(p); toast(`✓ ${r.n} 👤 (${r.nw} nouv.)`); const l = $('#recup-list'); if (l) l.innerHTML = recupList(players()); return 'continue'; });
  bindFileImport();
}
function bindFileImport(){
  const f = $('#file-sync'); if (!f) return;
  f.onchange = async e => { const file = e.target.files[0]; e.target.value = ''; if (!file) return;
    try { const o = JSON.parse(await file.text()); const r = mergePacket(o); toast(r.seance ? '✓ Séance reçue' : `✓ ${r.n} 👤`); render(); } catch(err){ toast('⚠️ ' + err.message, 3500); } };
}
const appURL = () => ROOT.appUrl || CFG.url || '';
function appQRCard(){
  const u = appURL();
  return `<div class="card"><h3>📲 QR d'accès à l'appli</h3><div class="app-qr">${u ? `<img src="${appQRImg()}" alt="">` : ''}
    <div><div class="app-url">${esc(u || '—')}</div><div class="btn-row">${icoBtn('✎', 'Adresse de l\'appli', 'data-action="setUrl"', 'small')}${u ? icoBtn('⛶', 'Agrandir', 'data-action="appQR"', 'small') : ''}</div></div></div></div>`;
}
const appQRImg = (size = 6) => { const qr = qrcode(0, 'M'); qr.addData(appURL()); qr.make(); return qr.createDataURL(size, 16); };
function viewPReglages(){
  return `<div class="card"><h3>🔒 Code enseignant</h3><div class="form-row"><b class="pin-show">${esc(ROOT.pin)}</b>${icoBtn('✎', 'Changer le code', 'data-action="setPin"', 'small')}</div></div>
    ${appQRCard()}
    <div class="card"><h3>💾 Données</h3><div class="btn-row">
      ${icoBtn('📊', 'Exporter Excel', 'data-action="excel"')}${icoBtn('💾', 'Sauvegarder', 'data-action="backup"')}
      <label class="btn ico-btn" aria-label="Restaurer une sauvegarde" title="Restaurer une sauvegarde">📂<input type="file" id="file-restore" accept=".neps,.json,application/json" hidden onchange="ACT.restore(this)"></label>
      ${icoBtn('🗑', 'Tout effacer', 'data-action="wipe"', 'red')}</div></div>`;
}

/* --- Excel --- */
function exportExcel(){
  if (!window.XLSX) return toast('⚠️ Excel pas encore chargé');
  const P = players().filter(p => UI.res.cls == null || p.c === UI.res.cls);
  const rows = [];
  P.forEach(p => p.sh.forEach((s, i) => { const [d, w] = zoneOf(s);
    rows.push({ Classe:p.c, Joueur:p.j, 'N°':i + 1, Trajectoire:typeOf(s.t).trajet, Frappe:typeOf(s.t).nom, 'Fin de l\'échange':s.p ? 'Oui (point)' : 'Non',
      Résultat:FAULT_N[s.f], Profondeur:s.f ? '' : DEPTH[d], Largeur:s.f ? '' : WIDTH[w], 'x (m)':+(s.x / 100).toFixed(2), 'y (m)':+(s.y / 100).toFixed(2) }); }));
  const syn = P.map(p => { const s = stats(p.sh), o = { Classe:p.c, Joueur:p.j, Observateurs:[...p.obsv].join(', '), Frappes:s.n };
    TYPES.forEach(T => { o[T.nom + ' %'] = pct(s.t[T.id], s.n); });
    DEPTH.forEach((d, i) => { o[d + ' %'] = pct(s.dep[i], s.nin); }); WIDTH.forEach((d, i) => { o[d + ' %'] = pct(s.wid[i], s.nin); });
    Object.assign(o, { 'Espace couvert %':s.esp, 'Zones utilisées /9':s.zones, 'Points gagnants':s.win, 'Fautes dehors':s.out, 'Fautes filet':s.net }); return o; });
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(syn), 'Synthèse');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), 'Frappes');
  XLSX.writeFile(wb, `badminton-ndp_${(UI.res.cls || 'classe').replace(/[^\w-]+/g, '_')}_${new Date().toISOString().slice(0, 10)}.xlsx`);
}

/* ---------------- Actions ---------------- */
const ACT = {
  go: d => go(d.view),
  setRole: d => { ROOT.role = d.r; save(); UI.unlocked = d.r === 'prof'; go('home'); },
  swRole: () => { if (isProf()) { UI.unlocked = false; ROOT.role = 'eleve'; save(); go('home'); } else pinPad(() => { ROOT.role = 'prof'; UI.unlocked = true; save(); go('home'); }); },
  fullscreen: async () => { try { if (!document.fullscreenElement) { await document.documentElement.requestFullscreen(); try { await screen.orientation.lock('landscape'); } catch(e){} } else await document.exitFullscreen(); } catch(e){ toast('⛶ ✖'); } },
  startPane: d => { const side = d.side, j = ($('#j-' + side) || {}).value || '', o = ($('#o-' + side) || {}).value || '';
    if (!j.trim()) { toast('🏸 Prénom du joueur observé'); const i = $('#j-' + side); if (i) i.focus(); return; }
    ROOT.panes[side] = newObs(j, o); PANES[side].pending = null; save(); refreshPane(side); },
  newPlayer: async d => { const o = paneObs(d.side);
    if (o && !o.sh.length) delete ROOT.obs[o.id];
    ROOT.panes[d.side] = null; PANES[d.side].pending = null; save(); refreshPane(d.side); bindForms(); },
  undo: d => { const P = PANES[d.side], o = paneObs(d.side); if (P.pending) P.pending = null; else if (o && o.sh.length) { o.sh.pop(); o.u = Date.now(); o.s = 0; save(); }
    P.msg = ''; refreshPane(d.side); },
  mirror: d => { ROOT.mir[d.side] = !ROOT.mir[d.side]; save(); refreshPane(d.side); },
  resTab: d => { UI.res.tab = d.t; render(); },
  resCls: d => { UI.res.cls = d.set ? d.c : null; render(); },
  resKey: d => { UI.res.key = d.k; if (d.tab) UI.res.tab = d.tab; render(); },
  resF: d => { UI.res.f = d.f; render(); },
  print: () => window.print(),
  excel: () => exportExcel(),
  fileMine: () => downloadJSON(buildMine(), `badminton-ndp_saisies_${new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')}.json`),
  appQR: () => { if (!appURL()) return; modal(`<img class="qr-big" src="${appQRImg(10)}" alt=""><p class="center app-url">${esc(appURL())}</p><div class="btn-row" style="justify-content:center"><button class="btn" data-action="closeModal">OK</button></div>`); },
  closeModal: () => closeModal(),
  setClasse: () => { const v = ($('#cls-in') || {}).value || '', s = ROOT.seance || {};
    if (v.trim() !== (s.c || '')) ROOT.seance = { c:v.trim(), s:rnd(4), at:Date.now() }; save(); render(); },
  setUrl: async () => { const u = await textBox('📲 https://…', appURL()); if (u == null) return; ROOT.appUrl = u.trim(); save(); render(); },
  setPin: async () => { const p = await textBox('🔒 0000', ROOT.pin); if (p == null) return; if (!/^\d{4}$/.test(p)) return toast('4 chiffres'); ROOT.pin = p; save(); render(); },
  backup: async () => { const b = await encodeBackup({ obs:ROOT.obs, seance:ROOT.seance, appUrl:ROOT.appUrl, pin:ROOT.pin });
    await downloadJSON(b, `badminton-ndp_sauvegarde_${new Date().toISOString().slice(0, 10)}.neps`); ROOT.lastBackup = Date.now(); save(); render(); },
  restore: async inp => { const f = inp.files[0]; inp.value = ''; if (!f) return;
    try { const o = JSON.parse(await f.text()); const d = o.neps === 'sauvegarde' ? await decodeBackup(o) : o;
      if (d.k === 'R') { mergePacket(d); } else { Object.assign(ROOT.obs, d.obs || {}); if (d.seance) ROOT.seance = d.seance; if (d.appUrl) ROOT.appUrl = d.appUrl; }
      save(); toast('✓ Restauré'); render(); } catch(e){ toast('⚠️ ' + e.message, 3500); } },
  wipe: async () => { if (!await confirmBox('🗑', isProf() ? 'Effacer toutes les observations de cette tablette ?' : 'Effacer les observations de cette tablette ? (pense à les envoyer avant)', 'Effacer', true)) return;
    ROOT.obs = {}; ROOT.panes = { g:null, d:null }; save(); render(); },
  delPlayer: async d => { const P = players().find(p => p.key === d.k); if (!P) return;
    if (!await confirmBox('🗑 ' + esc(P.j), `${P.sh.length} frappe(s) supprimée(s).`, 'Supprimer', true)) return;
    P.obs.forEach(id => delete ROOT.obs[id]); UI.res.key = null; save(); render(); },
};
document.addEventListener('click', e => {
  const el = e.target.closest('[data-action]'); if (!el || el.disabled) return;
  const f = ACT[el.dataset.action]; if (f) f(el.dataset, el);
});

/* ---------------- Démarrage ---------------- */
window.addEventListener('DOMContentLoaded', () => {
  const r = document.documentElement.style; r.setProperty('--navy', CFG.color); r.setProperty('--orange', CFG.accent);
  document.title = CFG.name;
  $('#signature').innerHTML = `<span>by</span> <b>${esc(CFG.author)}</b>`;
  $('#app-version').textContent = 'v' + APP_VERSION;
  loadRoot(); render();
  if ('serviceWorker' in navigator && /^https?:/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(() => {});
});
