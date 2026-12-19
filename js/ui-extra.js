// ===== Oberfläche für Integration, Gesetze, Großprojekte, Geheimdienst, Marine & Waffenexporte =====
// (wird vor ui.js geladen; nutzt dessen Hilfsfunktionen erst zur Laufzeit)

const FX_LABEL = { volk: '👥 Volk', elite: '💼 Elite', militaer: '🪖 Militär', growth: '📈 Wachstum', ansehen: '🌐 Ansehen', protest: '📢 Proteste', revenue: '💵 Einnahmen' };
function fxPills(fx, extra = []) {
  const out = [];
  for (const [k, v] of Object.entries(fx || {})) {
    if (!v) continue;
    const good = k === 'protest' ? v < 0 : v > 0;
    const val = k === 'growth' ? signed(v, 2) + ' %' : k === 'protest' ? (v < 0 ? 'weniger' : 'mehr') : k === 'revenue' ? signed(v, 1) + ' % BIP' : signed(v, 0);
    out.push(`<span class="pill ${good ? 'up' : 'down'}">${FX_LABEL[k]} ${val}</span>`);
  }
  return out.concat(extra).join('');
}

// ---------- Diplomatie: Annäherungsleiter + Geheimdienst ----------
function integLadderHTML(id) {
  const t = G.treaties[id] || {}, l = integ(id);
  if (G.rel[id] < 0 && !l && !t.alliance) return '';
  const steps = [
    ['📦', 'Handel', l >= 1], ['🛃', bothEU(id) ? 'Binnen­markt' : 'Zoll­union', l >= 2], ['💱', bothEU(id) ? 'Fiskal­union' : 'Währung', l >= 3],
    ['🪖', 'Basis', !!t.base], ['👑', 'Vasall', !!t.vassal], ['🧩', 'Vereint', false]];
  const next = steps.findIndex(s => !s[2]);
  return `<div class="ladder">${steps.map((s, i) => `<div class="lstep ${s[2] ? 'done' : i === next ? 'next' : ''}"><span>${s[0]}</span><small>${s[1]}</small></div>`).join('')}</div>`;
}
function intelHTML(id) {
  const busy = G.intelTurn === G.turn;
  return `<details class="box intel"><summary>🕵️ Geheimdienst${busy ? ' <small class="muted">· diesmal schon im Einsatz</small>' : ''}</summary>
    <div class="act-grid" style="margin-top:10px">${INTEL_OPS.map(op => {
      const why = intelBlock(id, op);
      return `<button class="btn3d ghost act" data-intel="${op.k}" ${why ? 'disabled' : ''}><span class="ah"><span>${op.icon}</span>${op.name}</span><small>${why ? '🔒 ' + esc(why) : `${esc(op.hint())} · Erfolg ~${Math.round(intelSuccess(op) * 100)} %`}</small></button>`;
    }).join('')}</div>
    <p class="small muted" style="margin:8px 2px 0">Je besser Polizei & Sicherheit ausgestattet sind, desto eher gelingt eine Operation. Pro Quartal ist nur eine möglich.</p></details>`;
}

