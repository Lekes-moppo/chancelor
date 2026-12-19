// ===== Spielmodell =====
const CATS = [
  { k: 'mil', name: 'Militär', ref: 2.0, desc: 'Sold, Ausrüstung, Ausbildung' },
  { k: 'bil', name: 'Bildung', ref: 4.5, desc: 'Schulen, Unis – wirkt langsam, aber stark aufs Wachstum' },
  { k: 'ges', name: 'Gesundheit', ref: 6.0, desc: 'Kliniken, Versorgung – die Bevölkerung merkt es schnell' },
  { k: 'soz', name: 'Soziales', ref: 9.0, desc: 'Renten, Hilfen – wirkt sofort auf die Zufriedenheit' },
  { k: 'inf', name: 'Infrastruktur', ref: 3.0, desc: 'Straßen, Netze, Energie – Grundlage für Wachstum' },
  { k: 'wif', name: 'Wirtschaft & Forschung', ref: 1.5, desc: 'Förderung, Innovation – freut die Wirtschaftselite' },
  { k: 'sic', name: 'Polizei & Geheimdienst', ref: 1.5, desc: 'Innere Sicherheit, Kontrolle über Proteste' },
];
const ADMIN = 2.5; // Verwaltung, % BIP fix

const GROUPS = [
  { k: 'volk', name: 'Bevölkerung' },
  { k: 'elite', name: 'Wirtschaftselite' },
  { k: 'militaer', name: 'Militär & Sicherheit' },
];
const IND = [
  { k: 'bildung', name: 'Bildungsniveau', cat: 'bil', speed: 0.05 },
  { k: 'gesundheit', name: 'Gesundheitsversorgung', cat: 'ges', speed: 0.12 },
  { k: 'infrastruktur', name: 'Infrastruktur', cat: 'inf', speed: 0.06 },
  { k: 'innovation', name: 'Innovationskraft', cat: 'wif', speed: 0.06 },
  { k: 'sicherheit', name: 'Innere Sicherheit', cat: 'sic', speed: 0.2 },
  { k: 'bereitschaft', name: 'Einsatzbereitschaft', cat: null, speed: 0.1 },
];
const REGIMES = {
  D: { name: 'Demokratie', w: { volk: 0.65, elite: 0.25, militaer: 0.10 }, ansehen: 62, milNeed: 0.8, freedom: 3 },
  A: { name: 'Autoritäres Regime', w: { volk: 0.35, elite: 0.35, militaer: 0.30 }, ansehen: 42, milNeed: 1.1, freedom: -2 },
  X: { name: 'Diktatur', w: { volk: 0.15, elite: 0.35, militaer: 0.50 }, ansehen: 28, milNeed: 1.4, freedom: -6 },
};

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = (a, b) => a + Math.random() * (b - a);
const log2 = Math.log2;
const pick = arr => arr[Math.floor(Math.random() * arr.length)];

function devLevel(gdp, pop) { // 0 = sehr arm, 1 = sehr reich
  const pc = gdp / Math.max(pop, 0.001) * 1000; // $ pro Kopf
  return clamp((Math.log10(Math.max(pc, 300)) - 2.7) / 2.3, 0, 1);
}
function soldierPay(gdp, pop) { return Math.max(3, gdp / Math.max(pop, 0.001) * 1.6) / 1000; } // Mrd $ pro Tsd Soldaten
function baseGrowth(dev) { return 1.0 + 4.0 * (1 - dev); }
function strengthOf(E, soldiers, readiness) {
  return Math.pow(Math.max(E, 0), 0.55) * Math.pow(Math.max(soldiers, 0), 0.45) * (0.6 + 0.8 * readiness / 100);
}

// ===== Namen (fiktiv) =====
const FIRST = ['Lena', 'Markus', 'Sofia', 'Jonas', 'Elena', 'Viktor', 'Amira', 'Tomas', 'Nadia', 'Rafael', 'Ines', 'Karim', 'Mila', 'Anton', 'Leyla', 'Oskar', 'Hana', 'Dmitri', 'Clara', 'Emil', 'Yara', 'Felix', 'Zora', 'Bruno'];
const LAST = ['Varga', 'Lindholm', 'Morales', 'Kessler', 'Okafor', 'Brandt', 'Novak', 'Haddad', 'Sato', 'Petrov', 'Almeida', 'Weidner', 'Kowalski', 'Dahl', 'Mensah', 'Rossi', 'Ferreira', 'Aydin', 'Holm', 'Castell', 'Ivers', 'Marek', 'Solberg', 'Tanaka'];
function randomName() { return pick(FIRST) + ' ' + pick(LAST); }

