// ===== Etappe 5: Integration, Gesetze, Großprojekte, Geheimdienst, Marine & Waffenexporte, lebendige Welt =====

const LANDLOCKED = new Set(['004', '020', '051', '040', '031', '112', '064', '068', '072', '854', '108', '140', '148', '203', '231', '348', '398', '417', '418', '426', '438', '442', '807', '454', '466', '498', '496', '524', '562', '600', '646', '674', '688', '703', '728', '756', '762', '800', '860', '336', '894', '716']);
const hasCoast = id => !LANDLOCKED.has(id);

// ---------- Zustand anlegen / alte Spielstände ergänzen ----------
function policyInit() {
  if (!G) return;
  G.laws = G.laws || {};
  G.projects = G.projects || [];
  G.done = G.done || {};
  G.intelTurn = G.intelTurn ?? -1;
  G.lawTurn = G.lawTurn ?? -9;
  G.arms = G.arms || 'none';
  G.aiWars = G.aiWars || [];
  if (G.navy === undefined) G.navy = navyTarget();
  // EU-Partner sind schon in einer Zollunion
  if (!G.integInit) {
    const me = COUNTRIES[G.id];
    for (const id of Object.keys(G.rel)) {
      const t = treaty(id);
      t.integ0 = me.eu && COUNTRIES[id].eu ? 2 : t.trade ? 1 : 0;
      t.integ = Math.max(t.integ || 0, t.integ0);
    }
    G.integInit = true;
  }
}

