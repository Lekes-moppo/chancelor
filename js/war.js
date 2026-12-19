// ===== Expansion: Vasallen, Vereinigung, Ultimatum, Krieg =====

// ---- Reich & Nachbarn ----
let _nbCache = { key: null, set: null };
function myLand() { return Object.keys(G.world).filter(id => G.world[id].owner === G.id); }
function myNeighborSet() {
  const key = G.id + ':' + (G.annexed || []).length;
  if (_nbCache.key !== key) {
    const s = new Set();
    for (const id of myLand()) for (const n of (window.MAPDATA.c[id].n || [])) if (G.world[n] && G.world[n].owner === n && n !== G.id) s.add(n);
    _nbCache = { key, set: s };
  }
  return _nbCache.set;
}
function vassals() { return Object.keys(G.treaties).filter(k => G.treaties[k].vassal); }
function tribute() { return vassals().reduce((s, id) => s + G.world[id].gdp * 0.01, 0); }

// Beziehung zweier Computer-Länder untereinander (grob)
function aiRel(a, b) {
  const A = COUNTRIES[a], B = COUNTRIES[b];
  let r = regimeAffinity(G.world[a].regime, G.world[b].regime) + pairRaw(a, b);
  if (A.nato && B.nato) r += 40;
  if (A.eu && B.eu) r += 20;
  return r;
}

// ---- Bereitschaft, sich freiwillig unter deinen Schutz zu stellen (0–100+) ----
function vassalReadiness(id) {
  const w = G.world[id], c = COUNTRIES[id], t = G.treaties[id] || {}, parts = [];
  const add = (label, v) => { if (Math.round(v) !== 0) parts.push([label, Math.round(v)]); };
  const pr = G.world[G.id].power / Math.max(w.power, 0.001);
  add('Machtgefälle', clamp(30 * Math.log2(pr / 2), 0, 35));
  add('Beziehung', clamp(G.rel[id] - 60, 0, 40));
  const q = t.alliance ? G.turn - (t.allianceSince || 0) : 0;
  add(`Vertrauen (${q} Q. Bündnis)`, clamp(q * 1.5, 0, 45));
  if (t.trade) add('Handel', 10);
  // Bedrohung: ein feindlicher, viel stärkerer Nachbar treibt das Land in deine Arme
  const nb = (window.MAPDATA.c[id] || { n: [] }).n.filter(n => G.world[n] && n !== G.id && G.world[n].owner === n && !isVassal(n));
  const threat = nb.some(n => G.world[n].power > w.power * 3 && aiRel(id, n) < -20);
  if (threat) add('Bedrohung durch Nachbarn', 25);
  const dev = devLevel(w.gdp, w.pop);
  if (dev < 0.4) add('Armut – braucht Hilfe', 10);
  add('Größe', w.pop < 1 ? 15 : w.pop < 5 ? 5 : w.pop < 20 ? -15 : w.pop < 40 ? -30 : -45);
  add({ D: 'Demokratie – Volk will Souveränität', A: 'Machthaber will unabhängig bleiben', X: 'Diktator will allein herrschen' }[w.regime], { D: -20, A: -10, X: -15 }[w.regime]);
  if (dev > 0.75) add('Wohlstand – braucht niemanden', -10);
  if (c.nato || c.eu) add('Schon durch NATO/EU geschützt', -10);
  if (G.ansehen < 40) add('Dein schlechter Ruf', -10);
  if (typeof integReadiness === 'function') for (const [l, v] of integReadiness(id)) add(l, v);
  const score = Math.round(parts.reduce((s, p) => s + p[1], 0));
  return { score, parts };
}

