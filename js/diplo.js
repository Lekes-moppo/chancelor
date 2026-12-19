// ===== Diplomatie =====
// Beziehungen −100 … +100 zu jedem Land. Sie streben langsam zu einem Grundwert,
// der von Staatsform, Bündnissen, Nachbarschaft, alten Feindschaften und deinem Ansehen abhängt.

// [a, b, Wert] – historische Freund- und Feindschaften
const PAIRS = [
  ['840', '643', -45], ['840', '156', -30], ['840', '364', -55], ['840', '408', -60], ['840', '192', -35], ['840', '862', -35],
  ['376', '364', -70], ['376', '760', -50], ['376', '422', -40], ['376', '275', -45], ['356', '586', -55], ['156', '356', -20],
  ['643', '804', -70], ['156', '158', -55], ['408', '410', -60], ['051', '031', -60], ['682', '364', -45], ['300', '792', -20],
  ['504', '012', -35], ['826', '643', -40], ['250', '643', -30], ['276', '643', -30], ['616', '643', -50], ['233', '643', -45],
  ['428', '643', -45], ['440', '643', -45], ['246', '643', -35], ['392', '156', -30], ['392', '408', -50], ['728', '729', -40],
  ['232', '231', -45], ['586', '004', -25], ['704', '156', -15], ['410', '392', -5], ['196', '792', -40], ['268', '643', -40],
  ['818', '231', -20], ['180', '646', -45], ['158', '156', -55], ['364', '784', -20], ['862', '170', -25], ['408', '392', -50],
  ['840', '826', 30], ['840', '376', 35], ['840', '392', 25], ['840', '410', 25], ['840', '124', 25], ['840', '036', 25],
  ['840', '158', 35], ['840', '804', 25], ['826', '804', 25], ['276', '804', 15], ['616', '804', 20], ['276', '250', 25],
  ['643', '112', 40], ['643', '156', 25], ['643', '408', 20], ['156', '408', 25], ['156', '586', 30], ['643', '364', 20],
  ['356', '643', 10], ['826', '036', 20], ['826', '554', 20], ['826', '124', 20], ['682', '784', 25], ['682', '048', 30],
  ['792', '031', 30], ['300', '196', 35], ['036', '554', 30], ['752', '246', 25], ['578', '752', 20], ['208', '578', 20],
  ['032', '076', 10], ['484', '840', 10], ['710', '516', 15], ['156', '760', 10], ['643', '760', 15], ['364', '760', 20],
  ['250', '504', 15], ['276', '040', 25], ['276', '528', 20], ['056', '528', 25], ['442', '056', 25], ['442', '276', 15],
  ['442', '250', 15], ['756', '276', 15], ['376', '818', 5], ['634', '792', 25], ['031', '376', 10], ['643', '051', 10],
];
const PAIRMAP = {};
for (const [a, b, v] of PAIRS) { PAIRMAP[a + '-' + b] = v; PAIRMAP[b + '-' + a] = v; }
const pairRaw = (a, b) => PAIRMAP[a + '-' + b] || 0;

const isNeighbor = id => myNeighborSet().has(id);
const atWarWith = id => !!(G.war && (G.war.enemy === id || G.war.theirs.includes(id)));
function treaty(id) { return G.treaties[id] || (G.treaties[id] = {}); }
function allies() { return Object.keys(G.treaties).filter(k => G.treaties[k].alliance); }
function tradePartners() { return Object.keys(G.treaties).filter(k => G.treaties[k].trade); }
function mySanctions() { return Object.keys(G.treaties).filter(k => G.treaties[k].sanction); }

function regimeAffinity(a, b) {
  if (a === b) return 10;
  return { AD: -5, DX: -18, AX: 5 }[[a, b].sort().join('')];
}
function relBaseline(id) {
  const c = COUNTRIES[id], me = COUNTRIES[G.id], w = G.world[id];
  let b = regimeAffinity(G.regime, w.regime);
  if (me.nato && c.nato) b += G.regime === 'D' ? 25 : 10;
  if (me.eu && c.eu) b += G.regime === 'D' ? 20 : 5;
  if (isNeighbor(id)) b += 5;
  b += pairRaw(G.id, id);
  b += (G.ansehen - 50) * (w.regime === 'D' ? 0.3 : 0.1);
  const t = G.treaties[id] || {};
  if (t.trade) b += 12;
  if (t.alliance) b += 20;
  if (t.vassal) b += 15;
  if (t.sanction) b -= 30;
  if (G.sanctionsOnMe[id]) b -= 10;
  let worst = 0;
  for (const a of allies()) { if (a !== id) worst = Math.min(worst, pairRaw(a, id)); }
  b += worst * 0.3;
  return clamp(b, -90, 90);
}