// ---------- A: Integrationsleiter ----------
// 0 nichts · 1 Handel · 2 Zollunion · 3 Währungs-/Fiskalunion; dazu unabhängig: Militärbasis
function integ(id) { const t = G.treaties[id] || {}; return Math.max(t.integ || 0, t.trade ? 1 : 0); }
function integMult(id) { const t = G.treaties[id] || {}; return 1 + 0.35 * Math.max(0, integ(id) - Math.max(1, t.integ0 || 0)); }
const bothEU = id => COUNTRIES[G.id].eu && COUNTRIES[id].eu;
const INTEG_STEPS = [
  { lvl: 1, icon: '📦', name: 'Handel' },
  { lvl: 2, icon: '🛃', name: id => bothEU(id) ? 'EU-Binnenmarkt' : 'Zollunion' },
  { lvl: 3, icon: '💱', name: id => bothEU(id) ? 'Fiskalunion' : 'Währungsunion' },
];
function integReadiness(id) {
  const t = G.treaties[id] || {}, l = integ(id), parts = [];
  const l0 = t.integ0 || 0;
  if (l >= 3 && l0 < 3) parts.push([bothEU(id) ? 'Fiskalunion' : 'Gemeinsame Währung', 20]);
  else if (l >= 2 && l0 < 2) parts.push(['Zollunion', 12]);
  if (t.base) parts.push(['Deine Truppen im Land', 12]);
  if (l >= 2 && G.gdp > G.world[id].gdp * 8) parts.push(['Wirtschaftlich von dir abhängig', 8]);
  if (t.puppet) parts.push(['Von dir eingesetzte Regierung', 25]);
  return parts;
}
DIPLO_ACTIONS.push(
  {
    k: 'customs', icon: '🛃', name: id => bothEU(id) ? 'Binnenmarkt' : 'Zollunion',
    show: id => integ(id) === 1 && !atWarWith(id),
    check(id) {
      const t = G.treaties[id] || {};
      if (COUNTRIES[id].eu && !COUNTRIES[G.id].eu) return 'EU-Mitglied – Zölle regelt Brüssel';
      if (COUNTRIES[G.id].eu && !COUNTRIES[id].eu) return 'Als EU-Mitglied regelt Brüssel deine Zölle';
      const q = G.turn - (t.tradeSince || 0);
      if (q < 4) return `Erst 1 Jahr Handelsabkommen (noch ${4 - q} Q.)`;
      if (G.rel[id] < 60) return 'Braucht Beziehung ≥ 60';
      return null;
    },
    hint: id => `Mehr Handelswachstum · Elite +3 · Annäherung`,
    run(id) { const t = treaty(id); t.integ = 2; t.integSince = G.turn; changeRel(id, 5); addMod('elite', 3, 4, 'Zollunion'); return `Zollunion mit ${COUNTRIES[id].name}! Waren fließen jetzt ohne Zölle.`; }
  },
  {
    k: 'currency', icon: '💱', name: id => bothEU(id) ? 'Fiskalunion' : 'Währungsunion',
    show: id => integ(id) === 2 && !atWarWith(id),
    check(id) {
      const t = G.treaties[id] || {};
      const q = G.turn - (t.integSince || 0);
      if (q < 12) return `Erst 3 Jahre ${bothEU(id) ? "Binnenmarkt" : "Zollunion"} (noch ${12 - q} Q.)`;
      if (G.rel[id] < 75) return 'Braucht Beziehung ≥ 75';
      if (G.world[id].gdp > G.gdp) return 'Nur mit kleineren Volkswirtschaften';
      return null;
    },
    hint: id => `${COUNTRIES[id].name} übernimmt deine ${bothEU(id) ? 'Haushaltsregeln' : 'Währung'} · Wachstum + · starke Annäherung`,
    run(id) { const t = treaty(id); t.integ = 3; t.integSince = G.turn; changeRel(id, 4); addMod('elite', 4, 4, 'Währungsraum wächst'); return `${COUNTRIES[id].name} ${bothEU(id) ? 'legt seine Finanzpolitik mit deiner zusammen' : 'führt deine Währung ein'}!`; }
  },
  {
    k: 'base', icon: '🪖', name: id => (G.treaties[id] || {}).base ? 'Basis abziehen' : 'Militärbasis',
    show: id => !!(G.treaties[id] || {}).alliance,
    check(id) {
      const t = G.treaties[id] || {};
      if (t.base) return null;
      if (G.rel[id] < 55) return 'Braucht Beziehung ≥ 55';
      if (G.world[id].power > G.world[G.id].power) return 'Mächtigere Länder lassen dich nicht rein';
      return null;
    },
    hint: id => (G.treaties[id] || {}).base ? 'Spart Geld · Annäherung sinkt' : `Kostet ${fmtMoneyShort(baseCost())}/Jahr · Reichweite für deine Armee · Annäherung`,
    run(id) {
      const t = treaty(id);
      if (t.base) { t.base = false; return `Deine Truppen verlassen ${COUNTRIES[id].name}.`; }
      t.base = true; t.baseSince = G.turn; changeRel(id, 2); addMod('militaer', 2, 4, 'Auslandsbasis');
      return `Deine Armee eröffnet eine Basis in ${COUNTRIES[id].name}. Von hier aus erreichst du die ganze Region.`;
    }
  }
);
function myBases() { return Object.keys(G.treaties).filter(k => G.treaties[k].base); }
function baseCost() { return Math.max(0.05, G.gdp * 0.0004); }

// ---------- E: Marine, Reichweite, Waffenexporte ----------
function navyTarget() {
  if (!hasCoast(G.id) && !myLand().some(hasCoast)) return 0;
  const milBn = G.gdp * G.budget.mil / 100;
  return clamp(25 * Math.log10(milBn + 1) + 5 + (G.done && G.done.flotte ? 20 : 0), 3, 100);
}
// Kampfkraft weit weg von zu Hause
function farFactor(target) {
  const nb = window.MAPDATA.c[target] ? window.MAPDATA.c[target].n : [];
  if (myBases().some(b => b === target || nb.includes(b))) return 0.95;
  return 0.3 + 0.5 * (G.navy || 0) / 100;
}
const ARMS = {
  none: { name: 'Keine', icon: '🚫', desc: 'Keine Waffenexporte.' },
  allies: { name: 'An Verbündete', icon: '🤝', desc: 'Nur an Bündnispartner – bringt Geld und stärkt Freundschaften.' },
  all: { name: 'An alle', icon: '💰', desc: 'Jeder, der zahlt, bekommt Waffen – viel Geld, schlechter Ruf.' },
};
function armsRevenue(mode = G.arms) {
  if (mode === 'none') return 0;
  const tech = clamp(G.ind.innovation / 50, 0.5, 1.6) * clamp(G.ind.bereitschaft / 50, 0.6, 1.4);
  return G.gdp * (mode === 'all' ? 0.0035 : 0.0015) * tech;
}