// ---- Koalitionen ----
function warPreview(target, iAmAttacker = true) {
  const myV = vassals(), myA = allies();
  const def = [];
  for (const w of Object.values(G.world)) {
    const c = w.id;
    if (w.owner !== c || c === G.id || c === target || myV.includes(c)) continue;
    if (aiRel(c, target) >= 40 && !(myA.includes(c) && G.rel[c] >= 90 && aiRel(c, target) < 60)) def.push(c);
  }
  const help = [...myV];
  for (const a of myA) {
    if (def.includes(a) || help.includes(a) || a === target) continue;
    if (iAmAttacker ? aiRel(a, target) < 20 && (aiRel(a, target) < 0 || G.rel[a] >= 85) : (G.rel[a] >= 40 && aiRel(a, target) < 40)) help.push(a);
  }
  const far = !myNeighborSet().has(target);
  const ff = far && iAmAttacker ? (typeof farFactor === 'function' ? farFactor(target) : 0.6) : 1;
  const our = G.strength * ff * (!iAmAttacker && G.done && G.done.festung ? 1.25 : 1) + help.reduce((s, id) => s + G.world[id].strength * (myV.includes(id) ? 0.7 : 0.5), 0);
  const their = G.world[target].strength + def.reduce((s, id) => s + G.world[id].strength * 0.5, 0);
  return { def, help, our, their, far, ff, ratio: our / Math.max(their, 0.01), nukes: def.filter(id => G.world[id].nuclear) };
}
function warStrength() {
  const W = G.war, myV = vassals();
  const our = G.strength * (W.far && W.attacker ? (typeof farFactor === 'function' ? farFactor(W.enemy) : 0.6) : 1) * (!W.attacker && G.done && G.done.festung ? 1.25 : 1) + W.ours.filter(id => G.world[id] && G.world[id].owner === id).reduce((s, id) => s + G.world[id].strength * (myV.includes(id) ? 0.7 : 0.5), 0);
  const their = G.world[W.enemy].strength + W.theirs.filter(id => G.world[id].owner === id).reduce((s, id) => s + G.world[id].strength * 0.5, 0);
  return { our, their, ratio: our / Math.max(their, 0.01) };
}

// ---- Gebiet eingliedern ----
function annex(id, mode) {
  const w = G.world[id], c = COUNTRIES[id], war = mode === 'war';
  const gdpAdd = w.gdp * (war ? 0.75 : 1);
  const theirLevel = clamp(50 - (devLevel(G.gdp, G.pop) - devLevel(w.gdp, w.pop)) * 40 - (war ? 10 : 0), 10, 70);
  for (const i of IND) G.ind[i.k] = (G.ind[i.k] * G.gdp + theirLevel * gdpAdd) / (G.gdp + gdpAdd);
  G.debt += (war ? 0.5 : 1) * c.debtPct / 100 * w.gdp;
  const popShare = w.pop / G.pop;
  G.gdp += gdpAdd; G.pop += w.pop * (war ? 0.97 : 1);
  G.soldiers += w.soldiers * (war ? 0.1 : 0.8); G.E += w.E * (war ? 0.2 : 0.9);
  G.soldierShare0 = Math.max(G.soldierShare0, G.soldiers / (G.pop * 1000) * 100);
  G.exp = expOf(devLevel(G.gdp, G.pop));
  G.strength = strengthOf(G.E, G.soldiers, G.ind.bereitschaft);
  w.owner = G.id;
  for (const x of Object.values(G.world)) if (x.owner === id && x.id !== id) { x.owner = G.id; G.annexed.push({ id: x.id, mode, turn: G.turn }); }
  delete G.rel[id]; delete G.treaties[id]; delete G.sanctionsOnMe[id];
  (G.annexed = G.annexed || []).push({ id, mode, turn: G.turn });
  if (war) {
    addMod('volk', -clamp(popShare * 40, 3, 15), 12, `Unruhen im besetzten ${c.name}`);
    G.groll = clamp(G.groll + 10 + popShare * 20, 0, 100);
    G.ansehen = clamp(G.ansehen - 15, 0, 100);
    const nb = window.MAPDATA.c[id].n || [];
    for (const o of Object.keys(G.rel)) changeRel(o, nb.includes(o) ? -25 : G.world[o].regime === 'D' ? -12 : -5);
  } else {
    addMod('volk', 5, 6, `Vereinigung mit ${c.name}`);
    addMod('elite', 3, 6, 'Größerer Binnenmarkt');
    // andere Mächte beobachten das Wachstum deines Reiches mit Sorge
    if (w.pop > 3) for (const o of Object.keys(G.rel)) if (G.world[o].rank <= 12 && !(G.treaties[o] || {}).alliance) changeRel(o, -Math.min(10, 2 + w.pop / 5));
  }
  syncMe(); powerIndex(G.world);
  addLog(war ? `${c.name} wird erobert und eingegliedert.` : `${c.name} vereinigt sich friedlich mit ${COUNTRIES[G.id].name}!`, war ? 'warn' : 'good');
}

