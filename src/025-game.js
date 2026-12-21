/* ===================== GAME ENGINE (pure: XP, levels, leagues, challenges, goals, badges) ===================== */
const GM = (() => {
'use strict';
const DAY = GP.DAY, ws = GP.weekStart;

/* ---------- Levels ---------- */
const TITLES = [[1,'Novato'],[5,'Constante'],[10,'Atleta'],[15,'Guerrero'],[20,'Titán'],[30,'Leyenda']];
const cost = L => 500 + 250 * (L - 1) + 20 * (L - 1) ** 2;
function level(xp) {
  let L = 1, base = 0;
  while (xp >= base + cost(L)) { base += cost(L); L++; }
  const title = TITLES.filter(t => L >= t[0]).pop()[1];
  return {level: L, title, into: xp - base, need: cost(L), pct: (xp - base) / cost(L), base};
}

/* ---------- Leagues (weekly points) ---------- */
const LEAGUES = [
  {id:'bronce', n:'Bronce', min:0, c:'#c98a5a'},
  {id:'plata', n:'Plata', min:150, c:'#c9ccd3'},
  {id:'oro', n:'Oro', min:350, c:'#ffcc33'},
  {id:'platino', n:'Platino', min:600, c:'#7fe3d4'},
  {id:'diamante', n:'Diamante', min:900, c:'#7cb7ff'},
  {id:'elite', n:'Élite', min:1300, c:'#c8f73a'}
];
const league = pts => { const i = LEAGUES.filter(l => pts >= l.min).length - 1; return {...LEAGUES[i], i, next: LEAGUES[i + 1] || null}; };

/* ---------- Badges ---------- */
// icon keys map to SVG glyphs in the UI
const BADGES = [
  {id:'first', n:'Primer paso', d:'Completa tu primera sesión', i:'spark', k:'sessions', v:1},
  {id:'s5', n:'Arranque', d:'5 sesiones completadas', i:'bolt', k:'sessions', v:5},
  {id:'s10', n:'En marcha', d:'10 sesiones completadas', i:'bolt', k:'sessions', v:10},
  {id:'s25', n:'Hábito', d:'25 sesiones completadas', i:'bolt', k:'sessions', v:25},
  {id:'s50', n:'Imparable', d:'50 sesiones completadas', i:'crown', k:'sessions', v:50},
  {id:'s100', n:'Centenario', d:'100 sesiones completadas', i:'crown', k:'sessions', v:100},
  {id:'w4', n:'Racha de 4', d:'4 semanas seguidas entrenando', i:'flame', k:'streak', v:4},
  {id:'w8', n:'Racha de 8', d:'8 semanas seguidas entrenando', i:'flame', k:'streak', v:8},
  {id:'w16', n:'Racha de 16', d:'16 semanas seguidas entrenando', i:'flame', k:'streak', v:16},
  {id:'p1', n:'Semana perfecta', d:'Cumple tu objetivo semanal', i:'target', k:'perfect', v:1},
  {id:'p4', n:'Mes perfecto', d:'4 semanas perfectas', i:'target', k:'perfect', v:4},
  {id:'phase', n:'Fase inicial superada', d:'8 semanas de entrenamiento', i:'flag', k:'activeWeeks', v:8},
  {id:'m500', n:'500 minutos', d:'500 min de entrenamiento', i:'clock', k:'minutes', v:500},
  {id:'m1500', n:'25 horas', d:'1.500 min de entrenamiento', i:'clock', k:'minutes', v:1500},
  {id:'m3000', n:'50 horas', d:'3.000 min de entrenamiento', i:'clock', k:'minutes', v:3000},
  {id:'c100', n:'Motor encendido', d:'100 min de cardio', i:'heart', k:'cardio', v:100},
  {id:'c500', n:'Pulmones de acero', d:'500 min de cardio', i:'heart', k:'cardio', v:500},
  {id:'pr1', n:'Primer récord', d:'Bate un récord personal', i:'trophy', k:'prs', v:1},
  {id:'pr10', n:'Rompe-récords', d:'10 récords personales', i:'trophy', k:'prs', v:10},
  {id:'pr25', n:'Máquina de récords', d:'25 récords personales', i:'trophy', k:'prs', v:25},
  {id:'f10', n:'+10 % de fuerza', d:'Índice de fuerza un 10 % por encima del inicio', i:'bolt', k:'strength', v:10},
  {id:'f25', n:'+25 % de fuerza', d:'Índice de fuerza un 25 % por encima del inicio', i:'crown', k:'strength', v:25},
  {id:'f50', n:'Bestia', d:'Índice de fuerza un 50 % por encima del inicio', i:'flame', k:'strength', v:50},
  {id:'t10', n:'10 toneladas', d:'10.000 kg de volumen acumulado', i:'weight', k:'volume', v:10000},
  {id:'t50', n:'50 toneladas', d:'50.000 kg de volumen acumulado', i:'weight', k:'volume', v:50000},
  {id:'kg2', n:'−2 kg', d:'Baja 2 kg desde tu primer registro', i:'down', k:'kgLost', v:2},
  {id:'kg5', n:'−5 kg', d:'Baja 5 kg desde tu primer registro', i:'down', k:'kgLost', v:5},
  {id:'kg8', n:'−8 kg', d:'Baja 8 kg desde tu primer registro', i:'down', k:'kgLost', v:8},
  {id:'cm3', n:'−3 cm de cintura', d:'Reduce 3 cm el perímetro abdominal', i:'ruler', k:'cmLost', v:3},
  {id:'cm6', n:'−6 cm de cintura', d:'Reduce 6 cm el perímetro abdominal', i:'ruler', k:'cmLost', v:6},
  {id:'early', n:'Madrugador', d:'Entrena antes de las 8:00', i:'sun', k:'early', v:1},
  {id:'night', n:'Noctámbulo', d:'Entrena después de las 21:00', i:'moon', k:'night', v:1},
  {id:'full', n:'Sesión completa', d:'60 min con calentamiento y vuelta a la calma', i:'star', k:'full', v:1},
  {id:'back', n:'El regreso', d:'Vuelve tras 14 días o más sin entrenar', i:'return', k:'comeback', v:1},
  {id:'photo', n:'Antes y después', d:'Sube tu primera foto de evolución', i:'camera', k:'photos', v:1},
  {id:'log10', n:'Bajo control', d:'10 registros corporales', i:'chart', k:'logs', v:10},
  {id:'ch5', n:'Retador', d:'Completa 5 retos semanales', i:'medal', k:'challenges', v:5},
  {id:'ch20', n:'Cazarretos', d:'Completa 20 retos semanales', i:'medal', k:'challenges', v:20},
  {id:'goal1', n:'Meta cumplida', d:'Alcanza una de tus metas', i:'flag', k:'goals', v:1}
];
const BADGE_XP = 50;

/* ---------- Weekly challenges ---------- */
const CH = {
  ses:   {xp:60, t:n => `Completa ${n} ${n > 1 ? 'sesiones' : 'sesión'}`, u:''},
  cardio:{xp:40, t:n => `Suma ${n} min de cardio`, u:'min'},
  vol:   {xp:50, t:() => 'Supera tu volumen de la semana pasada', u:'kg'},
  pr:    {xp:40, t:() => 'Bate un récord personal', u:''},
  body:  {xp:20, t:() => 'Registra peso y cintura', u:''},
  ritual:{xp:30, t:n => `${n} sesiones con calentamiento y vuelta a la calma`, u:''},
  long:  {xp:30, t:() => 'Haz una sesión de 45 min o más', u:''},
  mins:  {xp:40, t:n => `Suma ${n} min de actividad`, u:'min'}
};
const r5 = v => Math.round(v / 5) * 5;
function rng(seed) { let s = seed % 2147483647; if (s <= 0) s += 2147483646; return () => (s = s * 16807 % 2147483647) / 2147483647; }
function challengesFor(weekT, sessions, prof) {
  const prev = sessions.filter(s => s.date < weekT);
  const lastW = prev.filter(s => s.date >= weekT - 7*DAY);
  const last4 = prev.filter(s => s.date >= weekT - 28*DAY);
  const activeW = Math.max(1, new Set(last4.map(s => ws(s.date))).size);
  const tgt = prof.weeklyTarget || 3;
  const avgCardio = last4.reduce((a, s) => a + (s.cardio?.min || 0), 0) / activeW;
  const avgMin = last4.reduce((a, s) => a + (s.dur || 0), 0) / activeW;
  const lastVol = lastW.reduce((a, s) => a + GP.volume(s), 0);
  const pool = [
    {k:'cardio', n: Math.min(120, Math.max(30, r5(avgCardio * 1.15)))},
    {k:'pr', n:1}, {k:'body', n:1}, {k:'ritual', n:Math.min(2, tgt)}, {k:'long', n:1},
    {k:'mins', n: Math.max(60, r5(avgMin * 1.1))}
  ];
  if (lastVol > 0) pool.push({k:'vol', n: Math.round(lastVol) + 1});
  const rand = rng(Math.floor(weekT / DAY) * 7 + 3);
  const picked = [{k:'ses', n:tgt}];
  const bag = pool.slice();
  while (picked.length < 3 && bag.length) picked.push(bag.splice(Math.floor(rand() * bag.length), 1)[0]);
  return picked.map(c => ({...c, xp: CH[c.k].xp, title: CH[c.k].t(c.n), unit: CH[c.k].u}));
}
function challengeProgress(c, weekT, sessions, body, prsInWeek) {
  const inW = t => t >= weekT && t < weekT + 7*DAY;
  const ss = sessions.filter(s => inW(s.date));
  switch (c.k) {
    case 'ses': return ss.length;
    case 'cardio': return ss.reduce((a, s) => a + (s.cardio?.min || 0), 0);
    case 'vol': return Math.round(ss.reduce((a, s) => a + GP.volume(s), 0));
    case 'pr': return prsInWeek;
    case 'body': return body.some(b => inW(b.date) && b.weight != null && b.waist != null) ? 1 : 0;
    case 'ritual': return ss.filter(s => s.warm && s.cool).length;
    case 'long': return ss.some(s => s.dur >= 45) ? 1 : 0;
    case 'mins': return Math.round(ss.reduce((a, s) => a + (s.dur || 0), 0));
  }
  return 0;
}

/* ---------- Goals ---------- */
const GOAL_TYPES = {
  peso:    {n:'Peso corporal', unit:'kg', icon:'down'},
  cintura: {n:'Perímetro abdominal', unit:'cm', icon:'ruler'},
  sesiones:{n:'Sesiones', unit:'sesiones', icon:'bolt'},
  cardio:  {n:'Minutos de cardio', unit:'min', icon:'heart'},
  carga:   {n:'Carga en un ejercicio', unit:'kg', icon:'weight'},
  racha:   {n:'Racha de semanas', unit:'semanas', icon:'flame'},
  fuerza:  {n:'Fuerza', unit:'%', icon:'bolt'}
};
function lastVal(body, key, until) { let v = null; for (const b of body) { if (b.date > until) break; if (b[key] != null) v = b[key]; } return v; }
function goalState(g, sessions, body, until) {
  const ss = sessions.filter(s => s.date >= g.created && s.date <= until && (!g.deadline || s.date <= g.deadline + DAY));
  let cur = 0, pct = 0;
  if (g.type === 'peso' || g.type === 'cintura') {
    const key = g.type === 'peso' ? 'weight' : 'waist';
    cur = lastVal(body, key, until); if (cur == null) cur = g.start;
    const span = g.start - g.target;
    pct = span > 0 ? (g.start - cur) / span : cur <= g.target ? 1 : 0;
  } else if (g.type === 'sesiones') { cur = ss.length; pct = cur / g.target; }
  else if (g.type === 'cardio') { cur = ss.reduce((a, s) => a + (s.cardio?.min || 0), 0); pct = cur / g.target; }
  else if (g.type === 'carga') {
    cur = 0; for (const s of sessions) if (s.date <= until) for (const e of s.exercises || []) if (e.id === g.ex) for (const x of e.sets) if (x.done && x.w != null) cur = Math.max(cur, x.w);
    const span = g.target - (g.start || 0); pct = span > 0 ? (cur - (g.start || 0)) / span : cur >= g.target ? 1 : 0;
  } else if (g.type === 'racha') { cur = streakAt(sessions, until); pct = cur / g.target; }
  else if (g.type === 'fuerza') { cur = Math.max(0, Math.round(GP.strength(sessions.filter(s => s.date <= until)).gain)); pct = cur / g.target; }
  return {cur, pct: Math.max(0, Math.min(1, pct)), done: pct >= 1};
}
function streakAt(sessions, t) {
  const weeks = new Set(sessions.filter(s => s.date <= t).map(s => ws(s.date)));
  let w = ws(t), n = 0;
  if (!weeks.has(w)) w -= 7*DAY;
  while (weeks.has(w)) { n++; w -= 7*DAY; }
  return n;
}

/* ---------- Full derived state ---------- */
function compute(S, now) {
  const prof = S.profile, tgt = prof.weeklyTarget || 3;
  const sessions = [...S.sessions].sort((a, b) => a.date - b.date);
  const body = [...S.body].sort((a, b) => a.date - b.date);
  const goals = prof.goals || [];
  const evs = [...sessions.map(s => ({t: s.date, s})), ...body.map(b => ({t: b.date, b}))].sort((a, b) => a.t - b.t);
  const log = []; // {t, xp, label, kind}
  const weekPts = new Map(), add = (t, xp, label, kind, ref) => { log.push({t, xp, label, kind, ref}); const w = ws(t); weekPts.set(w, (weekPts.get(w) || 0) + xp); };
  const stPts = GP.strength(sessions).pts; let stI = 0;
  const c = {strength:0, sessions:0, streak:0, perfect:0, activeWeeks:0, minutes:0, cardio:0, prs:0, volume:0, kgLost:0, cmLost:0, early:0, night:0, full:0, comeback:0, photos:0, logs:0, challenges:0, goals:0};
  const badges = {}, goalsDone = {}, chDone = {}, prBySession = {}, weekPrs = new Map(), weekCount = new Map();
  const chCache = new Map();
  const chOf = w => { if (!chCache.has(w)) chCache.set(w, challengesFor(w, sessions, prof)); return chCache.get(w); };
  const done = [], bodyDays = new Set();
  let firstW = null, firstWaist = null, lastSess = null;
  const checkAll = t => {
    const w = ws(t);
    // challenges of the event's week
    const prs = weekPrs.get(w) || 0;
    const doneS = done, doneB = body.filter(b => b.date <= t);
    chOf(w).forEach((ch, i) => {
      const key = w + ':' + i;
      if (chDone[key]) return;
      if (challengeProgress(ch, w, doneS, doneB, prs) >= ch.n) { chDone[key] = t; c.challenges++; add(t, ch.xp, `Reto: ${ch.title}`, 'reto'); }
    });
    // goals
    for (const g of goals) {
      if (goalsDone[g.id] || t < g.created) continue;
      if (goalState(g, doneS, doneB, t).done) { goalsDone[g.id] = t; c.goals++; add(t, 150, `Meta cumplida: ${goalLabel(g)}`, 'meta'); }
    }
    // badges
    for (const b of BADGES) if (!badges[b.id] && c[b.k] >= b.v) { badges[b.id] = t; add(t, BADGE_XP, `Hito: ${b.n}`, 'hito', b.id); }
  };
  for (const e of evs) {
    if (e.s) {
      const s = e.s, w = ws(s.date);
      const nPr = GP.newRecords(done, s).filter(r => { const e = (s.exercises || []).find(x => x.id === r.id); return e && !e.pain && (e.rpe || 7) < 9; }).length; prBySession[s.id] = nPr;
      done.push(s);
      const sets = (s.exercises || []).reduce((a, x) => a + x.sets.filter(y => y.done).length, 0);
      const cm = s.cardio?.min || 0;
      let xp = 50 + sets * 5 + cm + nPr * 25 + (s.warm && s.cool ? 20 : 0);
      add(s.end || s.date, xp, `Sesión ${s.type === 'cardio' ? 'de cardio' : s.type === 'casa' ? 'en la Cueva' : 'de gimnasio'}`, 'sesion', s.id);
      const wc = (weekCount.get(w) || 0) + 1; weekCount.set(w, wc);
      if (wc === tgt) { add(s.date, 100, 'Objetivo semanal cumplido', 'semana'); c.perfect++; }
      weekPrs.set(w, (weekPrs.get(w) || 0) + nPr);
      while (stI < stPts.length && stPts[stI].t <= s.date) { c.strength = Math.max(c.strength, stPts[stI].idx - 100); stI++; }
      c.sessions++; c.minutes += s.dur || 0; c.cardio += cm; c.prs += nPr; c.volume += GP.volume(s);
      c.streak = Math.max(c.streak, streakAt(done, s.date));
      c.activeWeeks = new Set(done.map(x => ws(x.date))).size;
      const h = new Date(s.date).getHours();
      if (h < 8) c.early = 1; if (h >= 21) c.night = 1;
      if (s.dur >= 55 && s.warm && s.cool) c.full = 1;
      if (lastSess && s.date - lastSess.date >= 14*DAY) c.comeback = 1;
      lastSess = s;
    } else {
      const b = e.b, dk = GP.dayKey(b.date);
      if (!bodyDays.has(dk)) { bodyDays.add(dk); add(b.date, 10 + (b.photo ? 15 : 0), 'Registro corporal', 'cuerpo'); }
      c.logs++; if (b.photo) c.photos++;
      if (b.weight != null) { if (firstW == null) firstW = b.weight; c.kgLost = Math.max(c.kgLost, firstW - b.weight); }
      if (b.waist != null) { if (firstWaist == null) firstWaist = b.waist; c.cmLost = Math.max(c.cmLost, firstWaist - b.waist); }
    }
    checkAll(e.t);
  }
  // goals created after their data already qualifies: check at now
  checkAll(now);
  const xp = log.reduce((a, x) => a + x.xp, 0);
  const cw = ws(now);
  const weeks = [...weekPts.entries()].map(([w, p]) => ({w, p})).sort((a, b) => b.p - a.p);
  const thisPts = weekPts.get(cw) || 0;
  // ghost: you, 4 weeks ago, at the same point of the week
  const elapsed = now - cw;
  const ghostW = cw - 28*DAY, lastW = cw - 7*DAY;
  const ptsUntil = (w, ms) => log.filter(x => x.t >= w && x.t < w + ms).reduce((a, x) => a + x.xp, 0);
  const best = weeks.filter(x => x.w !== cw)[0] || null;
  const rank = weeks.findIndex(x => x.w === cw) + 1 || weeks.filter(x => x.p > thisPts).length + 1;
  const chNow = chOf(cw).map((ch, i) => ({...ch, cur: challengeProgress(ch, cw, sessions, body, weekPrs.get(cw) || 0), done: !!chDone[cw + ':' + i]}));
  return {
    xp, lv: level(xp), log: log.sort((a, b) => b.t - a.t), counters: c, badges, goalsDone, chDone, prBySession,
    week: {pts: thisPts, league: league(thisPts), ghost: ptsUntil(ghostW, elapsed), ghostFull: weekPts.get(ghostW) || 0, last: ptsUntil(lastW, elapsed), lastFull: weekPts.get(lastW) || 0, best, rank, total: Math.max(weeks.length, 1), challenges: chNow, daysLeft: Math.ceil((cw + 7*DAY - now) / DAY)},
    weeks, bestLeague: league(weeks[0]?.p || 0), streak: streakAt(sessions, now)
  };
}
function goalLabel(g) {
  const T = GOAL_TYPES[g.type];
  if (g.type === 'carga') return `${GP.EXM[g.ex]?.n || 'Ejercicio'} ${g.target} kg`;
  if (g.type === 'peso' || g.type === 'cintura') return `${T.n} ${String(+g.target.toFixed(1)).replace('.', ',')} ${T.unit}`;
  if (g.type === 'fuerza') return `Fuerza +${g.target} %`;
  return `${g.target} ${T.unit}${g.type === 'racha' ? ' seguidas' : ''}`;
}
// XP for a session, for the in-workout counter (same formula as compute)
const sessionXp = (sets, cardioMin, prs, ritual) => 50 + sets * 5 + cardioMin + prs * 25 + (ritual ? 20 : 0);

return {level, cost, LEAGUES, league, BADGES, BADGE_XP, GOAL_TYPES, compute, goalState, goalLabel, challengesFor, sessionXp, streakAt};
})();
if (typeof module !== 'undefined') module.exports = GM;