// ---------- B: Gesetze ----------
const LAWS = [
  { k: 'wehrpflicht', icon: '🪖', name: 'Wehrpflicht', desc: 'Jeder junge Mensch dient ein Jahr.', fx: { militaer: 6, volk: -4, growth: -0.15 }, strength: 1.15 },
  { k: 'mindestlohn', icon: '💶', name: 'Hoher Mindestlohn', desc: 'Niemand arbeitet mehr für einen Hungerlohn.', fx: { volk: 5, elite: -5, growth: -0.15 } },
  { k: 'rente', icon: '👵', name: 'Rente mit 70', desc: 'Länger arbeiten, um die Rentenkassen zu retten.', fx: { volk: -6, elite: 4, growth: 0.25 } },
  { k: 'energie', icon: '☀️', name: 'Energiewende', desc: 'Raus aus Kohle und Öl, rein in Wind und Sonne.', fx: { elite: -3, growth: -0.1, ansehen: 5 }, ind: { innovation: 4 } },
  { k: 'steuern', icon: '💼', name: 'Niedrige Konzernsteuern', desc: 'Lockt Firmen an – kostet aber Steuereinnahmen.', fx: { elite: 7, volk: -3, growth: 0.3 }, revenue: -0.5 },
  { k: 'einwanderung', icon: '🌍', name: 'Offene Einwanderung', desc: 'Fachkräfte aus aller Welt sind willkommen.', fx: { growth: 0.35, volk: -4, elite: 4 } },
  { k: 'polizei', icon: '🚓', name: 'Hartes Polizeigesetz', desc: 'Mehr Befugnisse für Polizei und Geheimdienst.', fx: { militaer: 3, volk: -2, protest: -0.03 }, ind: { sicherheit: 8 }, dOnly: { volk: -3 } },
  { k: 'presse', icon: '📺', name: 'Mediengesetz', desc: 'Kritische Medien werden an die kurze Leine genommen.', fx: { militaer: 2, volk: -3, protest: -0.05, ansehen: -8 }, dOnly: { volk: -5 } },
  { k: 'privat', icon: '🏭', name: 'Staatsbetriebe privatisieren', desc: 'Einmalig viel Geld – aber Jobs und Kontrolle gehen verloren.', fx: { elite: 5, volk: -4, growth: 0.2 }, once: true },
];
function lawFx(key) {
  let s = 0;
  for (const L of LAWS) if (G.laws && G.laws[L.k]) { s += (L.fx[key] || 0); if (G.regime === 'D' && L.dOnly) s += (L.dOnly[key] || 0); }
  return s;
}
function lawBlock(L) {
  if (G.turn - G.lawTurn < 2) return `Neues Gesetz erst in ${2 - (G.turn - G.lawTurn)} Quartal(en)`;
  if (L.once && G.laws[L.k]) return 'Kann nicht rückgängig gemacht werden';
  if (G.regime === 'D' && pollShare() < 45) return 'Keine Mehrheit im Parlament (Umfrage < 45 %)';
  if (G.regime !== 'D' && G.groups.militaer < 30) return 'Die Generäle blockieren';
  return null;
}
function toggleLaw(k) {
  const L = LAWS.find(x => x.k === k); if (!L || lawBlock(L)) return null;
  const on = !G.laws[k];
  G.laws[k] = on; G.lawTurn = G.turn;
  if (on && k === 'privat') oneTimeCost(-4);
  // kurzer Aufschrei der Verlierer
  const loser = Object.entries(L.fx).filter(([g, v]) => ['volk', 'elite', 'militaer'].includes(g) && (on ? v < 0 : v > 0));
  for (const [g, v] of loser) addMod(g, -Math.abs(v) * 0.5, 2, on ? `Protest gegen: ${L.name}` : `Ärger: ${L.name} abgeschafft`);
  const msg = on ? `Gesetz beschlossen: ${L.name}.` : `Gesetz abgeschafft: ${L.name}.`;
  addLog(msg, 'info');
  return msg;
}