// ---- Krieg ----
function declareWar(id) {
  const p = warPreview(id, true);
  for (const d of p.def) if (G.treaties[d] && G.treaties[d].alliance) { G.treaties[d].alliance = false; changeRel(d, -30); addLog(`${COUNTRIES[d].name} kündigt das Bündnis und stellt sich gegen dich.`, 'bad'); }
  for (const d of p.def) if (G.treaties[d]) G.treaties[d].trade = false;
  G.treaties[id] = { ...(G.treaties[id] || {}), trade: false, alliance: false };
  G.war = { enemy: id, attacker: true, front: 0, start: G.turn, weariness: 0, mobilized: false, ours: p.help, theirs: p.def, far: p.far, round: 0 };
  G.ansehen = clamp(G.ansehen - (G.world[id].regime === 'D' ? 25 : 18), 0, 100);
  const nb = window.MAPDATA.c[id].n || [];
  for (const o of Object.keys(G.rel)) {
    if (o === id) G.rel[o] = -100;
    else if (p.def.includes(o)) changeRel(o, -30);
    else if (nb.includes(o)) changeRel(o, -10);
    else if (G.world[o].regime === 'D') changeRel(o, -8);
  }
  addMod('militaer', 6, 4, 'Krieg – das Militär ist gefragt');
  addLog(`${COUNTRIES[G.id].name} erklärt ${COUNTRIES[id].name} den Krieg!`, 'bad');
}
function startDefenseWar(id) {
  const p = warPreview(id, false);
  // Die Angreifer-Koalition: Freunde des Angreifers
  const theirs = Object.values(G.world).filter(w => w.owner === w.id && w.id !== G.id && w.id !== id && aiRel(w.id, id) >= 40 && (G.rel[w.id] ?? 0) < 0).map(w => w.id);
  G.war = { enemy: id, attacker: false, front: -10, start: G.turn, weariness: 0, mobilized: false, ours: p.help, theirs, far: false, round: 0 };
  G.rel[id] = -100;
  for (const o of Object.keys(G.rel)) if (o !== id && G.world[o].regime === 'D') changeRel(o, 5);
  G.ansehen = clamp(G.ansehen + 5, 0, 100);
  addMod('volk', 10, 6, 'Verteidigung der Heimat');
  addMod('militaer', 6, 4, 'Krieg – das Militär ist gefragt');
  addLog(`${COUNTRIES[id].name} greift ${COUNTRIES[G.id].name} an!`, 'bad');
}
function warLosses(base, adv) {
  const w = G.world[G.war.enemy];
  const ourP = base * (1 - adv * 0.6), theirP = base * (1 + adv * 0.6);
  // Gekämpft wird nur mit dem Teil der Armee, der an der Front steht
  const engOur = Math.min(G.soldiers, w.soldiers * 3 + 5), engTheir = Math.min(w.soldiers, G.soldiers * 3 + 5);
  const lostOur = engOur * ourP, lostTheir = engTheir * theirP;
  const fo = lostOur / Math.max(G.soldiers, 0.001), ft = lostTheir / Math.max(w.soldiers, 0.001);
  G.soldiers -= lostOur; G.E *= 1 - fo * 1.2;
  G.strength = strengthOf(G.E, G.soldiers, G.ind.bereitschaft);
  w.soldiers -= lostTheir; w.E *= 1 - Math.min(0.5, ft * 1.2); w.strength = strengthOf(w.E, w.soldiers, 50);
  syncMe();
  return { lostOur, lostTheir };
}
function warMood() {
  if (!G.war) return 0;
  const start = G.war.attacker ? { D: -6, A: 0, X: 3 }[G.regime] : 0;
  return start - G.war.weariness * (G.regime === 'D' ? 0.35 : G.regime === 'A' ? 0.25 : 0.15);
}
function endWar(outcome, text) {
  const e = G.war.enemy, n = COUNTRIES[e].name;
  G.war = null;
  if (G.rel[e] !== undefined) G.rel[e] = Math.max(G.rel[e], -60);
  addLog(text || `Der Krieg mit ${n} ist vorbei.`, outcome === 'loss' ? 'bad' : outcome === 'draw' ? 'info' : 'good');
}
function frontText(f) {
  return f >= 70 ? 'Der Gegner steht vor dem Zusammenbruch' : f >= 30 ? 'Deine Truppen rücken tief vor' : f >= 8 ? 'Du gewinnst langsam Boden'
    : f > -8 ? 'Die Front ist festgefahren' : f > -30 ? 'Der Feind drängt dich zurück' : f > -70 ? 'Der Feind steht tief in deinem Gebiet' : 'Die Lage ist verzweifelt';
}
function frontBarHTML(f) {
  return `<div class="front"><div class="front-track"><i style="left:${(f + 100) / 2}%"></i></div><div class="front-lbl"><span>🏳️ Niederlage</span><b>Front ${f > 0 ? '+' : ''}${Math.round(f)}</b><span>Sieg 🏆</span></div></div>`;
}
function afterFront() {
  const W = G.war; if (!W) return;
  W.front = clamp(W.front, -100, 100);
  if (W.front >= 100) G.queue.splice(1, 0, { special: 'victory' });
  else if (W.front <= -100) G.queue.splice(1, 0, { special: 'defeat' });
}
function tryPeace() {
  const W = G.war, f = W.front, e = W.enemy, n = COUNTRIES[e].name, w = G.world[e];
  if (f >= 70) { G.queue.splice(1, 0, { special: 'victory' }); return `${n} bittet um Kapitulationsverhandlungen!`; }
  if (f >= 25) {
    const rep = w.gdp * 0.03; G.debt = Math.max(0, G.debt - rep);
    addMod('volk', 4, 4, 'Siegfrieden'); addMod('militaer', 5, 4, 'Erfolgreicher Feldzug');
    endWar('win', `Frieden mit ${n}: Du erhältst ${fmtMoneyShort(rep)} Reparationen.`);
    return `${n} akzeptiert deine Bedingungen und zahlt ${fmtMoneyShort(rep)} Reparationen.`;
  }
  if (f > -25) {
    if (chance(0.55 + f / 100)) { endWar('draw', `Waffenstillstand mit ${n} – alles bleibt, wie es war.`); return `${n} willigt in einen Waffenstillstand ein. Alles bleibt beim Alten.`; }
    return `${n} lehnt ab. Der Krieg geht weiter.`;
  }
  const rep = G.gdp * 0.04; G.debt += rep;
  addMod('volk', -8, 6, 'Demütigender Frieden'); addMod('militaer', -10, 6, 'Verlorener Krieg');
  G.ansehen = clamp(G.ansehen - 5, 0, 100);
  endWar('loss', `Verlorener Krieg gegen ${n}: ${fmtMoneyShort(rep)} Reparationen.`);
  return `Du musst einen bitteren Frieden schließen und ${fmtMoneyShort(rep)} Reparationen zahlen.`;
}

