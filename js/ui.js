// ===== Oberfläche =====
const $ = s => document.querySelector(s);
const $$ = s => document.querySelectorAll(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const nf = (v, d = 0) => v.toLocaleString('de-DE', { minimumFractionDigits: d, maximumFractionDigits: d });
function fmtMoney(bn) {
  const a = Math.abs(bn);
  if (a >= 1000) return nf(bn / 1000, a >= 10000 ? 1 : 2) + ' Bio. $';
  if (a >= 10) return nf(bn, 0) + ' Mrd. $';
  if (a >= 1) return nf(bn, 1) + ' Mrd. $';
  return nf(bn * 1000, 0) + ' Mio. $';
}
function fmtPop(m) { return m >= 1 ? nf(m, m >= 100 ? 0 : 1) + ' Mio.' : nf(m * 1000, 0) + ' Tsd.'; }
function fmtSoldiers(k) { return k >= 1 ? nf(k, 0) + ' Tsd.' : nf(k * 1000, 0); }
function signed(v, d = 1) { const r = Math.round(v * 10 ** d) / 10 ** d; return (r > 0 ? '+' : r < 0 ? '−' : '±') + nf(Math.abs(r), d); }
function lvl(v) { return v >= 55 ? 'good' : v >= 35 ? 'warn' : 'bad'; }
const LVL_COLOR = { good: 'var(--good)', warn: 'var(--warn)', bad: 'var(--bad)' };
const isDesktop = () => matchMedia('(min-width: 900px)').matches;

const CAT_STYLE = { tax: ['💵', '#e0a91a'], mil: ['🪖', '#22a37e'], bil: ['🎓', '#3a8ee6'], ges: ['🏥', '#e8508f'], soz: ['🤲', '#ee8a2a'], inf: ['🛣️', '#8a63e8'], wif: ['🔬', '#1fb59a'], sic: ['🚓', '#5470e0'] };
const GROUP_STYLE = { volk: ['👥', '#e8508f'], elite: ['💼', '#e0a91a'], militaer: ['🪖', '#22a37e'] };
const IND_ICON = { bildung: '🎓', gesundheit: '🏥', infrastruktur: '🛣️', innovation: '💡', sicherheit: '🚓', bereitschaft: '🎯' };
const REGIME_STYLE = { D: ['🗳️', 'linear-gradient(135deg,#2a9ad6,#2a5fb8)'], A: ['🏛️', 'linear-gradient(135deg,#e08a1f,#b5520f)'], X: ['⚔️', 'linear-gradient(135deg,#e0457b,#962456)'] };

// Flaggen: Emoji auf Handy/Mac, Bild unter Windows (dort gibt es keine Flaggen-Emojis)
const USE_IMG_FLAGS = /Windows/.test(navigator.userAgent);
function flag(id, h = 20) {
  const iso = ISO2[id]; if (!iso) return '';
  if (USE_IMG_FLAGS || iso === 'XK') {
    return `<img class="flag" src="https://flagcdn.com/w80/${iso.toLowerCase()}.png" alt="" style="height:${h}px;width:${Math.round(h * 1.4)}px" loading="lazy" onerror="this.outerHTML='<span class=&quot;badge soft&quot;>${iso}</span>'">`;
  }
  return `<span class="flag-e" style="font-size:${Math.round(h * 1.05)}px">${String.fromCodePoint(...[...iso].map(c => 127397 + c.charCodeAt(0)))}</span>`;
}

const tip = $('#tooltip');
function showTip(html, ev) { tip.innerHTML = html; tip.classList.remove('hidden'); if (ev) { tip.style.left = Math.min(ev.clientX + 14, innerWidth - 270) + 'px'; tip.style.top = (ev.clientY + 14) + 'px'; } }
function hideTip() { tip.classList.add('hidden'); }

let pendingToasts = [];
function toast(text, kind = 'info') {
  const box = $('#toasts'); if (!box) return;
  if (!$('#modal').classList.contains('hidden')) { pendingToasts.push([text, kind]); return; }
  const el = document.createElement('div');
  el.className = 'toast ' + kind; el.textContent = text;
  box.appendChild(el);
  while (box.children.length > 3) box.firstChild.remove();
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 450); }, 3800);
}

// ================= Startbildschirm =================
const START_WORLD = initWorld();
powerIndex(START_WORLD);
let startMap = null, gameMap = null;
const QUICK = ['276', '840', '156', '643', '250', '826', '076', '356', '392', '792', '442', '408'];

function initStart() {
  $('#start').classList.remove('hidden');
  $('#game').classList.add('hidden');
  if (!startMap) {
    startMap = new WorldMap($('#startMap'), {
      fill: id => ({ color: REGIME_COLOR[COUNTRIES[id].regime] }),
      onClick: id => showPick(id),
      onHover: (id, ev) => id ? showTip(`<b>${esc(COUNTRIES[id].name)}</b>${REGIMES[COUNTRIES[id].regime].name} · Rang ${START_WORLD[id].rank}`, ev) : hideTip()
    });
    $('#startLegend').innerHTML = legendHTML();
    $('#quickPicks').innerHTML = QUICK.map(id => `<button class="chip" data-id="${id}">${flag(id, 18)} ${esc(COUNTRIES[id].name)}</button>`).join('');
    $('#quickPicks').onclick = e => { const b = e.target.closest('[data-id]'); if (b) { showPick(b.dataset.id); startMap.focus(b.dataset.id); } };
    const s = $('#search');
    s.addEventListener('input', () => {
      const q = s.value.trim().toLowerCase();
      const res = q ? Object.values(COUNTRIES).filter(c => c.name.toLowerCase().includes(q)).slice(0, 6) : [];
      $('#searchResults').innerHTML = res.map(c => `<button data-id="${c.id}">${flag(c.id, 18)} <span style="flex:1">${esc(c.name)}</span><span class="badge ${c.regime}">${REGIMES[c.regime].name}</span></button>`).join('');
    });
    $('#searchResults').addEventListener('click', e => {
      const d = e.target.closest('[data-id]'); if (!d) return;
      showPick(d.dataset.id); startMap.focus(d.dataset.id);
      $('#searchResults').innerHTML = ''; s.value = ''; s.blur();
    });
    $('#continueBtn').addEventListener('click', () => { if (loadGame()) startGame(); });
  }
  $('#continueBtn').classList.toggle('hidden', !hasSave());
}

function difficulty(c) {
  let d = 0;
  const dev = devLevel(c.gdp, c.pop);
  if (dev < 0.35) d += 2; else if (dev < 0.6) d += 1;
  if (c.debtPct > 110) d += 1;
  if (c.milPct > 6) d += 1;
  if (c.regime !== 'D') d += 1;
  if (c.pop < 1) d += 1;
  return d <= 1 ? ['Leicht', 1] : d <= 3 ? ['Mittel', 2] : ['Schwer', 3];
}

function showPick(id) {
  startMap.select(id);
  const c = COUNTRIES[id], w = START_WORLD[id];
  const [dl, ds] = difficulty(c);
  const name = $('#leaderName') ? $('#leaderName').value : randomName();
  const sheet = $('#pickSheet');
  sheet.innerHTML = `
    <div class="pick-head">${flag(id, 40)}<div><h2>${esc(c.name)}</h2><span class="badge ${c.regime}">${REGIME_STYLE[c.regime][0]} ${REGIMES[c.regime].name}</span></div><button class="icon-btn" id="pickClose">✕</button></div>
    <div class="tiles">
      <div class="tile"><div class="ic">👥</div><b>${fmtPop(c.pop)}</b><span>Einwohner</span></div>
      <div class="tile"><div class="ic">💰</div><b>${fmtMoney(c.gdp)}</b><span>Wirtschaft</span></div>
      <div class="tile"><div class="ic">🏆</div><b>Platz ${w.rank}</b><span>${rankTitle(w.rank)}</span></div>
      <div class="tile"><div class="ic">🪖</div><b>${fmtSoldiers(c.soldiers)}</b><span>Soldaten${c.nuclear ? ' ☢️' : ''}</span></div>
      <div class="tile"><div class="ic">🏦</div><b>${nf(c.debtPct)} %</b><span>Schulden</span></div>
      <div class="tile"><div class="ic">🎚️</div><b class="stars">${'⭐'.repeat(ds)}</b><span>${dl}</span></div>
    </div>
    <div class="muted small">Du wirst <b style="color:#fff">${esc(titleFor(c.regime, c))}</b> von ${esc(c.name)}.</div>
    <label class="field-label" for="leaderName">Dein Name (frei erfunden)</label>
    <div class="name-row"><input id="leaderName" value="${esc(name)}" maxlength="40"><button class="btn3d ghost" id="reroll" title="Zufälliger Name">🎲</button></div>
    <button class="btn3d gold block" id="startBtn">👑 Amt antreten</button>`;
  sheet.classList.add('open');
  $('#reroll').onclick = () => { $('#leaderName').value = randomName(); };
  $('#pickClose').onclick = () => { sheet.classList.remove('open'); startMap.select(null); };
  $('#startBtn').onclick = () => {
    if (hasSave() && !confirm('Es gibt einen gespeicherten Spielstand. Neues Spiel starten und ihn überschreiben?')) return;
    newGame(id, $('#leaderName').value.trim() || randomName());
    saveGame();
    sheet.classList.remove('open');
    startGame();
  };
}

// ================= Spiel =================
let tab = 'home', draft = null, selCountry = null, sheetOpen = false, mapMode = 'regime', worldSearch = '';