let G = null; // aktueller Spielstand

function titleFor(regime, c) {
  if (c.monarchy) return c.title;
  if (regime === 'X') return 'Diktator';
  if (regime === 'A') return c.title === 'Premierminister' || c.title === 'Bundeskanzler' ? c.title : 'Präsident';
  return ['Diktator', 'General', 'Oberster Führer', 'Generalsekretär', 'Emir', 'Staatspräsident'].includes(c.title) ? 'Präsident' : c.title;
}

// ===== Welt =====
function initWorld() {
  const w = {};
  for (const c of Object.values(COUNTRIES)) {
    const milBn = c.gdp * c.milPct / 100;
    const pers = c.soldiers * soldierPay(c.gdp, c.pop);
    const equip = Math.max(milBn - pers, milBn * 0.15);
    const E = equip / 4 / 0.015;
    w[c.id] = {
      id: c.id, gdp: c.gdp, pop: c.pop, regime: c.regime, nuclear: c.nuclear,
      soldiers: c.soldiers, E, strength: strengthOf(E, c.soldiers, 50),
      g: baseGrowth(devLevel(c.gdp, c.pop)), owner: c.id
    };
  }
  return w;
}
function powerIndex(world) {
  const list = Object.values(world).filter(x => x.owner === x.id);
  const maxG = Math.max(...list.map(x => x.gdp)), maxS = Math.max(...list.map(x => x.strength)), maxP = Math.max(...list.map(x => x.pop));
  for (const x of list) x.power = 50 * x.gdp / maxG + 35 * x.strength / maxS + 15 * x.pop / maxP + (x.nuclear ? 5 : 0);
  list.sort((a, b) => b.power - a.power);
  list.forEach((x, i) => x.rank = i + 1);
  return list;
}
function rankTitle(r) {
  return r === 1 ? 'Weltmacht' : r <= 5 ? 'Großmacht' : r <= 20 ? 'Regionalmacht' : r <= 60 ? 'Mittelmacht' : 'Kleinstaat';
}

// ===== Neues Spiel =====
function newGame(id, leader) {
  const c = COUNTRIES[id];
  const dev = devLevel(c.gdp, c.pop);
  const exp = expOf(dev);
  const others = CATS.filter(x => x.k !== 'mil');
  const need = others.reduce((s, x) => s + x.ref * exp, 0);
  const startInterest = c.debtPct / 100 * clamp(1 + Math.max(0, c.debtPct - 60) * 0.02 + (55 - REGIMES[c.regime].ansehen) * 0.02, 0.5, 9);
  const taxNorm = Math.round(clamp(Math.max(14 + 26 * dev, c.milPct + ADMIN + startInterest + need * 0.8), 10, 60));
  const budget = { tax: taxNorm, mil: c.milPct };
  const remain = Math.max(taxNorm * 1.03 - c.milPct - ADMIN - startInterest, need * 0.8);
  for (const x of others) budget[x.k] = Math.round(x.ref * exp / need * remain * 10) / 10;

  G = {
    v: 1, id, leader, regime: c.regime, year: 2027, q: 1, turn: 0,
    gdp: c.gdp, pop: c.pop, debt: c.gdp * c.debtPct / 100,
    taxNorm, exp, soldierShare0: c.soldiers / (c.pop * 1000) * 100, milBase: Math.max(c.milPct, 0.3), budget: { ...budget }, budgetYear: 2027, soldiers: c.soldiers,
    ind: {}, groups: {}, mods: [], groll: c.regime === 'X' ? 15 : c.regime === 'A' ? 5 : 0,
    ansehen: REGIMES[c.regime].ansehen + dev * 8, growth: baseGrowth(dev),
    E: 0, strength: 0, nextElection: c.regime === 'D' ? 16 : c.regime === 'A' ? 20 : null,
    lowSupport: 0, regimeCooldown: 0, history: [], log: [], queue: [], over: null,
    reachedTop: false, bestRank: 999, annexed: [], war: null, lastReport: null, fearQ: 0
  };
  G.world = initWorld();
  const me = G.world[id];
  G.E = me.E;
  // Indikatoren auf Ausgangslage setzen
  const t = indicatorTargets();
  for (const i of IND) G.ind[i.k] = clamp(t[i.k] + rnd(-4, 4), 8, 92);
  G.mods.push({ t: 'volk', v: 8, q: 8, total: 8, label: 'Vertrauensvorschuss für die neue Regierung' });
  if (c.milPct >= 10 && c.regime === 'D') G.mods.push({ t: 'volk', v: 15, q: 12, total: 12, label: 'Zusammenhalt in Kriegszeiten' });
  G.groups = { volk: 50, elite: 50, militaer: 50 };
  G.growth = G.growthExp = growthParts().reduce((s, p) => s + p.v, 0);
  let gt = groupTargets();
  for (const g of GROUPS) G.groups[g.k] = clamp(gt[g.k].total, 5, 95);
  G.growth = G.growthExp = growthParts().reduce((s, p) => s + p.v, 0);
  gt = groupTargets();
  for (const g of GROUPS) G.groups[g.k] = clamp(gt[g.k].total, 5, 95);
  G.strength = strengthOf(G.E, G.soldiers, G.ind.bereitschaft);
  syncMe();
  powerIndex(G.world);
  G.bestRank = me.rank;
  initDiplomacy();
  if (typeof policyInit === 'function') policyInit();
  pushHistory();
  addLog(`${leader} übernimmt als ${titleFor(G.regime, c)} die Führung von ${c.name}.`, 'info');
  return G;
}