// Wie sehr interessiert sich ein Land für dich? Kleine Länder suchen die Nähe großer.
function interest(id) {
  return clamp(Math.pow(G.world[G.id].power / Math.max(G.world[id].power, 0.005), 0.35), 0.35, 2.5);
}
function relLabel(r, id) {
  if (id && G.treaties[id] && G.treaties[id].alliance) return 'Verbündet';
  return r <= -60 ? 'Feind' : r <= -30 ? 'Rivale' : r <= -10 ? 'Angespannt' : r < 10 ? 'Neutral' : r < 35 ? 'Freundlich' : r < 65 ? 'Partner' : 'Enger Freund';
}
function changeRel(id, v) { G.rel[id] = clamp(G.rel[id] + v, -100, 100); }

function initDiplomacy() {
  G.rel = {}; G.treaties = {}; G.sanctionsOnMe = {}; G.acted = {}; G.lastVisit = {}; G.lastAid = {};
  const me = COUNTRIES[G.id];
  for (const id of Object.keys(G.world)) {
    if (id === G.id) continue;
    const c = COUNTRIES[id];
    if (me.eu && c.eu) treaty(id).trade = true;
    if (me.nato && c.nato) treaty(id).alliance = true;
  }
  for (const id of Object.keys(G.world)) {
    if (id === G.id) continue;
    G.rel[id] = clamp(relBaseline(id) + rnd(-6, 6), -100, 100);
    if (G.rel[id] >= 40 && !treaty(id).trade) treaty(id).trade = true;
  }
  for (const id of Object.keys(G.world)) if (id !== G.id) G.rel[id] = clamp(relBaseline(id) + rnd(-6, 6), -100, 100);
  for (const id of Object.keys(G.rel)) {
    const w = G.world[id];
    if (w.regime === 'D' && w.rank <= 40 && G.rel[id] < -50) G.sanctionsOnMe[id] = true;
  }
  G.tradeBase = tradeGrowthRaw();
  G.sanctionBase = sanctionOnMeRaw();
  G.allyBase = allies().length;
}

// ---- Wirkungen ----
const shareOf = id => G.world[id].gdp / (G.world[id].gdp + G.gdp);
function tradeGrowthRaw() {
  const s = tradePartners().reduce((a, id) => a + 1.2 * shareOf(id), 0);
  return 2.5 * (1 - Math.exp(-s / 4));
}
function tradeGrowth() { return tradeGrowthRaw() - (G.tradeBase || 0); }
function sanctionOwnCost() { return Math.min(2.5, mySanctions().reduce((a, id) => a + 0.8 * shareOf(id), 0)); }
function sanctionOnMeRaw() { return Math.min(4, Object.keys(G.sanctionsOnMe).reduce((a, id) => a + 1.5 * shareOf(id), 0)); }
function sanctionOnMe() { return sanctionOnMeRaw() - (G.sanctionBase || 0); }
function sanctionHit(id) { return G.treaties[id] && G.treaties[id].sanction ? 1.5 * G.gdp / (G.gdp + G.world[id].gdp) : 0; }
function allianceMood() { return clamp((allies().length - (G.allyBase || 0)) * 1.5, -6, 6); }