// ---------- C: Großprojekte ----------
const PROJECTS = [
  { k: 'bahn', icon: '🚄', name: 'Schnellbahnnetz', desc: 'Hochgeschwindigkeitszüge verbinden alle Städte.', cost: 0.4, years: 4, done: 'Infrastruktur +10 · Wachstum +0,25', ind: { infrastruktur: 10 }, growth: 0.25 },
  { k: 'unis', icon: '🎓', name: 'Exzellenz-Universitäten', desc: 'Weltklasse-Forschung und -Lehre.', cost: 0.3, years: 4, done: 'Bildung +8 · Innovation +4', ind: { bildung: 8, innovation: 4 } },
  { k: 'digital', icon: '📡', name: 'Digitale Offensive', desc: 'Glasfaser und 5G bis ins letzte Dorf.', cost: 0.25, years: 3, done: 'Innovation +8 · Wachstum +0,15', ind: { innovation: 8 }, growth: 0.15 },
  { k: 'akw', icon: '⚛️', name: 'Kraftwerksprogramm', desc: 'Neue Kraftwerke für billigen, sicheren Strom.', cost: 0.35, years: 5, done: 'Wachstum +0,3 · Elite +3', growth: 0.3, fx: { elite: 3 } },
  { k: 'hafen', icon: '⚓', name: 'Megahafen', desc: 'Ein Tor zum Welthandel.', cost: 0.3, years: 3, done: 'Wachstum +0,3', growth: 0.3, cond: () => hasCoast(G.id) },
  { k: 'flotte', icon: '🚢', name: 'Flottenprogramm', desc: 'Flugzeugträger und Zerstörer für Einsätze weltweit.', cost: 0.4, years: 4, done: 'Marine +20 – mehr Kampfkraft in Übersee', cond: () => hasCoast(G.id) },
  { k: 'festung', icon: '🏰', name: 'Grenzbefestigung', desc: 'Bunker, Gräben und Luftabwehr an allen Grenzen.', cost: 0.25, years: 3, done: 'Verteidigung +25 % · Militär +3', fx: { militaer: 3 } },
  { k: 'raumfahrt', icon: '🚀', name: 'Raumfahrtprogramm', desc: 'Satelliten, Raketen – und vielleicht der Mond.', cost: 0.3, years: 5, done: 'Innovation +6 · Ansehen +5 · Militär +3', ind: { innovation: 6 }, fx: { militaer: 3, ansehen: 5 }, cond: () => G.gdp > 300 },
  { k: 'atom', icon: '☢️', name: 'Atomwaffenprogramm', desc: 'Die ultimative Abschreckung. Die Welt wird empört sein.', cost: 0.5, years: 4, done: 'Atommacht – niemand greift dich mehr an', cond: () => !G.world[G.id].nuclear && G.gdp > 40, onStart: () => { G.ansehen -= 15; changeRel('840', -20); for (const id of Object.keys(G.rel)) if (G.world[id].regime === 'D') changeRel(id, -12); addLog('☢️ Die Welt ist alarmiert: Du hast ein Atomwaffenprogramm gestartet.', 'bad'); } },
];
const MAX_PROJECTS = 3;
function projCost(p) { return G.gdp * p.cost / 100; } // pro Jahr
function projectsSpend() { return (G.projects || []).reduce((s, x) => s + projCost(PROJECTS.find(p => p.k === x.k)), 0); }
function projBlock(p) {
  if (G.done[p.k]) return 'Bereits fertig';
  if (G.projects.some(x => x.k === p.k)) return 'Läuft bereits';
  if (p.cond && !p.cond()) return 'Hier nicht möglich';
  if (G.projects.length >= MAX_PROJECTS) return `Höchstens ${MAX_PROJECTS} Projekte gleichzeitig`;
  return null;
}
function startProject(k) {
  const p = PROJECTS.find(x => x.k === k); if (!p || projBlock(p)) return null;
  G.projects.push({ k, q: 0 });
  if (p.onStart) p.onStart();
  addMod('elite', 2, 2, `Startschuss: ${p.name}`);
  const msg = `Großprojekt gestartet: ${p.name}. Fertig in ${p.years} Jahren.`;
  addLog(msg, 'info');
  return msg;
}
function cancelProject(k) {
  const p = PROJECTS.find(x => x.k === k);
  G.projects = G.projects.filter(x => x.k !== k);
  addMod('elite', -3, 3, `Bauruine: ${p.name}`);
  addMod('volk', -2, 3, `Bauruine: ${p.name}`);
  const msg = `Projekt abgebrochen: ${p.name}. Das Geld ist weg.`;
  addLog(msg, 'warn');
  return msg;
}
function projFx(key) { let s = 0; for (const p of PROJECTS) if (G.done && G.done[p.k] && p.fx) s += p.fx[key] || 0; return s; }