// ===== Finanzen =====
function finances(b = G.budget) {
  const debtRatio = G.debt / G.gdp * 100;
  const rate = clamp(1 + Math.max(0, debtRatio - 60) * 0.02 + (55 - G.ansehen) * 0.02, 0.5, 9);
  const interest = G.debt * rate / 100;
  const trib = G.treaties ? tribute() : 0;
  const pol = (typeof policyInit === 'function' && G.laws);
  const polRev = pol ? policyRevenue() : 0, polSpend = pol ? policySpend() : 0;
  const revenue = G.gdp * b.tax / 100 + trib + polRev;
  const cats = CATS.reduce((s, x) => s + b[x.k], 0);
  const spend = G.gdp * (cats + ADMIN) / 100 + interest + polSpend;
  const pers = G.soldiers * soldierPay(G.gdp, G.pop);
  const milBn = G.gdp * b.mil / 100;
  return { revenue, trib, polRev, polSpend, spend, interest, rate, balance: revenue - spend, debtRatio, pers, milBn, equip: Math.max(0, milBn - pers), admin: G.gdp * ADMIN / 100 };
}
function ratioOf(k, b = G.budget) {
  const cat = CATS.find(x => x.k === k);
  if (k === 'mil') return Math.max(b.mil, 0.05) / milExpect();
  return Math.max(b[k], 0.05) / (cat.ref * G.exp);
}
function expOf(dev) { return 0.45 + 0.8 * dev; }
function milExpect() { return 0.8 * G.milBase + 0.2 * CATS[0].ref * REGIMES[G.regime].milNeed; }
function fundingTarget(ratio) { return clamp(50 + 35 * log2(ratio), 0, 100); }
function fundingLabel(ratio) {
  return ratio < 0.6 ? ['stark unterfinanziert', 'bad'] : ratio < 0.85 ? ['knapp', 'warn'] : ratio < 1.2 ? ['angemessen', 'ok'] : ratio < 1.6 ? ['großzügig', 'good'] : ['sehr großzügig', 'good'];
}
function indicatorTargets(b = G.budget) {
  const t = {};
  for (const i of IND) {
    if (i.cat) t[i.k] = fundingTarget(ratioOf(i.cat, b));
  }
  const f = finances(b);
  if (G.soldiers <= 0.05) t.bereitschaft = 50;
  else {
    const perSoldier = f.equip / G.soldiers;
    const norm = 0.008 * (G.gdp / G.pop);
    t.bereitschaft = clamp(50 + 30 * log2(Math.max(perSoldier, 0.0005) / norm), 0, 100);
  }
  if ((typeof policyInit === 'function' && G.laws)) for (const i of IND) t[i.k] = clamp(t[i.k] + policyIndBonus(i.k), 0, 100);
  return t;
}