// KI-Angriffe auf dich (selten)
function checkAttack() {
  if (G.war || G.over) return;
  const myNuke = G.world[G.id].nuclear || myLand().some(id => COUNTRIES[id].nuclear);
  if (myNuke) return;
  for (const id of myNeighborSet()) {
    const w = G.world[id];
    if (G.rel[id] > -60 || w.regime === 'D') continue;
    const p = warPreview(id, false);
    if (p.their / Math.max(p.our, 0.01) >= 1.8 && Math.random() < 0.05) { G.queue.push({ special: 'attacked', id }); return; }
  }
}

// ---- Ereignisse ----
Object.assign(EVENT_ICONS, { war: '⚔️', victory: '🏆', defeat: '🏳️', attacked: '🚨' });
Object.assign(SPECIAL, {
  war: () => {
    const W = G.war; if (!W) return null;
    W.round++;
    const s = warStrength(), adv = (s.ratio - 1) / (s.ratio + 1), n = COUNTRIES[W.enemy].name;
    const res = (d, loss) => {
      W.front += d;
      const txt = `${d >= 0 ? 'Die Front rückt um ' + d + ' vor' : 'Du verlierst ' + (-d) + ' an Boden'}. Verluste: ${troops(loss.lostOur)} eigene, ${troops(loss.lostTheir)} feindliche Soldaten.`;
      afterFront(); return txt;
    };
    const opts = [
      { label: '⚔️ Großoffensive', hint: 'Viel Boden möglich · hohe Verluste · Kriegsmüdigkeit +6', fn: () => { W.weariness += 6; const l = warLosses(0.05, adv); return res(Math.round(30 * adv + 8 + rnd(-10, 10)), l); } },
      { label: '🛡️ Stellung halten', hint: 'Wenig Verluste · Kriegsmüdigkeit +2', fn: () => { W.weariness += 2; const l = warLosses(0.015, adv); return res(Math.round(14 * adv - 2 + rnd(-6, 6)), l); } },
    ];
    if (!W.mobilized) opts.push({ label: '📢 Generalmobilmachung', hint: 'Truppen +35 % · Bevölkerung −6 · Wachstum leidet', fn: () => { W.mobilized = true; G.soldiers *= 1.35; G.strength = strengthOf(G.E, G.soldiers, G.ind.bereitschaft); syncMe(); addMod('volk', -6, 6, 'Generalmobilmachung'); addMod('growth', -1.5, 4, ''); W.weariness += 3; return 'Hunderttausende werden eingezogen. Die Armee wächst gewaltig.'; } });
    opts.push({ label: '🕊️ Frieden anbieten', hint: W.front >= 70 ? 'Der Gegner ist am Ende – Kapitulation!' : W.front >= 25 ? 'Siegfrieden mit Reparationen' : W.front > -25 ? 'Waffenstillstand (unsicher)' : 'Bitterer Frieden – du zahlst', fn: () => tryPeace() });
    return {
      title: `Krieg gegen ${n}`, kind: 'bad', cid: W.enemy,
      text: `Runde ${W.round}: ${frontText(W.front)}. Kräfteverhältnis ${nf2(s.ratio)} : 1. Kriegsmüdigkeit ${Math.round(W.weariness)}.`,
      html: frontBarHTML(W.front), options: opts
    };
  },
  victory: () => {
    if (!G.war) return null;
    const e = G.war.enemy, n = COUNTRIES[e].name, w = G.world[e];
    return {
      title: `${n} kapituliert!`, kind: 'good', cid: e,
      text: `Die Regierung von ${n} bietet die bedingungslose Kapitulation an. Was geschieht mit dem Land?`,
      options: [
        { label: '🗺️ Annektieren', hint: 'Land wird Teil deines Reiches · Unruhen · Ansehen −15 · Nachbarn empört', fn: () => { endWar('conquest', `${n} kapituliert.`); annex(e, 'war'); addMod('militaer', 8, 6, 'Glorreicher Sieg'); return `${n} ist jetzt Teil deines Reiches. Der Widerstand wird noch lange brodeln.`; } },
        { label: '👑 Zum Vasallen machen', hint: 'Zahlt Tribut, kämpft für dich – bleibt formal eigenständig', fn: () => { endWar('win', `${n} kapituliert und wird Vasall.`); const t = treaty(e); t.vassal = true; t.alliance = true; t.vassalSince = G.turn; t.sanction = false; G.rel[e] = 45; addMod('militaer', 6, 6, 'Glorreicher Sieg'); return `${n} unterwirft sich und zahlt dir künftig Tribut.`; } },
        { label: '💰 Reparationen', hint: `${fmtMoneyShort(w.gdp * 0.08)} für deine Staatskasse`, fn: () => { G.debt = Math.max(0, G.debt - w.gdp * 0.08); endWar('win', `${n} zahlt hohe Reparationen.`); addMod('volk', 5, 4, 'Siegfrieden'); return `${n} zahlt ${fmtMoneyShort(w.gdp * 0.08)}.`; } },
      ]
    };
  },
  defeat: () => {
    if (!G.war) return null;
    const n = COUNTRIES[G.war.enemy].name;
    if (!G.war.attacker) return {
      title: 'Die Hauptstadt fällt', kind: 'bad', cid: G.war.enemy,
      text: `Truppen aus ${n} marschieren durch die Hauptstadt. Deine Regierung ist am Ende.`,
      options: [{ label: 'Ins Exil fliehen', hint: 'Spielende', fn: () => { G.war = null; gameOver('war', `${COUNTRIES[G.id].name} wurde von ${n} erobert.`); return ''; } }]
    };
    return {
      title: 'Die Armee bricht zusammen', kind: 'bad', cid: G.war.enemy,
      text: `Deine Offensive ist gescheitert, der Gegner steht an deinen Grenzen. Du musst um Frieden bitten.`,
      options: [{ label: 'Kapitulieren', hint: 'Hohe Reparationen · Volk und Militär schwer erschüttert', fn: () => { const rep = G.gdp * 0.08; G.debt += rep; addMod('volk', -12, 8, 'Katastrophale Niederlage'); addMod('militaer', -15, 8, 'Katastrophale Niederlage'); G.ansehen = clamp(G.ansehen - 10, 0, 100); endWar('loss', `Niederlage gegen ${n}.`); return `Du zahlst ${fmtMoneyShort(rep)} Reparationen. Die Generäle murren.`; } }]
    };
  },
  attacked: (entry) => {
    const id = entry.id, n = COUNTRIES[id].name;
    if (G.war) return null;
    const p = warPreview(id, false);
    return {
      title: `${n} greift an!`, kind: 'bad', cid: id,
      text: `Panzer aus ${n} rollen über die Grenze. ${p.help.length ? `Verbündete an deiner Seite: ${p.help.map(h => COUNTRIES[h].name).join(', ')}.` : 'Kein Verbündeter eilt dir zu Hilfe.'} Kräfteverhältnis ${nf2(p.ratio)} : 1.`,
      options: [
        { label: '🛡️ Das Land verteidigen', hint: 'Krieg · Bevölkerung steht hinter dir', fn: () => { startDefenseWar(id); return 'Das ganze Land steht auf. Der Krieg beginnt.'; } },
        { label: '💰 Tribut zahlen', hint: 'Kostet 3 % des BIP · Bevölkerung −6 · Militär −6', fn: () => { oneTimeCost(3); changeRel(id, 30); addMod('volk', -6, 6, 'Demütigung'); addMod('militaer', -6, 6, 'Kampflos nachgegeben'); return `Du kaufst dir den Frieden. ${n} zieht sich zurück – vorerst.`; } },
      ]
    };
  },
});
function troops(k) { return k >= 1 ? Math.round(k).toLocaleString('de-DE') + '.000' : Math.round(k * 1000).toLocaleString('de-DE'); }
function nf2(v) { return v.toLocaleString('de-DE', { maximumFractionDigits: 1, minimumFractionDigits: 1 }); }