const realId = id => { const o = G.world[id] && G.world[id].owner; return o && o !== id && o !== G.id ? o : id; };
function gameFill(id) {
  if (id === G.id || G.world[id].owner === G.id) return { color: 'var(--me)', me: true };
  id = realId(id);
  const enemy = typeof atWarWith === 'function' && atWarWith(id);
  if (G.treaties[id] && G.treaties[id].vassal) return { color: 'var(--vassal)', enemy };
  if (mapMode === 'rel') return { color: relColor(G.rel[id] || 0), enemy };
  return { color: REGIME_COLOR[G.world[id].regime], enemy };
}
const ownedOrMe = id => id === G.id || G.world[id].owner === G.id;
function gameLabel(id) {
  if (id === G.id) return { badge: '⭐', force: true, me: true };
  if (G.world[id].owner !== id) return { hideFlag: true };
  const t = G.treaties[id] || {};
  if (atWarWith(id)) return { badge: '⚔️', force: true };
  if (t.vassal) return { badge: '👑', force: true };
  if (t.alliance) return { badge: '🛡️' };
  if (aiWarOf(id)) return { badge: '💥' };
  return {};
}
// Karte so ausrichten, dass das Land neben/über dem offenen Fenster sichtbar ist
function focusMap(id, zoom = 6) {
  if (!gameMap) return;
  const r = gameMap.svg.getBoundingClientRect();
  if (sheetOpen && isDesktop()) gameMap.focus(id, zoom, true, (454 + (r.width - 454) / 2) / r.width, 0.5);
  else if (sheetOpen) gameMap.focus(id, zoom, true, 0.5, 0.17);
  else gameMap.focus(id, zoom, true, 0.5, 0.42);
}

function startGame() {
  hideTip();
  $('#start').classList.add('hidden');
  $('#game').classList.remove('hidden');
  if (!gameMap) {
    gameMap = new WorldMap($('#gameMap'), {
      fill: gameFill,
      label: gameLabel,
      onClick: id => {
        if (id) id = realId(id);
        if (!id) { selCountry = null; gameMap.select(null); hideMini(); return; }
        selCountry = ownedOrMe(id) ? null : id;
        gameMap.select(id);
        if (sheetOpen && tab === 'world' && selCountry) { render(); $('#tabBody').scrollTop = 0; return; }
        if (sheetOpen) closeSheet(true);
        showMini(id);
      },
      onHover: (id, ev) => {
        if (!id) return hideTip();
        id = realId(id);
        const r = G.rel[id];
        showTip(`<b>${esc(COUNTRIES[id].name)}</b>${id === G.id ? 'Dein Land' : ownedOrMe(id) ? 'Teil deines Reiches' : `${REGIMES[G.world[id].regime].name} · Beziehung ${nf(r)} (${relLabel(r, id)})${isVassal(id) ? ' · 👑 Vasall' : ''}${atWarWith(id) ? ' · ⚔️ Krieg' : ''}`}`, ev);
      }
    });
    $('#nav').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.tab === tab && sheetOpen) closeSheet(); else { if (b.dataset.tab !== 'world') { selCountry = null; gameMap.select(null); } openTab(b.dataset.tab, true); }
    });
    $('#endTurn').addEventListener('click', onEndTurn);
    $('#sheetClose').addEventListener('click', () => closeSheet());
    $('#mapHome').addEventListener('click', () => focusMap(G.id, 9));
    $('#zoomIn').addEventListener('click', () => gameMap.zoomBy(1 / 1.8));
    $('#zoomOut').addEventListener('click', () => gameMap.zoomBy(1.8));
    $('#mapAll').addEventListener('click', () => gameMap.overview());
    $('#hudCountry').addEventListener('click', () => openTab('home', true));
    $('#resbar').addEventListener('click', e => { const r = e.target.closest('[data-go]'); if (r) openTab(r.dataset.go, true); });
    $('#warBanner').addEventListener('click', () => openTab('military', true));
    $('#mapMode').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      mapMode = b.dataset.mode; renderMapMode();
    });
    bindSheetHandle();
  }
  draft = null; selCountry = null;
  hideMini();
  tab = 'home';
  sheetOpen = false;
  renderMapMode();
  render();
  gameMap.focus(G.id, 9, false, 0.5, 0.42);
  if (!G.introSeen && G.turn === 0 && typeof introText === 'function') showIntro();
  else if (G.queue.length) runQueue();
  else if (G.over) showGameOver();
}
function showIntro() {
  const c = COUNTRIES[G.id];
  const facts = introFacts(G.id);
  let h = `<div class="art info"><span class="fl">${flag(G.id, 30)}</span><div class="emo">👑</div><h2>Willkommen im Amt!</h2></div>
    <p><b>${esc(titleFor(G.regime, c))} ${esc(G.leader)}</b>, du übernimmst ${esc(c.name)}.</p>
    <p>${esc(introText(G.id))}</p>`;
  if (facts.length) h += `<div class="sec" style="margin-top:12px">📋 Ausgangslage</div>` + facts.map(([i, t, k]) => `<div class="alert ${k === 'bad' ? 'bad' : k === 'good' ? 'good' : ''}"><span class="ai">${i}</span><div>${esc(t)}</div></div>`).join('');
  h += `<div class="sec" style="margin-top:12px">🎮 So geht's</div>
    <div class="howto"><div><span>🗺️</span><p>Tippe auf ein Land für Infos und Diplomatie. Ziehen & Zwei-Finger-Zoom bewegen die Karte.</p></div>
    <div><span>🧭</span><p>Unten öffnest du die Fenster: Lage, Haushalt, Welt, Militär und Regierung.</p></div>
    <div><span>▶️</span><p>Mit <b>Weiter</b> endet ein Quartal. Jedes Jahr legst du den Haushalt neu fest.</p></div></div>
    <div class="opts"><button class="btn3d gold block" id="introOk">🚀 Los geht's!</button></div>`;
  openModal(h);
  $('#introOk').onclick = () => { G.introSeen = true; saveGame(); closeModal(); if (G.queue.length) runQueue(); };
}

function renderMapMode() {
  $$('#mapMode button').forEach(b => b.classList.toggle('on', b.dataset.mode === mapMode));
  $('#gameLegend').innerHTML = `<span><i style="background:var(--me)"></i>Du</span>` + (vassals().length ? `<span><i style="background:var(--vassal)"></i>Vasall</span>` : '') + (mapMode === 'rel'
    ? `<span>Feind<span class="legend-grad"></span>Freund</span>`
    : legendHTML());
  gameMap.recolor();
}

function openTab(t, open) {
  tab = t;
  if (open) sheetOpen = true;
  hideMini();
  render();
  $('#tabBody').scrollTop = 0;
}
function closeSheet(silent) {
  sheetOpen = false;
  $('#sheet').classList.remove('open', 'tall');
  $('#game').classList.remove('sheet-open');
  $$('#nav button').forEach(b => b.classList.remove('on'));
  if (!silent && selCountry) showMini(selCountry);
}

// ---------- Mini-Karte beim Antippen eines Landes ----------
let miniId = null;
function hideMini() { miniId = null; $('#miniCard').classList.add('hidden'); $('#game').classList.remove('has-mini'); }
function showMini(id) {
  miniId = id;
  const box = $('#miniCard'), c = COUNTRIES[id], w = G.world[id];
  let h;
  if (ownedOrMe(id)) {
    const isMe = id === G.id;
    h = `<div class="mini-top">${flag(id, 34)}<div><h3>${esc(c.name)}</h3><div class="sub">${isMe ? `⭐ Dein Land · ${REGIMES[G.regime].name}` : (G.annexed.find(a => a.id === id) || {}).mode === 'war' ? '🗺️ Erobert – Teil deines Reiches' : '🧩 Vereinigt – Teil deines Reiches'}</div></div><button class="icon-btn" id="miniClose">✕</button></div>
      <div class="mini-stats"><span>👥 ${fmtPop(isMe ? G.pop : w.pop)}</span><span>👍 Rückhalt ${nf(support())} %</span><span>🏆 Rang ${G.world[G.id].rank}</span></div>
      <div class="mini-btns"><button class="btn3d gold" data-mgo="home">🏠 Lage der Nation</button><button class="btn3d narrow" data-mgo="budget">💰</button></div>`;
  } else {
    const r = G.rel[id], me = G.world[G.id];
    const ratio = w.strength / Math.max(me.strength, 0.01);
    const war = atWarWith(id);
    h = `<div class="mini-top">${flag(id, 34)}<div><h3>${esc(c.name)}</h3><div class="sub"><span class="badge ${w.regime}">${REGIME_STYLE[w.regime][0]} ${REGIMES[w.regime].name}</span>Rang ${w.rank}${isNeighbor(id) ? ' · 🏠 Nachbar' : ''}</div></div>${relPill(id)}<button class="icon-btn" id="miniClose">✕</button></div>
      <div class="relbar" style="margin-top:10px"><i style="left:${(r + 100) / 2}%"></i></div>
      <div class="mini-stats"><span>${relLabel(r, id)}</span>${treatyIcons(id) ? `<span>${treatyIcons(id)}</span>` : ''}${isVassal(id) ? '<span>👑 Vasall</span>' : ''}${aiWarOf(id) ? `<span>💥 Krieg mit ${esc(COUNTRIES[aiWarOf(id).a === id ? aiWarOf(id).b : aiWarOf(id).a].name)}</span>` : ''}<span>💰 ${fmtMoney(w.gdp)}</span><span>💪 ${ratio >= 1 ? nf(ratio, 1) + '×' : '1/' + nf(1 / ratio, 1)}${w.nuclear ? ' ☢️' : ''}</span></div>
      <div class="mini-btns">${war ? '<button class="btn3d red" data-mgo="military">⚔️ Zur Front</button>' : ''}<button class="btn3d ${war ? 'ghost' : 'gold'}" data-mgo="world">🤝 Diplomatie</button></div>`;
  }
  box.innerHTML = h;
  box.classList.remove('hidden');
  box.style.animation = 'none'; void box.offsetWidth; box.style.animation = '';
  $('#game').classList.add('has-mini');
  $('#miniClose').onclick = () => { selCountry = null; gameMap.select(null); hideMini(); };
  box.querySelectorAll('[data-mgo]').forEach(b => b.onclick = () => {
    const t = b.dataset.mgo;
    if (t === 'world') selCountry = id;
    openTab(t, true);
    if (t === 'world') setTimeout(() => focusMap(id, 7), 50);
  });
}
function bindSheetHandle() {
  const h = $('#sheetHandle'); let sy = null;
  h.addEventListener('pointerdown', e => { sy = e.clientY; h.setPointerCapture(e.pointerId); });
  h.addEventListener('pointerup', e => {
    if (sy === null) return;
    const dy = e.clientY - sy; sy = null;
    const sh = $('#sheet');
    if (dy > 50) { if (sh.classList.contains('tall')) sh.classList.remove('tall'); else closeSheet(); }
    else if (dy < -40) sh.classList.add('tall');
    else sh.classList.toggle('tall');
  });
}