// ---------- Anbindung an die Simulation ----------
function policyRevenue() { return armsRevenue() + G.gdp * lawFx('revenue') / 100; }
function policySpend() { return projectsSpend() + myBases().length * baseCost(); }
function policyIndBonus(k) {
  let s = 0;
  for (const L of LAWS) if (G.laws && G.laws[L.k] && L.ind) s += L.ind[k] || 0;
  for (const p of PROJECTS) if (G.done && G.done[p.k] && p.ind) s += p.ind[k] || 0;
  return s;
}
function policyAnsehen() { return lawFx('ansehen') + projFx('ansehen') + (G.arms === 'all' ? -6 : 0); }
function policyStrength() { let m = 1; for (const L of LAWS) if (G.laws && G.laws[L.k] && L.strength) m *= L.strength; return m; }
function policyGroupParts() {
  const out = [];
  for (const g of ['volk', 'elite', 'militaer']) {
    for (const L of LAWS) if (G.laws && G.laws[L.k]) { const v = (L.fx[g] || 0) + (G.regime === 'D' && L.dOnly ? L.dOnly[g] || 0 : 0); if (v) out.push([g, `${L.icon} ${L.name}`, v]); }
    for (const p of PROJECTS) if (G.done && G.done[p.k] && p.fx && p.fx[g]) out.push([g, `${p.icon} ${p.name}`, p.fx[g]]);
  }
  if (G.arms === 'all' && G.regime === 'D') out.push(['volk', 'Waffen an Diktatoren', -2]);
  if (G.arms !== 'none') out.push(['elite', 'Rüstungsexporte', 2]);
  return out;
}
function policyGrowthParts() {
  const out = [];
  const lg = lawFx('growth'); if (lg) out.push(['Gesetze', lg]);
  let pg = 0; for (const p of PROJECTS) if (G.done && G.done[p.k] && p.growth) pg += p.growth;
  if (pg) out.push(['Großprojekte', pg]);
  const ip = Object.keys(G.treaties || {}).reduce((s, id) => s + (integ(id) >= 3 && !((G.treaties[id].integ0 || 0) >= 3) ? 0.6 * G.world[id].gdp / (G.world[id].gdp + G.gdp) : 0), 0);
  if (ip > 0.01) out.push(['Währungsraum', Math.min(1, ip)]);
  return out;
}
function policyRelBonus(id) {
  const t = G.treaties[id] || {};
  let b = 0;
  if (integ(id) >= 2 && (t.integ0 || 0) < integ(id)) b += 6 * (integ(id) - Math.max(1, t.integ0 || 0));
  if (t.puppet) b += 25;
  else if (t.proGov && G.turn < t.proGov) b += 15;
  if (G.arms === 'allies' && t.alliance) b += 4;
  if (G.arms === 'all' && G.world[id].regime !== 'D') b += 4;
  return b;
}

