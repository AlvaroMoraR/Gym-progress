/* ===================== APP ===================== */
{
'use strict';
const G = GP;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const now = () => Date.now();
const LOGO = {lima: 'logo-verde.png', ajax: 'logo-rojo.png', aurora: 'logo-rosa.png'};
const logoImg = () => `<img src="${LOGO[S.profile.theme] || LOGO.lima}" alt="" width="56" height="56" style="display:block;width:100%;height:auto">`;
const cssv = k => getComputedStyle(document.documentElement).getPropertyValue(k).trim() || '#22f660';
const THEMES = {
  lima:   {n:'Verde', d:'', bg:'#0b0b0c', s:'#1d1d20', a:'#22f660', ink:'#f3f3f1', f:'-apple-system,Inter'},
  ajax:   {n:'Rojo', d:'', bg:'#000000', s:'#1a1b1e', a:'#e40001', ink:'#ffffff', f:'Roboto'},
  aurora: {n:'Rosa', d:'', bg:'#130d18', s:'#271c30', a:'#fc2480', ink:'#fdf2f8', f:'Nunito'}
};
function applyTheme(t) {
  t = THEMES[t] ? t : 'lima';
  if (t === 'lima') delete document.documentElement.dataset.gp; else document.documentElement.dataset.gp = t;
  const m = document.querySelector('meta[name="theme-color"]'); if (m) m.setAttribute('content', THEMES[t].bg);
  try { localStorage.setItem('gp:theme', t); } catch {}
  const ai = document.getElementById('appleIcon'); if (ai) ai.href = 'apple-' + {lima: 'verde', ajax: 'rojo', aurora: 'rosa'}[t] + '.png';
}

/* ---------- Storage: IndexedDB with localStorage / memory fallback ---------- */
const Store = (() => {
  let db = null, mem = {};
  const open = () => new Promise(res => {
    try {
      const rq = indexedDB.open('gym-progress', 1);
      rq.onupgradeneeded = () => rq.result.createObjectStore('kv');
      rq.onsuccess = () => { db = rq.result; res(); };
      rq.onerror = () => res();
    } catch { res(); }
  });
  const tx = (mode, fn) => new Promise((res, rej) => {
    const t = db.transaction('kv', mode), st = t.objectStore('kv'), r = fn(st);
    t.oncomplete = () => res(r && r.result); t.onerror = () => rej(t.error);
  });
  return {
    open,
    async get(k) {
      if (db) try { return await tx('readonly', s => s.get(k)); } catch {}
      try { const v = localStorage.getItem('gp:' + k); if (v != null) return JSON.parse(v); } catch {}
      return mem[k];
    },
    async set(k, v) {
      if (db) try { await tx('readwrite', s => s.put(v, k)); return; } catch {}
      try { localStorage.setItem('gp:' + k, JSON.stringify(v)); return; } catch {}
      mem[k] = v;
    },
    async del(k) {
      if (db) try { await tx('readwrite', s => s.delete(k)); return; } catch {}
      try { localStorage.removeItem('gp:' + k); } catch {}
      delete mem[k];
    },
    async keys() {
      if (db) try { return await tx('readonly', s => s.getAllKeys()); } catch {}
      try { return Object.keys(localStorage).filter(k => k.startsWith('gp:')).map(k => k.slice(3)); } catch {}
      return Object.keys(mem);
    },
    get kind() { return db ? 'IndexedDB' : (() => { try { localStorage.setItem('gp:t', '1'); return 'localStorage'; } catch { return 'memoria'; } })(); }
  };
})();

const DEF_PROFILE = {name:'', age:39, height:175, weightStart:89, goal:'grasa', duration:45,
  equipment:{maquina:true, polea:true, mancuerna:true, barra:true, peso:true, cardio:true}, limits:[], units:'kg', main:'casa', lastPlace:'casa', cueva1:true,
  sound:true, vibrate:true, notify:false, theme:'lima', days:[], weeklyTarget:3, cardioPref:'treadmill', created: now()};
let S = {v:1, profile:{...DEF_PROFILE}, sessions:[], body:[], active:null};
let saveT = null;
const save = (immediate) => {
  clearTimeout(saveT);
  GS = null;
  const go = () => Store.set('state', S).catch(() => toast('No se pudo guardar'));
  if (immediate) return go();
  saveT = setTimeout(go, 250);
};
function normalize(d) {
  const p = {...DEF_PROFILE, ...(d.profile || {})};
  p.equipment = {...DEF_PROFILE.equipment, ...(p.equipment || {})};
  p.goals = Array.isArray(p.goals) ? p.goals : [];
  if (d.profile && !d.profile.cueva1) Object.assign(p, {main: 'casa', lastPlace: 'casa', weeklyTarget: 5, duration: 30}); // migración única: la Cueva pasa a ser el entreno principal (5 × 30′)
  return {v:1, profile:p, sessions:Array.isArray(d.sessions) ? d.sessions : [], body:Array.isArray(d.body) ? d.body : [], active:d.active || null};
}

/* ---------- Units ---------- */
const U = {
  get lb() { return S.profile.units === 'lb'; },
  w(kg, dec = 1) { if (kg == null || kg === '') return '—'; const v = this.lb ? kg * 2.20462 : kg; return (Math.round(v * 2) / 2).toLocaleString('es-ES', {maximumFractionDigits: dec}); },
  bw(kg) { if (kg == null) return '—'; return (this.lb ? kg * 2.20462 : kg).toLocaleString('es-ES', {maximumFractionDigits: 1}); },
  wu() { return this.lb ? 'lb' : 'kg'; },
  toKg(v) { return this.lb ? v / 2.20462 : v; },
  len(cm) { if (cm == null) return '—'; return (this.lb ? cm / 2.54 : cm).toLocaleString('es-ES', {maximumFractionDigits: 1}); },
  lu() { return this.lb ? 'in' : 'cm'; },
  toCm(v) { return this.lb ? v * 2.54 : v; },
  dist(km) { if (km == null) return '—'; return (this.lb ? km / 1.60934 : km).toLocaleString('es-ES', {maximumFractionDigits: 2}); },
  du() { return this.lb ? 'mi' : 'km'; },
  toKm(v) { return this.lb ? v * 1.60934 : v; }
};
const num = v => { if (v === '' || v == null) return null; const n = parseFloat(String(v).replace(',', '.')); return isFinite(n) ? n : null; };
const fdate = (t, o = {day:'numeric', month:'short'}) => new Date(t).toLocaleDateString('es-ES', o);
const mmss = s => { s = Math.max(0, Math.round(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

/* ---------- Icons ---------- */
const I = {
  play:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/></svg>',
  pause:'<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>',
  x:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  check:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
  swap:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4 3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7"/></svg>',
  skip:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m5 5 8 7-8 7zM18 5v14"/></svg>',
  alert:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 3 2 20h20zM12 10v4M12 17.5v.5"/></svg>',
  info:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/></svg>',
  chev:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 6 6 6-6 6"/></svg>',
  back:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 6-6 6 6 6"/></svg>',
  plus:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  flame:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 3c1 4 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5.3 2 1.5 3 2.5 3C11 9 11 6 12 3z"/></svg>'
};

Object.assign(I, {play: ti('player-play'), pause: ti('player-pause'), x: ti('x'), check: ti('check', 24, 2), swap: ti('arrows-exchange'), skip: ti('player-skip-forward'), alert: ti('alert-triangle'), info: ti('info-circle'), chev: ti('chevron-right'), back: ti('chevron-left'), plus: ti('plus', 24, 2), flame: ti('flame')});

/* ---------- Feedback: sound, vibration, notifications, wake lock ---------- */
let actx = null;
function unlockAudio() { try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); } catch {} }
function beep(n = 3) {
  if (S.profile.sound && actx) try {
    for (let i = 0; i < n; i++) {
      const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime + i * 0.22;
      o.frequency.value = i === n - 1 ? 1175 : 880; o.type = 'sine';
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.35, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
      o.connect(g).connect(actx.destination); o.start(t); o.stop(t + 0.2);
    }
  } catch {}
  if (S.profile.vibrate && navigator.vibrate) try { navigator.vibrate([180, 90, 180]); } catch {}
  if (S.profile.notify && document.hidden && 'Notification' in window && Notification.permission === 'granted') try { new Notification('BEAST MODE', {body:'Descanso terminado: siguiente serie', icon:'icon-192.png'}); } catch {}
}
let wake = null;
async function keepAwake(on) {
  try { if (on && 'wakeLock' in navigator && !wake) { wake = await navigator.wakeLock.request('screen'); wake.addEventListener('release', () => wake = null); } else if (!on && wake) { await wake.release(); wake = null; } } catch {}
}

/* ---------- Toast, sheets, dialogs ---------- */
function toast(msg) { $$('.toast').forEach(t => t.remove()); const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.appendChild(t); setTimeout(() => t.remove(), 2600); }
function sheet(html, onMount) {
  const root = $('#sheet-root');
  root.innerHTML = `<div class="sheet-bg"><div class="sheet" role="dialog" aria-modal="true"><div class="grab"></div>${html}</div></div>`;
  const bg = root.firstElementChild;
  bg.addEventListener('click', e => { if (e.target === bg) closeSheet(); });
  onMount && onMount(bg.firstElementChild);
  return bg.firstElementChild;
}
function closeSheet() { $('#sheet-root').innerHTML = ''; }
function confirmDlg(msg, ok = 'Aceptar', danger = false) {
  return new Promise(res => {
    const box = document.createElement('div'); box.className = 'sheet-bg'; box.style.zIndex = 80; box.style.alignItems = 'center';
    box.innerHTML = `<div class="card" style="max-width:360px;width:calc(100% - 32px);margin:0"><p style="margin:0 0 16px;font-weight:600">${esc(msg)}</p><div class="grid2"><button class="btn" data-r="0">Cancelar</button><button class="btn ${danger ? 'dan' : 'pri'}" data-r="1">${esc(ok)}</button></div></div>`;
    box.addEventListener('click', e => { const b = e.target.closest('[data-r]'); if (b || e.target === box) { box.remove(); res(b?.dataset.r === '1'); } });
    document.body.appendChild(box);
  });
}

/* ---------- Charts (SVG, interactive) ---------- */
function lineChart(el, pts, o = {}) {
  if (!el) return;
  const draw = () => {
    const W = el.clientWidth || 320, H = o.h || 170, P = o.spark ? {l:6, r:6, t:8, b:8} : {l:34, r:10, t:14, b:22};
    if (pts.length < 2) { el.innerHTML = `<div class="empty">${pts.length ? 'Necesitas al menos dos registros para ver la evolución.' : 'Sin datos todavía.'}</div>`; return; }
    const ys = pts.map(p => p.v), mn = Math.min(...ys), mx = Math.max(...ys), pad = (mx - mn) * 0.15 || 1;
    const y0 = mn - pad, y1 = mx + pad;
    const X = i => P.l + i * (W - P.l - P.r) / (pts.length - 1), Y = v => P.t + (1 - (v - y0) / (y1 - y0)) * (H - P.t - P.b);
    const d = pts.map((p, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)},${Y(p.v).toFixed(1)}`).join('');
    const area = `${d}L${X(pts.length - 1)},${H - P.b}L${X(0)},${H - P.b}Z`;
    const ticks = [y0 + pad, (y0 + y1) / 2, y1 - pad];
    const every = Math.ceil(pts.length / 5);
    const col = o.color || cssv('--lime');
    el.innerHTML = `<svg class="chart" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" style="height:${H}px">
      <defs><linearGradient id="g${o.id || 'x'}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${col}" stop-opacity=".28"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></linearGradient></defs>
      ${o.spark ? '' : ticks.map(t => `<line x1="${P.l}" x2="${W - P.r}" y1="${Y(t)}" y2="${Y(t)}" style="stroke:var(--line)"/><text x="${P.l - 6}" y="${Y(t) + 4}" text-anchor="end">${esc((o.fmt || (v => v.toFixed(0)))(t))}</text>`).join('')}
      ${o.spark ? '' : pts.map((p, i) => i % every === 0 || i === pts.length - 1 ? `<text x="${X(i)}" y="${H - 5}" text-anchor="middle">${esc(p.l)}</text>` : '').join('')}
      <path d="${area}" fill="url(#g${o.id || 'x'})"/><path d="${d}" fill="none" stroke="${col}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>
      ${pts.map((p, i) => `<circle cx="${X(i)}" cy="${Y(p.v)}" r="3" fill="${col}"/>`).join('')}
      <g class="tip" style="display:none"><line y1="${P.t}" y2="${H - P.b}" stroke="#6d6d74" stroke-dasharray="3 3"/><circle r="6" fill="${col}" style="stroke:var(--bg)" stroke-width="2"/><rect rx="8" height="24" style="fill:var(--ink)"/><text style="fill:var(--bg);font-weight:700;font-size:12px"></text></g></svg>`;
    const svg = el.firstElementChild, tip = svg.querySelector('.tip');
    const show = ev => {
      const r = svg.getBoundingClientRect(), x = (ev.touches ? ev.touches[0].clientX : ev.clientX) - r.left;
      const i = clamp(Math.round((x - P.l) / ((W - P.l - P.r) / (pts.length - 1))), 0, pts.length - 1);
      const px = X(i), py = Y(pts[i].v), label = `${pts[i].l}: ${(o.fmt || (v => v.toFixed(1)))(pts[i].v)}${o.unit ? ' ' + o.unit : ''}`;
      tip.style.display = '';
      tip.children[0].setAttribute('x1', px); tip.children[0].setAttribute('x2', px);
      tip.children[1].setAttribute('cx', px); tip.children[1].setAttribute('cy', py);
      const tw = label.length * 6.6 + 14, tx = clamp(px - tw / 2, 2, W - tw - 2), ty = Math.max(2, py - 34);
      tip.children[2].setAttribute('x', tx); tip.children[2].setAttribute('y', ty); tip.children[2].setAttribute('width', tw);
      tip.children[3].setAttribute('x', tx + 7); tip.children[3].setAttribute('y', ty + 16); tip.children[3].textContent = label;
    };
    svg.addEventListener('pointermove', show); svg.addEventListener('pointerdown', show);
    svg.addEventListener('pointerleave', () => tip.style.display = 'none');
  };
  draw();
  const ro = new ResizeObserver(() => { if (el.isConnected) draw(); else ro.disconnect(); }); ro.observe(el);
}
function bars(rows, unit = '') {
  const mx = Math.max(1, ...rows.map(r => r.v));
  return `<div style="display:grid;gap:8px">${rows.map(r => `<div style="display:grid;grid-template-columns:64px 1fr 52px;gap:10px;align-items:center;font-size:13px"><span class="mut">${esc(r.l)}</span><div class="bar" style="height:10px"><i style="width:${(r.v / mx * 100).toFixed(1)}%;${r.dim ? 'background:#3a3a40' : ''}"></i></div><b style="text-align:right">${esc(r.t ?? Math.round(r.v))}${unit}</b></div>`).join('')}</div>`;
}

/* ---------- Derived data ---------- */
const sorted = () => [...S.sessions].sort((a, b) => a.date - b.date);
const bodySorted = () => [...S.body].sort((a, b) => a.date - b.date);
function weekStats(t = now()) {
  const ws = G.weekStart(t), we = ws + 7 * G.DAY;
  const list = S.sessions.filter(s => s.date >= ws && s.date < we);
  return {list, count: list.length, min: Math.round(list.reduce((a, s) => a + (s.dur || 0), 0)), days: new Set(list.map(s => (new Date(s.date).getDay() + 6) % 7))};
}
function weekStreak() {
  let n = 0, w = G.weekStart(now());
  if (!S.sessions.some(s => s.date >= w)) w -= 7 * G.DAY; // current week not over yet
  while (S.sessions.some(s => s.date >= w && s.date < w + 7 * G.DAY)) { n++; w -= 7 * G.DAY; }
  return n;
}
const target = () => S.profile.weeklyTarget || 3;

/* ---------- Router ---------- */
const TABS = {home:'inicio', train:'entrenar', progress:'progreso', library:'ejercicios', profile:'perfil'};
const BY_HASH = Object.fromEntries(Object.entries(TABS).map(([k, v]) => [v, k]));
let tab = 'home';
const sub = {progress:'logros', libQ:'', libG:'Todos', libE:'Todos', libD:0, calM:null, bodyRange:'sem', exSel:'chest_press'};
const TAB_ORDER = ['home', 'train', 'progress', 'library', 'profile'];
let pgDir = '';
function go(t, push = true) {
  const from = TAB_ORDER.indexOf(tab), to = TAB_ORDER.indexOf(t);
  pgDir = to > from ? 'pg-l' : to < from ? 'pg-r' : '';
  tab = t;
  const ind = $('.navind'); if (ind) ind.style.transform = `translateX(${to * 100}%)`;
  $$('#nav button').forEach(b => b.classList.toggle('on', b.dataset.tab === t));
  if (push) try { history.replaceState(null, '', '#' + TABS[t]); } catch { location.hash = TABS[t]; }
  render(); window.scrollTo(0, 0);
}
let revObs = null;
function reveal(root) {
  if (reduce() || !('IntersectionObserver' in window)) return;
  revObs = revObs || new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); revObs.unobserve(e.target); } }), {rootMargin: '0px 0px -6% 0px'});
  const items = $$('.fade > *', root);
  items.forEach((el, i) => { const r = el.getBoundingClientRect(); el.classList.add('rv'); if (r.top < innerHeight) { el.style.transitionDelay = Math.min(i, 6) * 60 + 'ms'; requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('in'))); } else revObs.observe(el); });
}
let syRaf = 0;
addEventListener('scroll', () => { if (syRaf) return; syRaf = requestAnimationFrame(() => { document.documentElement.style.setProperty('--sy', scrollY); syRaf = 0; }); }, {passive: true});
function render() {
  const app = $('#app');
  const fn = {home: vHome, train: vTrain, progress: vProgress, library: vLibrary, profile: vProfile}[tab];
  app.innerHTML = `<div class="fade pg-in ${pgDir}">${fn()}</div>`; pgDir = '';
  reveal(app);
  after[tab] && after[tab]();
  countUp(app);
}
const after = {};

/* ======================= HOME ======================= */
function vHome() {
  const p = S.profile, nx = G.nextUp(p, S.sessions, now()), wk = weekStats();
  const h = new Date().getHours(), greet = h < 13 ? 'Buenos días' : h < 21 ? 'Buenas tardes' : 'Buenas noches';
  const bs = bodySorted().filter(b => b.weight != null);
  const lastW = bs.length ? bs[bs.length - 1].weight : null, firstW = bs.length ? bs[0].weight : p.weightStart;
  const last = sorted().slice(-1)[0];
  const four = [3, 2, 1, 0].map(i => { const ws = G.weekStart(now()) - i * 7 * G.DAY; const m = S.sessions.filter(s => s.date >= ws && s.date < ws + 7 * G.DAY).reduce((a, s) => a + (s.dur || 0), 0); return {l: i ? fdate(ws) : 'Esta', v: m, t: Math.round(m)}; });
  const total = S.sessions.reduce((a, s) => a + (s.dur || 0), 0);
  const days = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
  const today = (new Date().getDay() + 6) % 7;
  return `
  <div class="top"><div><small>${esc(greet)}${p.name ? ', ' + esc(p.name) : ''}</small><h1 class="wm">BEAST MODE</h1></div><span class="hbear" aria-hidden="true">${logoImg()}</span></div>
  ${S.active ? `<div class="card" style="border-color:var(--lime)"><div class="row between"><div><b>Entrenamiento en curso</b><div class="note">Empezado ${fdate(S.active.startedAt, {hour:'2-digit', minute:'2-digit'})} · ${S.active.pausedAt ? 'en pausa' : 'activo'}</div></div><button class="btn pri" data-act="resume">${I.play}Reanudar</button></div></div>` : ''}
  ${playerCard()}
  <section class="card hero" style="padding:20px">
    <div class="phase">Próximo entrenamiento</div>
    <h2 style="font-size:28px;font-weight:800;margin-bottom:8px">${esc(nx.title)}</h2>
    <p class="hsub">${nx.kind === 'fullbody' ? `${/Vuelta tras (\d+)/.test(nx.text) ? `Vuelta tras ${nx.text.match(/Vuelta tras (\d+)/)[1]} días · ` : ''}${nx.minutes} min · ${esc(nx.phase.name)}` : nx.kind === 'descanso' ? 'Hoy toca recuperar' : 'Mejor algo corto y suave'}</p>
    <button class="btn pri xl block glow" data-act="start">${I.play}Iniciar entrenamiento</button>
  </section>
  ${strengthCard()}
  ${challengesCard()}
  <section class="card">
    <h3>Esta semana <span>${wk.count}/${target()}</span></h3>
    <div style="display:grid;grid-template-columns:repeat(7,1fr);gap:6px;text-align:center">${days.map((d, i) => `<div><div style="width:34px;height:34px;margin:0 auto 4px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:13px;${wk.days.has(i) ? 'background:var(--lime);color:var(--onlime)' : (p.days || []).includes(i) ? 'border:1.5px dashed #4a4a50;color:var(--mut)' : 'background:var(--s2);color:var(--dim)'};${i === today ? 'outline:2px solid var(--ink);outline-offset:2px' : ''}">${d}</div></div>`).join('')}</div>
  </section>
  <section class="card">
    <h3>Peso corporal <span>${lastW != null ? `${U.bw(lastW)} ${U.wu()}${firstW != null ? ` · ${lastW - firstW <= 0 ? '' : '+'}${U.bw(lastW - firstW)}` : ''}` : 'sin registros'}</span></h3>
    <div id="homeW"></div>
    <button class="btn ghost block" style="margin-top:10px" data-act="addBody">${I.plus}Registrar medidas</button>
  </section>`;
}
after.home = () => {
  const st = G.strength(S.sessions);
  if (st.pts.length > 1) lineChart($('#strSpark'), st.pts.slice(-12).map(x => ({l: fdate(x.t), v: x.idx})), {id: 'ss', h: 64, spark: true, fmt: v => v.toFixed(0)});
  const bs = bodySorted().filter(b => b.weight != null).slice(-10);
  lineChart($('#homeW'), bs.map(b => ({l: fdate(b.date), v: U.lb ? b.weight * 2.20462 : b.weight})), {unit: U.wu(), id: 'hw', h: 140, fmt: v => v.toFixed(1)});
};

/* ======================= TRAIN ======================= */
function vTrain() {
  const wkN = G.pweek(S.profile, S.sessions, now()), ph = G.phaseFor(wkN);
  const fat = G.fatigue(S.sessions, now(), S.profile.weeklyTarget);
  const nextDay = G.cuevaNext(S.sessions);
  const rows = ['chinup', 'goblet_squat', 'db_floor_press', 'db_bent_row', 'rdl_db', 'db_shoulder_press', 'db_thruster', 'db_swing'].map(id => {
    const ex = G.EXM[id], lw = G.lastWeight(S.sessions, id), logs = G.exLogs(S.sessions, id);
    const r = G.recommend(id, S.sessions, ph, {now: now(), fatigue: fat.level, regular: S.sessions.filter(s => now() - s.date < 14 * G.DAY).length >= 2, ready: 'normal'});
    const tag = {subir:'<span class="pill l">Subir</span>', bajar:'<span class="pill r">Bajar</span>', reentrada:'<span class="pill a">Reentrada</span>', mantener:'<span class="pill">Mantener</span>', nuevo:'<span class="pill">Nuevo</span>'}[r.action];
    return `<button class="row between" style="width:100%;text-align:left" data-act="exInfo" data-id="${id}"><div class="row" style="gap:12px"><div style="width:58px;flex:none;background:var(--s2);border-radius:12px;padding:2px">${G.demoSVG(ex.p)}</div><div><b style="font-size:15px">${esc(ex.n)}</b><div class="note">${ex.k === 'time' ? (logs[0] ? `Mejor: ${Math.max(...logs[0].sets.map(x => x.r || 0))} s` : `${ph.plank} s`) : lw != null ? `Último: ${U.w(lw)} ${U.wu()}${r.w != null ? ` → ${U.w(r.w)}` : ''}` : 'Sin registros'}</div></div></div>${tag}</button>`;
  }).join('');
  return `
  <div class="top"><div><h1>Entrenar</h1></div></div>
  <button class="btn pri xl block" data-act="start" style="margin-bottom:10px">${I.play}Entrenar en casa · ${esc(G.CUEVA_DAYS[nextDay].name)}</button>
  <div class="grid2" style="margin-bottom:16px"><button class="btn" data-act="startGym">${ti('barbell', 20)}Gimnasio</button><button class="btn" data-act="startCardio">${ti('heartbeat', 20)}Solo cardio</button></div>
  <section class="card">
    <h3>En casa <span>rotación · ${S.profile.weeklyTarget || 5}×/semana</span></h3>
    <div class="list">${G.CUEVA_ORDER.map(d => { const D = G.CUEVA_DAYS[d]; return `<div><div class="row between"><b style="font-size:15px">${esc(D.name)}</b>${d === nextDay ? '<span class="pill l">Te toca</span>' : ''}</div><div class="note">${D.pairs.map((pr, i) => pr.map((id, j) => `${String.fromCharCode(65 + i)}${j + 1} ${esc(G.EXM[id].n)}`).join(' + ')).join(' · ')} · finisher ${D.meta ? 'AMRAP' : 'EMOM'}</div></div>`; }).join('')}</div>
    <p class="note" style="margin:10px 0 0">Mancuernas ajustables y barra con agarre supino. Superseries: haces A1 y A2 seguidos y descansas al acabar la pareja.</p>
  </section>
  <section class="card">
    <h3>Fase actual <span>semana ${Math.min(wkN, 8)}${wkN > 8 ? '+' : ''} de 8</span></h3>
    <div style="display:grid;grid-template-columns:repeat(8,1fr);gap:4px;margin-bottom:12px">${Array.from({length: 8}, (_, i) => `<div style="height:8px;border-radius:9px;background:${i < wkN - 1 ? 'var(--lime)' : i === wkN - 1 ? 'var(--ink)' : 'var(--s3)'}"></div>`).join('')}</div>
    <b style="font-size:18px">${esc(ph.name)}</b>
    <div style="height:12px"></div>
    <div class="grid3">
      <div class="stat"><small>Series</small><b style="font-size:20px">${ph.sets}</b></div>
      <div class="stat"><small>Repeticiones</small><b style="font-size:20px">${ph.lo}–${ph.hi}</b></div>
      <div class="stat"><small>En reserva</small><b style="font-size:20px">${ph.rir} reps</b></div>
    </div>
    <p class="note" style="margin:12px 0 0">Nunca al fallo.</p>
  </section>
  ${S.profile.plan?.phases ? `<section class="card"><h3>Tu plan <span>${S.profile.plan.weeks} semanas</span></h3>${planTables(S.profile.plan)}</section>` : `<button class="btn block" data-act="retest" style="margin-bottom:12px">${ti('target-arrow', 22)}Hacer el test y crear mi plan</button>`}
  <section class="card">
    <h3>Ejercicios clave <span>cargas sugeridas</span></h3>
    <div class="list">${rows}</div>
  </section>
  <section class="card">
    <h3>Estado de recuperación</h3>
    <div class="row between"><span class="mut">Fatiga acumulada (7 días)</span><span class="pill ${fat.level === 'alta' ? 'r' : fat.level === 'media' ? 'a' : 'l'}">${fat.level}</span></div>
    <div class="row between" style="margin-top:8px"><span class="mut">Sesiones últimos 7 días</span><b>${fat.recent}</b></div>
    <div class="row between" style="margin-top:8px"><span class="mut">Desde el último entreno</span><b>${isFinite(fat.hoursSince) ? (fat.hoursSince < 48 ? Math.round(fat.hoursSince) + ' h' : Math.round(fat.hoursSince / 24) + ' días') : '—'}</b></div>
  </section>`;
}

/* ---------- Check-in ---------- */
let ck = null;
function openCheckin(type = 'full', place) {
  if (S.active) { resumeWO(); return; }
  ck = {type, place: place || S.profile.lastPlace || 'casa', day: G.cuevaNext(S.sessions), minutes: S.profile.duration || 45, energy: 3, sleep: 3, soreness: 'ninguna', pain: false, painLevel: 3, zones: [...(S.profile.limits || [])]};
  drawCheckin();
}
function drawCheckin() {
  const scale = (k, labels) => `<div class="grid3" style="grid-template-columns:repeat(5,1fr);gap:6px">${[1, 2, 3, 4, 5].map(v => `<button class="chip ${ck[k] === v ? 'on' : ''}" style="justify-content:center;flex-direction:column;min-height:54px;padding:4px;border-radius:12px" data-ck="${k}" data-v="${v}"><b style="font-size:16px">${v}</b><span style="font-size:10px;font-weight:600">${labels[v - 1]}</span></button>`).join('')}</div>`;
  sheet(`<h2>${ck.type === 'cardio' ? 'Sesión de cardio' : '¿Cómo llegas hoy?'}</h2><p class="note" style="margin:-2px 0 12px">${esc(phrase('start', Date.now() / 864e5 | 0))}</p>
  <div class="seg" style="margin-bottom:14px">${[['casa', 'home', 'En casa'], ['gym', 'barbell', 'Gimnasio']].map(([v, i, l]) => `<button class="${ck.place === v ? 'on' : ''}" data-ck="place" data-v="${v}" style="display:flex;align-items:center;justify-content:center;gap:6px">${ti(i, 18)}${l}</button>`).join('')}</div>
  ${ck.place === 'casa' && ck.type !== 'cardio' ? `<label class="f"><span>Sesión de hoy</span><div class="seg">${G.CUEVA_ORDER.map(d => `<button class="${ck.day === d ? 'on' : ''}" data-ck="day" data-v="${d}">${G.CUEVA_DAYS[d].name.split(' ')[0]}</button>`).join('')}</div>${ck.day === G.cuevaNext(S.sessions) ? '<p class="note" style="margin:6px 0 0">Te toca esta según la rotación.</p>' : ''}</label>` : ''}
  <label class="f"><span>Tiempo disponible</span><div class="seg">${[20, 30, 45, 60].map(m => `<button class="${ck.minutes === m ? 'on' : ''}" data-ck="minutes" data-v="${m}">${m} min</button>`).join('')}</div></label>
  <label class="f"><span>Nivel de energía</span>${scale('energy', ['Agotado', 'Bajo', 'Normal', 'Bueno', 'Genial'])}</label>
  <label class="f"><span>Calidad del sueño</span>${scale('sleep', ['Pésimo', 'Malo', 'Regular', 'Bueno', 'Excelente'])}</label>
  <label class="f"><span>Agujetas / molestias musculares</span><div class="chips">${['ninguna', 'leves', 'moderadas', 'fuertes'].map(v => `<button class="chip ${ck.soreness === v ? 'on' : ''}" data-ck="soreness" data-v="${v}">${v[0].toUpperCase() + v.slice(1)}</button>`).join('')}</div></label>
  <label class="f"><span>¿Dolor o lesión?</span><div class="seg"><button class="${!ck.pain ? 'on' : ''}" data-ck="pain" data-v="0">No</button><button class="${ck.pain ? 'on' : ''}" data-ck="pain" data-v="1">Sí</button></div></label>
  ${ck.pain ? `<label class="f"><span>¿Dónde?</span><div class="row wrap" style="gap:8px">${Object.entries(G.ZONES).map(([k, v]) => `<button class="chip ${ck.zones.includes(k) ? 'on' : ''}" data-ck="zone" data-v="${k}">${v}</button>`).join('')}</div></label>
  <label class="f"><span>Intensidad del dolor: <b id="plv" style="color:var(--ink)">${ck.painLevel}</b>/10</span><input type="range" id="ck-pain" min="1" max="10" value="${ck.painLevel}" style="padding:0;min-height:36px;accent-color:var(--lime);background:none;border:0"></label>
  ${ck.painLevel >= 7 ? `<p class="note red" style="margin-top:-4px">Con dolor intenso lo prudente es no entrenar fuerza hoy y consultar con un profesional sanitario. La app solo propondrá movilidad y cardio suave.</p>` : ''}` : ''}
  <button class="btn pri xl block" data-act="buildPlan">Generar sesión</button>`, el => {
    el.addEventListener('click', e => {
      const b = e.target.closest('[data-ck]'); if (!b) return;
      const k = b.dataset.ck, v = b.dataset.v;
      if (k === 'zone') ck.zones = ck.zones.includes(v) ? ck.zones.filter(z => z !== v) : [...ck.zones, v];
      else if (k === 'pain') ck.pain = v === '1';
      else if (k === 'soreness' || k === 'place' || k === 'day') ck[k] = v;
      else ck[k] = +v;
      const st = el.scrollTop; drawCheckin(); $('.sheet').scrollTop = st;
    });
    const r = $('#ck-pain', el);
    r && r.addEventListener('input', () => { ck.painLevel = +r.value; $('#plv').textContent = r.value; });
    r && r.addEventListener('change', () => { const st = el.scrollTop; drawCheckin(); $('.sheet').scrollTop = st; });
  });
}
let plan = null;
function buildPlan() {
  const check = {...ck, zones: ck.pain ? ck.zones : []};
  S.profile.lastPlace = ck.place; save();
  plan = G.build(S.profile, S.sessions, check, now());
  if (ck.type === 'cardio') { // cardio-only: give strength time to cardio
    plan.exercises = []; plan.cardio.min = plan.minutes - plan.split.warm - plan.split.cool;
    plan.cardio.guide = plan.cardio.guide.replace(/^\d+ min/, plan.cardio.min + ' min');
    plan.split.strength = 0; plan.split.cardio = plan.cardio.min; plan.type = 'cardio';
  }
  plan.check = check;
  drawPlan();
}
function drawPlan() {
  const p = plan;
  const exRows = p.exercises.map((e, i) => {
    const ex = G.EXM[e.id];
    const gap = e.sg != null && i && p.exercises[i - 1].sg !== e.sg ? 'style="margin-top:8px"' : '';
    return `<div class="row between" ${gap}><div style="flex:1"><b style="font-size:15px">${e.tag ? `<span class="lime">${e.tag}</span> ` : `${i + 1}. `}${esc(ex.n)}</b>${e.from ? `<div class="note amb">En lugar de ${esc(G.EXM[e.from].n)}</div>` : ''}<div class="note">${e.sets} × ${e.kind === 'time' ? e.lo + ' s' : e.lo + '–' + e.hi} · descanso ${e.rest} s${e.w != null ? ` · <b style="color:var(--ink)">${U.w(e.w)} ${U.wu()}</b>` : ''}${e.acc ? ' · complementario' : ''}</div></div><button class="ib" data-act="exInfo" data-id="${e.id}" aria-label="Ver ejercicio">${I.info}</button></div>`;
  }).join('');
  const sp = p.split;
  const tot = sp.warm + (p.exercises.length ? sp.strength : 0) + sp.cardio + sp.cool;
  const fin = p.place === 'casa' && p.cardio.machine === 'finisher';
  sheet(`<h2>${p.type === 'cardio' ? 'Cardio' : p.place === 'casa' ? 'En casa · ' + esc(p.dayName) : 'Gimnasio'} · ${p.minutes} min</h2>
  <div class="row wrap" style="gap:6px;margin-bottom:12px"><span class="pill l">${esc(p.phaseName)}</span><span class="pill ${p.readiness.level === 'baja' ? 'r' : p.readiness.level === 'alta' ? 'l' : ''}">Preparación ${p.readiness.level}</span><span class="pill">Fatiga ${p.fatigue}</span></div>
  ${p.msgs.map(m => `<div class="card" style="background:#241d0c;border-color:#4a3a12;padding:12px;font-size:14px;display:flex;gap:10px"><span class="amb" style="flex:none;width:20px">${I.alert}</span><span>${esc(m)}</span></div>`).join('')}
  <div style="display:flex;height:12px;border-radius:9px;overflow:hidden;gap:2px;margin:6px 0 8px">${[['warm', '#5ac8fa'], ['strength', 'var(--lime)'], ['cardio', '#ffb627'], ['cool', '#9b9ba2']].filter(([k]) => k !== 'strength' || p.exercises.length).map(([k, c]) => `<i style="flex:${sp[k]};background:${c}"></i>`).join('')}</div>
  <div class="row wrap note" style="gap:12px;margin-bottom:14px"><span><b style="color:#5ac8fa">●</b> Calentamiento ${sp.warm}′</span>${p.exercises.length ? `<span><b class="lime">●</b> Fuerza ${sp.strength}′</span>` : ''}<span><b class="amb">●</b> ${fin ? 'Finisher' : 'Cardio'} ${sp.cardio}′</span><span><b class="mut">●</b> Calma ${sp.cool}′</span></div>
  ${p.exercises.length ? `<div class="card" style="background:var(--s2)"><h3>Fuerza <span>${p.exercises.some(e => e.sg != null) ? 'superseries: A1 → A2 → descanso · ' : p.exercises.length + ' ejercicios · '}deja ${esc(p.rir)} reps en reserva</span></h3><div class="list">${exRows}</div></div>` : ''}
  <div class="card" style="background:var(--s2)"><h3>${fin ? 'Finisher' : 'Cardio'} <span>${fin ? esc(p.cardio.mode) : esc(G.EXM[p.cardio.machine].n)} · ${p.cardio.min} min</span></h3><p class="note" style="margin:0">${esc(p.cardio.guide)}</p></div>
  <button class="btn pri xl block" data-act="go">${I.play}Empezar · ${tot} min</button>
  <button class="btn ghost block" style="margin-top:8px" data-act="reCheck">Cambiar respuestas</button>`);
}

/* ======================= WORKOUT MODE ======================= */
let A = null, tick = null;
const W = () => $('#wo');
function startWO() {
  unlockAudio();
  const p = plan;
  A = S.active = {
    plan: p, check: p.check, startedAt: now(), pausedAt: null, pausedMs: 0, lastTick: now(),
    phase: 'warm', ex: 0, set: 0, phaseStart: null, restEnd: null, restTotal: 0, askRpe: false, timeRun: null,
    log: p.exercises.map(e => mkLog(e)),
    cardio: {machine: p.cardio.machine, accMs: 0, runStart: null, dist: null, speed: null, res: null, rpe: null, done: false},
    warmDone: false, coolDone: false, rpe: null, notes: ''
  };
  closeSheet(); save(true); openWO();
}
function mkLog(e) {
  const ex = G.EXM[e.id], bw = (ex.e === 'peso' || ex.e === 'barra') && ex.k === 'reps';
  return {id: e.id, from: e.from, acc: e.acc, action: e.action, reason: e.reason, rest: e.rest, sg: e.sg ?? null, tag: e.tag || null,
    target: {sets: e.sets, lo: e.lo, hi: e.hi, kind: e.kind},
    sets: Array.from({length: e.sets}, () => ({w: bw ? null : e.w, r: e.kind === 'time' ? e.lo : e.hi, done: false})),
    rpe: null, pain: false, skipped: false, bw};
}
function resumeWO() { A = S.active; if (!A) return; openWO(); }
let prCache = {};
function liveXp() { if (!A) return 0; const sets = A.log.reduce((a, l) => a + l.sets.filter(s => s.done).length, 0); const cm = Math.floor((A.cardio.accMs + (A.cardio.runStart ? (A.pausedAt || now()) - A.cardio.runStart : 0)) / 60000); return GM.sessionXp(sets, cm, A.log.filter(l => l.prHit).length, A.warmDone && A.coolDone); }
function openWO() {
  prCache = G.records(S.sessions);
  W().classList.remove('hidden'); document.body.style.overflow = 'hidden'; document.body.classList.add('wo-open');
  keepAwake(true);
  clearInterval(tick); tick = setInterval(onTick, 250);
  drawWO();
}
function closeWO() { W().classList.add('hidden'); W().innerHTML = ''; document.body.style.overflow = ''; document.body.classList.remove('wo-open'); clearInterval(tick); keepAwake(false); A = null; render(); }
const units = () => 1 + A.log.reduce((a, l) => a + l.target.sets, 0) + 2;
function doneUnits() { return (A.warmDone ? 1 : 0) + A.log.reduce((a, l) => a + (l.skipped || l.pain ? l.target.sets : l.sets.filter(s => s.done).length), 0) + (A.cardio.done ? 1 : 0) + (A.coolDone ? 1 : 0); }
const elapsed = () => ((A.pausedAt || now()) - A.startedAt - A.pausedMs) / 1000;
function phaseElapsed() { return A.phaseStart ? ((A.pausedAt || now()) - A.phaseStart) / 1000 : 0; }

function drawWO() {
  if (!A) return;
  requestAnimationFrame(() => countUp(W()));
  const pct = Math.min(100, doneUnits() / units() * 100);
  let body = '', foot = '';
  if (A.phase === 'warm' || A.phase === 'cool') [body, foot] = woTimed();
  else if (A.phase === 'strength') [body, foot] = woStrength();
  else if (A.phase === 'cardio') [body, foot] = woCardio();
  else [body, foot] = woSummary();
  W().innerHTML = `<div class="wtop"><button class="ib" data-act="woMenu" aria-label="Opciones">${I.x}</button><div class="bar"><i style="width:${pct}%"></i></div><span class="xpchip" data-tick="xp">${liveXp()} XP</span><span data-tick="clock" style="font-weight:700;font-variant-numeric:tabular-nums;min-width:44px;text-align:right">${mmss(elapsed())}</span>${A.phase !== 'summary' ? `<button class="ib" data-act="pause" aria-label="Pausar">${I.pause}</button>` : ''}</div>
  <div class="wbody">${body}</div><div class="wfoot">${foot}</div>
  ${A.restEnd && A.phase === 'strength' ? woRest() : ''}
  ${A.pausedAt ? `<div class="paused"><div class="phase">En pausa</div><div class="big" data-tick="clock">${mmss(elapsed())}</div><p class="note" style="text-align:center">Se conserva aunque cierres la app.</p><button class="btn pri xl block" style="max-width:340px" data-act="resumeT">${I.play}Reanudar</button><button class="btn block" style="max-width:340px" data-act="finishNow">Terminar y guardar lo hecho</button><button class="btn dan block" style="max-width:340px" data-act="discard">Descartar entrenamiento</button></div>` : ''}`;
}

function woTimed() {
  const warm = A.phase === 'warm', items = warm ? A.plan.warm : A.plan.cool;
  const total = items.reduce((a, b) => a + b.s, 0), el = phaseElapsed();
  let acc = 0, cur = items.length;
  for (let i = 0; i < items.length; i++) { if (el < acc + items[i].s) { cur = i; break; } acc += items[i].s; }
  const left = A.phaseStart ? Math.max(0, total - el) : total;
  return [`<div class="phase">${warm ? 'Calentamiento' : 'Vuelta a la calma'} · ${Math.round(total / 60)} min</div>
    <h2 style="font-size:28px;font-weight:800;margin-bottom:16px">${warm ? 'Activa el cuerpo' : 'Baja pulsaciones'}</h2>
    <div class="big" data-tick="phaseLeft" style="text-align:center;margin:10px 0 18px">${mmss(left)}</div>
    <div class="items" data-tick="items">${itemsHTML(items, A.phaseStart ? cur : -1, el)}</div>`,
  A.phaseStart ? `<button class="btn pri xl block" data-act="${warm ? 'warmDone' : 'coolDone'}">${I.check}${warm ? 'Hecho · ir a fuerza' : 'Terminar sesión'}</button>`
    : `<button class="btn pri xl block" data-act="phaseGo">${I.play}Iniciar ${warm ? 'calentamiento' : 'vuelta a la calma'}</button><button class="btn ghost block" data-act="${warm ? 'warmDone' : 'coolDone'}">Omitir</button>`];
}
function itemsHTML(items, cur, el) {
  let acc = 0;
  return items.map((it, i) => { const st = acc; acc += it.s; const rem = i === cur ? Math.max(0, it.s - (el - st)) : it.s; return `<div class="${i === cur ? 'cur' : cur > i || cur === items.length ? 'ok' : ''}"><span style="flex:1;font-weight:${i === cur ? 700 : 500}">${esc(it.t)}</span><span class="mut" style="font-variant-numeric:tabular-nums">${mmss(rem)}</span></div>`; }).join('');
}

function curLog() { return A.log[A.ex]; }
function woStrength() {
  const L = curLog(), ex = G.EXM[L.id], s = L.sets[A.set], n = A.log.length;
  if (A.askRpe) return [`<div class="phase">Fuerza · ${A.ex + 1}/${n}${A.askGroup != null ? ' · superserie' : ''}</div><h2 style="font-size:26px;font-weight:800">${A.askGroup != null ? A.log.filter(x => x.sg === A.askGroup && !x.skipped && !x.pain).map(x => esc(G.EXM[x.id].n)).join(' + ') : esc(ex.n)}</h2>
    <p class="note" style="margin:6px 0 16px">¿Cómo ha ido?</p>
    <div style="display:grid;gap:10px">${[[6, 'Fácil', 'Me sobraban 4+ repeticiones'], [7, 'Moderado', 'Me sobraban 3'], [8, 'Duro', 'Me sobraban 1–2'], [9.5, 'Muy duro', 'Casi al fallo']].map(([v, t, d]) => `<button class="btn block" style="justify-content:space-between;min-height:62px;padding:0 18px" data-act="rpe" data-v="${v}"><span>${t}</span><span class="note">${d}</span></button>`).join('')}</div>`, ''];
  const tm = L.target.kind === 'time';
  const timer = A.timeRun;
  const nxt = A.log[A.ex + 1];
  const mate = L.sg != null ? A.log.find(x => x !== L && x.sg === L.sg && !x.skipped && !x.pain && !x.done) : null;
  return [`<div class="row between"><div class="phase">${L.tag ? `<span class="lime">${L.tag}</span> · ` : ''}Fuerza · ${A.ex + 1}/${n}${L.acc ? ' · complementario' : ''}</div><button class="pill" data-act="exInfo" data-id="${L.id}" style="min-height:30px">Técnica ${I.info.replace('<svg', '<svg width="14" height="14" style="vertical-align:-2px"')}</button></div>
    <h2 style="font-size:28px;font-weight:800;margin:2px 0 6px" data-act="exInfo" data-id="${L.id}">${esc(ex.n)}</h2>
    <div class="row" style="gap:12px;margin-bottom:6px"><div class="wdemo" style="width:92px;flex:none;background:var(--s1);border-radius:14px;padding:2px">${G.demoSVG(ex.p)}</div>
    <div><div style="font-size:18px;font-weight:700">Serie ${A.set + 1} de ${L.target.sets}</div><div class="mut" style="font-size:15px">${tm ? `Objetivo ${L.target.lo} s` : `${L.target.lo}–${L.target.hi} reps`} · reserva ${esc(A.plan.rir)}</div>${L.reason ? `<div class="note wreason" style="margin-top:4px">${esc(L.reason)}</div>` : ''}</div></div>
    ${ghostLine(L)}
    <div class="sets">${L.sets.map((x, i) => `<i class="${x.done ? 'done' : i === A.set ? 'cur' : ''}">${x.done ? (tm ? x.r + ' s' : (x.w != null ? U.w(x.w) + '×' : '') + x.r) : 'S' + (i + 1)}</i>`).join('')}</div>
    ${tm ? `<div class="stepper"><button data-act="adj" data-k="r" data-d="-5" aria-label="Menos segundos">−</button><div><b data-tick="plank">${timer ? mmss(Math.max(0, s.r - (now() - timer) / 1000)) : s.r + ' s'}</b><small>${timer ? 'aguanta' : 'segundos'}</small></div><button data-act="adj" data-k="r" data-d="5" aria-label="Más segundos">+</button></div>
      <button class="btn block" style="min-height:56px" data-act="plankTimer">${timer ? I.pause + 'Parar cronómetro' : I.play + 'Iniciar cronómetro'}</button>`
    : `${L.bw ? `<div class="card" style="text-align:center;padding:12px"><b>Peso corporal</b></div>` : `<div class="stepper"><button data-act="adj" data-k="w" data-d="-1" aria-label="Menos peso">−</button><div><b>${s.w != null ? U.w(s.w) : '—'}</b><small>${U.wu()}${s.w == null ? ' · toca + para fijar' : ''}</small></div><button data-act="adj" data-k="w" data-d="1" aria-label="Más peso">+</button></div>`}
      <div class="stepper"><button data-act="adj" data-k="r" data-d="-1" aria-label="Menos repeticiones">−</button><div><b>${s.r}</b><small>repeticiones</small></div><button data-act="adj" data-k="r" data-d="1" aria-label="Más repeticiones">+</button></div>`}
    ${mate ? `<div class="note" style="margin-top:4px">Superserie con <b style="color:var(--ink)">${esc(mate.tag || '')} ${esc(G.EXM[mate.id].n)}</b>: sin descanso entre los dos.</div>` : nxt && A.set === L.target.sets - 1 ? `<div class="note" style="margin-top:4px">Después: ${esc(G.EXM[nxt.id].n)}</div>` : ''}`,
  `<button class="btn pri xl block" data-act="setDone">${I.check}Serie completada</button>
   <div class="grid3"><button class="btn" data-act="swapEx">${I.swap}Cambiar</button><button class="btn" data-act="skipEx">${I.skip}Omitir</button><button class="btn dan" data-act="painEx">${I.alert}Dolor</button></div>`];
}
function ghostLine(L) {
  const last = G.exLogs(S.sessions, L.id)[0], pr = prCache[L.id], tm = L.target.kind === 'time';
  if (!last && !pr) return '';
  const f = x => tm ? x.r + ' s' : (x.w != null ? U.w(x.w) + '×' : '') + x.r;
  return `<div class="ghostl">${glyph('return', 15)}<span style="flex:1">${last ? `Última vez: <b style="color:var(--ink)">${last.sets.filter(x => x.done).map(f).join(' · ') || '—'}</b>` : ''}</span>${pr ? `<span class="pill ${L.prHit ? 'l' : ''}">${L.prHit ? '¡Récord!' : 'Récord ' + (tm ? pr.r + ' s' : U.w(pr.w) + '×' + pr.r)}</span>` : ''}</div>`;
}
function woRest() {
  const left = Math.max(0, (A.restEnd - (A.pausedAt || now())) / 1000), tot = A.restTotal || 60, C = 2 * Math.PI * 100;
  const L = curLog(), nx = L ? G.EXM[L.id] : null;
  return `<div class="paused" style="background:var(--bg)" id="rest"><div class="phase">Descanso</div>
    <div class="ring"><svg viewBox="0 0 220 220"><circle cx="110" cy="110" r="100" fill="none" style="stroke:var(--s3)" stroke-width="12"/><circle data-tick="ring" cx="110" cy="110" r="100" fill="none" style="stroke:var(--lime)" stroke-width="12" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - left / tot)}"/></svg><div><div class="big" data-tick="rest">${mmss(left)}</div><small class="mut" style="max-width:160px;text-align:center;line-height:1.3">${esc(phrase('rest', A.ex * 7 + A.set))}</small></div></div>
    ${nx ? `<div style="text-align:center"><div class="note">Siguiente</div><b style="font-size:18px">${esc(nx.n)} · serie ${A.set + 1}</b><div class="mut">${L.target.kind === 'time' ? L.sets[A.set].r + ' s' : (L.sets[A.set].w != null ? U.w(L.sets[A.set].w) + ' ' + U.wu() + ' × ' : '') + L.sets[A.set].r}</div></div>` : ''}
    <div class="grid2" style="width:100%;max-width:340px"><button class="btn" data-act="rest" data-d="-15">−15 s</button><button class="btn" data-act="rest" data-d="15">+15 s</button></div>
    <button class="btn pri xl block" style="max-width:340px" data-act="restSkip">Saltar descanso</button></div>`;
}
function woCardio() {
  const c = A.cardio, ms = c.accMs + (c.runStart ? (A.pausedAt || now()) - c.runStart : 0), tgt = A.plan.cardio.min * 60;
  const inp = (k, lab, unit) => { const cfg = {dist: [0.1, 0, 60, 2, c.dist != null ? (U.lb ? c.dist / 1.60934 : c.dist) : ''], speed: [0.5, 0, 30, 1, c.speed != null ? (U.lb ? c.speed / 1.60934 : c.speed) : ''], res: [1, 0, 30, 0, c.res ?? '']}[k]; return `<label class="f" style="margin:0"><span>${lab}</span>${nstep('cd-' + k, cfg[4], {step: cfg[0], min: cfg[1], max: cfg[2], dec: cfg[3], unit, start: k === 'speed' ? (c.machine === 'treadmill' ? 5.5 : 20) : k === 'res' ? (c.machine === 'treadmill' ? 3 : 5) : 0})}</label>`; };
  const fin = c.machine === 'finisher', guide = A.plan.place === 'casa' ? G.cardioGuide(c.machine, fin ? (A.plan.cardio.mode === 'continuo suave' ? 'EMOM' : A.plan.cardio.mode) : 'continuo', fin ? (A.plan.cardio.rpe === '3–4' ? '6–7' : A.plan.cardio.rpe) : A.plan.cardio.rpe, A.plan.cardio.min, A.plan.day) : A.plan.cardio.guide;
  return [`<div class="phase">${fin ? 'Finisher' : 'Cardio'} · ${A.plan.cardio.min} min${fin ? '' : ' · ' + esc(A.plan.cardio.mode)}</div>
    <div class="chips" style="margin:6px 0 10px">${(A.plan.cardio.options || G.CARDIO).map(m => `<button class="chip ${c.machine === m ? 'on' : ''}" data-act="cMachine" data-v="${m}">${esc(G.EXM[m].n)}</button>`).join('')}</div>
    <p class="note" style="margin:0 0 6px">${esc(guide)}</p>
    <div class="big" style="text-align:center;margin:12px 0 2px" data-tick="cardio">${mmss(ms / 1000)}</div>
    <div class="bar" style="margin:6px 0 14px"><i data-tick="cbar" style="width:${Math.min(100, ms / 10 / tgt)}%"></i></div>
    ${c.machine === 'high_knees' || fin ? '' : `<div class="cdgrid">${inp('dist', 'Distancia', U.du())}${inp('speed', 'Velocidad', U.lb ? 'mph' : 'km/h')}${c.machine === 'walk_out' ? '' : inp('res', c.machine === 'treadmill' ? 'Inclinación' : 'Nivel', c.machine === 'treadmill' ? '%' : '')}</div>`}
    <label class="f"><span>Esfuerzo percibido (1–10)</span><div class="chips">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(v => `<button class="chip ${c.rpe === v ? 'on' : ''}" style="min-width:44px;justify-content:center" data-act="cRpe" data-v="${v}">${v}</button>`).join('')}</div></label>`,
  `<button class="btn ${c.runStart ? '' : 'pri'} xl block" data-act="cRun">${c.runStart ? I.pause + 'Parar cronómetro' : I.play + (ms ? 'Continuar' : fin ? 'Iniciar finisher' : 'Iniciar cardio')}</button>
   <div class="grid2"><button class="btn" data-act="cSkip">Omitir ${fin ? 'finisher' : 'cardio'}</button><button class="btn ${c.runStart ? 'pri' : ''}" data-act="cDone">${I.check}Terminar ${fin ? 'finisher' : 'cardio'}</button></div>`];
}
let summaryRecs = [];
function woSummary() {
  const sess = toSession(true), vol = G.volume(sess);
  const sets = sess.exercises.reduce((a, e) => a + e.sets.filter(x => x.done).length, 0);
  summaryRecs = G.newRecords(S.sessions, sess).filter(r => { const e = sess.exercises.find(x => x.id === r.id); return e && !e.pain && (e.rpe || 7) < 9; });
  const sx = GM.sessionXp(sets, sess.cardio?.min || 0, summaryRecs.length, sess.warm && sess.cool);
  return [`<div class="phase">Sesión completada</div><h2 style="font-size:32px;font-weight:800;margin-bottom:4px">${esc(phrase('end', A.startedAt))}</h2>${(() => { const b = G.strength(S.sessions).idx, a = G.strength([...S.sessions, sess]).idx; return a > b + 0.05 ? `<div class="pill l" style="margin-bottom:8px">Fuerza +${(a - b).toFixed(1)} puntos</div>` : ''; })()}<div class="xpbig" style="font-size:48px;text-align:left;margin-bottom:10px">+<span data-count="${sx}">${sx}</span> XP</div>
    <div class="grid3" style="margin-bottom:12px"><div class="card stat" style="margin:0"><small>Duración</small><b>${Math.round(sess.dur)}′</b></div><div class="card stat" style="margin:0"><small>Series</small><b>${sets}</b></div><div class="card stat" style="margin:0"><small>Volumen</small><b>${vol >= 1000 ? ((U.lb ? vol * 2.20462 : vol) / 1000).toLocaleString('es-ES', {maximumFractionDigits: 1}) + ' t' : fmtN(U.lb ? vol * 2.20462 : vol)}</b></div></div>
    ${summaryRecs.length ? `<div class="card" style="border-color:color-mix(in srgb,var(--lime) 30%,var(--line));background:color-mix(in srgb,var(--lime) 8%,var(--s1))"><h3 class="lime">${I.flame.replace('<svg', '<svg width="18" height="18"')} Nuevos récords</h3>${summaryRecs.map(r => `<div class="row between" style="padding:4px 0"><span>${esc(G.EXM[r.id].n)}</span><b>${r.kind === 'time' ? r.r + ' s' : U.w(r.w) + ' ' + U.wu() + ' × ' + r.r}</b></div>`).join('')}</div>` : ''}
    <div class="card"><h3>Ejercicios</h3><div class="list">${sess.exercises.map(e => `<div class="row between"><span>${esc(G.EXM[e.id].n)}${e.pain ? ' <span class="pill r">dolor</span>' : e.skipped ? ' <span class="pill">omitido</span>' : ''}</span><span class="mut" style="font-size:13px;text-align:right">${e.sets.filter(x => x.done).map(x => e.target.kind === 'time' ? x.r + 's' : (x.w != null ? U.w(x.w) + '×' : '') + x.r).join(' · ') || '—'}</span></div>`).join('') || '<div class="mut">Sin fuerza en esta sesión</div>'}${sess.cardio ? `<div class="row between"><span>${esc(G.EXM[sess.cardio.machine].n)}</span><span class="mut">${sess.cardio.min} min${sess.cardio.dist ? ' · ' + U.dist(sess.cardio.dist) + ' ' + U.du() : ''}</span></div>` : ''}</div></div>
    <label class="f"><span>Esfuerzo global de la sesión (1–10)</span><div class="chips">${[3, 4, 5, 6, 7, 8, 9, 10].map(v => `<button class="chip ${A.rpe === v ? 'on' : ''}" style="min-width:44px;justify-content:center" data-act="sRpe" data-v="${v}">${v}</button>`).join('')}</div></label>
    <label class="f"><span>Notas</span><textarea id="s-notes" rows="2" placeholder="Cómo te has sentido, máquinas, observaciones…">${esc(A.notes)}</textarea></label>`,
  `<button class="btn pri xl block" data-act="saveSession">${I.check}Guardar entrenamiento</button>`];
}
function toSession(preview) {
  const end = A.endAt || now();
  const exercises = A.log.map(l => {
    const anyDone = l.sets.some(s => s.done);
    return {id: l.id, from: l.from || null, acc: !!l.acc, action: l.action, target: l.target, sets: l.sets.map(s => ({w: s.w, r: s.r, done: !!s.done})), rpe: l.rpe ?? (anyDone ? 7 : null), pain: l.pain, skipped: l.skipped || !anyDone};
  });
  const c = A.cardio, cm = Math.round(c.accMs / 60000);
  return {id: A.id || (A.id = uid()), date: A.startedAt, end, dur: Math.max(1, (end - A.startedAt - A.pausedMs) / 60000), planned: A.plan.minutes, type: A.plan.type || (A.plan.place === 'casa' ? 'casa' : 'full'), day: A.plan.type === 'cardio' ? null : A.plan.day || null,
    phase: A.plan.phase, week: A.plan.week, check: A.check, readiness: A.plan.readiness.level, exercises,
    cardio: c.done && cm > 0 ? {machine: c.machine, min: cm, dist: c.dist, speed: c.speed, res: c.res, rpe: c.rpe} : null,
    warm: A.warmDone, cool: A.coolDone, rpe: A.rpe || null, notes: A.notes};
}

/* ---- workout flow ---- */
function nextPhase() {
  A.phaseStart = null; A.restEnd = null; A.askRpe = false; A.timeRun = null;
  if (A.phase === 'warm') { A.phase = A.log.length ? 'strength' : 'cardio'; A.ex = 0; A.set = 0; skipFinished(); }
  else if (A.phase === 'strength') A.phase = 'cardio';
  else if (A.phase === 'cardio') A.phase = 'cool';
  else if (A.phase === 'cool') { A.phase = 'summary'; A.endAt = now(); }
  save(); drawWO();
}
function skipFinished() { // move pointer to first unfinished exercise/set
  while (A.ex < A.log.length) {
    const L = A.log[A.ex];
    if (L.skipped || L.pain || L.done) { A.ex++; A.set = 0; continue; }
    const i = L.sets.findIndex(s => !s.done);
    if (i === -1) { A.ex++; A.set = 0; continue; }
    A.set = i; return;
  }
  A.phase = 'cardio';
}
function finishExercise() { curLog().done = true; A.ex++; A.set = 0; A.askRpe = false; A.askGroup = null; skipFinished(); }
function setDone(btn) {
  const L = curLog(), s = L.sets[A.set];
  if (!L.bw && L.target.kind !== 'time' && s.w == null) { toast('Indica el peso utilizado'); return; }
  s.done = true; A.timeRun = null;
  const pr = prCache[L.id]; let hit = false;
  if (pr && !L.prHit && !L.pain && (L.target.kind === 'time' ? s.r > pr.r : s.w != null && (s.w > pr.w || (s.w === pr.w && s.r > pr.r)))) { L.prHit = hit = true; }
  const anchor = btn && btn.getBoundingClientRect ? btn : $('[data-act="setDone"]');
  floatXp(hit ? '+30 XP' : '+5 XP', anchor);
  if (hit) { setTimeout(() => { confetti(90, .55); chime('pr'); toast('¡Nuevo récord personal!'); }, 120); }
  const nxt = L.sets[A.set + 1];
  if (nxt) { nxt.w = s.w; nxt.r = s.r; }
  const grp = L.sg != null ? A.log.map((x, i) => ({x, i})).filter(o => o.x.sg === L.sg && !o.x.skipped && !o.x.pain && !o.x.done) : [];
  if (grp.length > 1) { // superset: A1 → A2 → rest → A1…
    const r = A.set, after = grp.find(o => o.i > A.ex && o.x.sets[r] && !o.x.sets[r].done);
    if (after) { A.ex = after.i; A.set = r; startRest(L.rest); }
    else {
      const nx = grp.map(o => ({...o, k: o.x.sets.findIndex(z => !z.done)})).find(o => o.k !== -1);
      if (nx) { A.ex = nx.i; A.set = nx.k; startRest(groupRest(L.sg)); }
      else { A.ex = grp[0].i; A.askRpe = true; A.askGroup = L.sg; }
    }
  } else if (A.set + 1 < L.target.sets) { A.set++; startRest(L.sg != null ? groupRest(L.sg) : L.rest); }
  else { A.askRpe = true; A.askGroup = null; }
  save(); drawWO();
}
const groupRest = sg => Math.max(...A.log.filter(x => x.sg === sg).map(x => x.rest || 60));
function startRest(sec) { A.restTotal = sec; A.restEnd = now() + sec * 1000; A.restBeeped = false; }
function onRpe(v) {
  const L = curLog(), sg = A.askGroup, grp = sg != null ? A.log.filter(x => x.sg === sg && !x.skipped && !x.pain && !x.done) : [L];
  for (const x of grp) { x.rpe = v; x.done = true; if (v >= 9 && x.prHit) { x.prHit = false; toast('Ese récord no puntúa: estuvo cerca del fallo. Mejor con margen la próxima vez'); } }
  A.askGroup = null; finishExercise();
  if (A.phase === 'strength') startRest(L.sg != null ? groupRest(L.sg) : L.rest); else { A.restEnd = null; A.phaseStart = null; }
  save(); drawWO();
}
function onTick() {
  if (!A) return;
  const t = now();
  if (t - A.lastTick > 5000) { A.lastTick = t; save(); }
  const set = (k, v) => { const el = W().querySelector(`[data-tick="${k}"]`); if (el) el.textContent = v; return el; };
  $$('[data-tick="clock"]', W()).forEach(el => el.textContent = mmss(elapsed()));
  set('xp', liveXp() + ' XP');
  if (A.pausedAt) return;
  if (A.restEnd && A.phase === 'strength') {
    const left = (A.restEnd - t) / 1000;
    set('rest', mmss(left));
    const r = W().querySelector('[data-tick="ring"]'); if (r) r.setAttribute('stroke-dashoffset', 2 * Math.PI * 100 * (1 - Math.max(0, left) / (A.restTotal || 60)));
    if (left <= 3.2 && left > 0 && !A.restWarn) { A.restWarn = true; if (S.profile.vibrate && navigator.vibrate) try { navigator.vibrate(60); } catch {} }
    if (left <= 0) { A.restEnd = null; A.restWarn = false; beep(3); save(); drawWO(); }
  }
  if ((A.phase === 'warm' || A.phase === 'cool') && A.phaseStart) {
    const items = A.phase === 'warm' ? A.plan.warm : A.plan.cool, total = items.reduce((a, b) => a + b.s, 0), el = phaseElapsed();
    set('phaseLeft', mmss(total - el));
    let acc = 0, cur = items.length; for (let i = 0; i < items.length; i++) { if (el < acc + items[i].s) { cur = i; break; } acc += items[i].s; }
    if (cur !== A._cur) { if (A._cur != null && A._cur !== cur) beep(cur === items.length ? 3 : 1); A._cur = cur; }
    const box = W().querySelector('[data-tick="items"]'); if (box) box.innerHTML = itemsHTML(items, cur, el);
  }
  if (A.phase === 'cardio' && A.cardio.runStart) {
    const ms = A.cardio.accMs + t - A.cardio.runStart, tgt = A.plan.cardio.min * 60;
    set('cardio', mmss(ms / 1000));
    const b = W().querySelector('[data-tick="cbar"]'); if (b) b.style.width = Math.min(100, ms / 10 / tgt) + '%';
    if (ms / 1000 >= tgt && !A.cardio.beeped) { A.cardio.beeped = true; beep(3); toast('Objetivo de cardio alcanzado'); }
  }
  if (A.phase === 'strength' && A.timeRun) {
    const s = curLog().sets[A.set], left = s.r - (t - A.timeRun) / 1000;
    set('plank', mmss(Math.max(0, left)));
    if (left <= 0) { A.timeRun = null; beep(3); setDone(); }
  }
}
function pauseWO() { if (A.pausedAt) return; A.pausedAt = now(); if (A.cardio.runStart) { A.cardio.accMs += now() - A.cardio.runStart; A.cardio.runStart = null; A.cardio.wasRunning = true; } save(true); drawWO(); }
function resumeT() {
  if (!A.pausedAt) return;
  unlockAudio();
  const d = now() - A.pausedAt;
  A.pausedMs += d; if (A.restEnd) A.restEnd += d; if (A.phaseStart) A.phaseStart += d; if (A.timeRun) A.timeRun += d;
  if (A.cardio.wasRunning) { A.cardio.runStart = now(); A.cardio.wasRunning = false; }
  A.pausedAt = null; A.lastTick = now(); save(); drawWO();
}
function captureCardioInputs() {
  if (!A || A.phase !== 'cardio') return;
  for (const k of ['dist', 'speed', 'res']) { const el = $('#cd-' + k); if (el) { let v = num(el.value); if (v != null && k === 'dist') v = +U.toKm(v).toFixed(3); if (v != null && k === 'speed' && U.lb) v = +(v * 1.60934).toFixed(2); A.cardio[k] = v; } }
}
function swapSheet() {
  const L = curLog(), ex = G.EXM[L.id], orig = G.EXM[L.from || L.id];
  const ids = [...new Set([...orig.alt, ...ex.alt, ...(L.from ? [L.from] : [])])].filter(id => id !== L.id);
  const zones = A.plan.zones || [];
  sheet(`<h2>Cambiar ejercicio</h2>
  <div class="list">${ids.map(id => { const e = G.EXM[id], bad = e.z.some(z => zones.includes(z)), noEq = S.profile.equipment[e.e] === false; return `<button class="row between" style="width:100%;text-align:left" data-act="doSwap" data-id="${id}"><div class="row" style="gap:12px"><div style="width:56px;flex:none;background:var(--s2);border-radius:10px">${G.demoSVG(e.p)}</div><div><b>${esc(e.n)}</b><div class="note">${esc(G.EQ_LABEL[e.e])} · ${esc(e.g)}${bad ? ' · <span class="red">carga una zona con dolor</span>' : ''}${noEq ? ' · <span class="amb">no está en tu equipamiento</span>' : ''}</div></div></div>${I.chev.replace('<svg', '<svg width="20" height="20"')}</button>`; }).join('')}</div>`);
}
function doSwap(id) {
  const L = curLog(), done = L.sets.filter(s => s.done).length;
  const ph = G.phaseFor(A.plan.week), fat = G.fatigue(S.sessions, now(), S.profile.weeklyTarget);
  const rec = G.recommend(id, S.sessions, ph, {now: now(), fatigue: fat.level, regular: true, ready: A.plan.readiness.level});
  const e = G.EXM[id], remaining = L.target.sets - done;
  const nl = mkLog({id, from: L.from || L.id, acc: L.acc, sg: L.sg, tag: L.tag, action: rec.action, reason: rec.reason, rest: L.rest, sets: remaining, lo: e.k === 'time' ? (rec.sec || 30) : (L.target.kind === 'time' ? G.phaseFor(A.plan.week).lo : L.target.lo), hi: e.k === 'time' ? (rec.sec || 30) : (L.target.kind === 'time' ? G.phaseFor(A.plan.week).hi : L.target.hi), kind: e.k, w: rec.w});
  if (done) { L.target.sets = done; L.sets = L.sets.filter(s => s.done); L.done = true; L.rpe = L.rpe ?? 7; A.log.splice(A.ex + 1, 0, nl); A.ex++; }
  else A.log[A.ex] = nl;
  A.set = 0; A.timeRun = null; closeSheet(); save(); drawWO(); toast('Ejercicio cambiado');
}

/* ======================= PROGRESS ======================= */
function vProgress() {
  const t = sub.progress;
  return `<div class="top"><div><h1>Progreso</h1></div></div>
  <div class="seg" style="margin-bottom:14px">${[['logros', 'Logros'], ['cuerpo', 'Cuerpo'], ['historial', 'Historial'], ['stats', 'Datos']].map(([k, l]) => `<button class="${t === k ? 'on' : ''}" data-act="pTab" data-v="${k}">${l}</button>`).join('')}</div>
  ${t === 'logros' ? vAchievements() : t === 'cuerpo' ? vBody() : t === 'historial' ? vHistory() : vStats()}`;
}
function vBody() {
  const b = bodySorted(), last = k => { for (let i = b.length - 1; i >= 0; i--) if (b[i][k] != null) return b[i]; return null; }, first = k => b.find(x => x[k] != null);
  const delta = (k, f, u) => { const a = first(k), z = last(k); if (!z) return '—'; const d = a && a !== z ? z[k] - a[k] : null; return `${f(z[k])} ${u}${d != null ? `<div class="note" style="color:${d <= 0 ? 'var(--lime)' : 'var(--amber)'}">${d > 0 ? '+' : ''}${f(d)} desde el inicio</div>` : ''}`; };
  const photos = b.filter(x => x.photo).slice(-12).reverse();
  return `<button class="btn pri block" style="margin-bottom:12px" data-act="addBody">${I.plus}Nuevo registro</button>
  <div class="grid2">
    <div class="card stat"><small>Peso</small><b style="font-size:22px">${delta('weight', v => U.bw(v), U.wu())}</b></div>
    <div class="card stat"><small>Perímetro abdominal</small><b style="font-size:22px">${delta('waist', v => U.len(v), U.lu())}</b></div>
    <div class="card stat"><small>FC en reposo</small><b style="font-size:22px">${last('hr') ? last('hr').hr + ' ppm' : '—'}</b></div>
    <div class="card stat"><small>Energía · sueño</small><b style="font-size:22px">${last('energy') ? last('energy').energy : '—'} · ${last('sleep') ? last('sleep').sleep : '—'}</b><small>de 5</small></div>
  </div>
  <p class="note" style="margin:0 0 12px">Mira la tendencia, no el día a día.</p>
  <div class="seg" style="margin-bottom:12px">${[['sem', 'Semanal'], ['mes', 'Mensual'], ['todo', 'Registros']].map(([k, l]) => `<button class="${sub.bodyRange === k ? 'on' : ''}" data-act="bRange" data-v="${k}">${l}</button>`).join('')}</div>
  <section class="card"><h3>Peso <span>${U.wu()}</span></h3><div id="cW"></div></section>
  <section class="card"><h3>Perímetro abdominal <span>${U.lu()}</span></h3><div id="cWa"></div></section>
  <section class="card"><h3>Frecuencia cardíaca en reposo <span>ppm</span></h3><div id="cHr"></div></section>
  <section class="card"><h3>Energía y sueño <span>1–5</span></h3><div id="cEn"></div><div id="cSl"></div></section>
  <section class="card"><h3>Fotos de evolución <span>${b.filter(x => x.photo).length}</span></h3>${photos.length ? `<div class="grid3" id="photos">${photos.map(p => `<button data-act="photo" data-id="${p.id}" style="aspect-ratio:3/4;border-radius:12px;overflow:hidden;background:var(--s2);position:relative"><img data-ph="${p.photo}" alt="Foto ${fdate(p.date)}" style="width:100%;height:100%;object-fit:cover"><span style="position:absolute;left:6px;bottom:6px;font-size:11px;font-weight:700;background:rgba(0,0,0,.6);padding:2px 6px;border-radius:6px">${fdate(p.date)}</span></button>`).join('')}</div>` : '<div class="empty">Añade una foto en un registro para comparar tu evolución.</div>'}</section>
  <section class="card"><h3>Registros</h3>${b.length ? `<div class="list">${[...b].reverse().map(x => `<button class="row between" style="width:100%;text-align:left" data-act="editBody" data-id="${x.id}"><div><b style="font-size:14px">${fdate(x.date, {weekday:'short', day:'numeric', month:'short', year:'numeric'})}</b><div class="note">${[x.weight != null ? U.bw(x.weight) + ' ' + U.wu() : '', x.waist != null ? U.len(x.waist) + ' ' + U.lu() : '', x.hr ? x.hr + ' ppm' : '', x.energy ? 'energía ' + x.energy : '', x.sleep ? 'sueño ' + x.sleep : '', x.photo ? 'foto' : ''].filter(Boolean).join(' · ')}</div></div>${I.chev.replace('<svg', '<svg width="18" height="18"')}</button>`).join('')}</div>` : '<div class="empty">Sin registros todavía.</div>'}</section>`;
}
function series(key, conv) {
  const b = bodySorted().filter(x => x[key] != null);
  if (sub.bodyRange === 'todo') return b.slice(-20).map(x => ({l: fdate(x.date), v: conv(x[key])}));
  const groups = new Map();
  for (const x of b) { const k = sub.bodyRange === 'sem' ? G.weekStart(x.date) : G.monthKey(x.date); (groups.get(k) || groups.set(k, []).get(k)).push(conv(x[key])); }
  return [...groups.entries()].slice(-12).map(([k, v]) => ({l: sub.bodyRange === 'sem' ? fdate(k) : new Date(k + '-01T12:00').toLocaleDateString('es-ES', {month:'short', year:'2-digit'}), v: v.reduce((a, c) => a + c, 0) / v.length}));
}
after.progress = () => {
  if (sub.progress === 'cuerpo') {
    lineChart($('#cW'), series('weight', v => U.lb ? v * 2.20462 : v), {unit: U.wu(), id: 'w', fmt: v => v.toFixed(1)});
    lineChart($('#cWa'), series('waist', v => U.lb ? v / 2.54 : v), {unit: U.lu(), id: 'wa', color: '#5ac8fa', fmt: v => v.toFixed(1)});
    lineChart($('#cHr'), series('hr', v => v), {unit: 'ppm', id: 'hr', color: '#ff5d52'});
    lineChart($('#cEn'), series('energy', v => v), {id: 'en', color: '#ffb627', h: 120, fmt: v => v.toFixed(1)});
    lineChart($('#cSl'), series('sleep', v => v), {id: 'sl', color: '#9b8cff', h: 120, fmt: v => v.toFixed(1)});
    $$('img[data-ph]').forEach(async img => { const d = await Store.get('ph:' + img.dataset.ph); if (d) img.src = d; });
  }
  if (sub.progress === 'stats') {
    const st = G.strength(S.sessions);
    lineChart($('#cStr'), st.pts.slice(-24).map(x => ({l: fdate(x.t), v: x.idx})), {id: 'st', fmt: v => v.toFixed(0)});
    const logs = G.exLogs(S.sessions, sub.exSel).reverse(), k = G.EXM[sub.exSel].k;
    lineChart($('#cEx'), logs.map(l => ({l: fdate(l.date), v: k === 'time' ? Math.max(...l.sets.filter(x => x.done).map(x => x.r || 0)) : +(U.lb ? Math.max(...l.sets.filter(x => x.done).map(x => x.w || 0)) * 2.20462 : Math.max(...l.sets.filter(x => x.done).map(x => x.w || 0))).toFixed(1)})), {unit: k === 'time' ? 's' : U.wu(), id: 'ex', fmt: v => v.toFixed(1)});
  }
};
function vHistory() {
  const base = sub.calM || (() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1).getTime(); })();
  const d0 = new Date(base), y = d0.getFullYear(), m = d0.getMonth();
  const first = (new Date(y, m, 1).getDay() + 6) % 7, nd = new Date(y, m + 1, 0).getDate();
  const byDay = {}; for (const s of S.sessions) (byDay[G.dayKey(s.date)] ||= []).push(s);
  const tk = G.dayKey(now());
  const cells = Array.from({length: first}, () => '<div></div>').join('') + Array.from({length: nd}, (_, i) => {
    const k = G.dayKey(new Date(y, m, i + 1)), has = byDay[k];
    return `<button data-act="day" data-v="${k}" style="aspect-ratio:1;border-radius:12px;font-weight:700;font-size:14px;${has ? 'background:var(--lime);color:var(--onlime)' : 'background:var(--s2);color:var(--mut)'};${k === tk ? 'outline:2px solid var(--ink);outline-offset:1px' : ''}">${i + 1}</button>`;
  }).join('');
  const inMonth = S.sessions.filter(s => { const d = new Date(s.date); return d.getFullYear() === y && d.getMonth() === m; }).sort((a, b) => b.date - a.date);
  return `<section class="card"><div class="row between" style="margin-bottom:12px"><button class="ib" data-act="cal" data-d="-1" aria-label="Mes anterior">${I.back}</button><b style="text-transform:capitalize">${d0.toLocaleDateString('es-ES', {month:'long', year:'numeric'})}</b><button class="ib" data-act="cal" data-d="1" aria-label="Mes siguiente">${I.chev}</button></div>
  <div style="display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:6px;text-align:center">${['L', 'M', 'X', 'J', 'V', 'S', 'D'].map(x => `<small class="dim" style="font-weight:700">${x}</small>`).join('')}${cells}</div>
  <div class="note" style="margin-top:10px">${inMonth.length} entrenamientos · ${Math.round(inMonth.reduce((a, s) => a + s.dur, 0))} min este mes</div></section>
  <section class="card"><h3>Sesiones del mes</h3>${inMonth.length ? `<div class="list">${inMonth.map(sessRow).join('')}</div>` : '<div class="empty">Sin entrenamientos este mes.</div>'}</section>`;
}
const sessName = s => s.type === 'cardio' ? 'Cardio' : s.type === 'casa' ? (G.CUEVA_DAYS[s.day] ? 'En casa · ' + G.CUEVA_DAYS[s.day].name : 'En casa') : 'Gimnasio';
const sessRow = s => `<button class="row between" style="width:100%;text-align:left" data-act="sess" data-id="${s.id}"><div><b style="font-size:14px;text-transform:capitalize">${fdate(s.date, {weekday:'long', day:'numeric', month:'short'})}</b><div class="note">${sessName(s)} · ${Math.round(s.dur)} min · ${s.exercises.filter(e => !e.skipped).length} ejercicios${s.cardio ? ' · cardio ' + s.cardio.min + '′' : ''}${s.rpe ? ' · esfuerzo ' + s.rpe : ''}</div></div>${I.chev.replace('<svg', '<svg width="18" height="18"')}</button>`;
function sessSheet(id) {
  const s = S.sessions.find(x => x.id === id); if (!s) return;
  sheet(`<h2 style="text-transform:capitalize">${fdate(s.date, {weekday:'long', day:'numeric', month:'long'})}</h2>
  <p class="note" style="margin:0 0 12px">${sessName(s)} · ${fdate(s.date, {hour:'2-digit', minute:'2-digit'})} · ${Math.round(s.dur)} min de ${s.planned} previstos · fase ${s.phase}${s.check ? ` · energía ${s.check.energy}/5 · sueño ${s.check.sleep}/5` : ''}</p>
  <div class="list" style="margin-bottom:14px">${s.exercises.map(e => `<div><div class="row between"><b>${esc(G.EXM[e.id]?.n || e.id)}</b>${e.pain ? '<span class="pill r">dolor</span>' : e.skipped ? '<span class="pill">omitido</span>' : e.rpe ? `<span class="pill">RPE ${e.rpe}</span>` : ''}</div><div class="note">${e.sets.filter(x => x.done).map(x => e.target.kind === 'time' ? x.r + ' s' : (x.w != null ? U.w(x.w) + ' ' + U.wu() + ' × ' : '') + x.r).join(' · ') || '—'}</div></div>`).join('')}
  ${s.cardio ? `<div><b>${esc(G.EXM[s.cardio.machine].n)}</b><div class="note">${s.cardio.min} min${s.cardio.dist ? ' · ' + U.dist(s.cardio.dist) + ' ' + U.du() : ''}${s.cardio.speed ? ' · ' + (U.lb ? (s.cardio.speed / 1.60934).toFixed(1) + ' mph' : s.cardio.speed + ' km/h') : ''}${s.cardio.res ? ' · nivel ' + s.cardio.res : ''}${s.cardio.rpe ? ' · RPE ' + s.cardio.rpe : ''}</div></div>` : ''}</div>
  ${s.notes ? `<div class="card" style="background:var(--s2)"><div class="note">${esc(s.notes)}</div></div>` : ''}
  <button class="btn dan block" data-act="delSess" data-id="${s.id}">Eliminar sesión</button>`);
}
function vStats() {
  const all = sorted(), total = all.reduce((a, s) => a + s.dur, 0);
  const strengthMin = all.reduce((a, s) => a + Math.max(0, s.dur - (s.cardio?.min || 0)), 0), cardioMin = all.reduce((a, s) => a + (s.cardio?.min || 0), 0);
  const weeks = Array.from({length: 8}, (_, i) => { const ws = G.weekStart(now()) - (7 - i) * 7 * G.DAY, n = S.sessions.filter(s => s.date >= ws && s.date < ws + 7 * G.DAY).length; return {l: fdate(ws), v: n, t: n, dim: n < target()}; });
  const regular = weeks.filter(w => w.v >= target()).length;
  const mk = off => { const d = new Date(); const a = new Date(d.getFullYear(), d.getMonth() + off, 1).getTime(), b = new Date(d.getFullYear(), d.getMonth() + off + 1, 1).getTime(); const l = S.sessions.filter(s => s.date >= a && s.date < b); return {n: l.length, min: l.reduce((x, s) => x + s.dur, 0), vol: l.reduce((x, s) => x + G.volume(s), 0), card: l.reduce((x, s) => x + (s.cardio?.min || 0), 0)}; };
  const cur = mk(0), prev = mk(-1);
  const cmp = (l, a, b, f = v => Math.round(v)) => `<div class="row between" style="padding:6px 0"><span class="mut">${l}</span><span><b>${f(a)}</b> <span class="note">vs ${f(b)}</span> ${b ? `<span class="pill ${a >= b ? 'l' : 'a'}">${a >= b ? '+' : ''}${Math.round((a - b) / b * 100)}%</span>` : ''}</span></div>`;
  const pr = G.records(S.sessions);
  const exIds = Object.keys(pr);
  if (!exIds.includes(sub.exSel) && exIds.length) sub.exSel = exIds[0];
  const logs = G.exLogs(S.sessions, sub.exSel);
  return `${strengthDetail()}<div class="grid2">
    <div class="card stat"><small>Tiempo total</small><b>${Math.floor(total / 60)}h ${Math.round(total % 60)}′</b></div>
    <div class="card stat"><small>Sesiones</small><b>${all.length}</b></div>
    <div class="card stat"><small>Minutos de fuerza</small><b>${Math.round(strengthMin)}</b></div>
    <div class="card stat"><small>Minutos de cardio</small><b>${Math.round(cardioMin)}</b></div></div>
  <section class="card"><h3>Regularidad semanal <span>${regular}/8 semanas con objetivo (${target()})</span></h3>${bars(weeks)}</section>
  <section class="card"><h3>Comparativa mensual <span>este mes vs anterior</span></h3>${cmp('Entrenamientos', cur.n, prev.n)}${cmp('Minutos', cur.min, prev.min)}${cmp('Minutos de cardio', cur.card, prev.card)}${cmp('Volumen (' + U.wu() + ')', U.lb ? cur.vol * 2.20462 : cur.vol, U.lb ? prev.vol * 2.20462 : prev.vol)}</section>
  <section class="card"><h3>Evolución de cargas</h3>${exIds.length ? `<select id="exSel" style="margin-bottom:10px">${exIds.map(id => `<option value="${id}" ${id === sub.exSel ? 'selected' : ''}>${esc(G.EXM[id].n)}</option>`).join('')}</select><div id="cEx"></div>
    <div class="list" style="margin-top:10px">${logs.slice(0, 8).map(l => `<div class="row between"><span class="mut" style="font-size:14px">${fdate(l.date, {day:'numeric', month:'short', year:'2-digit'})}</span><span style="font-size:14px;text-align:right">${l.sets.filter(x => x.done).map(x => l.target.kind === 'time' ? x.r + 's' : (x.w != null ? U.w(x.w) + '×' : '') + x.r).join(' · ')}${l.rpe ? ` <span class="pill">RPE ${l.rpe}</span>` : ''}</span></div>`).join('')}</div>` : '<div class="empty">Completa un entrenamiento para ver tus cargas.</div>'}</section>
  <section class="card"><h3>Récords personales</h3>${exIds.length ? `<div class="list">${exIds.map(id => { const r = pr[id]; return `<div class="row between"><span style="font-size:14px">${esc(G.EXM[id].n)}</span><span style="text-align:right"><b>${r.kind === 'time' ? r.r + ' s' : U.w(r.w) + ' ' + U.wu() + ' × ' + r.r}</b>${r.kind !== 'time' && r.e1 ? `<div class="note">1RM estimado ${U.w(r.e1)}</div>` : ''}</span></div>`; }).join('')}</div>` : '<div class="empty">Tus récords aparecerán aquí.</div>'}</section>`;
}

/* ---------- Body form ---------- */
function bodySheet(id) {
  const x = id ? S.body.find(b => b.id === id) : null;
  const today = G.dayKey(now());
  const lastB = bodySorted().slice(-1)[0];
  sheet(`<h2>${x ? 'Editar registro' : 'Nuevo registro'}</h2>
  <form id="bf">
  <label class="f"><span>Fecha</span><input type="date" id="b-date" value="${x ? G.dayKey(x.date) : today}" max="${today}"></label>
  <label class="f"><span>Peso</span>${nstep('b-weight', x?.weight != null ? (U.lb ? x.weight * 2.20462 : x.weight) : '', {step: U.lb ? 0.2 : 0.1, min: U.lb ? 60 : 30, max: U.lb ? 600 : 300, unit: U.wu(), dec: 1, start: (U.lb ? 2.20462 : 1) * (lastB?.weight ?? S.profile.weightStart ?? 80)})}</label>
  <label class="f"><span>Cintura</span>${nstep('b-waist', x?.waist != null ? (U.lb ? x.waist / 2.54 : x.waist) : '', {step: 0.5, min: 20, max: 200, unit: U.lu(), dec: 1, start: (() => { const w = bodySorted().filter(b => b.waist != null).pop()?.waist ?? 100; return U.lb ? w / 2.54 : w; })()})}</label>
  <label class="f"><span>Pulso en reposo</span>${nstep('b-hr', x?.hr ?? '', {step: 1, min: 30, max: 200, unit: 'ppm', start: bodySorted().filter(b => b.hr).pop()?.hr ?? 70})}</label>
  <label class="f"><span>Energía</span>${moodPick('b-energy', x?.energy ?? null)}</label>
  <label class="f"><span>Sueño</span>${moodPick('b-sleep', x?.sleep ?? null)}</label>
  <label class="photobtn">${ti('camera', 24)}<span>Foto</span><input type="file" id="b-photo" accept="image/*"></label>
  <div id="b-prev" style="margin-bottom:12px"></div>
  <button class="btn pri xl block" type="submit">Guardar</button>
  ${x ? `<button class="btn dan block" type="button" style="margin-top:8px" data-act="delBody" data-id="${x.id}">Eliminar registro</button>` : ''}
  </form>`, el => {
    let photoData = null;
    if (x?.photo) Store.get('ph:' + x.photo).then(d => { if (d) $('#b-prev').innerHTML = `<img src="${d}" alt="Foto actual" style="max-height:160px;border-radius:12px">`; });
    $('#b-photo', el).addEventListener('change', async e => {
      const f = e.target.files[0]; if (!f) return;
      try { photoData = await shrink(f); $('#b-prev').innerHTML = `<img src="${photoData}" alt="Vista previa" style="max-height:160px;border-radius:12px">`; } catch { toast('No se pudo leer la imagen'); }
    });
    $('#bf', el).addEventListener('submit', async e => {
      e.preventDefault();
      const dv = $('#b-date').value, dt = dv ? new Date(dv + 'T12:00').getTime() : now();
      const w = num($('#b-weight').value), wa = num($('#b-waist').value), hr = num($('#b-hr').value), en = num($('#b-energy').value), sl = num($('#b-sleep').value);
      if ([w, wa, hr, en, sl].every(v => v == null) && !photoData && !x?.photo) { toast('Introduce al menos un dato'); return; }
      if (w != null && (U.toKg(w) < 30 || U.toKg(w) > 300)) { toast('Revisa el peso'); return; }
      const rec = x || {id: uid()};
      Object.assign(rec, {date: dt, weight: w != null ? +U.toKg(w).toFixed(2) : null, waist: wa != null ? +U.toCm(wa).toFixed(1) : null, hr: hr != null ? Math.round(hr) : null, energy: en, sleep: sl});
      if (photoData) { const pid = rec.photo || uid(); await Store.set('ph:' + pid, photoData); rec.photo = pid; }
      const xpBefore = game().xp;
      if (!x) S.body.push(rec);
      save(true); closeSheet(); render(); celebrateDiff(xpBefore, 'Registro guardado', true);
    });
  });
}
function shrink(file) {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => { const img = new Image(); img.onload = () => { const s = Math.min(1, 1000 / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); res(c.toDataURL('image/jpeg', 0.8)); }; img.onerror = rej; img.src = r.result; };
    r.onerror = rej; r.readAsDataURL(file);
  });
}

/* ======================= LIBRARY ======================= */
const LIB_IC = {
  Todos:'<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>',
  Pecho:'<path d="M4 7c3-2 6-2 8 0 2-2 5-2 8 0v5c-2 3-5 3-8 1-3 2-6 2-8-1z"/><path d="M12 7v6"/>',
  Espalda:'<path d="M5 4h14l-3.5 16h-7z"/><path d="M12 6v12"/>',
  Piernas:'<path d="M8 3v8l-2 10M16 3v8l2 10M8 11h8M8 3h8"/>',
  Hombros:'<circle cx="12" cy="6" r="2.5"/><path d="M3 18c0-5 3-8 6-8h6c3 0 6 3 6 8"/>',
  'Glúteos':'<path d="M4 7c0 7 3 11 8 11s8-4 8-11"/><path d="M12 9v9M4 7h16"/>',
  Brazos:'<path d="M4 19h7c4 0 7-3 7-7V7l-3-3-2 3 2 2v3c-2 0-4 1-5 3H4"/>',
  Core:'<rect x="7" y="3" width="10" height="18" rx="3"/><path d="M7 9h10M7 15h10M12 3v18"/>',
  Cardio:'<path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z"/><path d="M6 12h3l1.5-2.5 2 4 1.5-1.5h4"/>',
  maquina:'<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h8"/>',
  polea:'<circle cx="12" cy="6" r="3"/><path d="M12 9v8M9 21h6l-1-4h-4z"/>',
  mancuerna:'<path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11"/>',
  peso:'<circle cx="12" cy="5" r="2.5"/><path d="M12 8v7M7 11l5-2 5 2M9 21l3-6 3 6"/>',
  cardio:'<path d="M3 12h4l2-5 4 10 2-5h6"/>',
  d0:'<path d="M5 19V9M12 19V5M19 19V12"/>',
  d1:'<path d="M6 19v-5"/><path d="M12 19V9M18 19V4" opacity=".25"/>',
  d2:'<path d="M6 19v-5M12 19V9"/><path d="M18 19V4" opacity=".25"/>'
};
const LMAP = {Todos:'layout-grid', Brazos:'hand-rock', Cardio:'heartbeat', Core:'body-scan', Espalda:'stretching-2', 'Glúteos':'stairs-up', Hombros:'gymnastics', Pecho:'shirt-sport', Piernas:'run', maquina:'armchair', polea:'weight', mancuerna:'dumbbell', barra:'barbell', peso:'stretching', cardio:'treadmill', d0:'antenna-bars-5', d1:'antenna-bars-2', d2:'antenna-bars-3'};
const libIco = (k, sz = 26) => ti(LMAP[k] || 'layout-grid', sz);
const norm = t => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const byName = (a, b) => a.n.localeCompare(b.n, 'es', {sensitivity: 'base'});
function libFiltered() {
  const q = norm(sub.libQ.trim());
  return G.EX.filter(e => (sub.libG === 'Todos' || e.g === sub.libG) && (sub.libE === 'Todos' || e.e === sub.libE) && (!sub.libD || e.d === sub.libD) && (!q || norm(e.n + ' ' + e.m + ' ' + e.g).includes(q))).sort(byName);
}
function vLibrary() {
  const groups = ['Todos', ...[...new Set(G.EX.map(e => e.g))].sort((a, b) => a.localeCompare(b, 'es'))];
  const eqs = ['Todos', ...Object.keys(G.EQ_LABEL).sort((a, b) => G.EQ_LABEL[a].localeCompare(G.EQ_LABEL[b], 'es'))];
  const tile = (act, v, ico, label, on) => `<button class="itile ${on ? 'on' : ''}" data-act="${act}" data-v="${esc(v)}" aria-pressed="${on}" title="${esc(label)}"><span>${libIco(ico)}</span><small>${esc(label)}</small></button>`;
  const all = [...G.EX].sort(byName);
  return `<div class="top"><div><h1>Ejercicios</h1></div></div>
  <select id="exPick" aria-label="Ir a un ejercicio" style="margin-bottom:10px"><option value="">Todos los ejercicios A–Z</option>${all.map(e => `<option value="${e.id}">${esc(e.n)}</option>`).join('')}</select>
  <input id="libQ" type="search" placeholder="Buscar" value="${esc(sub.libQ)}" style="margin-bottom:14px">
  <div class="isec">Músculo</div>
  <div class="itiles">${groups.map(g => tile('libG', g, g, g, sub.libG === g)).join('')}</div>
  <div class="isec">Material</div>
  <div class="itiles">${eqs.map(g => tile('libE', g, g === 'Todos' ? 'Todos' : g, g === 'Todos' ? 'Todo' : G.EQ_LABEL[g], sub.libE === g)).join('')}</div>
  <div class="isec">Nivel</div>
  <div class="itiles">${[[0, 'd0', 'Todos'], [1, 'd1', 'Básico'], [2, 'd2', 'Intermedio']].map(([v, i, l]) => tile('libD', v, i, l, sub.libD === v)).join('')}</div>
  <div id="libList">${libList(libFiltered())}</div>`;
}
const libList = list => {
  if (!list.length) return '<div class="empty">Ningún ejercicio coincide.</div>';
  let last = '';
  return `<div class="card"><div class="list">${list.map(e => {
    const L = norm(e.n[0]).toUpperCase(), head = L !== last ? (last = L, `<div class="alpha">${L}</div>`) : '';
    return `${head}<button class="row between" style="width:100%;text-align:left" data-act="exInfo" data-id="${e.id}"><div class="row" style="gap:12px"><div style="width:58px;flex:none;background:var(--s2);border-radius:12px;padding:2px">${G.demoSVG(e.p)}</div><div><b style="font-size:15px">${esc(e.n)}</b><div class="note">${esc(e.g)}</div></div></div>${I.chev.replace('<svg', '<svg width="18" height="18"')}</button>`;
  }).join('')}</div></div>`;
};
function exSheet(id) {
  const e = G.EXM[id]; if (!e) return;
  const logs = G.exLogs(S.sessions, id), pr = G.records(S.sessions)[id];
  sheet(`<h2>${esc(e.n)}</h2>
  <div class="row wrap" style="gap:6px"><span class="pill l">${esc(e.g)}</span><span class="pill">${esc(G.EQ_LABEL[e.e])}</span><span class="pill">${G.DIFF[e.d]}</span>${e.z.length ? `<span class="pill a">Cuidado: ${e.z.map(z => G.ZONES[z]).join(', ')}</span>` : ''}</div>
  <div class="anim">${G.demoSVG(e.p)}</div>
  <p style="margin:0 0 14px"><b>Músculos:</b> <span class="mut">${esc(e.m)}</span></p>
  <h3 style="font-size:16px;margin-bottom:8px">Técnica</h3><ol style="margin:0 0 14px;padding-left:20px;line-height:1.55">${e.t.map(x => `<li>${esc(x)}</li>`).join('')}</ol>
  <h3 style="font-size:16px;margin-bottom:8px">Errores habituales</h3><ul style="margin:0 0 14px;padding-left:20px;line-height:1.55;color:#e8b8b4">${e.x.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
  ${e.k !== 'cardio' ? `<h3 style="font-size:16px;margin-bottom:8px">Series y repeticiones</h3><p class="note" style="margin:0 0 14px">Según la fase: ${G.PHASES.map(p => `${p.weeks}: ${p.sets}×${e.k === 'time' ? p.plank + ' s' : p.lo + '–' + p.hi}`).join(' · ')}.</p>` : ''}
  <h3 style="font-size:16px;margin-bottom:8px">Si está ocupado</h3><div class="row wrap" style="gap:8px;margin-bottom:14px">${e.alt.map(a => `<button class="chip" data-act="exInfo" data-id="${a}">${esc(G.EXM[a].n)}</button>`).join('')}</div>
  ${logs.length ? `<h3 style="font-size:16px;margin-bottom:8px">Tu historial ${pr ? `<span>récord ${pr.kind === 'time' ? pr.r + ' s' : U.w(pr.w) + ' ' + U.wu() + ' × ' + pr.r}</span>` : ''}</h3><div class="list">${logs.slice(0, 6).map(l => `<div class="row between"><span class="mut" style="font-size:14px">${fdate(l.date)}</span><span style="font-size:14px">${l.sets.filter(x => x.done).map(x => l.target.kind === 'time' ? x.r + 's' : (x.w != null ? U.w(x.w) + '×' : '') + x.r).join(' · ')}</span></div>`).join('')}</div>` : ''}`);
}

/* ======================= PROFILE ======================= */
function vProfile() {
  const p = S.profile;
  const ch = (k, v, l, on) => `<button class="chip ${on ? 'on' : ''}" data-act="pf" data-k="${k}" data-v="${v}">${l}</button>`;
  return `<div class="top"><div><h1>Perfil</h1></div></div>
  <section class="card"><h3>Tema</h3><div class="grid3">${Object.entries(THEMES).map(([k, t]) => `<button class="themec ${(p.theme || 'lima') === k ? 'on' : ''}" data-act="theme" data-v="${k}" style="background:${t.bg};border-color:${(p.theme || 'lima') === k ? t.a : t.s};font-family:${t.f},system-ui"><span style="display:flex;gap:5px;margin-bottom:10px"><i style="background:${t.a}"></i><i style="background:${t.s}"></i><i style="background:${t.ink}"></i></span><b style="color:${t.ink}">${t.n}</b><span class="tbtn" style="background:${t.a};color:${k === 'lima' ? '#0b0b0c' : '#fff'}">Aa</span></button>`).join('')}</div></section>
  <button class="btn block" data-act="retest" style="margin-bottom:12px">${ti('target-arrow', 22)}Repetir test y rehacer plan</button>
  <section class="card"><h3>Datos personales</h3>
    <label class="f"><span>Nombre</span><input id="p-name" value="${esc(p.name)}" placeholder="Tu nombre" autocomplete="given-name"></label>
    <label class="f"><span>Edad</span>${nstep('p-age', p.age, {min: 14, max: 99, unit: 'años'})}</label>
    <label class="f"><span>Altura</span>${nstep('p-height', p.height, {min: 120, max: 230, unit: 'cm'})}</label>
    
  </section>
  <section class="card"><h3>Entrenamiento</h3>
    <label class="f"><span>Duración preferida</span><div class="seg">${[20, 30, 45, 60].map(m => `<button class="${p.duration === m ? 'on' : ''}" data-act="pf" data-k="duration" data-v="${m}">${m}′</button>`).join('')}</div></label>
    <label class="f"><span>Objetivo semanal de sesiones</span><div class="seg">${[2, 3, 4, 5, 6].map(m => `<button class="${p.weeklyTarget === m ? 'on' : ''}" data-act="pf" data-k="weeklyTarget" data-v="${m}">${m}</button>`).join('')}</div></label>
    <label class="f"><span>Días preferentes (orientativos, no obligatorios)</span><div class="row" style="gap:6px">${['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((d, i) => `<button class="chip ${p.days.includes(i) ? 'on' : ''}" style="flex:1;justify-content:center;padding:0" data-act="pf" data-k="days" data-v="${i}">${d}</button>`).join('')}</div></label>
  </section>
  <section class="card"><h3>Equipamiento disponible</h3><div class="row wrap" style="gap:8px">${Object.entries(G.EQ_LABEL).map(([k, l]) => ch('equipment', k, l, p.equipment[k] !== false)).join('')}</div></section>
  <section class="card"><h3>Lesiones o limitaciones</h3><div class="row wrap" style="gap:8px">${Object.entries(G.ZONES).map(([k, l]) => ch('limits', k, l, p.limits.includes(k))).join('')}</div><p class="note" style="margin:10px 0 0">Se sustituyen automáticamente.</p></section>
  <section class="card"><h3>Unidades, sonidos y avisos</h3>
    <label class="f"><span>Unidades</span><div class="seg"><button class="${p.units === 'kg' ? 'on' : ''}" data-act="pf" data-k="units" data-v="kg">kg · cm · km</button><button class="${p.units === 'lb' ? 'on' : ''}" data-act="pf" data-k="units" data-v="lb">lb · in · mi</button></div></label>
    ${[['sound', 'Avisos sonoros'], ['vibrate', 'Vibración'], ['notify', 'Notificación al terminar el descanso']].map(([k, l]) => `<div class="row between" style="padding:8px 0"><span>${l}</span><button class="chip ${p[k] ? 'on' : ''}" data-act="pf" data-k="${k}" data-v="t" style="min-width:64px;justify-content:center">${p[k] ? 'Sí' : 'No'}</button></div>`).join('')}
    <button class="btn ghost block" style="margin-top:6px" data-act="testBeep">Probar aviso</button>
  </section>
  <section class="card"><h3>Datos <span>${esc(Store.kind)}</span></h3>
    <p class="note" style="margin:0 0 12px">Solo en este dispositivo.</p>
    <div class="grid2"><button class="btn" data-act="export">Exportar</button><button class="btn" data-act="import">Importar</button></div>
    <button class="btn ghost block" style="margin-top:8px" data-act="resetProg">Reiniciar fase de 8 semanas</button>
    <button class="btn dan block" style="margin-top:8px" data-act="wipe">Borrar todos los datos</button>
  </section>
  <p class="note" style="text-align:center">Orientativo · no sustituye consejo médico</p>`;
}
after.profile = () => {
  const bind = (id, k, f) => { const el = $('#' + id); el && el.addEventListener('change', () => { const v = f(el.value); S.profile[k] = v; save(); toast('Guardado'); if (k === 'weightStart' || k === 'height') render(); }); };
  bind('p-name', 'name', v => v.trim().slice(0, 40));
  bind('p-age', 'age', v => num(v));
  bind('p-height', 'height', v => num(v));
};
async function exportData() {
  const photos = {};
  for (const k of await Store.keys()) if (String(k).startsWith('ph:')) photos[k] = await Store.get(k);
  const data = JSON.stringify({app: 'gym-progress', exported: new Date().toISOString(), ...S, active: null, photos});
  const name = `beast-mode-${G.dayKey(now())}.json`;
  sheet(`<h2>Exportar datos</h2><p class="note" style="margin:0 0 12px">${S.sessions.length} sesiones, ${S.body.length} registros corporales y ${Object.keys(photos).length} fotos · ${(data.length / 1024).toFixed(0)} KB.</p>
  <button class="btn pri xl block" data-act="dl">Descargar archivo</button>
  <button class="btn block" style="margin-top:8px" data-act="copyJson">Copiar al portapapeles</button>
  <p class="note" style="margin:10px 0 0">Si no se descarga, usa Copiar.</p>`, el => {
    el.querySelector('[data-act="dl"]').addEventListener('click', e => { e.stopPropagation(); try { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], {type: 'application/json'})); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); toast('Si no se descarga, usa Copiar'); } catch { toast('Descarga bloqueada: usa Copiar'); } });
    el.querySelector('[data-act="copyJson"]').addEventListener('click', async e => { e.stopPropagation(); try { await navigator.clipboard.writeText(data); toast('Copiado'); } catch { toast('No se pudo copiar'); } });
  });
}
function importSheet() {
  sheet(`<h2>Importar datos</h2><p class="note" style="margin:0 0 12px">Sustituye los datos actuales por los de la copia.</p>
  <label class="f"><span>Archivo .json</span><input type="file" id="imp-f" accept="application/json,.json" style="padding:10px"></label>
  <label class="f"><span>…o pega el contenido</span><textarea id="imp-t" rows="4" placeholder='{"app":"gym-progress",…}'></textarea></label>
  <button class="btn pri xl block" data-act="doImport">Importar</button>`, el => {
    $('#imp-f', el).addEventListener('change', async e => { const f = e.target.files[0]; if (f) $('#imp-t').value = await f.text(); });
  });
}
async function doImport() {
  let d;
  try { d = JSON.parse($('#imp-t').value); } catch { toast('El contenido no es JSON válido'); return; }
  if (!d || (d.app !== 'gym-progress' && !Array.isArray(d.sessions))) { toast('No parece una copia de la app'); return; }
  if (!await confirmDlg(`Se importarán ${d.sessions?.length || 0} sesiones y ${d.body?.length || 0} registros. Los datos actuales se sustituirán.`, 'Importar', true)) return;
  for (const k of await Store.keys()) if (String(k).startsWith('ph:')) await Store.del(k);
  for (const [k, v] of Object.entries(d.photos || {})) if (k.startsWith('ph:') && typeof v === 'string' && v.startsWith('data:image/')) await Store.set(k, v);
  S = normalize(d); applyTheme(S.profile.theme); S.active = null; GS = null; syncSeen(); await save(true); closeSheet(); toast('Datos importados'); render();
}


/* ======================= GAME UI & FX ======================= */
let GS = null;
const game = () => GS || (GS = GM.compute(S, now()));
const BI = {
  spark:'<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/>',
  bolt:'<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
  crown:'<path d="M3 8l4 4 5-7 5 7 4-4-2 11H5z"/>',
  flame:'<path d="M12 3c1 4 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5.3 2 1.5 3 2.5 3C11 9 11 6 12 3z"/>',
  target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>',
  flag:'<path d="M5 21V4h11l-2 4 2 4H5"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  heart:'<path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z"/>',
  trophy:'<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 20h8"/>',
  weight:'<path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11"/>',
  down:'<path d="M12 4v14M6 12l6 6 6-6"/>',
  ruler:'<path d="M3 15 15 3l6 6L9 21zM7 11l2 2M10 8l2 2M13 5l2 2"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon:'<path d="M20 14A8 8 0 1 1 10 4a6 6 0 0 0 10 10z"/>',
  star:'<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
  return:'<path d="M9 14 4 9l5-5M4 9h11a5 5 0 0 1 0 10h-3"/>',
  camera:'<path d="M4 7h4l2-3h4l2 3h4v12H4z"/><circle cx="12" cy="13" r="3.5"/>',
  chart:'<path d="M3 20h18M6 16l4-5 4 3 5-7"/>',
  medal:'<circle cx="12" cy="15" r="5"/><path d="M8 3l4 7 4-7"/>'
};
const GMAP = {spark:'sparkles', down:'arrow-down', ruler:'ruler-measure', return:'arrow-back-up', chart:'chart-line'};
const glyph = (k, sz = 22) => ti(GMAP[k] || k, sz);
const fmtN = v => Math.round(v).toLocaleString('es-ES');

/* ---- count-up numbers & animated rings ---- */
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
function countUp(root = document) {
  $$('[data-count]', root).forEach(el => {
    const to = +el.dataset.count, from = +(el.dataset.from || 0), dec = +(el.dataset.dec || 0), suf = el.dataset.suf || '';
    const f = v => v.toLocaleString('es-ES', {minimumFractionDigits: dec, maximumFractionDigits: dec}) + suf;
    if (reduce() || to === from) { el.textContent = f(to); return; }
    const t0 = performance.now(), dur = +(el.dataset.dur || 900);
    const step = t => { const k = Math.min(1, (t - t0) / dur), e = 1 - (1 - k) ** 3; el.textContent = f(from + (to - from) * e); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  });
}
const ring = (pct, size, stroke, col, inner) => { const r = (size - stroke) / 2, C = 2 * Math.PI * r; return `<div style="position:relative;width:${size}px;height:${size}px;flex:none"><svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" style="transform:rotate(-90deg)"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" style="stroke:var(--s3)" stroke-width="${stroke}"/><circle class="ringp" style="--c:${C};stroke:${col}" cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke-width="${stroke}" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - Math.min(1, pct))}"/></svg><div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;flex-direction:column">${inner || ''}</div></div>`; };

/* ---- confetti & sounds ---- */
function confetti(n = 140, y0 = 0.35) {
  if (reduce()) return;
  const c = document.createElement('canvas'); c.className = 'confetti'; document.body.appendChild(c);
  const dpr = Math.min(2, devicePixelRatio || 1), W = innerWidth, H = innerHeight; c.width = W * dpr; c.height = H * dpr;
  const x = c.getContext('2d'); x.scale(dpr, dpr);
  const cols = [cssv('--lime'), cssv('--ink'), '#ffb627', cssv('--blue'), cssv('--lime2')];
  const P = Array.from({length: n}, () => ({x: W / 2 + (Math.random() - .5) * 60, y: H * y0, vx: (Math.random() - .5) * 14, vy: -Math.random() * 15 - 4, r: Math.random() * 6 + 3, a: Math.random() * 6, va: (Math.random() - .5) * .4, c: cols[Math.random() * cols.length | 0], s: Math.random() < .5}));
  const t0 = performance.now();
  const f = t => {
    x.clearRect(0, 0, W, H);
    for (const p of P) { p.vy += .42; p.vx *= .985; p.x += p.vx; p.y += p.vy; p.a += p.va; x.save(); x.translate(p.x, p.y); x.rotate(p.a); x.fillStyle = p.c; p.s ? x.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2) : (x.beginPath(), x.arc(0, 0, p.r / 2.4, 0, 7), x.fill()); x.restore(); }
    if (t - t0 < 2600) requestAnimationFrame(f); else c.remove();
  };
  requestAnimationFrame(f);
}
function chime(kind = 'up') {
  if (!S.profile.sound || !actx) return;
  try {
    const notes = kind === 'up' ? [523, 659, 784, 1047] : kind === 'pr' ? [784, 1175] : [659, 880];
    notes.forEach((fq, i) => { const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime + i * .11; o.type = 'triangle'; o.frequency.value = fq; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.3, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + .35); o.connect(g).connect(actx.destination); o.start(t); o.stop(t + .4); });
  } catch {}
  if (S.profile.vibrate && navigator.vibrate) try { navigator.vibrate([40, 40, 80]); } catch {}
}
function roar() {
  if (S.profile.vibrate && navigator.vibrate) try { navigator.vibrate([70, 40, 140, 40, 260]); } catch {}
  if (!S.profile.sound) return;
  unlockAudio(); if (!actx) return;
  try {
    const t = actx.currentTime, dur = 1.5, out = actx.createGain();
    out.gain.setValueAtTime(0.0001, t); out.gain.exponentialRampToValueAtTime(0.9, t + 0.12); out.gain.setValueAtTime(0.9, t + 0.7); out.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    const comp = actx.createDynamicsCompressor(); out.connect(comp).connect(actx.destination);
    // throaty growl: detuned saws through a distortion curve, pitch rising then falling
    const shaper = actx.createWaveShaper(), curve = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) { const x = i / 512 - 1; curve[i] = Math.tanh(4 * x); }
    shaper.curve = curve;
    const lp = actx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 6;
    lp.frequency.setValueAtTime(250, t); lp.frequency.linearRampToValueAtTime(1300, t + 0.35); lp.frequency.exponentialRampToValueAtTime(200, t + dur);
    shaper.connect(lp).connect(out);
    [0, 7, -5].forEach(det => { const o = actx.createOscillator(); o.type = 'sawtooth'; o.detune.value = det * 10; o.frequency.setValueAtTime(70, t); o.frequency.linearRampToValueAtTime(115, t + 0.3); o.frequency.exponentialRampToValueAtTime(52, t + dur);
      const lfo = actx.createOscillator(), lg = actx.createGain(); lfo.frequency.value = 28; lg.gain.value = 9; lfo.connect(lg).connect(o.frequency); lfo.start(t); lfo.stop(t + dur);
      o.connect(shaper); o.start(t); o.stop(t + dur); });
    // breath noise
    const nb = actx.createBuffer(1, actx.sampleRate * dur, actx.sampleRate), d = nb.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const ns = actx.createBufferSource(), bp = actx.createBiquadFilter(), ng = actx.createGain();
    ns.buffer = nb; bp.type = 'bandpass'; bp.frequency.setValueAtTime(500, t); bp.frequency.linearRampToValueAtTime(1100, t + 0.4); bp.frequency.exponentialRampToValueAtTime(300, t + dur); bp.Q.value = 0.8; ng.gain.value = 0.35;
    ns.connect(bp).connect(ng).connect(out); ns.start(t); ns.stop(t + dur);
  } catch {}
}
function floatXp(txt, anchor) {
  if (reduce()) return;
  const r = anchor ? anchor.getBoundingClientRect() : {left: innerWidth / 2, top: innerHeight / 2, width: 0};
  const el = document.createElement('div'); el.className = 'xpfloat'; el.textContent = txt;
  el.style.left = (r.left + r.width / 2) + 'px'; el.style.top = r.top + 'px';
  document.body.appendChild(el); setTimeout(() => el.remove(), 1300);
}

/* ---- player card, duel, challenges (home) ---- */
function playerCard() {
  const g = game(), lv = g.lv, wk = g.week;
  return `<section class="card player">
    <div class="row" style="gap:16px">
      ${ring(lv.pct, 86, 8, 'var(--lime)', `<small style="font-size:10px;color:var(--mut);font-weight:700;letter-spacing:.04em">NIVEL</small><b style="font-size:30px;font-weight:800;line-height:1" data-count="${lv.level}">${lv.level}</b>`)}
      <div style="flex:1">
        ${S.profile.name ? `<div style="font-size:13px;color:var(--lime);font-weight:700">${esc(lv.title)}</div>` : ''}
        <div style="font-size:22px;font-weight:800;letter-spacing:-.02em">${esc(S.profile.name || lv.title)}</div>
        <div class="bar" style="margin:8px 0 6px"><i style="width:${lv.pct * 100}%"></i></div>
        <div class="note"><b style="color:var(--ink)" data-count="${lv.into}">${fmtN(lv.into)}</b> / ${fmtN(lv.need)} XP</div>
      </div>
    </div>
    <div class="row" style="gap:8px;margin-top:14px">
      <span class="chip2 ${g.streak ? 'hot' : ''}">${glyph('flame', 16)}<span>${g.streak} sem.</span></span>
      <span class="chip2">${glyph('star', 16)}<span>${fmtN(g.xp)} XP</span></span>
    </div></section>`;
}
function challengesCard() {
  const w = game().week;
  return `<section class="card"><h3>Retos de la semana <span>${w.challenges.filter(c => c.done).length}/${w.challenges.length} completados</span></h3>
  <div style="display:grid;gap:10px">${w.challenges.map(c => { const pct = Math.min(1, c.cur / c.n); return `<div class="chal ${c.done ? 'ok' : ''}"><div class="ico">${c.done ? I.check : glyph({ses:'bolt', cardio:'heart', vol:'weight', pr:'trophy', body:'ruler', ritual:'clock', long:'star', mins:'clock'}[c.k], 20)}</div><div style="flex:1"><div class="row between"><b style="font-size:14px">${esc(c.title)}</b><span class="pill ${c.done ? 'l' : ''}">+${c.xp} XP</span></div><div class="bar" style="height:6px;margin:7px 0 4px"><i style="width:${pct * 100}%"></i></div><div class="note">${c.k === 'vol' ? `${fmtN(U.lb ? c.cur * 2.20462 : c.cur)} / ${fmtN(U.lb ? c.n * 2.20462 : c.n)} ${U.wu()}` : `${fmtN(Math.min(c.cur, c.n))} / ${fmtN(c.n)}${c.unit ? ' ' + c.unit : ''}`}</div></div></div>`; }).join('')}</div></section>`;
}

/* ---- motivation & strength ---- */
const PHRASES = {
  start: ['Modo bestia: activado', 'Hoy se entrena. Sin excusas', 'La disciplina gana a la motivación', 'Tu cuerpo se construye hoy', 'Más fuerte que ayer'],
  rest: ['Respira. Recarga. Repite', 'Cada serie te hace más fuerte', 'Controla el peso, no al revés', 'Técnica perfecta, fuerza real', 'Constancia es tu superpoder', 'Un poco más fuerte cada semana', 'Lo estás haciendo'],
  end: ['Hoy has ganado tú', 'Bestia hoy, bestia mañana', 'Otra sesión al bolsillo', 'Más fuerte que ayer', 'Así se construye']
};
const phrase = (k, seed) => PHRASES[k][Math.abs(Math.floor(seed || 0)) % PHRASES[k].length];
function strengthCard() {
  const st = G.strength(S.sessions);
  if (!st.pts.length) return `<section class="card"><h3>Fuerza</h3><div class="row between"><div class="stat"><b style="font-size:40px">100</b></div><span class="note">Tu punto de partida</span></div></section>`;
  const g = st.gain;
  return `<section class="card" data-act="pTab" data-v="stats" style="cursor:pointer"><h3>Fuerza <span>vs. tu inicio</span></h3>
    <div class="row between" style="align-items:flex-end;gap:14px"><div class="stat"><b style="font-size:44px;line-height:1;color:${g >= 0 ? 'var(--lime)' : 'var(--amber)'}">${g >= 0 ? '+' : ''}<span data-count="${Math.round(g)}">${Math.round(g)}</span>%</b></div><div id="strSpark" style="flex:1;max-width:190px"></div></div></section>`;
}
function strengthDetail() {
  const st = G.strength(S.sessions);
  if (!st.pts.length) return '';
  return `<section class="card"><h3>Índice de fuerza <span>inicio = 100</span></h3>
    <div class="stat" style="margin-bottom:6px"><b style="font-size:40px;color:var(--lime)">${Math.round(st.idx)}</b></div>
    <div id="cStr"></div>
    <div class="list" style="margin-top:12px">${st.lifts.map(l => `<div class="row between"><span style="font-size:14px">${esc(G.EXM[l.id].n)}</span><span><b class="${l.pct > 0 ? 'lime' : ''}">${l.pct >= 0 ? '+' : ''}${Math.round(l.pct)}%</b></span></div>`).join('')}</div></section>`;
}
/* ---- how XP works ---- */
function xpInfoSheet() {
  sheet(`<h2>Cómo sumar XP</h2><p class="note" style="margin:0 0 12px">Los récords solo puntúan si el ejercicio no fue «Muy duro» ni hubo dolor: se progresa con margen, nunca al fallo.</p>
  <div class="list note">${[['Sesión completada', '50'], ['Cada serie hecha', '5'], ['Cada minuto de cardio', '1'], ['Récord personal', '25'], ['Calentamiento + vuelta a la calma', '20'], ['Objetivo semanal cumplido', '100'], ['Reto semanal', '20–60'], ['Hito desbloqueado', '50'], ['Meta cumplida', '150'], ['Registro corporal (+foto)', '10 (+15)']].map(([a, b]) => `<div class="row between"><span>${a}</span><b style="color:var(--ink)">+${b}</b></div>`).join('')}</div>`);
}
/* ---- achievements tab (Progreso › Logros) ---- */
function vAchievements() {
  const g = game(), goals = S.profile.goals || [], c = g.counters;
  const unlocked = GM.BADGES.filter(b => g.badges[b.id]).length;
  const goalCards = goals.map(gl => {
    const st = GM.goalState(gl, sorted(), bodySorted(), now()), T = GM.GOAL_TYPES[gl.type];
    const doneAt = g.goalsDone[gl.id];
    const show = v => gl.type === 'peso' ? U.bw(v) + ' ' + U.wu() : gl.type === 'cintura' ? U.len(v) + ' ' + U.lu() : gl.type === 'carga' ? U.w(v) + ' ' + U.wu() : fmtN(v) + ' ' + T.unit;
    let pace = '';
    if (!doneAt && gl.deadline) {
      const daysLeft = Math.ceil((gl.deadline - now()) / G.DAY);
      const total = Math.max(1, (gl.deadline - gl.created) / G.DAY), elapsed = (now() - gl.created) / G.DAY, expected = Math.min(1, elapsed / total);
      pace = daysLeft < 0 ? '<span class="pill r">Plazo vencido</span>' : st.pct >= expected - 0.05 ? `<span class="pill l">En ritmo · ${daysLeft} días</span>` : `<span class="pill a">Por detrás · ${daysLeft} días</span>`;
    }
    return `<div class="goal ${doneAt ? 'ok' : ''}">${ring(st.pct, 64, 7, doneAt ? 'var(--lime)' : 'var(--ink)', `<b style="font-size:15px">${Math.round(st.pct * 100)}%</b>`)}
      <div style="flex:1"><div class="row between" style="gap:8px"><b style="font-size:15px">${esc(gl.type === 'carga' ? (G.EXM[gl.ex]?.n || 'Carga') : T.n)}</b><button class="ib sm" data-act="delGoal" data-id="${gl.id}" aria-label="Eliminar meta">${I.x}</button></div>
      <div class="note">Objetivo <b style="color:var(--ink)">${show(gl.target)}</b> · ahora ${st.cur != null ? show(st.cur) : '—'}</div>
      <div style="margin-top:6px">${doneAt ? `<span class="pill l">Conseguida el ${fdate(doneAt)} · +150 XP</span>` : pace}</div></div></div>`;
  }).join('');
  const sortedB = [...GM.BADGES].sort((a, b) => (g.badges[b.id] ? 1 : 0) - (g.badges[a.id] ? 1 : 0) || (g.badges[b.id] || 0) - (g.badges[a.id] || 0));
  return `<section class="card"><h3>Metas <span>${Object.keys(g.goalsDone).length}/${goals.length} cumplidas</span></h3>
    ${goals.length ? `<div style="display:grid;gap:10px">${goalCards}</div>` : ''}
    <div class="grid2" style="margin-top:12px"><button class="btn pri" data-act="addGoal">${I.plus}Nueva meta</button>${goals.length ? '<button class="btn ghost" data-act="xpInfo">Cómo sumar XP</button>' : '<button class="btn ghost" data-act="suggestGoals">Sugerir metas</button>'}</div></section>
  <section class="card"><h3>Hitos <span>${unlocked}/${GM.BADGES.length}</span></h3>
    <div class="bar" style="margin-bottom:14px"><i style="width:${unlocked / GM.BADGES.length * 100}%"></i></div>
    <div class="badges">${sortedB.map(b => { const t = g.badges[b.id], p = Math.min(1, (c[b.k] || 0) / b.v); return `<button class="badge ${t ? 'on' : ''}" data-act="badge" data-id="${b.id}"><span class="bi">${glyph(b.i, 24)}</span><b>${esc(b.n)}</b>${t ? `<small>${fdate(t)}</small>` : `<span class="bar" style="height:4px;width:70%;margin-top:4px"><i style="width:${p * 100}%"></i></span>`}</button>`; }).join('')}</div></section>
  <section class="card"><h3>Puntos recientes <span>${fmtN(g.xp)} XP en total</span></h3>${g.log.length ? `<div class="list">${g.log.slice(0, 12).map(x => `<div class="row between"><span style="font-size:14px">${esc(x.label)}<div class="note">${fdate(x.t, {weekday:'short', day:'numeric', month:'short'})}</div></span><b class="lime">+${x.xp}</b></div>`).join('')}</div>` : '<div class="empty">Entrena para empezar a sumar puntos.</div>'}</section>`;
}
function badgeSheet(id) {
  const b = GM.BADGES.find(x => x.id === id), g = game(), t = g.badges[id], cur = g.counters[b.k] || 0;
  sheet(`<div style="text-align:center;padding:10px 0 6px"><div class="bigbadge ${t ? 'on' : ''}">${glyph(b.i, 46)}</div><h2 style="margin-top:14px">${esc(b.n)}</h2><p class="note" style="margin:4px 0 12px">${esc(b.d)}</p>
  ${t ? `<span class="pill l">Desbloqueado el ${fdate(t, {day:'numeric', month:'long', year:'numeric'})} · +${GM.BADGE_XP} XP</span>` : `<div class="bar" style="margin:6px auto;max-width:240px"><i style="width:${Math.min(100, cur / b.v * 100)}%"></i></div><div class="note">${fmtN(Math.min(cur, b.v))} / ${fmtN(b.v)}</div>`}</div>`);
}

/* ---- goals ---- */
let gf = null;
function goalSheet() {
  const lastB = k => { const b = bodySorted().filter(x => x[k] != null).pop(); return b ? b[k] : null; };
  gf = gf || {type: 'peso', ex: 'leg_press', weeks: 12};
  const T = GM.GOAL_TYPES[gf.type];
  const curW = lastB('weight') ?? S.profile.weightStart;
  const hint = {
    peso: curW ? `Ahora: ${U.bw(curW)} ${U.wu()}. Ritmo prudente: 0,3–0,7 kg por semana (${U.bw(curW - 0.5 * gf.weeks)} ${U.wu()} en ${gf.weeks} semanas).` : 'Registra tu peso para medir el progreso.',
    cintura: lastB('waist') ? `Ahora: ${U.len(lastB('waist'))} ${U.lu()}.` : 'Registra tu perímetro abdominal para medir el progreso.',
    sesiones: `Con tu objetivo de ${target()} por semana: ${target() * gf.weeks} sesiones en ${gf.weeks} semanas.`,
    cardio: `Por ejemplo, ${r5(gf.weeks * 45)} min en ${gf.weeks} semanas (unos 45 min por semana).`,
    carga: (() => { const w = G.lastWeight(S.sessions, gf.ex); return w ? `Último peso: ${U.w(w)} ${U.wu()}. Un objetivo prudente es +10–20 % en 8–12 semanas.` : 'Aún no has registrado este ejercicio.'; })(),
    racha: `Tu racha actual: ${game().streak} semanas.`
  }[gf.type];
  sheet(`<h2>Nueva meta</h2>
  <div class="row wrap" style="gap:8px;margin:8px 0 14px">${Object.entries(GM.GOAL_TYPES).map(([k, v]) => `<button class="chip ${gf.type === k ? 'on' : ''}" data-gf="type" data-v="${k}">${glyph(v.icon, 16)}&nbsp;${esc(v.n)}</button>`).join('')}</div>
  ${gf.type === 'carga' ? `<label class="f"><span>Ejercicio</span><select id="g-ex">${G.EX.filter(e => e.k === 'reps' && e.e !== 'peso').map(e => `<option value="${e.id}" ${e.id === gf.ex ? 'selected' : ''}>${esc(e.n)}</option>`).join('')}</select></label>` : ''}
  <label class="f"><span>Objetivo</span>${(() => { const lw = bodySorted().filter(b => b.weight != null).pop()?.weight ?? S.profile.weightStart ?? 85, lwa = bodySorted().filter(b => b.waist != null).pop()?.waist ?? 100, cw = G.lastWeight(S.sessions, gf.ex) ?? 20;
    const o = {peso: [U.lb ? 1 : 0.5, (U.lb ? 2.20462 : 1) * (lw - 4), U.wu(), 1], cintura: [1, (U.lb ? 1 / 2.54 : 1) * (lwa - 5), U.lu(), 0], sesiones: [1, target() * gf.weeks, 'sesiones', 0], cardio: [10, gf.weeks * 45, 'min', 0], carga: [U.lb ? 5 : 2.5, (U.lb ? 2.20462 : 1) * cw * 1.15, U.wu(), 1], racha: [1, 8, 'semanas', 0], fuerza: [5, 15, '%', 0]}[gf.type];
    return nstep('g-target', '', {step: o[0], min: 0, max: 2000, unit: o[2], dec: o[3], start: o[1], ph: '—'}); })()}</label>
  ${gf.type !== 'racha' && gf.type !== 'carga' ? `<label class="f"><span>Plazo</span><div class="seg">${[4, 8, 12, 24].map(w => `<button class="${gf.weeks === w ? 'on' : ''}" data-gf="weeks" data-v="${w}">${w} sem.</button>`).join('')}</div></label>` : ''}
  <p class="note" style="margin:0 0 14px">${esc(hint)}</p>
  <button class="btn pri xl block" data-act="saveGoal">Crear meta</button>`, el => {
    el.addEventListener('click', e => { const b = e.target.closest('[data-gf]'); if (!b) return; const v = null; gf[b.dataset.gf] = b.dataset.gf === 'weeks' ? +b.dataset.v : b.dataset.v; goalSheet(); });
    $('#g-ex', el)?.addEventListener('change', e => { gf.ex = e.target.value; goalSheet(); });
  });
}
function saveGoal() {
  const raw = num($('#g-target')?.value); if (raw == null || raw <= 0) { toast('Indica un objetivo'); return; }
  const lastB = k => { const b = bodySorted().filter(x => x[k] != null).pop(); return b ? b[k] : null; };
  const t = now(), g = {id: uid(), type: gf.type, created: t};
  if (gf.type === 'peso') {
    g.target = +U.toKg(raw).toFixed(2); g.start = lastB('weight') ?? S.profile.weightStart;
    if (g.start == null) { toast('Registra antes tu peso'); return; }
    if (g.target >= g.start) { toast('Para perder grasa el objetivo debe ser menor que tu peso actual'); return; }
    const perWeek = (g.start - g.target) / gf.weeks;
    if (perWeek > g.start * 0.01) { toast(`Demasiado rápido (${perWeek.toFixed(1)} kg/sem). Amplía el plazo o reduce el objetivo`); return; }
  } else if (gf.type === 'cintura') {
    g.target = +U.toCm(raw).toFixed(1); g.start = lastB('waist');
    if (g.start == null) { toast('Registra antes tu perímetro abdominal'); return; }
    if (g.target >= g.start) { toast('El objetivo debe ser menor que la medida actual'); return; }
  } else if (gf.type === 'carga') { g.ex = gf.ex; g.target = +U.toKg(raw).toFixed(2); g.start = G.lastWeight(S.sessions, gf.ex) || 0; if (g.target <= g.start) { toast('El objetivo debe superar tu peso actual'); return; } }
  else g.target = Math.round(raw);
  if (gf.type === 'fuerza') g.deadline = t + gf.weeks * 7 * G.DAY;
  if (gf.type !== 'racha' && gf.type !== 'carga') g.deadline = t + gf.weeks * 7 * G.DAY;
  if (gf.type === 'carga') g.deadline = t + 12 * 7 * G.DAY;
  S.profile.goals = [...(S.profile.goals || []), g];
  save(true); closeSheet(); toast('Meta creada'); render(); celebrateDiff();
}
function suggestGoals() {
  const t = now(), lastW = bodySorted().filter(x => x.weight != null).pop()?.weight ?? S.profile.weightStart;
  const gs = [{id: uid(), type: 'sesiones', target: target() * 8, created: t, deadline: t + 56 * G.DAY}, {id: uid(), type: 'racha', target: 8, created: t}, {id: uid(), type: 'cardio', target: 360, created: t, deadline: t + 56 * G.DAY}];
  if (lastW) gs.unshift({id: uid(), type: 'peso', target: +(lastW - 4).toFixed(1), start: lastW, created: t, deadline: t + 84 * G.DAY});
  S.profile.goals = [...(S.profile.goals || []), ...gs]; save(true); render(); toast(`${gs.length} metas creadas`);
}
const r5 = v => Math.round(v / 5) * 5;

/* ---- celebrations ---- */
function syncSeen() { const g = game(); S.profile.seen = {badges: Object.keys(g.badges), level: g.lv.level, goals: Object.keys(g.goalsDone), ch: Object.keys(g.chDone)}; }
function celebrateDiff(xpBefore, title, quiet) {
  GS = null; const g = game(), seen = S.profile.seen || {badges: [], level: 1, goals: [], ch: []};
  const nb = GM.BADGES.filter(b => g.badges[b.id] && !seen.badges.includes(b.id));
  const ngoals = (S.profile.goals || []).filter(x => g.goalsDone[x.id] && !(seen.goals || []).includes(x.id));
  const nch = Object.keys(g.chDone).filter(k => !(seen.ch || []).includes(k));
  const lvUp = g.lv.level > (seen.level || 1);
  const gain = xpBefore != null ? g.xp - xpBefore : 0;
  syncSeen(); save();
  if (!nb.length && !ngoals.length && !nch.length && !lvUp && !gain) return;
  if (quiet && !nb.length && !ngoals.length && !nch.length && !lvUp) { toast(`${title} · +${gain} XP`); return; }
  const before = GM.level(Math.max(0, g.xp - gain));
  const chs = nch.map(k => { const [w, i] = k.split(':'); return GM.challengesFor(+w, S.sessions, S.profile)[+i]; }).filter(Boolean);
  setTimeout(() => {
    sheet(`<div class="celebrate">
      ${lvUp ? `<div class="roar"><i></i><i></i><i></i>${logoImg()}</div><div class="phase" style="text-align:center">¡Subes de nivel!</div>` : `<div class="phase" style="text-align:center">${esc(title || '¡Logro desbloqueado!')}</div>`}
      ${gain ? `<div class="xpbig">+<span data-count="${gain}" data-dur="1200">0</span> XP</div>` : ''}
      <div class="row" style="gap:14px;align-items:center;margin:8px 0 16px">
        <div class="lvl ${lvUp ? 'up' : ''}">${g.lv.level}</div>
        <div style="flex:1"><b>${lvUp ? `Nivel ${g.lv.level} · ${esc(g.lv.title)}` : `Nivel ${g.lv.level}`}</b><div class="bar" style="margin:8px 0 4px;height:10px"><i id="cel-bar" style="width:${(lvUp ? 0 : before.pct) * 100}%;animation:none;transition:width 1.2s cubic-bezier(.2,.8,.2,1)"></i></div><div class="note">${fmtN(g.lv.into)} / ${fmtN(g.lv.need)} XP</div></div>
      </div>
      ${nb.map((b, i) => `<div class="unlock" style="animation-delay:${.3 + i * .15}s"><span class="bi">${glyph(b.i, 24)}</span><div><b>${esc(b.n)}</b><div class="note">${esc(b.d)}</div></div><span class="pill l">+${GM.BADGE_XP}</span></div>`).join('')}
      ${ngoals.map((x, i) => `<div class="unlock" style="animation-delay:${.4 + i * .15}s"><span class="bi">${glyph('flag', 24)}</span><div><b>Meta cumplida</b><div class="note">${esc(GM.goalLabel(x))}</div></div><span class="pill l">+150</span></div>`).join('')}
      ${chs.map((x, i) => `<div class="unlock" style="animation-delay:${.5 + i * .15}s"><span class="bi">${glyph('medal', 24)}</span><div><b>Reto completado</b><div class="note">${esc(x.title)}</div></div><span class="pill l">+${x.xp}</span></div>`).join('')}
      <button class="btn pri xl block" style="margin-top:14px" data-act="closeSheet">¡Vamos!</button></div>`, el => {
      countUp(el);
      requestAnimationFrame(() => setTimeout(() => { const b = $('#cel-bar'); if (b) b.style.width = g.lv.pct * 100 + '%'; }, 250));
    });
    confetti(lvUp ? 220 : nb.length || ngoals.length ? 180 : 90); if (lvUp) setTimeout(roar, 150); else chime('pr');
  }, 350);
}


/* ======================= STEPPERS (no typing) ======================= */
// A −/+ control bound to a hidden input; value shown in display units.
function nstep(id, val, {step = 1, min = 0, max = 999, unit = '', dec = 0, ph = '—', start = null} = {}) {
  const v = val == null || val === '' ? '' : (+val).toFixed(dec);
  return `<div class="nstep" data-step="${step}" data-min="${min}" data-max="${max}" data-dec="${dec}"${start != null ? ` data-start="${(+start).toFixed(dec)}"` : ''}><button type="button" data-ns="-1" aria-label="Menos">${ti('minus', 22, 2)}</button><div><b>${v === '' ? ph : (+v).toLocaleString('es-ES', {minimumFractionDigits: dec, maximumFractionDigits: dec})}</b>${unit ? `<small>${unit}</small>` : ''}</div><button type="button" data-ns="1" aria-label="Más">${ti('plus', 22, 2)}</button><input type="hidden" id="${id}" value="${v}"></div>`;
}
function nstepBump(btn) {
  const box = btn.closest('.nstep'), inp = box.querySelector('input'), d = +btn.dataset.ns;
  const step = +box.dataset.step, min = +box.dataset.min, max = +box.dataset.max, dec = +box.dataset.dec;
  let v = inp.value === '' ? +(box.dataset.start || min) : +inp.value + d * step;
  v = Math.min(max, Math.max(min, Math.round(v / step) * step));
  inp.value = v.toFixed(dec);
  box.querySelector('b').textContent = (+inp.value).toLocaleString('es-ES', {minimumFractionDigits: dec, maximumFractionDigits: dec});
  inp.dispatchEvent(new Event('change', {bubbles: true}));
  if (navigator.vibrate && S.profile.vibrate) try { navigator.vibrate(8); } catch {}
}
let nsHold = null;
document.addEventListener('pointerdown', e => {
  const b = e.target.closest('[data-ns]'); if (!b) return;
  e.preventDefault(); nstepBump(b);
  let n = 0; clearInterval(nsHold);
  nsHold = setInterval(() => { if (++n > 3) nstepBump(b); }, 110);
});
['pointerup', 'pointercancel', 'pointerleave'].forEach(t => document.addEventListener(t, () => { clearInterval(nsHold); nsHold = null; }, true));
document.addEventListener('click', e => { if (e.target.closest('[data-ns]')) e.preventDefault(); }, true);
const moodPick = (id, val) => `<div class="moods" data-for="${id}">${['mood-sad-squint', 'mood-sad', 'mood-neutral', 'mood-happy', 'mood-crazy-happy'].map((m, i) => `<button type="button" class="${val === i + 1 ? 'on' : ''}" data-mood="${i + 1}" aria-label="${i + 1} de 5">${ti(m, 28)}</button>`).join('')}<input type="hidden" id="${id}" value="${val ?? ''}"></div>`;
document.addEventListener('click', e => {
  const b = e.target.closest('[data-mood]'); if (!b) return;
  const box = b.closest('.moods'), inp = box.querySelector('input');
  const v = b.dataset.mood; inp.value = inp.value === v ? '' : v;
  box.querySelectorAll('button').forEach(x => x.classList.toggle('on', x.dataset.mood === inp.value));
});

/* ======================= ONBOARDING MINI-TEST ======================= */
const OB_GOALS = {grasa: ['Perder grasa', 'flame'], fuerza: ['Ganar fuerza', 'barbell'], resistencia: ['Resistencia', 'heartbeat'], forma: ['Ponerme en forma', 'sparkles']};
const OB_EXP = {nunca: ['Nunca he entrenado', 'seeding'], anos: ['Hace más de un año', 'hourglass'], meses: ['Hace unos meses', 'refresh'], ahora: ['Entreno ahora', 'bolt']};
let ob = null;
function lastBodyWeight() { const b = bodySorted().filter(x => x.weight != null).pop(); return b ? b.weight : S.profile.weightStart || 89; }
function openTest() {
  const p = S.profile, pl = p.plan || {};
  ob = {step: 0, goal: pl.goal || null, weeks: pl.weeks || null, days: pl.days || null, dur: pl.dur || null, exp: pl.exp || null, weight: lastBodyWeight(), target: pl.target || null, zones: [...(p.limits || [])]};
  const box = document.createElement('div'); box.id = 'ob'; document.body.appendChild(box); document.body.classList.add('ob-open');
  drawTest();
}
function closeTest() { $('#ob')?.remove(); document.body.classList.remove('ob-open'); }
const OB_STEPS = 8;
function obCards(key, opts, cols = 2) {
  return `<div class="obgrid" style="grid-template-columns:repeat(${cols},minmax(0,1fr))">${opts.map(([v, label, ic, big]) => `<button class="obc ${String(ob[key]) === String(v) ? 'on' : ''}" data-ob="${key}" data-v="${v}">${big ? `<b class="obbig">${big}</b>` : ti(ic, 34)}<span>${label}</span></button>`).join('')}</div>`;
}
function obTargetDefault() { return Math.round((ob.weight - Math.min(0.5 * ob.weeks, ob.weight * 0.08)) * 2) / 2; }
function drawTest() {
  const st = ob.step, box = $('#ob');
  const steps = [
    () => ['¿Qué quieres conseguir?', obCards('goal', Object.entries(OB_GOALS).map(([k, [l, i]]) => [k, l, i]))],
    () => ['¿En cuánto tiempo?', obCards('weeks', [8, 12, 16, 24].map(w => [w, 'semanas', '', w]))],
    () => ['¿Cuántos días por semana?', obCards('days', [2, 3, 4, 5].map(d => [d, d === 1 ? 'día' : 'días', '', d]), 4)],
    () => ['¿Cuánto tiempo por sesión?', obCards('dur', [20, 30, 45, 60].map(d => [d, 'min', '', d]), 4)],
    () => ['¿Cuánto llevas sin entrenar?', obCards('exp', Object.entries(OB_EXP).map(([k, [l, i]]) => [k, l, i]))],
    () => {
      if (ob.goal === 'grasa' && ob.target == null) ob.target = obTargetDefault();
      const rate = ob.target != null ? (ob.weight - ob.target) / ob.weeks : 0, fast = rate > ob.weight * 0.01;
      return ['Tu peso', `<div class="obl">Ahora</div>${nstep('ob-w', U.lb ? ob.weight * 2.20462 : ob.weight, {step: U.lb ? 1 : 0.5, min: U.lb ? 90 : 40, max: U.lb ? 500 : 230, unit: U.wu(), dec: 1})}
        ${ob.goal === 'grasa' || ob.goal === 'forma' ? `<div class="obl" style="margin-top:18px">Objetivo en ${ob.weeks} semanas</div>${nstep('ob-t', ob.target != null ? (U.lb ? ob.target * 2.20462 : ob.target) : '', {step: U.lb ? 1 : 0.5, min: U.lb ? 90 : 40, max: U.lb ? 500 : 230, unit: U.wu(), dec: 1, ph: 'Sin objetivo', start: (U.lb ? 2.20462 : 1) * obTargetDefault()})}
        <p class="note" style="text-align:center;margin:10px 0 0">${ob.target != null && rate > 0 ? `${rate.toLocaleString('es-ES', {maximumFractionDigits: 2})} ${U.wu()} por semana${fast ? ' · <span class="amb">demasiado rápido</span>' : ''}` : ''}</p>` : ''}`];
    },
    () => ['¿Alguna molestia?', `<div class="obgrid" style="grid-template-columns:repeat(2,minmax(0,1fr))"><button class="obc sm ${!ob.zones.length ? 'on' : ''}" data-ob="zone" data-v="">${ti('shield-check', 26)}<span>Ninguna</span></button>${Object.entries(G.ZONES).map(([k, v]) => `<button class="obc sm ${ob.zones.includes(k) ? 'on' : ''}" data-ob="zone" data-v="${k}">${ti('body-scan', 26)}<span>${v}</span></button>`).join('')}</div>`],
    () => ['Tu plan', planTables(obPlan(), true)]
  ];
  const [title, body] = steps[st]();
  const ready = [ob.goal, ob.weeks, ob.days, ob.dur, ob.exp, true, true, true][st];
  box.innerHTML = `<div class="obtop">${st ? `<button class="ib" data-act="obBack" aria-label="Atrás">${I.back}</button>` : '<span style="width:46px"></span>'}<div class="obdots">${Array.from({length: OB_STEPS}, (_, i) => `<i class="${i <= st ? 'on' : ''}"></i>`).join('')}</div>${S.profile.onboarded ? `<button class="ib" data-act="obClose" aria-label="Cerrar">${I.x}</button>` : '<span style="width:46px"></span>'}</div>
  <div class="obbody" key="${st}"><h2>${title}</h2>${body}</div>
  <div class="obfoot">${st < OB_STEPS - 1 ? `<button class="btn pri xl block" data-act="obNext" ${ready ? '' : 'disabled'}>Siguiente</button>` : `<button class="btn pri xl block" data-act="obDone">${ti('flame', 22)}Empezar</button>`}</div>`;
  const w = $('#ob-w'), t = $('#ob-t');
  w && w.addEventListener('change', () => { ob.weight = U.toKg(+w.value); });
  t && t.addEventListener('change', () => { ob.target = t.value === '' ? null : U.toKg(+t.value); const n = box.querySelector('.obbody .note'); const rate = ob.target != null ? (ob.weight - ob.target) / ob.weeks : 0; if (n) n.innerHTML = rate > 0 ? `${rate.toLocaleString('es-ES', {maximumFractionDigits: 2})} ${U.wu()} por semana${rate > ob.weight * 0.01 ? ' · <span class="amb">demasiado rápido</span>' : ''}` : ''; });
}
// Plan derived from test answers (pure)
function obPlan() {
  const weeks = ob.weeks, days = ob.days, off = ob.exp === 'ahora' ? 2 : 0;
  const phases = [];
  for (let w = 1; w <= weeks; w++) {
    const ph = G.phaseFor(w + off), last = phases[phases.length - 1];
    if (last && last.n === ph.n) last.to = w; else phases.push({n: ph.n, name: ph.name, from: w, to: w, sets: ph.sets, lo: ph.lo, hi: ph.hi, cardio: ph.cardioMode});
  }
  const rate = ob.target != null ? Math.max(0, (ob.weight - ob.target) / weeks) : (ob.goal === 'grasa' ? 0.4 : 0);
  const strW = w => { let g = 0; for (let i = 1; i <= w; i++) g += i + off <= 8 ? (ob.exp === 'ahora' ? 1.5 : 3) : 1; return Math.round(g); };
  const marks = [...new Set([4, 8, 12, 16, 20, 24].filter(w => w < weeks).concat(weeks))];
  const est = marks.map(w => ({w, kg: ob.weight - rate * w, ses: Math.round(days * w * 0.85), str: strW(w)}));
  return {weeks, days, dur: ob.dur, goal: ob.goal, exp: ob.exp, off, phases, est, start: now(), target: ob.target, weight: ob.weight};
}
function planTables(pl, fresh) {
  const gl = OB_GOALS[pl.goal] || ['Plan', 'flame'];
  return `<div class="row" style="gap:8px;flex-wrap:wrap;margin-bottom:14px"><span class="pill l">${ti(gl[1], 14)} ${esc(gl[0])}</span><span class="pill">${pl.weeks} sem.</span><span class="pill">${pl.days}×/sem.</span><span class="pill">${pl.dur} min</span></div>
  <table class="ptab"><thead><tr><th>Sem.</th><th>Fase</th><th>Series</th></tr></thead><tbody>${pl.phases.map(f => `<tr><td>${f.from === f.to ? f.from : f.from + '–' + f.to}</td><td>${esc(f.name)}</td><td>${f.sets}×${f.lo}–${f.hi}</td></tr>`).join('')}</tbody></table>
  <table class="ptab"><thead><tr><th>Sem.</th><th>Peso</th><th>Sesiones</th><th>Fuerza</th></tr></thead><tbody>${pl.est.map(e => `<tr><td>${e.w}</td><td>${U.bw(e.kg)}</td><td>${e.ses}</td><td class="lime">+${e.str}%</td></tr>`).join('')}</tbody></table>
  <p class="note" style="margin:6px 0 0">Estimación orientativa.</p>`;
}
function obFinish() {
  const p = S.profile, pl = obPlan(), t = now();
  Object.assign(p, {goal: pl.goal, weeklyTarget: pl.days, duration: pl.dur, limits: ob.zones, phaseOffset: pl.off, onboarded: true, plan: {...pl, start: t}});
  if (!S.sessions.length) p.weightStart = +ob.weight.toFixed(1);
  if (Math.abs(lastBodyWeight() - ob.weight) > 0.05 || !S.body.some(b => b.weight != null)) S.body.push({id: uid(), date: t, weight: +ob.weight.toFixed(2), waist: null, hr: null, energy: null, sleep: null});
  const dl = t + pl.weeks * 7 * G.DAY, auto = [];
  if (ob.target != null && ob.target < ob.weight) auto.push({type: 'peso', target: +ob.target.toFixed(1), start: +ob.weight.toFixed(1), deadline: dl});
  if (pl.goal === 'fuerza' || pl.goal === 'forma') auto.push({type: 'fuerza', target: Math.max(10, pl.est[pl.est.length - 1].str), deadline: dl});
  if (pl.goal === 'resistencia') auto.push({type: 'cardio', target: Math.round(pl.weeks * pl.days * 15 / 10) * 10, deadline: dl});
  auto.push({type: 'sesiones', target: Math.round(pl.days * pl.weeks * 0.85), deadline: dl});
  auto.push({type: 'racha', target: Math.min(pl.weeks, 8)});
  p.goals = [...(p.goals || []).filter(g => !g.auto), ...auto.map(g => ({id: uid(), created: t, auto: true, ...g}))];
  save(true); closeTest(); render(); toast('Plan creado'); celebrateDiff();
}

document.addEventListener('click', e => {
  const b = e.target.closest('[data-ob]'); if (!b || !ob) return;
  const k = b.dataset.ob, v = b.dataset.v;
  if (k === 'zone') { ob.zones = v === '' ? [] : ob.zones.includes(v) ? ob.zones.filter(z => z !== v) : [...ob.zones, v]; drawTest(); return; }
  ob[k] = isNaN(+v) ? v : +v;
  if (k === 'weeks' || k === 'goal') ob.target = null;
  drawTest();
  if (ob.step < 5) setTimeout(() => { if (ob && ob.step < 5) { ob.step++; drawTest(); } }, 260);
});

/* ======================= EVENTS ======================= */
const ACT = {
  xpInfo: () => xpInfoSheet(),
  theme: b => {
    const t = b.dataset.v; if (t === (S.profile.theme || 'lima')) return;
    S.profile.theme = t; save(true);
    const r = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    const swap = () => { applyTheme(t); render(); };
    if (!document.startViewTransition || reduce()) { swap(); return; }
    const vt = document.startViewTransition(swap);
    vt.ready.then(() => { const R = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)); document.documentElement.animate({clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${R}px at ${x}px ${y}px)`]}, {duration: 650, easing: 'cubic-bezier(.4,0,.2,1)', pseudoElement: '::view-transition-new(root)'}); }).catch(() => {});
  }, addGoal: () => { gf = null; goalSheet(); }, saveGoal, suggestGoals, badge: b => badgeSheet(b.dataset.id), closeSheet,
  delGoal: async b => { if (!await confirmDlg('¿Eliminar esta meta?', 'Eliminar', true)) return; S.profile.goals = S.profile.goals.filter(x => x.id !== b.dataset.id); save(true); render(); },
  obNext: () => { if (ob.step < OB_STEPS - 1) { ob.step++; drawTest(); } }, obBack: () => { if (ob.step) { ob.step--; drawTest(); } }, obClose: closeTest, obDone: obFinish, retest: openTest,
  start: () => openCheckin('full', 'casa'), startHome: () => openCheckin('full', 'casa'), startGym: () => openCheckin('full', 'gym'), startCardio: () => openCheckin('cardio'),
  buildPlan, reCheck: drawCheckin, go: startWO, resume: resumeWO,
  exInfo: b => exSheet(b.dataset.id),
  addBody: () => bodySheet(), editBody: b => bodySheet(b.dataset.id),
  delBody: async b => { if (!await confirmDlg('¿Eliminar este registro?', 'Eliminar', true)) return; const x = S.body.find(y => y.id === b.dataset.id); if (x?.photo) await Store.del('ph:' + x.photo); S.body = S.body.filter(y => y.id !== b.dataset.id); save(true); closeSheet(); render(); },
  photo: async b => { const x = S.body.find(y => y.id === b.dataset.id), d = x && await Store.get('ph:' + x.photo); if (d) sheet(`<h2>${fdate(x.date, {day:'numeric', month:'long', year:'numeric'})}</h2><img src="${d}" alt="Foto de evolución" style="width:100%;border-radius:14px">${x.weight != null ? `<p class="note">${U.bw(x.weight)} ${U.wu()}${x.waist != null ? ' · ' + U.len(x.waist) + ' ' + U.lu() : ''}</p>` : ''}`); },
  pTab: b => { sub.progress = b.dataset.v; if (tab !== 'progress') go('progress'); else render(); },
  bRange: b => { sub.bodyRange = b.dataset.v; render(); },
  cal: b => { const d = new Date(sub.calM || Date.now()); sub.calM = new Date(d.getFullYear(), d.getMonth() + +b.dataset.d, 1).getTime(); render(); },
  day: b => { const l = S.sessions.filter(s => G.dayKey(s.date) === b.dataset.v); if (!l.length) { toast('Sin entrenamiento ese día'); return; } if (l.length === 1) sessSheet(l[0].id); else sheet(`<h2>${fdate(l[0].date, {weekday:'long', day:'numeric', month:'long'})}</h2><div class="list">${l.map(sessRow).join('')}</div>`); },
  sess: b => sessSheet(b.dataset.id),
  delSess: async b => { if (!await confirmDlg('¿Eliminar esta sesión? No se puede deshacer.', 'Eliminar', true)) return; S.sessions = S.sessions.filter(s => s.id !== b.dataset.id); save(true); closeSheet(); render(); toast('Sesión eliminada'); },
  libG: b => { sub.libG = b.dataset.v; render(); }, libE: b => { sub.libE = b.dataset.v; render(); }, libD: b => { sub.libD = +b.dataset.v; render(); },
  pf: b => {
    const k = b.dataset.k, v = b.dataset.v, p = S.profile;
    if (k === 'days') { const i = +v; p.days = p.days.includes(i) ? p.days.filter(x => x !== i) : [...p.days, i].sort(); }
    else if (k === 'limits') p.limits = p.limits.includes(v) ? p.limits.filter(x => x !== v) : [...p.limits, v];
    else if (k === 'equipment') { if (v === 'maquina' && p.equipment.maquina !== false && p.equipment.polea === false && p.equipment.mancuerna === false) { toast('Deja al menos un tipo de material de fuerza'); return; } p.equipment[v] = p.equipment[v] === false; }
    else if (v === 't') { p[k] = !p[k]; if (k === 'notify' && p[k] && 'Notification' in window) { try { Notification.requestPermission().then(r => { if (r !== 'granted') { p.notify = false; save(); render(); toast('Permiso de notificaciones no concedido'); } }); } catch { p.notify = false; toast('Notificaciones no disponibles aquí'); } } }
    else if (k === 'duration' || k === 'weeklyTarget') p[k] = +v;
    else p[k] = v;
    save(); render();
  },
  testBeep: () => { unlockAudio(); const s = S.profile.sound; beep(3); if (!s && !S.profile.vibrate) toast('Sonido y vibración desactivados'); },
  export: exportData, import: importSheet, doImport,
  resetProg: async () => { if (!await confirmDlg('La fase se calcula con tus semanas entrenadas. Reiniciar marcará las sesiones actuales como previas y volverás a la semana 1. ¿Continuar?', 'Reiniciar')) return; S.profile.programReset = now(); save(true); render(); toast('Fase reiniciada'); },
  wipe: async () => { if (!await confirmDlg('Se borrarán todas tus sesiones, medidas, fotos y ajustes de este dispositivo. ¿Seguro?', 'Borrar todo', true)) return; for (const k of await Store.keys()) await Store.del(k); S = normalize({}); GS = null; syncSeen(); await save(true); render(); toast('Datos borrados'); },
  // workout
  pause: pauseWO, resumeT,
  woMenu: () => sheet(`<h2>Entrenamiento</h2><div style="display:grid;gap:10px;margin-top:10px"><button class="btn block" data-act="minimize">Volver a la app (sigue en curso)</button><button class="btn block" data-act="finishNow">Terminar ahora y guardar</button><button class="btn dan block" data-act="discard">Descartar entrenamiento</button></div>`),
  minimize: () => { closeSheet(); if (!A.pausedAt) pauseWO(); W().classList.add('hidden'); document.body.style.overflow = ''; document.body.classList.remove('wo-open'); clearInterval(tick); keepAwake(false); A = null; render(); },
  finishNow: () => { closeSheet(); captureCardioInputs(); if (A.cardio.runStart) { A.cardio.accMs += now() - A.cardio.runStart; A.cardio.runStart = null; } if (A.cardio.accMs > 60000) A.cardio.done = true; if (A.pausedAt) { A.pausedMs += now() - A.pausedAt; A.pausedAt = null; } A.restEnd = null; A.phase = 'summary'; A.endAt = now(); save(); drawWO(); },
  discard: async () => { closeSheet(); if (!await confirmDlg('¿Descartar este entrenamiento? No se guardará nada.', 'Descartar', true)) return; S.active = null; save(true); closeWO(); },
  phaseGo: () => { unlockAudio(); A.phaseStart = now(); A._cur = 0; save(); drawWO(); },
  warmDone: () => { A.warmDone = !!A.phaseStart || A.warmDone; nextPhase(); },
  coolDone: () => { A.coolDone = !!A.phaseStart; nextPhase(); },
  adj: b => {
    const L = curLog(), s = L.sets[A.set], d = +b.dataset.d;
    if (b.dataset.k === 'w') {
      const ex = G.EXM[L.id], st = U.lb ? (ex.e === 'mancuerna' ? 2.5 : 5) : G.stepFor(ex);
      if (s.w == null) { s.w = G.lastWeight(S.sessions, L.id) ?? U.toKg(U.lb ? 20 : ex.e === 'mancuerna' ? 4 : 10); }
      else { const cur = U.lb ? s.w * 2.20462 : s.w; s.w = Math.max(0, +U.toKg(Math.round((cur + d * st) / st) * st).toFixed(3)); }
    } else s.r = clamp((s.r || 0) + d, L.target.kind === 'time' ? 5 : 0, L.target.kind === 'time' ? 300 : 50);
    save(); drawWO();
  },
  plankTimer: () => { unlockAudio(); A.timeRun = A.timeRun ? null : now(); if (!A.timeRun) { const s = curLog().sets[A.set]; s.r = Math.max(5, Math.round(s.r - 0)); } save(); drawWO(); },
  setDone: b => setDone(b), rpe: b => onRpe(+b.dataset.v),
  rest: b => { A.restEnd = Math.max(now() + 1000, A.restEnd + +b.dataset.d * 1000); A.restTotal = Math.max(A.restTotal, (A.restEnd - now()) / 1000); save(); drawWO(); },
  restSkip: () => { A.restEnd = null; save(); drawWO(); },
  swapEx: swapSheet, doSwap: b => doSwap(b.dataset.id),
  skipEx: async () => { const L = curLog(); if (!await confirmDlg(`¿Omitir ${G.EXM[L.id].n}?`, 'Omitir')) return; if (L.sets.some(s => s.done)) { L.target.sets = L.sets.filter(s => s.done).length; L.sets = L.sets.filter(s => s.done); L.rpe = L.rpe ?? 7; } else L.skipped = true; A.timeRun = null; finishExercise(); save(); drawWO(); },
  painEx: async () => { const L = curLog(); if (!await confirmDlg('Detén el ejercicio: nunca continúes con dolor. Se registrará y la próxima vez se reducirá la carga o se sustituirá.', 'Detener ejercicio', true)) return; L.pain = true; L.sets = L.sets.map(s => s.done ? s : {...s, done: false}); A.timeRun = null; finishExercise(); A.restEnd = null; save(); drawWO(); toast('Registrado. Si el dolor persiste, consulta con un profesional.'); },
  cMachine: b => { captureCardioInputs(); A.cardio.machine = b.dataset.v; save(); drawWO(); },
  cRpe: b => { captureCardioInputs(); A.cardio.rpe = +b.dataset.v; save(); drawWO(); },
  cRun: () => { unlockAudio(); captureCardioInputs(); const c = A.cardio; if (c.runStart) { c.accMs += now() - c.runStart; c.runStart = null; } else c.runStart = now(); save(); drawWO(); },
  cSkip: () => { captureCardioInputs(); A.cardio.runStart = null; A.cardio.done = false; nextPhase(); },
  cDone: () => { captureCardioInputs(); const c = A.cardio; if (c.runStart) { c.accMs += now() - c.runStart; c.runStart = null; } if (c.accMs < 60000) { toast('Registra al menos 1 minuto o pulsa Omitir'); return; } c.done = true; nextPhase(); },
  sRpe: b => { A.notes = $('#s-notes')?.value ?? A.notes; A.rpe = +b.dataset.v; save(); drawWO(); },
  saveSession: () => {
    A.notes = ($('#s-notes')?.value || '').slice(0, 1000);
    const s = toSession();
    if (!s.exercises.some(e => e.sets.some(x => x.done)) && !s.cardio) { confirmDlg('No has registrado ninguna serie ni cardio. ¿Descartar la sesión?', 'Descartar', true).then(ok => { if (ok) { S.active = null; save(true); closeWO(); } }); return; }
    const xpBefore = game().xp;
    S.sessions.push(s); S.active = null; save(true); closeWO(); go('home'); celebrateDiff(xpBefore, 'Entrenamiento completado');
  }
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const f = ACT[b.dataset.act]; if (f) { e.preventDefault(); f(b); }
});
$('#nav').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (b) go(b.dataset.tab); });
document.addEventListener('input', e => {
  if (e.target.id === 'libQ') { sub.libQ = e.target.value; const box = $('#libList'); if (box) box.innerHTML = libList(libFiltered()); }
  if (e.target.id === 's-notes' && A) A.notes = e.target.value;
  if (e.target.id?.startsWith('cd-') && A) captureCardioInputs();
});
document.addEventListener('change', e => { if (e.target.id === 'exSel') { sub.exSel = e.target.value; render(); } if (e.target.id === 'exPick' && e.target.value) { exSheet(e.target.value); e.target.value = ''; } });
document.addEventListener('visibilitychange', () => { if (A) { A.lastTick = now(); save(true); if (!document.hidden) { onTick(); keepAwake(true); } } });
window.addEventListener('pagehide', () => { if (S.active) S.active.lastTick = now(); save(true); });
document.addEventListener('visibilitychange', () => { if (document.hidden) save(true); });
window.addEventListener('hashchange', () => { const t = BY_HASH[location.hash.slice(1)]; if (t && t !== tab) go(t, false); });
window.addEventListener('claude:export', e => { try { e.detail.setRows('#app', S.sessions.map(s => ({Fecha: new Date(s.date).toLocaleString('es-ES'), Minutos: Math.round(s.dur), Ejercicios: s.exercises.filter(x => !x.skipped).map(x => G.EXM[x.id]?.n).join(', '), Cardio: s.cardio ? `${G.EXM[s.cardio.machine].n} ${s.cardio.min} min` : '', Esfuerzo: s.rpe ?? ''}))); } catch {} });