const TAB_TITLES = { home: '🏠 Lage der Nation', budget: '💰 Haushalt', world: '🌍 Welt & Diplomatie', military: '🪖 Streitkräfte', gov: '🏛️ Regierung' };
function render() {
  if (!draft) draft = { ...G.budget, soldiers: G.soldiers };
  if (typeof checkAchievements === 'function') checkAchievements().forEach(a => toast(`${a.icon} Erfolg freigeschaltet: ${a.name}!`, 'gold'));
  renderHud();
  renderWarBanner();
  const sh = $('#sheet');
  sh.classList.toggle('open', sheetOpen);
  $('#game').classList.toggle('sheet-open', sheetOpen);
  const th = $('#topUi').offsetHeight;
  if (th) $('#game').style.setProperty('--top-h', th + 'px');
  if (miniId && G.world[miniId]) showMini(miniId);
  $$('#nav button').forEach(b => {
    b.classList.toggle('on', b.dataset.tab === tab && sheetOpen);
    const dot = b.querySelector('.dot');
    const need = b.dataset.tab === 'budget' && G.q === 1 && G.budgetYear < G.year;
    if (need && !dot) b.insertAdjacentHTML('beforeend', '<i class="dot"></i>'); else if (!need && dot) dot.remove();
  });
  $('#sheetTitle').textContent = TAB_TITLES[tab];
  SPARKS = [];
  const body = $('#tabBody');
  body.innerHTML = { home: tabHome, budget: tabBudget, world: tabWorld, military: tabMilitary, gov: tabGov }[tab]();
  ({ home: bindHome, budget: bindBudget, world: bindWorld, military: bindBudget, gov: bindGov }[tab])();
}

function renderWarBanner() {
  const b = $('#warBanner');
  if (!G.war) { b.classList.add('hidden'); return; }
  const W = G.war;
  b.classList.remove('hidden');
  b.innerHTML = `<div class="wb-top">${flag(G.id, 18)} <b>⚔️ Krieg</b> ${flag(W.enemy, 18)} <span>${esc(COUNTRIES[W.enemy].name)}</span></div>${frontBarHTML(W.front)}`;
}
function renderHud() {
  const c = COUNTRIES[G.id], f = finances(), me = G.world[G.id], s = support();
  const realm = myLand().length;
  $('#hudCountry').innerHTML = `${flag(G.id, 30)}<div><div class="nm">${esc(c.name)}${realm > 1 ? ` <small class="muted">+${realm - 1}</small>` : ''}</div><div class="ld"><span class="hud-date-inline">${quarterLabel()} · </span>${esc(titleFor(G.regime, c))} ${esc(G.leader)}</div></div>`;
  $('#hudDate').textContent = `📅 ${quarterLabel()}`;
  const res = (ic, col, label, val, cls = '', go = 'home') => `<div class="res" data-go="${go}"><div class="ic" style="--c:${col}">${ic}</div><div><small>${label}</small><b class="${cls}">${val}</b></div></div>`;
  const bal = f.balance / G.gdp * 100;
  $('#resbar').innerHTML =
    res('👍', '#e8508f', 'Rückhalt', nf(s) + ' %', 'lvl-' + lvl(s)) +
    res('📈', '#1fb59a', 'Wachstum', signed(G.growth) + ' %', G.growth >= 1 ? 'lvl-good' : G.growth >= 0 ? 'lvl-warn' : 'lvl-bad') +
    res('💰', '#e0a91a', 'Wirtschaft', fmtMoney(G.gdp)) +
    res('⚖️', '#3a8ee6', 'Haushalt', signed(bal) + ' %', bal >= -3 ? '' : 'lvl-warn', 'budget') +
    res('🏦', '#8a63e8', 'Schulden', nf(f.debtRatio) + ' %', f.debtRatio > 150 ? 'lvl-bad' : f.debtRatio > 90 ? 'lvl-warn' : '', 'budget') +
    res('🏆', '#ee8a2a', 'Machtrang', `${me.rank}. ${rankTitle(me.rank)}`, '', 'world') +
    (G.war ? res('⚔️', '#c23a4f', 'Front', (G.war.front > 0 ? '+' : '') + nf(G.war.front), G.war.front >= 0 ? 'lvl-good' : 'lvl-bad', 'military') : '');
}

// ---------- Lage ----------
function tabHome() {
  const s = support(), R = REGIMES[G.regime], prev = G.history[G.history.length - 2];
  let h = `<div class="hero"><div class="gauge" style="--p:${clamp(s, 0, 100)};--col:${LVL_COLOR[lvl(s)]}"><div><div><b>${nf(s)}</b><small>Rückhalt</small></div></div></div>
    <div><h3>${s >= 55 ? 'Du sitzt fest im Sattel' : s >= 35 ? 'Dein Stuhl wackelt' : 'Gefahr! Du könntest stürzen'}</h3>
    <p>${R.name}: Bevölkerung zählt ${R.w.volk * 100} %, Elite ${R.w.elite * 100} %, Militär ${R.w.militaer * 100} %.</p></div></div>`;

  const al = [];
  if (G.nextElection !== null) {
    const p = pollShare();
    al.push([p >= 52 ? 'info' : p >= 47 ? '' : 'bad', '🗳️', `${G.regime === 'D' ? 'Wahl' : 'Gelenkte Wahl'} in <b>${G.nextElection} Quartal${G.nextElection === 1 ? '' : 'en'}</b> · Umfrage: <b>${nf(p)} %</b> (50 % nötig)`]);
  }
  if (G.war) al.push(['bad', '⚔️', `Krieg gegen <b>${esc(COUNTRIES[G.war.enemy].name)}</b> · ${frontText(G.war.front)} · Kriegsmüdigkeit ${nf(G.war.weariness)}`]);
  if (G.lastReport) G.lastReport.warnings.forEach(w => al.push(['bad', '⚠️', esc(w)]));
  if (G.q === 1 && G.budgetYear < G.year) al.push(['info', '💰', `Neues Haushaltsjahr ${G.year} – schau in den Haushalt!`]);
  if (G.regime === 'D' && G.groups.volk < 45) al.push(['', '📢', 'Die Bevölkerung ist unzufrieden – es drohen Demonstrationen.']);
  h += al.map(([k, i, t]) => `<div class="alert ${k}"><span class="ai">${i}</span><div>${t}</div></div>`).join('');

  h += `<div class="sec">💪 Deine Machtbasis</div>`;
  const gt = groupTargets();
  for (const g of GROUPS) {
    const v = G.groups[g.k], tr = prev ? v - prev[g.k] : 0;
    const [ic, col] = GROUP_STYLE[g.k];
    const parts = gt[g.k].parts.filter(p => p.label !== 'Grundstimmung' && Math.abs(p.v) >= 1.5).sort((a, b) => Math.abs(b.v) - Math.abs(a.v)).slice(0, 3);
    h += `<div class="group"><div class="gi" style="--c:${col}">${ic}</div><div class="gb">
      <div class="gt"><span>${g.name} <small class="muted">· ${R.w[g.k] * 100} %</small></span><span>${Math.abs(tr) >= 0.5 ? `<span class="trend ${tr > 0 ? 'up-c' : 'down-c'}">${tr > 0 ? '▲' : '▼'}${nf(Math.abs(tr))}</span>` : ''} <b class="lvl-${lvl(v)}">${nf(v)}</b></span></div>
      <div class="bar"><i style="width:${clamp(v, 0, 100)}%;--c:${LVL_COLOR[lvl(v)]}"></i></div>
      <div class="why">${parts.map(p => `<span class="pill ${p.v > 0 ? 'up' : 'down'}">${esc(p.label)} ${signed(p.v, 0)}</span>`).join('')}</div></div></div>`;
  }

  h += `<div class="sec">🏙️ Zustand des Landes</div><div class="ind-grid">`;
  for (const i of IND) {
    const v = G.ind[i.k];
    h += `<div class="ind"><div class="it"><span>${IND_ICON[i.k]} ${i.name}</span><b>${nf(v)}</b></div><div class="bar"><i style="width:${clamp(v, 0, 100)}%;--c:${LVL_COLOR[lvl(v)]}"></i></div></div>`;
  }
  h += `</div>`;

  h += `<div class="sec">📊 Verlauf</div><div class="spark-grid">
    ${spark('👍 Rückhalt', G.history.map(x => [x.t, x.support]), v => nf(v), 50)}
    ${spark('📈 Wachstum', G.history.map(x => [x.t, x.growth]), v => signed(v) + ' %', 0)}
    ${spark('💰 Wirtschaft', G.history.map(x => [x.t, x.gdp]), v => fmtMoney(v))}
    ${spark('🏦 Schulden', G.history.map(x => [x.t, x.debtRatio]), v => nf(v) + ' %')}
  </div>`;
  if (typeof ACHIEVEMENTS !== 'undefined') {
    const got = achLoad(), n = ACHIEVEMENTS.filter(a => got[a.id]).length;
    h += `<details class="box"><summary>🏅 Erfolge (${n}/${ACHIEVEMENTS.length})</summary><div class="ach-grid">${ACHIEVEMENTS.map(a => `<div class="ach ${got[a.id] ? 'on' : ''}"><span>${a.icon}</span><b>${a.name}</b><small>${a.desc}</small></div>`).join('')}</div></details>`;
  }
  h += `<div class="sec">📰 Nachrichten</div><div class="news-list">${G.log.slice(0, 8).map(l => `<div class="news-item ${l.kind}"><em>${l.when}</em>${esc(l.text)}</div>`).join('')}</div>`;
  return h;
}
function bindHome() { bindSparks(); }