// ===== Modifikatoren =====
function modSum(t) {
  return G.mods.filter(m => m.t === t).reduce((s, m) => s + m.v * (m.q / m.total), 0);
}
function addMod(t, v, q, label) { G.mods.push({ t, v, q, total: q, label }); }

// ===== Zielwerte der Gruppen (mit Begründung) =====
function groupTargets() {
  const R = REGIMES[G.regime], I = G.ind, dev = devLevel(G.gdp, G.pop);
  const gRel = G.growth - G.growthExp, gAbs = G.growth - 1.5, taxD = G.budget.tax - G.taxNorm;
  const debtRatio = G.debt / G.gdp * 100;
  const parts = { volk: [], elite: [], militaer: [] };
  const add = (k, label, v) => parts[k].push({ label, v });

  add('volk', 'Grundstimmung', 45);
  add('volk', 'Gesundheitsversorgung', 0.25 * (I.gesundheit - 50));
  add('volk', 'Bildung', 0.15 * (I.bildung - 50));
  add('volk', 'Sozialleistungen', clamp(25 * log2(ratioOf('soz')), -18, 12));
  add('volk', 'Infrastruktur', 0.1 * (I.infrastruktur - 50));
  add('volk', 'Innere Sicherheit', 0.12 * (I.sicherheit - 50));
  add('volk', 'Wirtschaftslage', clamp(gRel * 3 + gAbs * 0.8, -15, 10));
  add('volk', 'Steuerlast', -taxD * 0.8);
  add('volk', 'Freiheit', R.freedom * (0.5 + dev));
  add('volk', 'Groll über Unterdrückung', -G.groll * 0.15);
  if (G.war) { add('volk', 'Krieg', warMood()); add('militaer', 'Krieg', 5); }
  if (G.regime !== 'D') add('volk', 'Propaganda & Angst', I.sicherheit * (G.regime === 'X' ? 0.1 : 0.05));

  add('elite', 'Grundstimmung', 50);
  add('elite', 'Wirtschaftslage', clamp(gRel * 4 + gAbs * 1.5, -20, 15));
  add('elite', 'Steuerlast', -taxD * 1.2);
  add('elite', 'Infrastruktur', 0.2 * (I.infrastruktur - 50));
  add('elite', 'Innovationskraft', 0.25 * (I.innovation - 50));
  add('elite', 'Stabilität im Land', 0.15 * (G.groups.volk === undefined ? 0 : G.groups.volk - 50));
  add('elite', 'Staatsschulden', debtRatio > 90 ? -(debtRatio - 90) * 0.1 : 0);
  add('elite', 'Internationales Ansehen', (G.ansehen - 50) * 0.12);
  if (G.rel) {
    add('elite', 'Handelsabkommen', clamp(tradeGrowth() * 5, -10, 10));
    add('elite', 'Sanktionen', -(sanctionOnMe() + sanctionOwnCost()) * 2.5);
    add('militaer', 'Bündnisse', allianceMood());
  }

  add('militaer', 'Grundstimmung', 50 + (G.regime === 'X' ? 5 : 0));
  add('militaer', 'Militärbudget', clamp(28 * log2(ratioOf('mil')), -30, 20));
  add('militaer', 'Einsatzbereitschaft', 0.2 * (I.bereitschaft - 50));
  add('militaer', 'Polizei & Geheimdienst', (G.regime === 'D' ? 0.05 : 0.15) * (I.sicherheit - 50));

  if ((typeof policyInit === 'function' && G.laws)) for (const [g, l, v] of policyGroupParts()) add(g, l, v);
  for (const k of ['volk', 'elite', 'militaer']) {
    for (const m of G.mods.filter(m => m.t === k)) add(k, m.label, m.v * (m.q / m.total));
  }
  const res = {};
  for (const k of Object.keys(parts)) {
    const total = clamp(parts[k].reduce((s, p) => s + p.v, 0), 0, 100);
    res[k] = { total, parts: parts[k] };
  }
  return res;
}
function support() {
  const w = REGIMES[G.regime].w;
  return w.volk * G.groups.volk + w.elite * G.groups.elite + w.militaer * G.groups.militaer;
}
function pollShare() {
  if (G.regime === 'D') return clamp(20 + 0.6 * G.groups.volk + 0.15 * G.groups.elite, 5, 85);
  return clamp(30 + 0.5 * G.groups.volk, 5, 90);
}