// ---- Aktionen ----
function aidCost(id) { return Math.max(0.02, G.world[id].gdp * 0.006); }
const DIPLO_ACTIONS = [
  {
    k: 'visit', icon: '🤝', name: 'Staatsbesuch',
    check(id) {
      if (G.rel[id] <= -60) return 'Lehnt jeden Besuch ab';
      const last = G.lastVisit[id];
      if (last !== undefined && G.turn - last < 4) return `Wieder möglich in ${4 - (G.turn - last)} Quartal(en)`;
      return null;
    },
    hint: id => `Beziehung +${visitGain(id)}`,
    run(id) {
      const g = visitGain(id);
      changeRel(id, g); G.lastVisit[id] = G.turn;
      let extra = '';
      if (G.world[id].rank <= 5) { addMod('volk', 2, 2, 'Prestige-Besuch bei Großmacht'); extra = ' Die Bilder machen zuhause Eindruck.'; }
      if (G.regime === 'D' && G.world[id].regime === 'X') { addMod('volk', -2, 2, 'Kritik am Besuch bei Diktator'); extra = ' Zuhause gibt es Kritik, dass du einen Diktator hofierst.'; }
      return `Herzlicher Empfang in ${COUNTRIES[id].name}. Beziehung +${g}.${extra}`;
    }
  },
  {
    k: 'aid', icon: '🎁', name: 'Wirtschaftshilfe',
    check(id) {
      const last = G.lastAid[id];
      if (last !== undefined && G.turn - last < 2) return 'Gerade erst geholfen';
      return null;
    },
    hint: id => `Kostet ${fmtMoneyShort(aidCost(id))} · Beziehung +${aidGain(id)}`,
    run(id) {
      const g = aidGain(id), cost = aidCost(id);
      G.debt += cost; changeRel(id, g); G.lastAid[id] = G.turn;
      if (devLevel(G.world[id].gdp, G.world[id].pop) < 0.4) G.ansehen = clamp(G.ansehen + 1, 0, 100);
      return `${fmtMoneyShort(cost)} fließen nach ${COUNTRIES[id].name}. Beziehung +${g}.`;
    }
  },
  {
    k: 'trade', icon: '📦', name: id => G.treaties[id] && G.treaties[id].trade ? 'Handel kündigen' : 'Handelsabkommen',
    check(id) {
      const t = G.treaties[id] || {};
      if (t.trade) return null;
      if (t.sanction || G.sanctionsOnMe[id]) return 'Nicht während Sanktionen';
      const need = isNeighbor(id) ? 15 : 25;
      if (G.rel[id] < need) return `Braucht Beziehung ≥ ${need}`;
      return null;
    },
    hint: id => G.treaties[id] && G.treaties[id].trade ? 'Beziehung −10 · weniger Wachstum' : `Wachstum +${nfShort(tradeGain(id), 2)} % · Elite freut sich`,
    run(id) {
      const t = treaty(id);
      if (t.trade) { t.trade = false; changeRel(id, -10); return `Das Handelsabkommen mit ${COUNTRIES[id].name} ist gekündigt.`; }
      t.trade = true; changeRel(id, 5);
      return `Handelsabkommen mit ${COUNTRIES[id].name} unterzeichnet! Die Wirtschaft profitiert.`;
    }
  },
  {
    k: 'alliance', icon: '🛡️', name: id => G.treaties[id] && G.treaties[id].alliance ? 'Bündnis auflösen' : 'Bündnis schließen',
    check(id) {
      const t = G.treaties[id] || {};
      if (t.vassal) return 'Erst den Vasallen freilassen';
      if (t.alliance) return null;
      if (t.sanction || G.sanctionsOnMe[id]) return 'Nicht während Sanktionen';
      const need = G.world[id].power > G.world[G.id].power * 2 ? 75 : 60;
      if (G.rel[id] < need) return `Braucht Beziehung ≥ ${need}`;
      return null;
    },
    hint: id => G.treaties[id] && G.treaties[id].alliance ? 'Beziehung −25 · Militär verunsichert' : 'Beistand im Ernstfall · Militär +, Feinde des Partners verärgert',
    run(id) {
      const t = treaty(id);
      if (t.alliance) { t.alliance = false; changeRel(id, -25); return `Das Bündnis mit ${COUNTRIES[id].name} ist aufgelöst.`; }
      t.alliance = true; changeRel(id, 5);
      return `${COUNTRIES[id].name} und ${COUNTRIES[G.id].name} sind jetzt Verbündete!`;
    }
  },
  {
    k: 'sanction', icon: '🚫', name: id => G.treaties[id] && G.treaties[id].sanction ? 'Sanktionen aufheben' : 'Sanktionen verhängen',
    check(id) { return G.treaties[id] && G.treaties[id].vassal ? 'Nicht gegen den eigenen Vasallen' : null; },
    hint: id => G.treaties[id] && G.treaties[id].sanction ? 'Beziehung +10' : `Ihr Wachstum −${nfShort(1.5 * G.gdp / (G.gdp + G.world[id].gdp), 1)} % · dein Wachstum −${nfShort(0.8 * shareOf(id), 2)} %`,
    run(id) {
      const t = treaty(id);
      if (t.sanction) { t.sanction = false; changeRel(id, 10); return `Die Sanktionen gegen ${COUNTRIES[id].name} sind aufgehoben.`; }
      t.sanction = true; t.trade = false; t.alliance = false; changeRel(id, -25);
      const tr = G.world[id].regime;
      if (G.regime === 'D' && tr === 'X') G.ansehen = clamp(G.ansehen + 3, 0, 100);
      if (tr === 'D') G.ansehen = clamp(G.ansehen - 3, 0, 100);
      return `Sanktionen gegen ${COUNTRIES[id].name} verhängt. Deren Wirtschaft wird leiden – deine ein bisschen auch.`;
    }
  },
];
function visitGain(id) {
  let g = 10 * interest(id) * (1 - Math.max(0, G.rel[id]) / 120);
  if (regimeAffinity(G.regime, G.world[id].regime) < 0) g *= 0.7;
  return Math.max(1, Math.round(g));
}
function aidGain(id) {
  const dev = devLevel(G.world[id].gdp, G.world[id].pop);
  return Math.max(1, Math.round((6 + 10 * (1 - dev)) * Math.sqrt(interest(id)) * (1 - Math.max(0, G.rel[id]) / 150)));
}
function tradeGain(id) {
  const before = tradeGrowthRaw();
  const t = treaty(id); const had = t.trade; t.trade = true;
  const after = tradeGrowthRaw(); t.trade = had;
  return after - before;
}
function nfShort(v, d) { return v.toLocaleString('de-DE', { minimumFractionDigits: d, maximumFractionDigits: d }); }
function fmtMoneyShort(bn) { return bn >= 1 ? nfShort(bn, bn >= 10 ? 0 : 1) + ' Mrd. $' : nfShort(bn * 1000, 0) + ' Mio. $'; }