// ---------- D: Geheimdienst ----------
const INTEL_OPS = [
  {
    k: 'spy', icon: '🔍', name: 'Technik ausspionieren',
    check: id => devLevel(G.world[id].gdp, G.world[id].pop) <= devLevel(G.gdp, G.pop) ? 'Dort gibt es nichts zu holen' : null,
    hint: () => 'Innovation + · Risiko: Skandal', risk: 0.25,
    ok: id => { const v = Math.round(rnd(3, 7)); G.ind.innovation = clamp(G.ind.innovation + v, 0, 100); return `Deine Agenten erbeuten Baupläne aus ${COUNTRIES[id].name}. Innovation +${v}.`; },
  },
  {
    k: 'influence', icon: '🗳️', name: 'Freunde an die Macht bringen',
    check: id => G.world[id].regime === 'X' ? 'Dort gibt es keine Wahlen' : (G.treaties[id] || {}).proGov > G.turn || (G.treaties[id] || {}).puppet ? 'Läuft schon' : null,
    hint: () => 'Freundliche Regierung für 4 Jahre · Risiko: großer Skandal', risk: 0.3,
    ok: id => { treaty(id).proGov = G.turn + 16; changeRel(id, 15); return `Deine Wunschkandidaten gewinnen die Wahl in ${COUNTRIES[id].name}. Die neue Regierung ist dir sehr zugeneigt.`; },
  },
  {
    k: 'coup', icon: '💣', name: 'Putsch anzetteln',
    check: id => {
      const w = G.world[id];
      if (w.pop > 40) return 'Zu groß für einen Putsch';
      if (G.world[G.id].power < w.power * 5) return 'Du musst 5× mächtiger sein';
      if (w.regime === 'D' && devLevel(w.gdp, w.pop) > 0.5) return 'Stabile Demokratie – kein Putsch möglich';
      if ((G.treaties[id] || {}).puppet) return 'Regiert schon von deinen Gnaden';
      return null;
    },
    hint: () => 'Marionettenregierung · danach leichter Vasall · Risiko: Weltskandal', risk: 0.45,
    ok: id => { const t = treaty(id); t.puppet = true; G.world[id].regime = G.regime === 'D' ? 'A' : G.regime; G.rel[id] = Math.max(G.rel[id], 70); G.ansehen -= 4; return `Putsch in ${COUNTRIES[id].name}! Die neuen Machthaber verdanken dir alles.`; },
  },
  {
    k: 'sabotage', icon: '💥', name: 'Rüstung sabotieren',
    check: id => atWarWith(id) || G.rel[id] < -30 ? null : 'Nur gegen Feinde',
    hint: () => 'Militär des Ziels −15 % · Risiko: Skandal', risk: 0.3,
    ok: id => { const w = G.world[id]; w.E *= 0.85; w.strength = strengthOf(w.E, w.soldiers, 50); return `Explosionen in Rüstungsfabriken von ${COUNTRIES[id].name}. Niemand weiß, wer es war.`; },
  },
];
function intelSuccess(op) { return clamp(1 - op.risk + (G.ind.sicherheit - 50) / 250, 0.25, 0.9); }
function intelBlock(id, op) {
  if (G.intelTurn === G.turn) return 'Dein Geheimdienst ist dieses Quartal beschäftigt';
  if (atWarWith(id) && op.k !== 'sabotage') return 'Ihr seid im Krieg';
  return op.check(id);
}
function doIntel(id, k) {
  const op = INTEL_OPS.find(o => o.k === k); if (!op || intelBlock(id, op)) return null;
  G.intelTurn = G.turn;
  oneTimeCost(0.02);
  if (chance(intelSuccess(op))) { const m = op.ok(id); addLog('🕵️ ' + m, 'info'); return { ok: true, msg: m }; }
  const big = op.k === 'coup' ? 2 : 1;
  changeRel(id, -25 * big); G.ansehen = clamp(G.ansehen - 5 * big, 0, 100);
  if (G.regime === 'D') addMod('volk', -3 * big, 3, 'Geheimdienstskandal');
  const m = `Aufgeflogen! ${COUNTRIES[id].name} hat deine Agenten enttarnt. Weltweite Empörung.`;
  addLog('🕵️ ' + m, 'bad');
  return { ok: false, msg: m };
}