// ---------- Haushalt: Großprojekte ----------
function projectsHTML() {
  let h = `<div class="sec">🏗️ Großprojekte <small class="muted">· ${G.projects.length}/${MAX_PROJECTS} laufen</small></div>`;
  for (const x of G.projects) {
    const p = PROJECTS.find(y => y.k === x.k), tot = p.years * 4, left = tot - x.q;
    h += `<div class="proj run"><div class="pt"><span class="pi">${p.icon}</span><div><b>${p.name}</b><small>noch ${left} Quartal${left === 1 ? '' : 'e'} · ${fmtMoney(projCost(p))}/Jahr</small></div><button class="icon-btn" data-projx="${p.k}" title="Abbrechen">✕</button></div>
      <div class="bar"><i style="width:${x.q / tot * 100}%;--c:var(--teal)"></i></div><div class="small muted" style="margin-top:4px">Wenn fertig: ${p.done}</div></div>`;
  }
  const avail = PROJECTS.filter(p => !G.done[p.k] && !G.projects.some(x => x.k === p.k) && (!p.cond || p.cond()));
  if (avail.length) h += `<div class="proj-grid">${avail.map(p => {
    const why = projBlock(p);
    return `<div class="proj"><div class="pt"><span class="pi">${p.icon}</span><div><b>${p.name}</b><small>${p.years} Jahre · ${fmtMoney(projCost(p))}/Jahr</small></div></div>
      <p>${p.desc}</p><div class="why">${`<span class="pill up">${p.done}</span>`}</div>
      <button class="btn3d ${p.k === 'atom' ? 'red' : 'teal'} block" data-proj="${p.k}" ${why ? 'disabled' : ''}>${why ? '🔒 ' + why : '🚧 Starten'}</button></div>`;
  }).join('')}</div>`;
  const done = PROJECTS.filter(p => G.done[p.k]);
  if (done.length) h += `<div class="why" style="margin-top:8px">${done.map(p => `<span class="pill up">✅ ${p.icon} ${p.name}</span>`).join('')}</div>`;
  h += `<p class="small muted" style="margin:8px 2px 0">Großprojekte kosten jedes Jahr Geld (das erhöht dein Defizit) und wirken erst, wenn sie fertig sind. Abbrechen ist möglich, aber das Geld ist dann verloren.</p>`;
  return h;
}

// ---------- Regierung: Gesetze ----------
function lawsHTML() {
  let h = `<div class="sec">📜 Gesetze <small class="muted">· alle 2 Quartale eins</small></div>`;
  h += LAWS.map(L => {
    const on = !!G.laws[L.k], why = lawBlock(L);
    const extra = [];
    if (L.ind) for (const [k, v] of Object.entries(L.ind)) extra.push(`<span class="pill up">${IND.find(i => i.k === k).name} +${v}</span>`);
    if (L.strength) extra.push(`<span class="pill up">💪 Kampfkraft +${Math.round((L.strength - 1) * 100)} %</span>`);
    if (L.once) extra.push(`<span class="pill up">💰 einmalig 4 % des BIP</span>`);
    if (L.dOnly && G.regime === 'D') extra.push(`<span class="pill down">in der Demokratie: Volk ${L.dOnly.volk}</span>`);
    return `<div class="law ${on ? 'on' : ''}"><div class="pt"><span class="pi">${L.icon}</span><div><b>${L.name}</b><small>${L.desc}</small></div>${on ? '<span class="badge" style="background:#22a37e">In Kraft</span>' : ''}</div>
      <div class="why">${fxPills(L.fx, extra)}</div>
      <button class="btn3d ${on ? 'ghost' : 'gold'} block" data-law="${L.k}" ${why ? 'disabled' : ''}>${why ? '🔒 ' + why : on ? '🗑️ Abschaffen' : '✍️ Beschließen'}</button></div>`;
  }).join('');
  return h;
}