function diploBlock(id, a) {
  if (atWarWith(id)) return 'Ihr seid im Krieg';
  if (G.acted[id] === G.turn) return 'Dieses Quartal schon verhandelt';
  return a.check(id);
}
function doDiplo(id, k) {
  const a = DIPLO_ACTIONS.find(x => x.k === k);
  if (diploBlock(id, a)) return null;
  if (a.check(id)) return null;
  G.acted[id] = G.turn;
  const msg = a.run(id);
  addLog(msg, 'info');
  return msg;
}

// ---- Quartal ----
function diploQuarter(report) {
  for (const id of Object.keys(G.rel)) {
    const base = relBaseline(id);
    G.rel[id] = clamp(G.rel[id] + (base - G.rel[id]) * 0.06 + rnd(-1, 1), -100, 100);
    const t = G.treaties[id] || {}, name = COUNTRIES[id].name;
    if (t.trade && G.rel[id] < 0) { t.trade = false; report.warnings.push(`${name} hat das Handelsabkommen gekündigt.`); addLog(`${name} kündigt das Handelsabkommen.`, 'bad'); }
    if (t.vassal && G.rel[id] < 35) { t.vassal = false; t.alliance = false; report.warnings.push(`${name} sagt sich von dir los und ist kein Vasall mehr!`); addLog(`${name} erklärt sich unabhängig.`, 'bad'); }
    if (t.alliance && G.rel[id] < 25) { t.alliance = false; report.warnings.push(`${name} hat das Bündnis aufgekündigt.`); addLog(`${name} verlässt das Bündnis.`, 'bad'); }
    const w = G.world[id];
    if (!G.sanctionsOnMe[id] && w.regime === 'D' && w.rank <= 40 && G.rel[id] < -50 && Math.random() < 0.12) {
      G.sanctionsOnMe[id] = true;
      report.warnings.push(`${name} verhängt Sanktionen gegen dich!`); addLog(`${name} verhängt Sanktionen gegen ${COUNTRIES[G.id].name}.`, 'bad');
    } else if (G.sanctionsOnMe[id] && G.rel[id] > -25) {
      delete G.sanctionsOnMe[id];
      report.lines.push(`${name} hebt die Sanktionen gegen dich auf.`); addLog(`${name} hebt die Sanktionen auf.`, 'good');
    }
  }  checkAttack();
}