// ---------- F: lebendige Welt ----------
function aiAnnex(a, b) {
  const A = G.world[a], B = G.world[b];
  A.gdp += B.gdp * 0.7; A.pop += B.pop; A.E += B.E * 0.3; A.soldiers += B.soldiers * 0.2;
  A.strength = strengthOf(A.E, A.soldiers, 50);
  B.owner = a; B.regime = A.regime;
  for (const x of Object.values(G.world)) if (x.owner === b) x.owner = a;
  delete G.rel[b]; delete G.treaties[b]; delete G.sanctionsOnMe[b];
  powerIndex(G.world);
}
function aiWarCandidates() {
  const list = [];
  const mine = id => id === G.id || G.world[id].owner !== id || isVassal(id) || (G.treaties[id] || {}).alliance;
  for (const A of Object.values(G.world)) {
    if (A.owner !== A.id || mine(A.id) || A.pop < 3) continue;
    if (G.aiWars.some(w => w.a === A.id || w.b === A.id)) continue;
    for (const b of (window.MAPDATA.c[A.id] || { n: [] }).n) {
      const B = G.world[b];
      if (!B || B.owner !== b || mine(b) || B.nuclear || G.aiWars.some(w => w.a === b || w.b === b)) continue;
      if (A.strength < B.strength * 2.5 || aiRel(A.id, b) > -20) continue;
      list.push([A.id, b]);
    }
  }
  return list;
}
function aiWorldQuarter(report) {
  // laufende Kriege
  for (const w of [...G.aiWars]) {
    const A = G.world[w.a], B = G.world[w.b];
    if (!A || !B || A.owner !== w.a || B.owner !== w.b) { G.aiWars = G.aiWars.filter(x => x !== w); continue; }
    w.round++;
    const r = A.strength / Math.max(B.strength, 0.01);
    w.front = clamp(w.front + rnd(-12, 12) + 10 * Math.log2(r), -100, 100);
    A.gdp *= 0.995; B.gdp *= 0.985;
    if (Math.abs(w.front) >= 100 || w.round >= 8) {
      G.aiWars = G.aiWars.filter(x => x !== w);
      const na = COUNTRIES[w.a].name, nb = COUNTRIES[w.b].name;
      let txt;
      if (w.front >= 90 && B.pop < 12 && B.strength * 4 < A.strength && chance(0.5)) { aiAnnex(w.a, w.b); txt = [`🗺️ ${na} erobert ${nb}! Das Land existiert nicht mehr als eigener Staat.`, 'bad', w.a]; }
      else if (w.front >= 20) { B.gdp *= 0.95; txt = [`🏳️ ${nb} kapituliert vor ${na} und muss Gebiete abtreten.`, 'warn', w.a]; }
      else if (w.front <= -20) { A.gdp *= 0.97; txt = [`🛡️ ${nb} schlägt den Angriff von ${na} zurück!`, 'good', w.b]; }
      else txt = [`🤝 Waffenstillstand zwischen ${na} und ${nb}.`, 'info', w.a];
      addLog(txt[0], 'world'); report.world.push(txt);
    }
  }
  // neuer Krieg?
  if (Math.random() < 0.05) {
    const c = aiWarCandidates();
    if (c.length) {
      const [a, b] = pick(c);
      if (G.world[a].regime !== 'D' || Math.random() < 0.2) {
        G.aiWars.push({ a, b, front: 0, round: 0, start: G.turn });
        const t = [`⚔️ Krieg! ${COUNTRIES[a].name} greift ${COUNTRIES[b].name} an.`, 'bad', a];
        addLog(t[0], 'world'); report.world.push(t);
      }
    }
  }
}
function aiWarOf(id) { return (G.aiWars || []).find(w => w.a === id || w.b === id); }