let SPARKS = [];
function spark(label, pts, fmt, ref = null) {
  const id = SPARKS.length;
  const W = 180, H = 44;
  const vals = pts.map(p => p[1]);
  let lo = Math.min(...vals, ref ?? Infinity), hi = Math.max(...vals, ref ?? -Infinity);
  if (hi - lo < 1e-9) { hi += 1; lo -= 1; }
  const pad = (hi - lo) * 0.12; lo -= pad; hi += pad;
  const x = i => pts.length < 2 ? W / 2 : i / (pts.length - 1) * W;
  const y = v => H - (v - lo) / (hi - lo) * H;
  SPARKS.push({ pts, fmt, x });
  const last = vals[vals.length - 1];
  const d = pts.length > 1 ? pts.map((p, i) => (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(p[1]).toFixed(1)).join('') : `M0 ${y(last)}L${W} ${y(last)}`;
  return `<div class="spark"><div class="lbl"><span>${label}</span><b>${fmt(last)}</b></div>
    <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" data-spark="${id}">
      ${ref !== null ? `<line class="ref" x1="0" x2="${W}" y1="${y(ref)}" y2="${y(ref)}" vector-effect="non-scaling-stroke"/>` : ''}
      <path class="line" d="${d}" vector-effect="non-scaling-stroke"/>
      <line class="cross hidden" y1="0" y2="${H}" vector-effect="non-scaling-stroke"/>
      <rect class="hit" x="0" y="-6" width="${W}" height="${H + 12}"/>
    </svg></div>`;
}
function bindSparks() {
  $$('[data-spark]').forEach(svg => {
    const sp = SPARKS[+svg.dataset.spark]; if (!sp) return;
    const cross = svg.querySelector('.cross');
    const move = ev => {
      const r = svg.getBoundingClientRect(), n = sp.pts.length;
      const i = clamp(Math.round((ev.clientX - r.left) / r.width * (n - 1)), 0, n - 1);
      cross.setAttribute('x1', sp.x(i)); cross.setAttribute('x2', sp.x(i)); cross.classList.remove('hidden');
      showTip(`<b>${sp.fmt(sp.pts[i][1])}</b>${sp.pts[i][0]}`, ev);
    };
    svg.addEventListener('pointermove', move);
    svg.addEventListener('pointerdown', move);
    svg.addEventListener('pointerleave', () => { cross.classList.add('hidden'); hideTip(); });
  });
}

// ---------- Haushalt ----------
function draftBudget() { const b = { ...draft }; delete b.soldiers; return b; }
function withDraft(fn) {
  const saved = { b: G.budget, s: G.soldiers };
  G.budget = draftBudget(); G.soldiers = draft.soldiers;
  try { return fn(); } finally { G.budget = saved.b; G.soldiers = saved.s; }
}
function draftChanged() { return CATS.some(c => Math.abs(draft[c.k] - G.budget[c.k]) > 0.001) || draft.tax !== G.budget.tax || draft.soldiers !== G.soldiers; }
function moneyTilesHTML() {
  const f = withDraft(() => finances());
  const pct = f.balance / G.gdp * 100;
  return `<div class="money-tiles">
    <div class="money" style="--c:#1d9e7f"><div class="ic">💵</div><b>${fmtMoney(f.revenue)}</b><span>Einnahmen/Jahr</span></div>
    <div class="money" style="--c:#c9436e"><div class="ic">💸</div><b>${fmtMoney(f.spend)}</b><span>Ausgaben/Jahr</span></div>
    <div class="money" style="--c:${pct >= -1 ? '#2f8ad0' : pct >= -3.5 ? '#c7861a' : '#c23a4f'}"><div class="ic">${pct >= 0 ? '😊' : pct >= -3.5 ? '😬' : '😱'}</div><b>${signed(pct)} %</b><span>${f.balance >= 0 ? 'Überschuss' : 'Defizit'}</span></div>
  </div>
  <div class="small muted" style="margin-top:8px;text-align:center">Schulden ${nf(f.debtRatio)} % · Zinsen ${fmtMoney(f.interest)}/Jahr (${nf(f.rate, 1)} %)${f.debtRatio > 150 ? ' · <span class="lvl-bad">ab 200 % droht die Pleite!</span>' : ''}</div>`;
}
function sliderHTML(k, name, sub, min, max, step, val) {
  const [ic, col] = CAT_STYLE[k] || ['🎚️', '#e0a91a'];
  return `<div class="slider" style="--c:${col}"><div class="st"><div class="si">${ic}</div><div class="sn"><b>${name}</b><small>${sub}</small></div><div class="sv" id="v_${k}"></div></div>
    <input type="range" min="${min}" max="${max}" step="${step}" value="${val}" data-k="${k}">
    <div class="sf"><span id="h_${k}"></span><span id="i_${k}" class="muted"></span></div></div>`;
}
function tabBudget() {
  const supp = G.budgetYear === G.year && G.q !== 1;
  let h = '';
  if (G.q === 1) h += `<div class="alert info"><span class="ai">📅</span><div>Haushaltsjahr ${G.year}: Jetzt kannst du alles ohne Nachteile neu verteilen.</div></div>`;
  else if (supp) h += `<div class="alert"><span class="ai">⚠️</span><div>Mitten im Jahr ist jede Änderung ein <b>Nachtragshaushalt</b> – die Wirtschaftselite ist dann verärgert (−3).</div></div>`;
  h += `<div id="moneyTiles">${moneyTilesHTML()}</div>`;
  h += `<div class="sec">💵 Einnahmen</div>`;
  h += sliderHTML('tax', 'Steuern & Abgaben', `Gewohnt: ${nf(G.taxNorm)} %`, 10, 60, 0.5, draft.tax);
  h += `<div class="sec">💸 Ausgaben <small class="muted">(in % der Wirtschaft)</small></div>`;
  for (const c of CATS) {
    const max = c.k === 'mil' ? 30 : Math.ceil(c.ref * G.exp * 3);
    h += sliderHTML(c.k, c.name, c.desc, 0, max, 0.1, draft[c.k]);
  }
  const f = finances();
  h += `<div class="small muted" style="padding:4px 4px 0">🏢 Verwaltung fest ${nf(ADMIN, 1)} % (${fmtMoney(f.admin)}) · 💳 Zinsen ${fmtMoney(f.interest)}${f.polSpend ? ` · 🏗️ Projekte & Basen ${fmtMoney(f.polSpend)}` : ''}${f.polRev ? ` · 💰 Sonstige Einnahmen ${fmtMoney(f.polRev)}` : ''}</div>`;
  h += `<div class="sticky-actions"><button class="btn3d gold" id="applyBudget">✅ Beschließen</button><button class="btn3d ghost" id="resetBudget">↩️</button></div>`;
  h += projectsHTML();
  return h;
}
function setFill(inp) { const p = (inp.value - inp.min) / (inp.max - inp.min) * 100; inp.style.setProperty('--p', p + '%'); }
function updateBudgetLabels() {
  const t = withDraft(() => indicatorTargets());
  const set = (id, html) => { const e = document.getElementById(id); if (e) e.innerHTML = html; };
  set('v_tax', `${nf(draft.tax, 1)} %<small>${fmtMoney(G.gdp * draft.tax / 100)}</small>`);
  const td = draft.tax - G.taxNorm;
  set('h_tax', Math.abs(td) < 0.5 ? '<span class="tag ok">normal</span>' : td > 0 ? `<span class="tag bad">zu hoch – Ärger & weniger Wachstum</span>` : `<span class="tag good">niedrig – beliebt</span>`);
  for (const c of CATS) {
    set('v_' + c.k, `${nf(draft[c.k], 1)} %<small>${fmtMoney(G.gdp * draft[c.k] / 100)}</small>`);
    const r = withDraft(() => ratioOf(c.k));
    const [l, k] = fundingLabel(r);
    set('h_' + c.k, `<span class="tag ${k}">${l}</span>`);
    const ind = IND.find(i => i.cat === c.k);
    if (ind) {
      const cur = G.ind[ind.k], tg = t[ind.k];
      set('i_' + c.k, `${IND_ICON[ind.k]} ${nf(cur)} → <b style="color:#fff">${nf(tg)}</b> ${tg > cur + 2 ? '<span class="up-c">▲</span>' : tg < cur - 2 ? '<span class="down-c">▼</span>' : ''}`);
    } else if (c.k === 'mil') set('i_' + c.k, `Militär erwartet ~${nf(milExpect(), 1)} %`);
    else if (c.k === 'soz') set('i_' + c.k, `wirkt sofort aufs Volk`);
  }
  set('moneyTiles', moneyTilesHTML());
  const ab = $('#applyBudget'); if (ab) ab.disabled = !draftChanged();
  if (tab === 'military') updateMilitaryLabels(t);
}
function bindBudget() {
  $$('#tabBody input[type=range]').forEach(inp => {
    setFill(inp);
    inp.addEventListener('input', () => { draft[inp.dataset.k] = +inp.value; setFill(inp); updateBudgetLabels(); });
  });
  const ab = $('#applyBudget');
  if (ab) ab.onclick = () => {
    const msgs = applyBudget(draftBudget(), draft.soldiers);
    draft = null; saveGame(); render();
    toast(msgs && msgs.length ? '✅ Beschlossen. ' + msgs.join(' ') : '✅ Haushalt beschlossen!', msgs && msgs.length ? 'warn' : 'good');
  };
  const rb = $('#resetBudget'); if (rb) rb.onclick = () => { draft = null; render(); };
  updateBudgetLabels();
}

// ---------- Militär ----------
function tabMilitary() {
  const ranks = Object.values(G.world).filter(w => w.owner === w.id).sort((a, b) => b.strength - a.strength);
  const myRank = ranks.findIndex(w => w.id === G.id) + 1;
  const c = COUNTRIES[G.id];
  const maxS = Math.max(G.soldiers * 2, G.pop * 1000 * 0.03, 5);
  let h = G.war ? warPanelHTML() : '';
  h += `<div class="tiles" style="margin-top:0">
    <div class="tile"><div class="ic">💪</div><b>${nf(G.strength)}</b><span>Stärke · Platz ${myRank}</span></div>
    <div class="tile"><div class="ic">${G.world[G.id].nuclear ? '☢️' : '🚫'}</div><b>${G.world[G.id].nuclear ? 'Atommacht' : (G.projects || []).some(p => p.k === 'atom') ? 'In Arbeit' : 'Keine'}</b><span>Atomwaffen</span></div>
    <div class="tile"><div class="ic">🎯</div><b class="lvl-${lvl(G.ind.bereitschaft)}">${nf(G.ind.bereitschaft)}</b><span>Bereitschaft</span></div>
  </div>`;
  if (G.world[G.id].nuclear) h += `<div class="alert info"><span class="ai">☢️</span><div>Deine Atomwaffen dienen nur der Abschreckung: Kaum jemand wird es wagen, dich direkt anzugreifen.</div></div>`;
  h += `<div class="sec">⚙️ Streitkräfte planen</div>`;
  h += sliderHTML('mil', 'Militärbudget', 'Sold, Ausrüstung, Ausbildung', 0, 30, 0.1, draft.mil);
  h += `<div class="slider" style="--c:#22a37e"><div class="st"><div class="si">🪖</div><div class="sn"><b>Truppenstärke</b><small>Soldaten unter Waffen</small></div><div class="sv" id="v_sold"></div></div>
    <input type="range" min="0" max="${Math.round(maxS)}" step="${maxS > 200 ? 5 : maxS > 20 ? 1 : 0.1}" value="${draft.soldiers}" data-k="soldiers">
    <div class="sf"><span id="h_sold"></span><span id="i_sold" class="muted"></span></div></div>`;
  h += `<div class="small muted" style="padding:0 4px">💡 Soldaten kosten Sold – der Rest geht in Ausrüstung. Viele Soldaten ohne Ausrüstung = schlechte Bereitschaft, und sie fehlen der Wirtschaft.</div>`;
  h += `<div class="sticky-actions"><button class="btn3d gold" id="applyBudget">✅ Beschließen</button><button class="btn3d ghost" id="resetBudget">↩️</button></div>`;
  h += militaryExtraHTML();
  const nb = [...myNeighborSet()];
  const list = [...new Set([G.id, ...nb, ...allies().slice(0, 6), ...ranks.slice(0, 5).map(w => w.id)])].map(id => G.world[id]).sort((a, b) => b.strength - a.strength);
  h += `<div class="sec">⚔️ Kräftevergleich</div>`;
  for (const w of list) {
    const isMe = w.id === G.id, tags = [];
    if (nb.includes(w.id)) tags.push('Nachbar');
    if (G.treaties[w.id] && G.treaties[w.id].alliance) tags.push('🛡️ Verbündet');
    h += `<button class="country-row" ${isMe ? '' : `data-sel="${w.id}"`} style="${isMe ? 'box-shadow:inset 0 0 0 2px var(--gold)' : ''}">${flag(w.id, 20)}<div class="cn">${esc(COUNTRIES[w.id].name)}${w.nuclear ? ' ☢️' : ''}<small>${tags.join(' · ') || fmtSoldiers(w.soldiers) + ' Soldaten'}</small></div><b class="num-font">💪 ${nf(w.strength)}</b></button>`;
  }
  h += `<p class="small muted">💡 Krieg erklärst du in der Welt-Ansicht beim jeweiligen Land. Gegen Atommächte ist Krieg ausgeschlossen – Abschreckung.</p>`;
  return h;
}
function updateMilitaryLabels(t) {
  const f = withDraft(() => finances());
  const set = (id, html) => { const e = document.getElementById(id); if (e) e.innerHTML = html; };
  set('v_sold', `${fmtSoldiers(draft.soldiers)}<small>Sold ${fmtMoney(f.pers)}</small>`);
  set('h_sold', draft.soldiers < G.soldiers * 0.85 ? '<span class="tag bad">Abbau verärgert Militär</span>' : `<span class="tag ok">Ausrüstung ${fmtMoney(f.equip)}</span>`);
  const cur = G.ind.bereitschaft, tg = t.bereitschaft;
  set('i_sold', `🎯 ${nf(cur)} → <b style="color:#fff">${nf(tg)}</b> ${tg > cur + 2 ? '<span class="up-c">▲</span>' : tg < cur - 2 ? '<span class="down-c">▼</span>' : ''}`);
}

// ---------- Welt & Diplomatie ----------
function relPill(id) {
  const r = G.rel[id];
  return `<span class="relpill" style="background:${relColor(r)}">${r > 0 ? '+' : ''}${nf(r)}</span>`;
}
function treatyIcons(id) {
  const t = G.treaties[id] || {};
  return (t.alliance ? '🛡️' : '') + (t.trade ? '📦' : '') + (t.sanction ? '🚫' : '') + (G.sanctionsOnMe[id] ? '⚠️' : '');
}
function countryRow(id, sub = '') {
  return `<button class="country-row" data-sel="${id}">${flag(id, 22)}<div class="cn">${esc(COUNTRIES[id].name)}<small>${sub || relLabel(G.rel[id], id)} <span class="treaty-icons">${treatyIcons(id)}</span></small></div>${relPill(id)}</button>`;
}
function diploCardHTML(id) {
  const c = COUNTRIES[id], w = G.world[id], r = G.rel[id], me = G.world[G.id];
  const ratio = w.strength / Math.max(me.strength, 0.01);
  const pr = w.power / Math.max(me.power, 0.001);
  const intr = interest(id);
  const t = G.treaties[id] || {};
  const chips = [];
  if (t.alliance) chips.push('<span class="badge" style="background:#22a37e">🛡️ Bündnis</span>');
  if (t.trade) chips.push('<span class="badge" style="background:#3a8ee6">📦 Handel</span>');
  if (t.sanction) chips.push('<span class="badge" style="background:#c23a4f">🚫 Du sanktionierst</span>');
  if (G.sanctionsOnMe[id]) chips.push('<span class="badge" style="background:#c23a4f">⚠️ Sanktioniert dich</span>');
  if (t.vassal) chips.push('<span class="badge" style="background:#c9a227">👑 Dein Vasall</span>');
  if (atWarWith(id)) chips.push('<span class="badge" style="background:#c23a4f">⚔️ Im Krieg</span>');
  const aw = aiWarOf(id); if (aw) chips.push(`<span class="badge" style="background:#8a2a44">💥 Krieg mit ${esc(COUNTRIES[aw.a === id ? aw.b : aw.a].name)}</span>`);
  if (t.base) chips.push('<span class="badge" style="background:#22a37e">🪖 Deine Basis</span>');
  if (t.puppet) chips.push('<span class="badge" style="background:#8a63e8">🎭 Marionette</span>');
  else if (t.proGov > G.turn) chips.push('<span class="badge" style="background:#8a63e8">🗳️ Freundliche Regierung</span>');
  if (isNeighbor(id)) chips.push('<span class="badge soft">🏠 Nachbar</span>');
  if (c.nato) chips.push('<span class="badge soft">NATO</span>');
  if (c.eu) chips.push('<span class="badge soft">EU</span>');
  let acts = '';
  const ORDER = ['union', 'visit', 'aid', 'trade', 'customs', 'currency', 'alliance', 'base', 'vassal', 'ultimatum', 'sanction', 'war'];
  for (const a of [...DIPLO_ACTIONS].sort((x, y) => ORDER.indexOf(x.k) - ORDER.indexOf(y.k))) {
    if (a.show && !a.show(id)) continue;
    const why = diploBlock(id, a);
    const name = typeof a.name === 'function' ? a.name(id) : a.name;
    const col = { sanction: t.sanction ? 'teal' : 'red', visit: 'gold', aid: 'pink', trade: '', customs: '', currency: '', base: 'teal', alliance: 'teal', vassal: 'gold', union: 'pink', ultimatum: '', war: 'red' }[a.k];
    acts += `<button class="btn3d ${col} act" data-act="${a.k}" ${why ? 'disabled' : ''}><span class="ah"><span>${a.icon}</span>${name}</span><small>${why ? '🔒 ' + esc(why) : esc(a.hint(id))}</small></button>`;
  }
  return `<div class="dip-card">
    <div class="dip-top">${flag(id, 38)}<div><h3>${esc(c.name)}</h3><span class="badge ${w.regime}">${REGIME_STYLE[w.regime][0]} ${REGIMES[w.regime].name}</span></div><button class="icon-btn" id="dipClose">✕</button></div>
    <div class="relbar"><i style="left:${(r + 100) / 2}%"></i></div>
    <div class="relrow"><span>Feind</span><b>${relLabel(r, id)} (${r > 0 ? '+' : ''}${nf(r)})</b><span>Freund</span></div>
    <div style="display:flex;flex-wrap:wrap;gap:5px;margin-top:10px">${chips.join('')}</div>
    <div class="tiles" style="margin:12px 0 0">
      <div class="tile"><div class="ic">👥</div><b>${fmtPop(w.pop)}</b><span>Einwohner</span></div>
      <div class="tile"><div class="ic">💰</div><b>${fmtMoney(w.gdp)}</b><span>Wirtschaft</span></div>
      <div class="tile"><div class="ic">💪</div><b>${ratio >= 1 ? nf(ratio, 1) + '×' : '1/' + nf(1 / ratio, 1)}</b><span>Militär vs. dich${w.nuclear ? ' ☢️' : ''}</span></div>
    </div>
    <div class="alert info" style="margin-bottom:0"><span class="ai">${intr >= 1.5 ? '😍' : intr >= 0.9 ? '🙂' : '😐'}</span><div>${intr >= 1.5 ? `Du bist für ${esc(c.name)} sehr wichtig (${nf(pr < 1 ? 1 / pr : pr, 0)}× mächtiger) – Gesten wirken stark.` : intr >= 0.9 ? 'Ihr begegnet euch etwa auf Augenhöhe.' : `${esc(c.name)} ist viel mächtiger als du – du musst dich mehr anstrengen.`}</div></div>
    ${integLadderHTML(id)}
    ${readinessHTML(id)}
    <div class="act-grid">${acts}</div>
    ${intelHTML(id)}
  </div>`;
}
function readinessHTML(id) {
  const t = G.treaties[id] || {};
  if (t.vassal || atWarWith(id) || G.world[id].nuclear) return '';
  if (G.world[G.id].power < G.world[id].power * 2) return '';
  const r = vassalReadiness(id), p = clamp(r.score, 0, 100);
  return `<div class="ready-box"><div class="it"><span>👑 Bereitschaft zur Schutzherrschaft</span><b class="${r.score >= 100 ? 'lvl-good' : ''}">${r.score}/100</b></div>
    <div class="bar"><i style="width:${p}%;--c:${r.score >= 100 ? 'var(--good)' : 'var(--gold)'}"></i></div>
    <div class="why">${r.parts.sort((a, b) => b[1] - a[1]).map(([l, v]) => `<span class="pill ${v > 0 ? 'up' : 'down'}">${esc(l)} ${signed(v, 0)}</span>`).join('')}</div>
    ${r.score < 100 ? `<div class="small muted" style="margin-top:6px">Tipp: Bündnis lange pflegen, Handel treiben, Beziehung hochhalten. Kleine, arme oder bedrohte Länder suchen eher Schutz.</div>` : ''}</div>`;
}
function tabWorld() {
  const list = powerIndex(G.world), me = G.world[G.id], top = list[0];
  let h = '';
  if (selCountry && selCountry !== G.id) h += diploCardHTML(selCountry) + '<div style="height:14px"></div>';
  h += `<div class="rank-card"><div class="rk">#${me.rank}</div><div style="flex:1"><h3>🏆 ${rankTitle(me.rank)}</h3>
    <p>${me.rank === 1 ? 'Du bist die Nummer eins der Welt!' : `Ziel: Weltmacht. Nummer eins: ${esc(COUNTRIES[top.id].name)}`}</p>
    <div class="progress"><i style="width:${clamp(me.power / top.power * 100, 2, 100)}%"></i></div></div></div>`;
  const tg = tradeGrowth(), so = sanctionOnMe();
  h += `<div class="tiles">
    <div class="tile"><div class="ic">📦</div><b>${tradePartners().length}</b><span>Handel ${signed(tg, 2)} %</span></div>
    <div class="tile"><div class="ic">🛡️</div><b>${allies().length}</b><span>Verbündete</span></div>
    <div class="tile"><div class="ic">⚠️</div><b>${Object.keys(G.sanctionsOnMe).length}</b><span>Sanktionen gg. dich</span></div>
  </div>`;
  h += `<div class="search-box"><span>🔍</span><input id="worldSearch" type="search" placeholder="Land suchen …" value="${esc(worldSearch)}" autocomplete="off"></div><div id="worldResults" style="margin-top:8px"></div>`;
  const ids = Object.keys(G.rel);
  const nb = ids.filter(isNeighbor).sort((a, b) => G.rel[b] - G.rel[a]);
  const partners = ids.filter(id => G.treaties[id] && (G.treaties[id].alliance || G.treaties[id].trade)).sort((a, b) => G.rel[b] - G.rel[a]);
  const bigs = list.filter(w => w.id !== G.id).slice(0, 8).map(w => w.id);
  const hostile = ids.filter(id => G.rel[id] <= -30).sort((a, b) => G.rel[a] - G.rel[b]).slice(0, 8);
  const smallFriends = ids.filter(id => interest(id) >= 1.6 && G.rel[id] > -30 && !(G.treaties[id] || {}).alliance).sort((a, b) => G.rel[b] - G.rel[a]).slice(0, 6);
  const land = myLand().filter(id => id !== G.id), vs = vassals();
  if (land.length || vs.length) {
    h += `<div class="sec">👑 Dein Reich</div>`;
    h += land.map(id => `<div class="country-row">${flag(id, 22)}<div class="cn">${esc(COUNTRIES[id].name)}<small>${(G.annexed.find(a => a.id === id) || {}).mode === 'war' ? '🗺️ Erobert' : '🧩 Vereinigt'}</small></div><span class="relpill" style="background:#c9a227">Reich</span></div>`).join('');
    h += vs.map(id => countryRow(id, `👑 Vasall · Tribut ${fmtMoney(G.world[id].gdp * 0.01)}/Jahr`)).join('');
  }
  if (nb.length) h += `<div class="sec">🏠 Nachbarn</div>` + nb.map(id => countryRow(id)).join('');
  h += `<div class="sec">⭐ Großmächte</div>` + bigs.map(id => countryRow(id, `Rang ${G.world[id].rank} · ${relLabel(G.rel[id], id)}`)).join('');
  if (smallFriends.length) h += `<div class="sec">🐣 Kleine Länder, die zu dir aufschauen</div>` + smallFriends.map(id => countryRow(id)).join('');
  if (hostile.length) h += `<div class="sec">😠 Gegner</div>` + hostile.map(id => countryRow(id)).join('');
  h += `<details class="box"><summary>🤝 Alle Partner (${partners.length})</summary>${partners.map(id => countryRow(id)).join('') || '<p class="muted small">Noch keine.</p>'}</details>`;
  h += `<details class="box"><summary>🏆 Weltrangliste</summary><table><tr><th>#</th><th>Land</th><th class="num">Macht</th><th class="num">Wirtschaft</th></tr>`;
  const rows = list.slice(0, 20); if (me.rank > 20) rows.push(me);
  for (const w of rows) h += `<tr class="${w.id === G.id ? 'me' : ''}" ${w.id === G.id ? '' : `data-sel="${w.id}"`} style="cursor:pointer"><td>${w.rank}</td><td>${flag(w.id, 14)} ${esc(COUNTRIES[w.id].name)}</td><td class="num">${nf(w.power, 1)}</td><td class="num">${fmtMoney(w.gdp)}</td></tr>`;
  h += `</table><p class="small muted">Machtindex: Wirtschaft 50 %, Militär 35 %, Bevölkerung 15 %, Atomwaffen +5.</p></details>`;
  return h;
}
function selectCountry(id) {
  selCountry = id;
  gameMap.select(id);
  if (tab !== 'world') tab = 'world';
  sheetOpen = true;
  hideMini();
  render();
  $('#tabBody').scrollTop = 0;
  focusMap(id, 7);
}
function bindWorld() {
  $$('#tabBody [data-sel]').forEach(b => b.onclick = () => selectCountry(b.dataset.sel));
  const dc = $('#dipClose'); if (dc) dc.onclick = () => { selCountry = null; gameMap.select(null); render(); };
  $$('#tabBody [data-act]').forEach(b => b.onclick = () => {
    const k = b.dataset.act, id = selCountry;
    if (k === 'war') { showWarPreview(id); return; }
    if (k === 'ultimatum' && !confirm(`Ultimatum an ${COUNTRIES[id].name}: Unterwerfung oder Konsequenzen? Dein Ansehen leidet so oder so.`)) return;
    if (k === 'sanction' && !(G.treaties[id] || {}).sanction && !confirm(`Wirklich Sanktionen gegen ${COUNTRIES[id].name} verhängen? Handel und Bündnis enden.`)) return;
    if (k === 'alliance' && (G.treaties[id] || {}).alliance && !confirm(`Bündnis mit ${COUNTRIES[id].name} wirklich auflösen?`)) return;
    const msg = doDiplo(id, k);
    if (msg) { toast(DIPLO_ACTIONS.find(a => a.k === k).icon + ' ' + msg, k === 'sanction' ? 'warn' : 'good'); saveGame(); renderMapMode(); render(); }
  });
  const ws = $('#worldSearch');
  const showRes = () => {
    const q = worldSearch.trim().toLowerCase();
    const res = q ? Object.keys(G.rel).filter(id => COUNTRIES[id].name.toLowerCase().includes(q)).slice(0, 6) : [];
    $('#worldResults').innerHTML = res.map(id => countryRow(id)).join('');
    $$('#worldResults [data-sel]').forEach(b => b.onclick = () => { worldSearch = ''; selectCountry(b.dataset.sel); });
  };
  ws.oninput = () => { worldSearch = ws.value; showRes(); };
  showRes();
}

// ---------- Regierung ----------
function tabGov() {
  const c = COUNTRIES[G.id], R = REGIMES[G.regime], [ic, bg] = REGIME_STYLE[G.regime];
  let h = `<div class="regime-card" style="--c:${bg}"><div class="rt"><span>${ic}</span><div><h3>${R.name}</h3><div style="opacity:.9">${esc(titleFor(G.regime, c))} ${esc(G.leader)}</div></div></div>
    <p>${{
      D: 'Freie Wahlen alle 4 Jahre – das Volk entscheidet über dich. Demos sind häufig, Unterdrückung kaum möglich. Dafür: hohes Ansehen und eine starke Wirtschaft.',
      A: 'Gelenkte Wahlen alle 5 Jahre, die du notfalls fälschen kannst. Opposition lässt sich verhaften. Militär und Elite sind so wichtig wie das Volk.',
      X: 'Keine Wahlen. Proteste kannst du niederschlagen lassen. Gefährlich sind Generäle (Putsch) und – wenn das Volk verzweifelt – eine Revolution.'
    }[G.regime]}</p>
    <div class="weights"><div><b>${R.w.volk * 100} %</b>👥 Volk</div><div><b>${R.w.elite * 100} %</b>💼 Elite</div><div><b>${R.w.militaer * 100} %</b>🪖 Militär</div></div></div>`;
  h += `<div class="sec">🌐 Ansehen & Stimmung</div>`;
  h += `<div class="ind"><div class="it"><span>🌐 Internationales Ansehen</span><b>${nf(G.ansehen)}</b></div><div class="bar"><i style="width:${clamp(G.ansehen, 0, 100)}%;--c:${LVL_COLOR[lvl(G.ansehen)]}"></i></div><div class="small muted" style="margin-top:6px">Beeinflusst Zinsen, Wirtschaft und wie andere Länder dich sehen.</div></div>`;
  const gv = 100 - G.groll;
  h += `<div class="ind" style="margin-top:8px"><div class="it"><span>😡 Groll im Volk</span><b>${nf(G.groll)}</b></div><div class="bar"><i style="width:${clamp(G.groll, 0, 100)}%;--c:${LVL_COLOR[lvl(gv)]}"></i></div><div class="small muted" style="margin-top:6px">Wächst durch Unterdrückung und Wahlbetrug – macht Revolutionen wahrscheinlicher.</div></div>`;
  if (G.nextElection !== null) h += `<div class="alert info"><span class="ai">🗳️</span><div>Nächste Wahl in ${G.nextElection} Quartalen · Umfrage ${nf(pollShare())} %</div></div>`;
  h += `<div class="sec">🔄 Staatsform ändern</div>`;
  for (const a of REGIME_ACTIONS.filter(a => a.from === G.regime)) {
    const ok = a.req(), cd = G.regimeCooldown > 0;
    const good = a.to === 'D' || a.from === 'X';
    h += `<div class="action-card"><h4>${REGIME_STYLE[a.to][0]} ${a.name}</h4><p>${a.desc}</p>
      ${a.reqText ? `<div class="small ${ok ? 'lvl-good' : 'lvl-bad'}" style="margin-bottom:10px">${ok ? '✅' : '🔒'} Voraussetzung: ${a.reqText}</div>` : ''}
      <button class="btn3d ${good ? 'teal' : 'red'} block" data-ract="${REGIME_ACTIONS.indexOf(a)}" ${ok && !cd ? '' : 'disabled'}>${cd ? `⏳ Noch ${G.regimeCooldown} Quartale Pause` : `→ ${REGIMES[a.to].name}`}</button></div>`;
  }
  h += lawsHTML();
  h += `<div class="sec">⚙️ Spiel</div><button class="install-card install-btn" data-install><img src="icons/icon-192.png" alt=""><span><b>📲 Als App herunterladen</b><small>Vollbild · eigenes Icon · offline spielbar</small></span><i>›</i></button>`;
  h += `<button class="btn3d ghost block" id="quitGame" style="margin-top:18px">🚪 Zurück zum Startbildschirm</button>`;
  return h;
}
function bindGov() {
  $$('[data-ract]').forEach(b => b.onclick = () => {
    const a = REGIME_ACTIONS[+b.dataset.ract];
    if (!confirm(`${a.name}?\n\n${a.desc}`)) return;
    changeRegime(a); saveGame(); renderMapMode(); render();
    toast(`${REGIME_STYLE[a.to][0]} ${COUNTRIES[G.id].name} ist jetzt: ${REGIMES[a.to].name}`, 'warn');
  });
  updateInstallButtons();
  $('#quitGame').onclick = () => { saveGame(); G = null; initStart(); };
}

// ---------- Krieg ----------
function sideList(ids, mult) {
  return ids.map(id => `<div class="side-row">${flag(id, 16)} <span>${esc(COUNTRIES[id].name)}${G.world[id].nuclear ? ' ☢️' : ''}</span><b>💪 ${nf(G.world[id].strength * mult)}</b></div>`).join('');
}
function warPanelHTML() {
  const W = G.war, s = warStrength(), n = COUNTRIES[W.enemy].name;
  return `<div class="war-card"><div class="dip-top">${flag(G.id, 30)}<b class="vs">⚔️</b>${flag(W.enemy, 30)}<div><h3>Krieg gegen ${esc(n)}</h3><small class="muted">${W.attacker ? 'Du hast angegriffen' : 'Du wirst angegriffen'} · Runde ${W.round}</small></div></div>
    ${frontBarHTML(W.front)}
    <div class="small" style="margin:6px 0">${frontText(W.front)} · Kräfte <b>${nf(s.ratio, 1)} : 1</b> · Kriegsmüdigkeit <b>${nf(W.weariness)}</b></div>
    <div class="sides"><div><div class="side-h">Deine Seite</div><div class="side-row">${flag(G.id, 16)} <span>${esc(COUNTRIES[G.id].name)}</span><b>💪 ${nf(G.strength)}</b></div>${sideList(W.ours.filter(id => G.world[id].owner === id), 0.5)}</div>
    <div><div class="side-h">Gegner</div><div class="side-row">${flag(W.enemy, 16)} <span>${esc(n)}</span><b>💪 ${nf(G.world[W.enemy].strength)}</b></div>${sideList(W.theirs.filter(id => G.world[id].owner === id), 0.5)}</div></div>
    <p class="small muted" style="margin:8px 0 0">Jedes Quartal entscheidest du im Kriegsrat: Offensive, Stellung halten, Mobilmachung oder Frieden.</p></div>`;
}
function showWarPreview(id) {
  const p = warPreview(id, true), n = COUNTRIES[id].name;
  const good = p.ratio >= 1.5, bad = p.ratio < 0.9;
  let h = `<div class="art bad"><span class="fl">${flag(id, 28)}</span><div class="emo">⚔️</div><h2>Krieg gegen ${esc(n)}?</h2></div>`;
  h += `<div style="text-align:center;margin:6px 0 10px"><span class="num-font" style="font-size:34px" class="${good ? 'lvl-good' : bad ? 'lvl-bad' : 'lvl-warn'}">${nf(p.ratio, 1)} : 1</span><div class="muted small">Kräfteverhältnis ${good ? '– du bist klar überlegen' : bad ? '– du bist unterlegen!' : '– ein Kampf auf Augenhöhe'}</div></div>`;
  if (p.far) h += `<div class="alert"><span class="ai">🌊</span><div>${esc(n)} ist kein Nachbar – deine Armee kämpft weit weg nur mit ${Math.round((p.ff || 0.6) * 100)} % ihrer Stärke.${(p.ff || 0.6) < 0.9 ? ' Mehr Marine oder eine Militärbasis in der Region helfen.' : ''}</div></div>`;
  if (p.nukes.length) h += `<div class="alert bad"><span class="ai">☢️</span><div>Atommächte stehen auf der Gegenseite: ${p.nukes.map(x => esc(COUNTRIES[x].name)).join(', ')}. Sie werden mit voller Härte helfen.</div></div>`;
  const brk = p.def.filter(d => G.treaties[d] && G.treaties[d].alliance);
  if (brk.length) h += `<div class="alert bad"><span class="ai">💔</span><div>Diese Verbündeten wechseln die Seite: ${brk.map(x => esc(COUNTRIES[x].name)).join(', ')}</div></div>`;
  h += `<div class="sides"><div><div class="side-h">Deine Seite</div><div class="side-row">${flag(G.id, 16)} <span>${esc(COUNTRIES[G.id].name)}</span><b>💪 ${nf(G.strength * (p.far ? (p.ff || 0.6) : 1))}</b></div>${sideList(p.help, 0.5)}</div>
    <div><div class="side-h">Gegner</div><div class="side-row">${flag(id, 16)} <span>${esc(n)}</span><b>💪 ${nf(G.world[id].strength)}</b></div>${sideList(p.def.slice(0, 12), 0.5)}${p.def.length > 12 ? `<div class="small muted">… und ${p.def.length - 12} weitere</div>` : ''}</div></div>`;
  h += `<div class="alert"><span class="ai">🌐</span><div>Folgen: Ansehen −${G.world[id].regime === 'D' ? 25 : 18}, Demokratien weltweit verärgert, Handel mit den Gegnern endet. ${G.regime === 'D' ? 'In einer Demokratie wird ein Angriffskrieg schnell unpopulär.' : ''}</div></div>`;
  h += `<div class="opts"><button class="btn3d red block" id="warGo">⚔️ Krieg erklären</button><button class="btn3d ghost block" id="warNo">Lieber nicht</button></div>`;
  openModal(h);
  $('#warNo').onclick = closeModal;
  $('#warGo').onclick = () => { const msg = doDiplo(id, 'war'); closeModal(); if (msg) { toast('⚔️ ' + msg, 'bad'); saveGame(); renderMapMode(); openTab('military', true); } };
}

// ================= Runde beenden & Dialoge =================
function openModal(html) { $('#modalBox').innerHTML = html; $('#modal').classList.remove('hidden'); $('#modalBox').scrollTop = 0; }
function closeModal() {
  $('#modal').classList.add('hidden');
  const p = pendingToasts; pendingToasts = [];
  p.forEach((t, i) => setTimeout(() => toast(t[0], t[1]), i * 350));
}

function onEndTurn() {
  if (G.over || G.queue.length) return;
  if (draftChanged() && !confirm('Deine Haushaltsänderungen sind noch nicht beschlossen. Trotzdem weiter (Änderungen verwerfen)?')) return;
  draft = null;
  const rep = endQuarter();
  saveGame();
  hideMini(); selCountry = null; gameMap.select(null);
  gameMap.recolor();
  render();
  showReport(rep);
}

function deltaChip(a, b) {
  const x = b - a;
  return `<span class="delta-chip ${x > 0.5 ? 'up' : x < -0.5 ? 'down' : 'zero'}">${x > 0.5 ? '▲' : x < -0.5 ? '▼' : ''} ${signed(x)}</span>`;
}
function showReport(rep) {
  const s = rep.support.after;
  let h = `<div class="art ${s >= 55 ? 'good' : s >= 35 ? 'info' : 'bad'}"><div class="emo">📋</div><h2>${rep.title}</h2></div>`;
  h += `<div style="text-align:center"><span class="num-font" style="font-size:40px">${nf(s)}</span> <span class="muted">Rückhalt</span> ${deltaChip(rep.support.before, s)}</div>`;
  rep.warnings.forEach(w => h += `<div class="alert bad"><span class="ai">⚠️</span><div>${esc(w)}</div></div>`);
  rep.lines.forEach(l => h += `<div class="alert info"><span class="ai">📌</span><div>${esc(l)}</div></div>`);
  h += `<div class="rep-groups">${rep.groups.map(g => `<div class="rep-g"><div class="e">${GROUP_STYLE[g.k][0]}</div><b class="lvl-${lvl(g.after)}">${nf(g.after)}</b>${deltaChip(g.before, g.after)}<br><small>${g.name}</small></div>`).join('')}</div>`;
  for (const g of rep.groups) if (g.parts.length) h += `<div class="small"><b>${GROUP_STYLE[g.k][0]} ${g.name}:</b></div><div class="why-list">${g.parts.map(p => `<span class="pill ${p.v > 0 ? 'up' : 'down'}">${esc(p.label)} ${signed(p.v, 0)}</span>`).join('')}</div>`;
  h += `<div class="small"><b>📈 Wirtschaft ${signed(rep.growth)} %:</b></div><div class="why-list">${rep.growthParts.map(p => `<span class="pill ${p.v > 0 ? 'up' : 'down'}">${esc(p.label)} ${signed(p.v)}</span>`).join('')}</div>`;
  if (rep.ind.length) h += `<div class="why-list">${rep.ind.map(i => `<span class="pill ${i.after > i.before ? 'up' : 'down'}">${i.name} ${nf(i.before)}→${nf(i.after)}</span>`).join('')}</div>`;
  if (rep.world && rep.world.length) h += `<div class="sec" style="margin-top:12px">🌍 Weltnachrichten</div>` + rep.world.map(([t, k, cid]) => `<div class="alert world"><span class="ai">${flag(cid, 20)}</span><div>${esc(t)}</div></div>`).join('');
  if (rep.rank.after !== rep.rank.before) h += `<div class="alert ${rep.rank.after < rep.rank.before ? 'good' : ''}"><span class="ai">🏆</span><div>Machtrang: ${rep.rank.before}. → <b>${rep.rank.after}.</b></div></div>`;
  h += `<div class="opts"><button class="btn3d gold block" id="repOk">${G.queue.length ? '📨 Weiter – es gibt Neuigkeiten!' : '👍 Weiter'}</button></div>`;
  openModal(h);
  $('#repOk').onclick = () => { closeModal(); runQueue(); };
}

function runQueue() {
  if (G.over) { showGameOver(); return; }
  if (!G.queue.length) { saveGame(); render(); return; }
  const ev = buildEvent(G.queue[0]);
  if (!ev) { G.queue.shift(); runQueue(); return; }
  const kind = ev.kind || 'info';
  let h = `<div class="art ${kind}">${ev.cid ? `<span class="fl">${flag(ev.cid, 28)}</span>` : ''}<div class="emo">${ev.icon || '📰'}</div><h2>${esc(ev.title)}</h2></div><p>${esc(ev.text)}</p>${ev.html || ''}<div class="opts">`;
  const cols = ['gold', 'ghost', 'ghost'];
  ev.options.forEach((o, i) => h += `<button class="btn3d ${cols[i] || 'ghost'} opt" data-o="${i}">${esc(o.label)}${o.hint ? `<small>${esc(o.hint)}</small>` : ''}</button>`);
  h += `</div>`;
  openModal(h);
  $$('[data-o]').forEach(b => b.onclick = () => {
    const res = ev.options[+b.dataset.o].fn();
    G.queue.shift();
    saveGame();
    gameMap.recolor();
    render();
    if (res && !G.over) {
      openModal(`<div class="art ${kind}"><div class="emo">${ev.icon || '📰'}</div><h2>${esc(ev.title)}</h2></div><p>${esc(res)}</p><div class="opts"><button class="btn3d gold block" id="resOk">👍 Weiter</button></div>`);
      $('#resOk').onclick = () => { closeModal(); runQueue(); };
    } else { closeModal(); runQueue(); }
  });
}

function showGameOver() {
  const c = COUNTRIES[G.id], years = G.turn / 4;
  openModal(`<div class="art bad"><div class="emo">🏳️</div><h2>Deine Amtszeit ist vorbei</h2></div><p>${esc(G.over.text)}</p>
    <div class="tiles">
      <div class="tile"><div class="ic">⏳</div><b>${nf(years, years % 1 ? 2 : 0)} J.</b><span>im Amt</span></div>
      <div class="tile"><div class="ic">🏆</div><b>Platz ${G.bestRank}</b><span>bester Rang</span></div>
      <div class="tile"><div class="ic">🌍</div><b>${G.reachedTop ? 'Ja!' : 'Nein'}</b><span>Weltmacht</span></div>
    </div>
    <p class="muted small">${esc(c.name)} wird nun von jemand anderem regiert.</p>
    <div class="opts"><button class="btn3d gold block" id="goNew">🔄 Neues Spiel</button></div>`);
  $('#goNew').onclick = () => { closeModal(); try { localStorage.removeItem('staatschef_save'); } catch (e) { } G = null; initStart(); };
}

window.addEventListener('resize', () => { if (G && !$('#game').classList.contains('hidden')) render(); });

// ================= Als App installieren =================
let installPrompt = null;
const isStandalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const IS_IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installPrompt = e; updateInstallButtons(); });
window.addEventListener('appinstalled', () => { installPrompt = null; updateInstallButtons(); toast('📲 Staatschef ist jetzt auf deinem Gerät installiert!', 'good'); });
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => { });
function updateInstallButtons() { $$('.install-btn').forEach(b => b.classList.toggle('hidden', isStandalone())); }
document.addEventListener('click', e => { if (e.target.closest('[data-install]')) installApp(); });
async function installApp() {
  if (installPrompt) {
    installPrompt.prompt();
    const r = await installPrompt.userChoice.catch(() => null);
    installPrompt = null;
    if (r && r.outcome === 'accepted') toast('📲 Wird installiert …', 'good');
    return;
  }
  const step = (i, t) => `<div><span>${i}</span><p>${t}</p></div>`;
  let h = `<div class="art info"><div class="emo"><img src="icons/icon-192.png" alt="" style="width:76px;height:76px;border-radius:18px;box-shadow:0 6px 20px rgba(0,0,0,.4)"></div><h2>Als App installieren</h2></div>
    <p>Staatschef läuft dann im Vollbild mit eigenem Icon auf deinem Startbildschirm – auch offline.</p><div class="howto" style="margin-top:12px">`;
  if (!location.protocol.startsWith('http')) {
    h += step('🌐', 'Das klappt nur, wenn das Spiel <b>online</b> aufgerufen wird (z. B. über GitHub Pages) – nicht als Datei vom Computer.')
      + step('📱', 'Öffne dann den Link auf deinem Handy und tippe hier erneut auf „Als App herunterladen“.');
  } else if (IS_IOS) {
    h += step('1️⃣', 'Öffne die Seite in <b>Safari</b>.')
      + step('2️⃣', 'Tippe unten auf <b>Teilen</b> <span style="font-size:18px">⬆️</span>.')
      + step('3️⃣', 'Wähle <b>„Zum Home-Bildschirm“</b> und tippe auf <b>Hinzufügen</b>.');
  } else {
    h += step('1️⃣', 'Öffne das Browser-Menü <b>⋮</b> (oben rechts).')
      + step('2️⃣', 'Wähle <b>„App installieren“</b> oder <b>„Zum Startbildschirm hinzufügen“</b>.')
      + step('💡', 'Am besten klappt es mit Chrome, Edge oder Samsung Internet.');
  }
  h += `</div><div class="opts"><button class="btn3d gold block" id="instOk">👍 Alles klar</button></div>`;
  openModal(h);
  $('#instOk').onclick = closeModal;
}
updateInstallButtons();