// ---- Diplomatische Ereignisse ----
function weightedPick(list, wf) {
  const tot = list.reduce((s, x) => s + wf(x), 0); let r = Math.random() * tot;
  for (const x of list) { r -= wf(x); if (r <= 0) return x; }
  return list[list.length - 1];
}
function queueDiploEvent() {
  const ids = Object.keys(G.rel);
  const t = id => G.treaties[id] || {};
  const opts = [];
  const tradeC = ids.filter(id => G.rel[id] >= 20 && !t(id).trade && !t(id).sanction && !G.sanctionsOnMe[id]);
  if (tradeC.length) opts.push(() => ({ diplo: 'tradeOffer', id: weightedPick(tradeC, id => Math.sqrt(G.world[id].gdp)) }));
  const aidC = ids.filter(id => G.rel[id] >= -10 && devLevel(G.world[id].gdp, G.world[id].pop) < 0.45);
  if (aidC.length) opts.push(() => ({ diplo: 'aidRequest', id: weightedPick(aidC, id => 1 + Math.max(0, G.rel[id]) / 20) }));
  if (G.regime !== 'D' && G.groll >= 15) {
    const crit = ids.filter(id => G.world[id].regime === 'D' && G.world[id].rank <= 15);
    if (crit.length) opts.push(() => ({ diplo: 'humanRights', id: pick(crit) }));
  }
  opts.push(() => ({ diplo: 'summit' }));
  const bigs = ids.filter(id => G.world[id].rank <= 8 && G.rel[id] >= 25);
  for (const b of bigs) {
    const rivals = Object.keys(PAIRMAP).filter(k => k.startsWith(b + '-') && PAIRMAP[k] <= -40).map(k => k.split('-')[1]).filter(r => r !== G.id && G.rel[r] !== undefined && !t(r).sanction);
    if (rivals.length) { opts.push(() => ({ diplo: 'follow', id: b, rival: pick(rivals) })); break; }
  }
  const border = ids.filter(id => isNeighbor(id) && G.rel[id] < 15);
  if (border.length) opts.push(() => ({ diplo: 'border', id: pick(border) }));
  const prot = ids.filter(id => G.world[id].power < G.world[G.id].power / 3 && G.rel[id] >= 45 && !t(id).alliance && !t(id).sanction);
  if (prot.length) opts.push(() => ({ diplo: 'protection', id: pick(prot) }));
  if (!opts.length) return;
  G.queue.push(pick(opts)());
}