// ---- Diplomatie-Aktionen für Expansion ----
const isVassal = id => !!(G.treaties[id] && G.treaties[id].vassal);
DIPLO_ACTIONS.push(
  {
    k: 'vassal', icon: '👑', name: id => isVassal(id) ? 'Vasall freilassen' : 'Schutzherrschaft',
    show: id => true,
    check(id) {
      if (isVassal(id)) return null;
      if (G.war && G.war.enemy === id) return 'Ihr seid im Krieg';
      const t = G.treaties[id] || {};
      if (!t.alliance) return 'Braucht zuerst ein Bündnis';
      const pr = G.world[G.id].power / Math.max(G.world[id].power, 0.001);
      if (pr < 3) return `Du musst 3× mächtiger sein (jetzt ${nf2(pr)}×)`;
      if (G.world[id].nuclear) return 'Atommacht – unterwirft sich niemandem';
      if (G.rel[id] < 70) return 'Braucht Beziehung ≥ 70';
      const aq = G.turn - ((G.treaties[id] || {}).allianceSince || 0);
      if (aq < 12) return `Erst nach 3 Jahren Bündnis (noch ${12 - aq} Q.)`;
      const r = vassalReadiness(id);
      if (r.score < 100) return `Bereitschaft erst ${r.score}/100 – siehe oben`;
      return null;
    },
    hint: id => isVassal(id) ? 'Beziehung +5 · kein Tribut mehr' : `Zahlt dir ${fmtMoneyShort(G.world[id].gdp * 0.01)}/Jahr Tribut · kämpft für dich`,
    run(id) {
      const t = treaty(id);
      if (t.vassal) { t.vassal = false; changeRel(id, 5); return `${COUNTRIES[id].name} ist wieder völlig unabhängig.`; }
      t.vassal = true; t.vassalSince = G.turn; t.alliance = true; changeRel(id, 3);
      return `${COUNTRIES[id].name} stellt sich unter deinen Schutz und wird dein Vasall! In 2 Jahren ist eine Vereinigung möglich.`;
    }
  },
  {
    k: 'union', icon: '🧩', name: 'Vereinigung',
    show: id => isVassal(id),
    check(id) {
      const t = G.treaties[id];
      const q = G.turn - t.vassalSince;
      if (q < 8) return `Erst nach 2 Jahren als Vasall (noch ${8 - q} Quartale)`;
      if (G.rel[id] < 85) return 'Braucht Beziehung ≥ 85';
      if (support() < 45) return 'Dein Rückhalt ist zu gering (≥ 45)';
      if (t.unionCd && G.turn < t.unionCd) return `Neue Abstimmung erst in ${t.unionCd - G.turn} Quartalen`;
      return null;
    },
    hint: id => `${G.world[id].regime === 'D' ? 'Volksabstimmung' : 'Beschluss der Führung'} · Chance ca. ${Math.round(unionChance(id) * 100)} %`,
    run(id) {
      const n = COUNTRIES[id].name, p = unionChance(id), yes = clamp(50 + (p - 0.5) * 40 + rnd(-6, 6), 20, 85);
      if (chance(p)) {
        const vote = Math.max(yes, 51);
        annex(id, 'peace');
        return G.world[id].regime === 'D' ? `Volksabstimmung in ${n}: ${nf2(vote)} % Ja! ${n} ist jetzt Teil deines Reiches.` : `Die Führung von ${n} stimmt zu. ${n} ist jetzt Teil deines Reiches.`;
      }
      const t = treaty(id); t.unionCd = G.turn + 8; changeRel(id, -12);
      return `${n} lehnt ab (${nf2(Math.min(yes, 49))} % Ja). Die Enttäuschung ist groß – neuer Versuch frühestens in 2 Jahren.`;
    }
  },
  {
    k: 'ultimatum', icon: '📜', name: 'Ultimatum',
    show: id => !isVassal(id) && !(G.treaties[id] || {}).alliance,
    check(id) {
      if (G.war) return 'Nicht während eines Krieges';
      if (G.world[id].nuclear) return 'Atommacht – lässt sich nicht erpressen';
      const p = warPreview(id, true);
      if (p.ratio < 4) return `Braucht 4× Übermacht (jetzt ${nf2(p.ratio)}×)`;
      return null;
    },
    hint: id => `Unterwerfung fordern · Chance ca. ${Math.round(ultimatumChance(id) * 100)} %`,
    run(id) {
      const n = COUNTRIES[id].name;
      G.ansehen = clamp(G.ansehen - 6, 0, 100);
      for (const o of Object.keys(G.rel)) if (o !== id && G.world[o].regime === 'D') changeRel(o, -3);
      if (chance(ultimatumChance(id))) {
        const t = treaty(id); t.vassal = true; t.alliance = true; t.vassalSince = G.turn; t.sanction = false;
        G.rel[id] = Math.max(G.rel[id] + 20, 45);
        return `${n} beugt sich deinem Ultimatum und wird dein Vasall. Die Welt sieht das mit Sorge.`;
      }
      changeRel(id, -30);
      return `${n} weist dein Ultimatum empört zurück!`;
    }
  },
  {
    k: 'war', icon: '⚔️', name: 'Krieg erklären', confirm: true,
    show: id => !isVassal(id),
    check(id) {
      if (G.war) return 'Du führst bereits einen Krieg';
      const t = G.treaties[id] || {};
      if (t.alliance) return 'Erst das Bündnis auflösen';
      if (G.world[id].nuclear) return '☢️ Atommacht – Abschreckung';
      return null;
    },
    hint: id => { const p = warPreview(id, true); return `Kräfte ${nf2(p.ratio)} : 1${p.def.length ? ' · ' + p.def.length + ' Länder helfen ihnen' : ''}`; },
    run(id) { declareWar(id); return `Krieg gegen ${COUNTRIES[id].name}!`; }
  },
);
function unionChance(id) {
  return clamp(0.35 + (G.rel[id] - 85) * 0.04 + (G.ansehen - 50) * 0.005 + (G.world[id].regime === 'D' ? 0 : 0.15) + (support() - 50) * 0.005, 0.15, 0.95);
}
function ultimatumChance(id) {
  const p = warPreview(id, true);
  return clamp((p.ratio - 4) / 10 + 0.3 + (G.rel[id] > 0 ? 0.1 : 0) - (G.world[id].regime === 'D' ? 0.15 : 0), 0.1, 0.85);
}