// ===== Wachstum =====
function growthParts() {
  const I = G.ind, dev = devLevel(G.gdp, G.pop), f = finances();
  const parts = [];
  const add = (label, v) => parts.push({ label, v });
  add('Grundtrend', baseGrowth(dev));
  add('Bildung', (I.bildung - 50) * 0.022);
  add('Infrastruktur', (I.infrastruktur - 50) * 0.022);
  add('Innovation', (I.innovation - 50) * 0.018);
  add('Steuerlast', -(G.budget.tax - G.taxNorm) * 0.08);
  add('Staatsausgaben (Konjunktur)', clamp(-f.balance / G.gdp * 100 * 0.08, -0.8, 0.8));
  add('Stimmung im Land', (G.groups.volk - 50) * 0.01);
  add('Internationales Ansehen', (G.ansehen - 55) * 0.008);
  if (f.debtRatio > 90) add('Schuldenlast', -(f.debtRatio - 90) * 0.012);
  const soldierShare = G.soldiers / (G.pop * 1000) * 100;
  const shareLimit = Math.max(0.6, G.soldierShare0 * 0.7);
  if (soldierShare > shareLimit) add('Arbeitskräfte im Militär', -Math.min(3, (soldierShare - shareLimit) * 1.2));
  if (G.rel) {
    add('Handelsabkommen', tradeGrowth());
    if (Math.abs(sanctionOnMe()) > 0.05) add(sanctionOnMe() > 0 ? 'Sanktionen gegen dich' : 'Aufgehobene Sanktionen', -sanctionOnMe());
    if (sanctionOwnCost() > 0) add('Eigene Sanktionen', -sanctionOwnCost());
  }
  if (G.war) add('Krieg', -1.5 - Math.max(0, -G.war.front) / 30);
  if ((typeof policyInit === 'function' && G.laws)) for (const [l, v] of policyGrowthParts()) add(l, v);
  const m = modSum('growth');
  if (m) add('Ereignisse', m);
  return parts;
}