function buildDiploEvent(e) {
  const id = e.id, n = id ? COUNTRIES[id].name : '';
  switch (e.diplo) {
    case 'tradeOffer': return {
      title: 'Handelsangebot', icon: '📦', kind: 'good', cid: id,
      text: `${n} schlägt ein umfassendes Handelsabkommen vor. Unternehmen auf beiden Seiten drängen darauf.`,
      options: [
        { label: 'Unterzeichnen', hint: `Wachstum +${nfShort(tradeGain(id), 2)} % · Beziehung +3`, fn: () => { treaty(id).trade = true; changeRel(id, 3); addLog(`Handelsabkommen mit ${n}.`, 'good'); return ''; } },
        { label: 'Ablehnen', hint: 'Beziehung −5', fn: () => { changeRel(id, -5); return ''; } },
      ]
    };
    case 'aidRequest': {
      const cost = Math.max(0.02, G.world[id].gdp * 0.012);
      return {
        title: 'Hilferuf', icon: '🆘', kind: 'warn', cid: id,
        text: `${n} wurde von einer Hungersnot getroffen und bittet ${COUNTRIES[G.id].name} um Unterstützung.`,
        options: [
          { label: 'Großzügig helfen', hint: `Kostet ${fmtMoneyShort(cost)} · Beziehung +15 · Ansehen +2`, fn: () => { G.debt += cost; changeRel(id, 15); G.ansehen = clamp(G.ansehen + 2, 0, 100); return `${n} wird diese Hilfe nicht vergessen.`; } },
          { label: 'Ablehnen', hint: 'Beziehung −6', fn: () => { changeRel(id, -6); return ''; } },
        ]
      };
    }
    case 'humanRights': return {
      title: 'Kritik an Menschenrechten', icon: '🗣️', kind: 'warn', cid: id,
      text: `Die Regierung von ${n} prangert öffentlich die Verhaftungen von Oppositionellen in deinem Land an.`,
      options: [
        { label: 'Einmischung zurückweisen', hint: 'Beziehung −10 · Bevölkerung +3 (Nationalstolz)', fn: () => { changeRel(id, -10); addMod('volk', 3, 3, 'Nationalstolz gegen Kritik von außen'); return ''; } },
        { label: 'Gefangene freilassen', hint: 'Groll −8 · Beziehung +8 · Militär −3', fn: () => { G.groll = Math.max(0, G.groll - 8); changeRel(id, 8); addMod('militaer', -3, 3, 'Gefangene freigelassen'); return 'Die Freigelassenen werden im Ausland gefeiert.'; } },
      ]
    };
    case 'summit': return {
      title: 'Weltgipfel', icon: '🌐', kind: 'info',
      text: 'Die Staats- und Regierungschefs der mächtigsten Länder treffen sich. Du bist eingeladen.',
      options: [
        { label: 'Teilnehmen', hint: 'Ansehen +3 · bessere Beziehungen zu Großmächten', fn: () => { G.ansehen = clamp(G.ansehen + 3, 0, 100); Object.values(G.world).filter(w => w.rank <= 8 && w.id !== G.id).forEach(w => changeRel(w.id, 4)); return 'Viele Gespräche am Rand des Gipfels.'; } },
        { label: 'Absagen', hint: 'Ansehen −2', fn: () => { G.ansehen = clamp(G.ansehen - 2, 0, 100); return ''; } },
      ]
    };
    case 'follow': {
      const rn = COUNTRIES[e.rival].name;
      return {
        title: 'Eine Großmacht fordert Gefolgschaft', icon: '🎯', kind: 'warn', cid: id,
        text: `${n} verlangt, dass du dich den Sanktionen gegen ${rn} anschließt.`,
        options: [
          { label: `Sanktionen gegen ${rn}`, hint: `Beziehung zu ${n} +15 · zu ${rn} −25`, fn: () => { const t = treaty(e.rival); t.sanction = true; t.trade = false; t.alliance = false; changeRel(e.rival, -25); changeRel(id, 15); addLog(`Sanktionen gegen ${rn} verhängt.`, 'warn'); return ''; } },
          { label: 'Neutral bleiben', hint: `Beziehung zu ${n} −10`, fn: () => { changeRel(id, -10); return ''; } },
        ]
      };
    }
    case 'border': return {
      title: 'Grenzstreit', icon: '🗺️', kind: 'warn', cid: id,
      text: `${n} erhebt Anspruch auf ein umstrittenes Grenzgebiet. Die Presse beider Länder heizt die Stimmung an.`,
      options: [
        { label: 'Verhandeln', hint: 'Beziehung +12 · Bevölkerung −2', fn: () => { changeRel(id, 12); addMod('volk', -2, 3, 'Nachgiebig im Grenzstreit'); return 'Eine gemeinsame Kommission wird eingesetzt.'; } },
        { label: 'Hart bleiben', hint: 'Beziehung −15 · Bevölkerung +2 · Militär +3', fn: () => { changeRel(id, -15); addMod('volk', 2, 3, 'Standhaft im Grenzstreit'); addMod('militaer', 3, 3, 'Grenze verstärkt'); return 'Truppen werden an die Grenze verlegt.'; } },
      ]
    };
    case 'protection': return {
      title: 'Bitte um Schutz', icon: '🛡️', kind: 'good', cid: id,
      text: `${n} fühlt sich bedroht und bittet ${COUNTRIES[G.id].name} um ein Schutzbündnis.`,
      options: [
        { label: 'Bündnis schließen', hint: 'Beziehung +10 · Feinde des Partners verärgert', fn: () => { treaty(id).alliance = true; changeRel(id, 10); addLog(`Schutzbündnis mit ${n}.`, 'good'); return `${n} steht jetzt unter deinem Schutz.`; } },
        { label: 'Ablehnen', hint: 'Beziehung −5', fn: () => { changeRel(id, -5); return ''; } },
      ]
    };
  }
  return null;
}