// Aufstände in eroberten Gebieten
SPECIAL.rebel = entry => {
  const a = (G.annexed || []).find(x => x.id === entry.id); if (!a) return null;
  const n = COUNTRIES[entry.id].name;
  return {
    title: `Aufstand in ${n}`, kind: 'bad', cid: entry.id,
    text: `In ${n} gehen Zehntausende gegen deine Herrschaft auf die Straße. Bewaffnete Gruppen greifen deine Truppen an.`,
    options: [
      { label: 'Mit Gewalt niederschlagen', hint: 'Militär +3 · Ansehen −6 · Groll +8', fn: () => { addMod('militaer', 3, 3, 'Härte gezeigt'); G.ansehen -= 6; G.groll = clamp(G.groll + 8, 0, 100); a.calm = G.turn + 6; return 'Der Aufstand wird blutig beendet. Die Wut bleibt.'; } },
      { label: 'Autonomie gewähren', hint: 'Wachstum −0,4 (2 J.) · Bevölkerung +2 · dauerhaft ruhiger', fn: () => { addMod('growth', -0.4, 8, ''); addMod('volk', 2, 3, 'Kluge Autonomie'); a.autonomy = true; return `${n} erhält eigene Regierung und Sprache in den Schulen. Die Lage beruhigt sich.`; } },
      { label: 'Wiederaufbau finanzieren', hint: 'Kostet 0,4 % des BIP · ruhiger', fn: () => { oneTimeCost(0.4); a.calm = G.turn + 8; return 'Neue Schulen und Straßen – viele lassen die Waffen sinken.'; } },
    ]
  };
};
EVENT_ICONS.rebel = '🔥';

function policyQuarter(report) {
  policyInit();
  report.world = report.world || [];
  // Großprojekte
  for (const x of [...G.projects]) {
    x.q++;
    const p = PROJECTS.find(y => y.k === x.k);
    if (x.q >= p.years * 4) {
      G.projects = G.projects.filter(y => y !== x);
      G.done[p.k] = true;
      if (p.k === 'atom') { G.world[G.id].nuclear = true; addMod('militaer', 8, 6, 'Atommacht'); addMod('volk', 3, 4, 'Nationaler Stolz'); }
      addMod('volk', 3, 3, `Eröffnung: ${p.name}`);
      report.lines.push(`${p.icon} Großprojekt fertig: ${p.name}! ${p.done}.`);
      addLog(`${p.icon} ${p.name} ist fertig!`, 'good');
    }
  }
  // Marine passt sich langsam dem Budget an
  G.navy += (navyTarget() - G.navy) * 0.04;
  // Waffenexporte: Abnehmer freuen sich
  // Welt
  aiWorldQuarter(report);
  // Aufstände
  for (const a of G.annexed || []) {
    if (a.mode !== 'war' || G.turn - a.turn > 28 || (a.calm && G.turn < a.calm) || G.queue.some(q => q.special === 'rebel')) continue;
    const p = (a.autonomy ? 0.02 : 0.08) * (G.groll > 40 ? 1.5 : 1);
    if (chance(p)) G.queue.push({ special: 'rebel', id: a.id });
  }
}