// ===== Quartal beenden =====
function endQuarter() {
  const before = { groups: { ...G.groups }, gdp: G.gdp, debt: G.debt, ind: { ...G.ind }, support: support(), rank: G.world[G.id].rank };
  const report = { title: `Bericht ${quarterLabel()}`, lines: [], warnings: [] };
  if (G.war) G.war.weariness += 2;

  // 1. Finanzen
  let f = finances();
  const qBal = f.balance / 4;
  G.debt = Math.max(0, G.debt - qBal);
  if (f.debtRatio > 200 && f.balance < 0) {
    // Kreditklemme: Ausgaben werden zwangsweise gekürzt
    const cut = Math.min(0.9, -f.balance / (f.spend - f.interest));
    for (const c of CATS) G.budget[c.k] = Math.round(G.budget[c.k] * (1 - cut) * 10) / 10;
    report.warnings.push(`Kreditklemme! Niemand leiht dem Staat mehr Geld. Alle Ausgaben wurden zwangsweise um ${Math.round(cut * 100)} % gekürzt.`);
    addMod('volk', -10, 4, 'Zwangskürzungen');
    addMod('elite', -10, 4, 'Staatspleite droht');
    f = finances();
  }

  // 2. Indikatoren
  const t = indicatorTargets();
  for (const i of IND) G.ind[i.k] += (t[i.k] - G.ind[i.k]) * i.speed;

  // 3. Wachstum
  const gp = growthParts();
  G.growth = gp.reduce((s, p) => s + p.v, 0) + rnd(-0.6, 0.6);
  G.growth = clamp(G.growth, -12, 14);
  G.gdp *= 1 + G.growth / 400;
  G.growthExp += (G.growth - G.growthExp) * 0.12;
  const dev = devLevel(G.gdp, G.pop);
  G.pop *= 1 + (0.1 + 1.8 * (1 - dev) + (G.ind.gesundheit - 50) * 0.01) / 400;
  G.exp = expOf(dev);

  // 4. Militär
  G.E = G.E * 0.985 + f.equip / 4;
  G.strength = strengthOf(G.E, G.soldiers, G.ind.bereitschaft) * ((typeof policyInit === 'function' && G.laws) ? policyStrength() : 1);

  // 5. Ansehen & Groll
  G.ansehen += (REGIMES[G.regime].ansehen + dev * 8 + ((typeof policyInit === 'function' && G.laws) ? policyAnsehen() : 0) - G.ansehen) * 0.04;
  G.groll = clamp(G.groll - 1.5, 0, 100);
  G.ansehen = clamp(G.ansehen, 0, 100);
  if (G.fearQ > 0) G.fearQ--;

  // 6. Gruppen
  const gt = groupTargets();
  for (const g of GROUPS) G.groups[g.k] = clamp(G.groups[g.k] + (gt[g.k].total - G.groups[g.k]) * 0.35, 0, 100);

  // 7. Modifikatoren altern
  G.mods.forEach(m => m.q--);
  G.mods = G.mods.filter(m => m.q > 0);
  if (G.regimeCooldown > 0) G.regimeCooldown--;

  // 8. Welt
  for (const w of Object.values(G.world)) {
    if (w.id === G.id || w.owner !== w.id) continue;
    w.g = baseGrowth(devLevel(w.gdp, w.pop)) + rnd(-1.5, 1.2) - sanctionHit(w.id);
    w.gdp *= 1 + w.g / 400;
    w.pop *= 1 + (0.1 + 1.8 * (1 - devLevel(w.gdp, w.pop))) / 400;
    w.E *= 1 + w.g / 400;
    w.strength = strengthOf(w.E, w.soldiers, 50);
  }
  syncMe();
  const ranking = powerIndex(G.world);
  diploQuarter(report);
  if (typeof worldNewsQuarter === 'function') worldNewsQuarter(report);
  if (typeof policyQuarter === 'function') policyQuarter(report);

  // 9. Datum
  G.turn++;
  G.q++;
  if (G.q > 4) { G.q = 1; G.year++; }

  // Bericht
  report.groups = GROUPS.map(g => ({
    k: g.k, name: g.name, before: before.groups[g.k], after: G.groups[g.k],
    parts: gt[g.k].parts.filter(p => p.label !== 'Grundstimmung' && Math.abs(p.v) >= 1).sort((a, b) => Math.abs(b.v) - Math.abs(a.v)).slice(0, 4)
  }));
  report.growth = G.growth;
  report.growthParts = gp.filter(p => Math.abs(p.v) >= 0.15).sort((a, b) => Math.abs(b.v) - Math.abs(a.v)).slice(0, 4);
  report.balance = f.balance;
  report.ind = IND.map(i => ({ name: i.name, before: before.ind[i.k], after: G.ind[i.k] })).filter(x => Math.abs(x.after - x.before) >= 1);
  report.support = { before: before.support, after: support() };
  const me = G.world[G.id];
  report.rank = { before: before.rank, after: me.rank };

  // 10. Prüfungen
  checkPower(report);
  checkThreats(report);
  if (!G.over) checkProtests();
  if (!G.over && G.queue.length === 0 && Math.random() < 0.35) queueRandomEvent();
  if (!G.over && G.queue.length === 0 && Math.random() < 0.4) queueDiploEvent();
  if (!G.over && G.war) G.queue.unshift({ special: 'war' });
  if (G.q === 1) report.lines.push('Ein neues Haushaltsjahr beginnt – lege den Haushalt für ' + G.year + ' fest.');

  pushHistory();
  G.lastReport = report;
  return report;
}

function syncMe() {
  const me = G.world[G.id];
  Object.assign(me, { gdp: G.gdp, pop: G.pop, regime: G.regime, soldiers: G.soldiers, E: G.E, strength: G.strength, g: G.growth });
}

function checkPower(report) {
  const me = G.world[G.id];
  if (me.rank < G.bestRank) {
    if (rankTitle(me.rank) !== rankTitle(G.bestRank)) {
      report.lines.push(`Aufstieg! ${COUNTRIES[G.id].name} gilt jetzt als ${rankTitle(me.rank)}.`);
      addLog(`${COUNTRIES[G.id].name} steigt zur ${rankTitle(me.rank)} auf (Platz ${me.rank}).`, 'good');
    }
    G.bestRank = me.rank;
  }
  if (me.rank === 1 && !G.reachedTop) {
    G.reachedTop = true;
    G.queue.push({ special: 'weltmacht' });
  }
}