// ---------- Militär: Marine, Basen, Exporte ----------
function militaryExtraHTML() {
  let h = `<div class="sec">⚓ Reichweite</div>`;
  const coast = navyTarget() > 0;
  const ff = Math.round((0.3 + 0.5 * G.navy / 100) * 100);
  h += `<div class="ind"><div class="it"><span>🚢 Marine</span><b>${coast ? nf(G.navy) : '–'}</b></div><div class="bar"><i style="width:${clamp(G.navy, 0, 100)}%;--c:var(--sky)"></i></div>
    <div class="small muted" style="margin-top:6px">${coast ? `In Kriegen gegen Länder ohne gemeinsame Grenze kämpft deine Armee mit <b style="color:#fff">${ff} %</b> ihrer Stärke. Die Marine wächst mit dem Militärbudget und dem Flottenprogramm (Haushalt → Großprojekte).` : 'Dein Land hat keinen Zugang zum Meer. Fern von zu Hause helfen nur Militärbasen.'}</div></div>`;
  const bs = myBases();
  h += `<div class="ind" style="margin-top:8px"><div class="it"><span>🪖 Militärbasen im Ausland</span><b>${bs.length}</b></div>
    ${bs.length ? `<div class="why" style="margin-top:6px">${bs.map(id => `<span class="pill up">${flag(id, 14)} ${esc(COUNTRIES[id].name)}</span>`).join('')}</div>` : ''}
    <div class="small muted" style="margin-top:6px">Von einer Basis aus kämpft deine Armee gegen das Gastland und seine Nachbarn mit 95 % Stärke. Basen errichtest du bei Verbündeten (Welt → Land). Kosten: ${fmtMoney(baseCost())}/Jahr je Basis.</div></div>`;
  if (G.done.festung) h += `<div class="alert good"><span class="ai">🏰</span><div>Grenzbefestigung: Wenn du angegriffen wirst, kämpfst du mit +25 % Stärke.</div></div>`;
  h += `<div class="sec">💰 Waffenexporte</div><div class="seg arms-seg">${Object.entries(ARMS).map(([k, a]) => `<button data-arms="${k}" class="${G.arms === k ? 'on' : ''}">${a.icon} ${a.name}</button>`).join('')}</div>
    <div class="small muted" style="margin:8px 2px 0">${ARMS[G.arms].desc} ${G.arms !== 'none' ? `Einnahmen: <b style="color:#fff">${fmtMoney(armsRevenue())}/Jahr</b>.` : `Möglich: ${fmtMoney(armsRevenue('allies'))} bzw. ${fmtMoney(armsRevenue('all'))}/Jahr.`}${G.arms === 'all' ? ' Ansehen sinkt dauerhaft.' : ''}</div>`;
  return h;
}

// ---------- Klicks ----------
document.addEventListener('click', e => {
  const b = e.target.closest('[data-law],[data-proj],[data-projx],[data-arms],[data-intel]');
  if (!b || b.disabled || typeof G === 'undefined' || !G) return;
  const d = b.dataset;
  if (d.law) {
    const L = LAWS.find(x => x.k === d.law), on = !!G.laws[d.law];
    if (!confirm(`${on ? 'Abschaffen' : 'Beschließen'}: ${L.name}?`)) return;
    const m = toggleLaw(d.law); if (m) toast('📜 ' + m, 'good');
  } else if (d.proj) {
    const p = PROJECTS.find(x => x.k === d.proj);
    if (!confirm(`${p.name} starten?\n\nKostet ${fmtMoney(projCost(p))} pro Jahr für ${p.years} Jahre.${p.k === 'atom' ? '\n\nAchtung: Die Welt wird empört reagieren!' : ''}`)) return;
    const m = startProject(d.proj); if (m) toast(p.icon + ' ' + m, p.k === 'atom' ? 'warn' : 'good');
  } else if (d.projx) {
    const p = PROJECTS.find(x => x.k === d.projx);
    if (!confirm(`${p.name} wirklich abbrechen? Das bisher investierte Geld ist verloren.`)) return;
    toast('🏚️ ' + cancelProject(d.projx), 'warn');
  } else if (d.arms) {
    G.arms = d.arms;
    toast(`${ARMS[d.arms].icon} Waffenexporte: ${ARMS[d.arms].name}`, d.arms === 'all' ? 'warn' : 'info');
  } else if (d.intel) {
    const id = selCountry, op = INTEL_OPS.find(o => o.k === d.intel);
    if (!id || !confirm(`Geheimoperation „${op.name}“ in ${COUNTRIES[id].name}?\n\nErfolgschance ca. ${Math.round(intelSuccess(op) * 100)} %. Fliegt sie auf, gibt es einen internationalen Skandal.`)) return;
    const r = doIntel(id, d.intel); if (r) toast('🕵️ ' + r.msg, r.ok ? 'good' : 'bad');
    renderMapMode();
  }
  saveGame(); render();
});