// ================= Start =================
initStart();
// Testeinstieg: index.html#neu=276&runden=8&tab=world&land=442&offen
(function () {
  const h = decodeURIComponent(location.hash);
  const m = h.match(/neu=([0-9A-Z]+)/);
  if (!m || !COUNTRIES[m[1]]) return;
  newGame(m[1], randomName());
  if (!h.includes('intro')) G.introSeen = true;
  startGame();
  const r = h.match(/runden=(\d+)/);
  for (let i = 0; r && i < +r[1] && !G.over; i++) {
    endQuarter();
    while (G.queue.length && !G.over) { const e = buildEvent(G.queue.shift()); if (e) e.options[0].fn(); }
  }
  const v = h.match(/vasall=([0-9A-Z]+)/); if (v) { const tr = treaty(v[1]); tr.vassal = true; tr.alliance = true; tr.vassalSince = G.turn; renderMapMode(); }
  const k = h.match(/krieg=([0-9A-Z]+)/); if (k) { if (G.treaties[k[1]]) G.treaties[k[1]].alliance = false; declareWar(k[1]); renderMapMode(); }
  const t = h.match(/tab=(\w+)/); if (t) tab = t[1];
  const l = h.match(/land=([0-9A-Z]+)/); if (l) { selCountry = l[1]; gameMap.select(l[1]); }
  if (h.includes('offen')) sheetOpen = true;
  const mi = h.match(/mini=([0-9A-Z]+)/); if (mi) { gameMap.select(mi[1]); showMini(mi[1]); }
  const zf = h.match(/fokus=([0-9A-Z]+)/); if (zf) gameMap.focus(zf[1], 5, false, 0.5, sheetOpen ? 0.17 : 0.42);
  if (h.includes('rel')) { mapMode = 'rel'; renderMapMode(); }
  render();
  if (h.includes('bericht') && G.lastReport) showReport(G.lastReport);
  if (h.includes('vorschau') && l) showWarPreview(l[1]);
  if (h.includes('kriegsrat') && G.war) { G.queue.unshift({ special: 'war' }); runQueue(); }
  if (h.includes('ereignis')) { G.queue.push({ diplo: 'protection', id: Object.keys(G.rel).find(id => interest(id) > 2) || '442' }); runQueue(); }
})();