function checkThreats(report) {
  const s = support(), gr = G.groups;
  // Wahlen
  if (G.nextElection !== null) {
    G.nextElection--;
    if (G.nextElection === 4) report.lines.push(`In einem Jahr wird gewählt. Aktuelle Umfrage: ${Math.round(pollShare())} %.`);
    if (G.nextElection <= 0) { G.queue.push({ special: 'election' }); }
  }
  if (G.regime === 'D') {
    if (s < 25) { G.lowSupport++; report.warnings.push('Dein Rückhalt ist katastrophal. Im Parlament wird offen über ein Misstrauensvotum gesprochen!'); }
    else G.lowSupport = 0;
    if (G.lowSupport >= 2) G.queue.push({ special: 'noconfidence' });
  } else {
    const coupLine = G.regime === 'X' ? 35 : 30;
    if (gr.militaer < coupLine + 10) report.warnings.push('Gerüchte über Unzufriedenheit unter den Generälen machen die Runde.');
    if (gr.militaer < coupLine && Math.random() < (coupLine - gr.militaer) * 0.025) G.queue.push({ special: 'coup' });
    const revLine = G.regime === 'X' ? 22 : 25;
    if (gr.volk < revLine + 8) report.warnings.push('Im Untergrund formiert sich Widerstand gegen deine Herrschaft.');
    if (gr.volk < revLine && Math.random() < (revLine - gr.volk) * 0.012 * (1 + G.groll / 45) * (1.3 - G.ind.sicherheit / 100)) G.queue.push({ special: 'revolution' });
  }
}

function checkProtests() {
  const v = G.groups.volk;
  let ch = 0;
  if (G.regime === 'D') ch = (45 - v) * 0.03;
  else if (G.regime === 'A') ch = (38 - v) * 0.025;
  else ch = (32 - v) * 0.02 * (1.2 - G.ind.sicherheit / 150);
  if (G.fearQ > 0) ch *= 0.3;
  ch += modSum('protest') + ((typeof policyInit === 'function' && G.laws) ? lawFx('protest') : 0);
  if (G.war) ch += G.war.weariness * (G.regime === 'D' ? 0.004 : 0.002);
  if (ch > 0 && Math.random() < ch) G.queue.push({ special: 'protest' });
}

// ===== Haushalt beschließen =====
function applyBudget(nb, soldiers) {
  const supplementary = G.budgetYear === G.year && G.q !== 1;
  const changed = CATS.some(c => Math.abs(nb[c.k] - G.budget[c.k]) > 0.001) || nb.tax !== G.budget.tax || soldiers !== G.soldiers;
  if (!changed) return null;
  const msgs = [];
  if (supplementary && G.suppYear !== G.year * 10 + G.q) {
    addMod('elite', -3, 2, 'Nachtragshaushalt sorgt für Unruhe');
    G.suppYear = G.year * 10 + G.q;
    msgs.push('Nachtragshaushalt: Die Wirtschaft mag keine Planänderungen mitten im Jahr (Elite −3).');
  }
  // Steuererhöhung spürt man sofort
  const dt = nb.tax - G.budget.tax;
  if (dt >= 2) { addMod('volk', -dt * 1.2, 3, 'Ärger über Steuererhöhung'); msgs.push('Die Steuererhöhung sorgt für Ärger.'); }
  // Entlassung von Soldaten
  if (soldiers < G.soldiers * 0.85) { addMod('militaer', -8, 4, 'Truppenabbau'); msgs.push('Der Truppenabbau verärgert das Militär.'); }
  if (soldiers > G.soldiers * 1.2 && G.regime === 'D') { addMod('volk', -4, 3, 'Massive Aufrüstung'); }
  G.budget = { ...nb };
  G.soldiers = soldiers;
  G.budgetYear = G.year;
  addLog('Haushalt beschlossen.', 'info');
  return msgs;
}