/* ======================= BOOT ======================= */
(async () => {
  await Store.open();
  try { const d = await Store.get('state'); if (d) S = normalize(d); } catch {}
  applyTheme(S.profile.theme);
  if (!S.profile.seen) syncSeen();
  if (S.active && !S.active.pausedAt) { S.active.pausedAt = Math.min(now(), (S.active.lastTick || now()) + 1000); save(true); }
  const h = BY_HASH[location.hash.slice(1)];
  go(h || 'home', false);
  const sp = $('#splash');
  if (sp) setTimeout(() => { sp.classList.add('out'); setTimeout(() => sp.remove(), 550); }, Math.max(0, 2000 - performance.now()));
  if (S.active) { resumeWO(); }
  if (!S.profile.onboarded) setTimeout(openTest, Math.max(0, 2100 - performance.now()));
  if ('serviceWorker' in navigator && location.protocol === 'https:') try {
    const had = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.register('sw.js').then(r => r.update()).catch(() => {});
    let reloaded = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !reloaded && !S.active) { reloaded = true; location.reload(); } });
  } catch {}
})();
ACT.welcomeOk = () => { const n = $('#w-name')?.value.trim(); if (n) S.profile.name = n.slice(0, 40); save(); closeSheet(); render(); };
window.__GP = {get S() { return S; }, ACT, Store};
}