// ===== Staatsform ändern =====
const REGIME_ACTIONS = [
  {
    from: 'D', to: 'A', name: 'Notstandsgesetze erlassen',
    desc: 'Du regierst per Dekret, schränkst Presse und Opposition ein. Wahlen finden weiter statt – aber unter deinen Regeln.',
    req: () => G.groups.militaer >= 55 || support() >= 62, reqText: 'Militär ≥ 55 oder Rückhalt ≥ 62',
    apply() { addMod('volk', -12, 6, 'Empörung über Notstandsgesetze'); addMod('elite', -5, 4, 'Unsicherheit durch Notstand'); addMod('militaer', 8, 6, 'Mehr Macht für Sicherheitskräfte'); G.ansehen -= 15; G.groll += 10; }
  },
  {
    from: 'A', to: 'X', name: 'Verfassung außer Kraft setzen',
    desc: 'Keine Wahlen mehr, kein Parlament. Deine Macht stützt sich ganz auf Armee und Geheimdienst.',
    req: () => G.groups.militaer >= 60, reqText: 'Militär ≥ 60',
    apply() { addMod('volk', -10, 6, 'Ende der Verfassung'); addMod('militaer', 10, 6, 'Armee als Machtbasis'); G.ansehen -= 20; G.groll += 15; }
  },
  {
    from: 'X', to: 'A', name: 'Vorsichtige Öffnung',
    desc: 'Ein Scheinparlament, kontrollierte Wahlen, etwas mehr Freiheit. Die Generäle sehen das skeptisch.',
    req: () => true, reqText: '',
    apply() { addMod('militaer', -10, 6, 'Generäle fürchten Machtverlust'); addMod('volk', 8, 6, 'Hoffnung auf Öffnung'); G.ansehen += 10; G.groll = Math.max(0, G.groll - 10); }
  },
  {
    from: 'A', to: 'D', name: 'Freie Wahlen zulassen',
    desc: 'Pressefreiheit, unabhängige Gerichte, echte Wahlen in einem Jahr. Dann entscheidet das Volk über dich.',
    req: () => true, reqText: '',
    apply() { addMod('volk', 12, 8, 'Demokratischer Aufbruch'); addMod('militaer', -12, 6, 'Militär verliert Privilegien'); G.ansehen += 20; G.groll = Math.max(0, G.groll - 20); }
  },
];
function changeRegime(action) {
  const c = COUNTRIES[G.id];
  const oldTitle = titleFor(G.regime, c);
  action.apply();
  G.regime = action.to;
  G.regimeCooldown = 8;
  G.nextElection = action.to === 'D' ? 4 : action.to === 'A' ? 20 : null;
  G.ansehen = clamp(G.ansehen, 0, 100);
  G.lowSupport = 0;
  syncMe();
  addLog(`${action.name}: ${c.name} ist jetzt ${REGIMES[G.regime].name === 'Diktatur' ? 'eine Diktatur' : REGIMES[G.regime].name === 'Demokratie' ? 'eine Demokratie' : 'ein autoritäres Regime'}. ${oldTitle !== titleFor(G.regime, c) ? 'Neuer Titel: ' + titleFor(G.regime, c) + '.' : ''}`, 'warn');
}

// ===== Hilfsfunktionen =====
function quarterLabel(y = G.year, q = G.q) { return `Q${q} ${y}`; }
function addLog(text, kind = 'info') { G.log.unshift({ when: quarterLabel(), text, kind }); if (G.log.length > 80) G.log.pop(); }
function pushHistory() {
  G.history.push({
    t: quarterLabel(), support: support(), volk: G.groups.volk, elite: G.groups.elite, militaer: G.groups.militaer,
    gdp: G.gdp, growth: G.growth, debtRatio: G.debt / G.gdp * 100, rank: G.world[G.id].rank
  });
  if (G.history.length > 80) G.history.shift();
}
function oneTimeCost(pctGdp) { G.debt += G.gdp * pctGdp / 100; }
function gameOver(reason, text) { G.over = { reason, text }; addLog(text, 'bad'); }

function saveGame() { try { localStorage.setItem('staatschef_save', JSON.stringify(G)); } catch (e) { } }
function loadGame() {
  try {
    const s = localStorage.getItem('staatschef_save'); if (!s) return null;
    G = JSON.parse(s);
    if (!G.rel) { powerIndex(G.world); initDiplomacy(); }
    if (!G.annexed) G.annexed = [];
    if (G.war === undefined) G.war = null;
    if (typeof policyInit === 'function') policyInit();
    return G;
  } catch (e) { return null; }
}
function hasSave() { try { const s = localStorage.getItem('staatschef_save'); return s && !JSON.parse(s).over; } catch (e) { return false; } }
