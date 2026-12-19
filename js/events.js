// ===== Ereignisse =====
// Jedes Ereignis liefert { title, text, kind, options: [{ label, hint, fn -> Ergebnistext }] }

const chance = p => Math.random() < p;
const cname = () => COUNTRIES[G.id].name;
const ctitle = () => titleFor(G.regime, COUNTRIES[G.id]);

const SPECIAL = {
  weltmacht: () => ({
    title: 'Die neue Weltmacht', kind: 'good',
    text: `${cname()} ist nach Machtindex das mächtigste Land der Welt. Historiker werden über ${G.leader} schreiben. Das Spiel geht weiter – kannst du die Spitze halten?`,
    options: [{ label: 'Weiter regieren', fn: () => { addLog(`${cname()} wird zur Weltmacht Nr. 1!`, 'good'); return ''; } }]
  }),

  election: () => {
    const share = pollShare() + rnd(-4, 4);
    G.nextElection = G.regime === 'D' ? 16 : 20;
    if (share >= 50) {
      addMod('volk', 4, 4, 'Wahlsieg');
      G.electionsWon = (G.electionsWon || 0) + 1;
      addLog(`Wahl gewonnen mit ${share.toFixed(1)} %.`, 'good');
      return {
        title: 'Wahlsieg!', kind: 'good',
        text: G.regime === 'D'
          ? `Deine Partei holt ${share.toFixed(1)} % der Stimmen. Du bleibst ${ctitle()}. Die nächste Wahl ist in 4 Jahren.`
          : `Offiziell ${share.toFixed(1)} %. Internationale Beobachter haben Zweifel, aber du bleibst im Amt.`,
        options: [{ label: 'Weiter', fn: () => '' }]
      };
    }
    const opts = [{ label: 'Niederlage akzeptieren', hint: 'Spielende', fn: () => { gameOver('election', `Wahl verloren (${share.toFixed(1)} %). ${G.leader} übergibt das Amt friedlich.`); return ''; } }];
    if (G.regime === 'D' && G.groups.militaer >= 60) {
      opts.push({
        label: 'Ergebnis nicht anerkennen', hint: 'Wird zum autoritären Regime · Ansehen −25 · Groll +25',
        fn: () => { changeRegime(REGIME_ACTIONS[0]); G.ansehen -= 10; G.groll += 15; addMod('volk', -15, 6, 'Wahlbetrug'); return 'Mit Rückendeckung der Armee erklärst du die Wahl für ungültig. Die Welt ist entsetzt.'; }
      });
    }
    if (G.regime === 'A') {
      opts.push({
        label: 'Ergebnis fälschen', hint: 'Ansehen −15 · Groll +20 · Bevölkerung verärgert',
        fn: () => { G.ansehen -= 15; G.groll += 20; addMod('volk', -10, 6, 'Offensichtlicher Wahlbetrug'); addMod('protest', 0.25, 3, ''); return 'Die Wahlkommission verkündet deinen „Sieg“ mit 58 %. Niemand glaubt es.'; }
      });
    }
    return {
      title: 'Wahlniederlage', kind: 'bad',
      text: `Nur ${share.toFixed(1)} % für dich. Die Opposition hat die Wahl gewonnen.`,
      options: opts
    };
  },

  noconfidence: () => {
    const opts = [{ label: 'Rücktritt', hint: 'Spielende', fn: () => { gameOver('vote', `${G.leader} wird durch ein Misstrauensvotum gestürzt.`); return ''; } }];
    if (G.groups.militaer >= 65) opts.push({
      label: 'Parlament auflösen lassen – mit der Armee', hint: 'Wird autoritär · Ansehen −25',
      fn: () => { changeRegime(REGIME_ACTIONS[0]); G.ansehen -= 10; G.groll += 15; return 'Panzer vor dem Parlament. Du bleibst – aber um welchen Preis?'; }
    });
    return { title: 'Misstrauensvotum', kind: 'bad', text: 'Das Parlament hat dir das Vertrauen entzogen. Eine Mehrheit hat einen Nachfolger gewählt.', options: opts };
  },

  coup: () => {
    const p = clamp(0.3 + G.ind.sicherheit / 200 + G.groups.militaer / 200, 0.1, 0.9);
    return {
      title: 'Putschversuch!', kind: 'bad',
      text: `Panzer rollen auf den Regierungssitz. Eine Gruppe von Generälen will ${G.leader} absetzen.`,
      options: [
        {
          label: 'Loyale Einheiten mobilisieren', hint: `Erfolgschance ca. ${Math.round(p * 100)} %`,
          fn: () => {
            if (chance(p)) { addMod('militaer', 15, 6, 'Säuberung der Armeeführung'); G.groll += 10; G.ansehen -= 5; addLog('Putschversuch niedergeschlagen.', 'warn'); return 'Der Putsch scheitert. Die Rädelsführer werden verhaftet, die Armee wird gesäubert.'; }
            gameOver('coup', `${G.leader} wird vom Militär gestürzt.`); return '';
          }
        },
        { label: 'Ins Exil fliehen', hint: 'Spielende', fn: () => { gameOver('coup', `${G.leader} flieht vor dem Putsch ins Exil.`); return ''; } },
      ]
    };
  },

  revolution: () => {
    const p = clamp(0.2 + G.groups.militaer / 150 + G.ind.sicherheit / 300, 0.1, 0.85);
    const opts = [
      {
        label: 'Armee gegen die Massen einsetzen', hint: `Erfolgschance ca. ${Math.round(p * 100)} % · Ansehen −25 · Groll +30`,
        fn: () => {
          if (chance(p)) { G.groll += 30; G.ansehen -= 25; addMod('volk', -10, 6, 'Blutige Niederschlagung'); G.fearQ = 6; addLog('Aufstand blutig niedergeschlagen.', 'bad'); return 'Der Aufstand wird blutig beendet. Die Straßen sind ruhig – vorerst.'; }
          gameOver('revolution', `Die Revolution fegt ${G.leader} aus dem Amt.`); return '';
        }
      },
      {
        label: 'Reformen versprechen', hint: 'Chance 50 % · Staatsform wird freier',
        fn: () => {
          if (chance(0.5)) { const a = REGIME_ACTIONS.find(x => x.from === G.regime && (x.to === 'A' || x.to === 'D')); if (a) changeRegime(a); addMod('volk', 10, 6, 'Reformversprechen'); return 'Die Menge gibt dir eine letzte Chance.'; }
          gameOver('revolution', `Die Revolution fegt ${G.leader} aus dem Amt.`); return '';
        }
      },
      { label: 'Abdanken', hint: 'Spielende', fn: () => { gameOver('revolution', `${G.leader} dankt ab.`); return ''; } }
    ];
    return { title: 'Revolution!', kind: 'bad', text: 'Hunderttausende stürmen die Hauptstadt. Regierungsgebäude brennen.', options: opts };
  },

  protest: () => {
    const R = G.regime;
    const cost = 0.4;
    const base = { title: 'Massenproteste', kind: 'warn' };
    if (R === 'D') return {
      ...base, text: 'Zehntausende demonstrieren gegen deine Politik. Die Medien berichten live.',
      options: [
        { label: 'Zugeständnisse machen', hint: `Kostet ${cost} % des BIP · Bevölkerung +8`, fn: () => { oneTimeCost(cost); addMod('volk', 8, 4, 'Zugeständnisse an Demonstranten'); return 'Du gehst auf die Demonstranten zu. Die Lage beruhigt sich.'; } },
        { label: 'Aussitzen', hint: 'Bevölkerung −3 · Wachstum leidet', fn: () => { addMod('volk', -3, 3, 'Ignorierte Proteste'); addMod('growth', -0.4, 2, ''); return 'Die Proteste ziehen sich wochenlang hin.'; } },
        { label: 'Polizei räumen lassen', hint: 'Bevölkerung −6 · Ansehen −3', fn: () => { addMod('volk', -6, 4, 'Harter Polizeieinsatz'); G.ansehen -= 3; return 'Bilder von Wasserwerfern gehen um die Welt.'; } },
      ]
    };
    if (R === 'A') return {
      ...base, text: 'Oppositionelle rufen zu Großdemonstrationen auf. Die Stimmung ist aufgeheizt.',
      options: [
        { label: 'Zugeständnisse machen', hint: `Kostet ${cost} % des BIP · Bevölkerung +6 · Militär −2`, fn: () => { oneTimeCost(cost); addMod('volk', 6, 4, 'Zugeständnisse'); addMod('militaer', -2, 3, 'Schwäche gezeigt'); return 'Ein paar Zugeständnisse kühlen die Lage ab.'; } },
        { label: 'Anführer verhaften lassen', hint: 'Bevölkerung −4 · Groll +10 · Ansehen −6', fn: () => { addMod('volk', -4, 4, 'Verhaftungen'); G.groll += 10; G.ansehen -= 6; G.fearQ = 3; return 'Die Wortführer verschwinden in Haft. Die Proteste verebben.'; } },
        { label: 'Aussitzen', hint: 'Risiko: Proteste wachsen', fn: () => { addMod('protest', 0.15, 2, ''); addMod('volk', -2, 3, 'Ignorierte Proteste'); return 'Du wartest ab. Die Bewegung wächst.'; } },
      ]
    };
    return {
      ...base, text: 'Trotz Verbots versammeln sich Tausende auf dem Hauptplatz.',
      options: [
        { label: 'Brutal niederschlagen', hint: 'Groll +15 · Ansehen −12 · danach lange Ruhe', fn: () => { G.groll += 15; G.ansehen -= 12; addMod('volk', -3, 4, 'Gewalt gegen Demonstranten'); addMod('militaer', 3, 3, 'Sicherheitskräfte gestärkt'); G.fearQ = 6; addLog('Proteste gewaltsam niedergeschlagen.', 'bad'); return 'Schüsse fallen. Der Platz ist in Minuten leer. Angst legt sich über das Land.'; } },
        { label: 'Zugeständnisse machen', hint: `Kostet ${cost} % des BIP · Bevölkerung +6 · Militär −3`, fn: () => { oneTimeCost(cost); addMod('volk', 6, 4, 'Zugeständnisse'); addMod('militaer', -3, 3, 'Schwäche gezeigt'); return 'Das Volk staunt – der Machthaber gibt nach.'; } },
        { label: 'Ignorieren', hint: 'Risiko: Aufstand', fn: () => { addMod('protest', 0.2, 2, ''); addMod('volk', -3, 3, 'Ignorierte Proteste'); return 'Die Menge bleibt. Die Stimmung kippt.'; } },
      ]
    };
  },
};

// ===== Zufallsereignisse =====
const RANDOM_EVENTS = [
  {
    id: 'flood', w: 1, make: () => ({
      title: pick(['Jahrhunderthochwasser', 'Schweres Erdbeben', 'Verheerender Wirbelsturm']), kind: 'warn',
      text: 'Eine Naturkatastrophe trifft das Land. Tausende Menschen haben ihr Zuhause verloren.',
      options: [
        { label: 'Großzügige Soforthilfe', hint: 'Kostet 0,5 % des BIP · Bevölkerung +5', fn: () => { oneTimeCost(0.5); addMod('volk', 5, 4, 'Schnelle Katastrophenhilfe'); return 'Deine schnelle Hilfe wird überall gelobt.'; } },
        { label: 'Minimale Hilfe', hint: 'Bevölkerung −6 · Wachstum leidet', fn: () => { addMod('volk', -6, 4, 'Im Stich gelassen'); addMod('growth', -0.8, 2, ''); return 'Die Betroffenen fühlen sich im Stich gelassen.'; } },
      ]
    })
  },
  {
    id: 'bank', w: 0.8, make: () => ({
      title: 'Bankenkrise', kind: 'warn',
      text: 'Eine der größten Banken des Landes steht vor der Pleite. Sparer stürmen die Filialen.',
      options: [
        { label: 'Bank mit Steuergeld retten', hint: 'Kostet 2 % des BIP · Elite +6 · Bevölkerung −3', fn: () => { oneTimeCost(2); addMod('elite', 6, 4, 'Bankenrettung'); addMod('volk', -3, 4, 'Steuergeld für Banker'); return 'Die Bank ist gerettet. Viele Bürger fragen: Und wer rettet uns?'; } },
        { label: 'Pleite zulassen', hint: 'Elite −10 · Wachstum bricht ein', fn: () => { addMod('elite', -10, 4, 'Bankpleite'); addMod('growth', -3, 3, ''); return 'Die Bank geht unter und reißt Unternehmen mit.'; } },
      ]
    })
  },
  {
    id: 'scandal', w: 1, make: () => ({
      title: 'Korruptionsskandal', kind: 'warn',
      text: 'Ein Minister soll Millionen aus Staatsaufträgen in die eigene Tasche gesteckt haben.',
      options: [
        { label: 'Minister entlassen', hint: 'Elite −3 · Bevölkerung +2', fn: () => { addMod('elite', -3, 3, 'Ministersturz'); addMod('volk', 2, 3, 'Hartes Durchgreifen'); return 'Der Minister muss gehen. Die Bevölkerung honoriert das.'; } },
        {
          label: 'Vertuschen', hint: G.regime === 'D' ? 'Riskant: die freie Presse recherchiert' : 'Die Medien sind unter Kontrolle',
          fn: () => {
            const p = G.regime === 'D' ? 0.6 : G.regime === 'A' ? 0.3 : 0.1;
            if (chance(p)) { addMod('volk', -10, 5, 'Vertuschung aufgeflogen'); G.ansehen -= 4; return 'Investigative Journalisten decken alles auf. Der Skandal trifft nun dich.'; }
            return 'Die Sache verläuft im Sand.';
          }
        },
      ]
    })
  },
  {
    id: 'boom', w: 0.7, make: () => ({
      title: 'Rohstoff-Boom', kind: 'good',
      text: 'Steigende Weltmarktpreise spülen unerwartet viel Geld in die Staatskasse.',
      options: [
        { label: 'Schulden tilgen', hint: 'Schulden −1,5 % des BIP · Elite +3', fn: () => { oneTimeCost(-1.5); addMod('elite', 3, 3, 'Solide Finanzen'); return 'Die Ratingagenturen sind begeistert.'; } },
        { label: 'Bonus an alle Bürger', hint: 'Bevölkerung +7', fn: () => { addMod('volk', 7, 3, 'Bürgerbonus'); return 'Jeder Haushalt bekommt einen Scheck. Die Stimmung steigt.'; } },
      ]
    })
  },
  {
    id: 'strike', w: 1, make: () => ({
      title: 'Generalstreik', kind: 'warn',
      text: 'Gewerkschaften legen das Land lahm. Sie fordern deutlich höhere Löhne im öffentlichen Dienst.',
      options: [
        { label: 'Forderungen erfüllen', hint: 'Kostet 0,6 % des BIP · Bevölkerung +4 · Elite −2', fn: () => { oneTimeCost(0.6); addMod('volk', 4, 4, 'Lohnerhöhung'); addMod('elite', -2, 3, 'Teure Tarifeinigung'); return 'Der Streik endet. Die Kassen sind leerer.'; } },
        { label: 'Hart bleiben', hint: 'Bevölkerung −5 · Elite +3 · Wachstum leidet', fn: () => { addMod('volk', -5, 4, 'Streik ignoriert'); addMod('elite', 3, 3, 'Standhaft gegen Gewerkschaften'); addMod('growth', -0.6, 2, ''); return 'Wochenlang steht alles still.'; } },
      ]
    })
  },
  {
    id: 'pandemic', w: 0.5, make: () => {
      const good = G.ind.gesundheit >= 60;
      return {
        title: 'Gefährliche Epidemie', kind: 'bad',
        text: `Ein neues Virus breitet sich aus. ${good ? 'Dein Gesundheitssystem ist gut aufgestellt.' : 'Die Krankenhäuser sind schon jetzt überlastet.'}`,
        options: [
          { label: 'Strenger Lockdown', hint: 'Wachstum bricht ein · Bevölkerung −3', fn: () => { addMod('growth', -3, 2, ''); addMod('volk', -3, 3, 'Lockdown'); return 'Das Land steht still, aber die Welle wird gebrochen.'; } },
          { label: 'Offen bleiben', hint: good ? 'Geringes Risiko' : 'Bevölkerung −10', fn: () => { if (good) { addMod('growth', -0.5, 2, ''); return 'Das starke Gesundheitssystem fängt die Welle ab.'; } addMod('volk', -10, 4, 'Überfüllte Kliniken'); addMod('growth', -1, 2, ''); return 'Die Kliniken kollabieren. Die Wut ist groß.'; } },
        ]
      };
    }
  },
  {
    id: 'tech', w: 0.7, cond: () => G.ind.innovation >= 58, make: () => ({
      title: 'Technologischer Durchbruch', kind: 'good',
      text: 'Forscher aus deinem Land haben eine bahnbrechende Erfindung gemacht. Investoren stehen Schlange.',
      options: [
        { label: 'Staatlich fördern', hint: 'Kostet 0,3 % des BIP · starkes Wachstum', fn: () => { oneTimeCost(0.3); addMod('growth', 2.5, 4, ''); addMod('elite', 5, 4, 'Tech-Boom'); return 'Ein neuer Industriezweig entsteht.'; } },
        { label: 'Dem Markt überlassen', hint: 'Mehr Wachstum', fn: () => { addMod('growth', 1.2, 4, ''); return 'Die Firmen machen das Beste daraus.'; } },
      ]
    })
  },
  {
    id: 'generals', w: 1, cond: () => G.groups.militaer < 48, make: () => ({
      title: 'Die Generäle fordern mehr', kind: 'warn',
      text: 'Die Armeeführung beklagt veraltete Ausrüstung und schlechten Sold. Der Ton wird schärfer.',
      options: [
        { label: 'Sonderprogramm zusagen', hint: 'Kostet 0,5 % des BIP · Militär +10', fn: () => { oneTimeCost(0.5); G.E += G.gdp * 0.005 * 0.8; addMod('militaer', 10, 4, 'Sonderprogramm Armee'); return 'Die Generäle sind zufrieden – vorerst.'; } },
        { label: 'Ablehnen', hint: 'Militär −8', fn: () => { addMod('militaer', -8, 4, 'Forderungen abgelehnt'); return 'In den Kasernen brodelt es.'; } },
      ]
    })
  },
  {
    id: 'refugees', w: 0.7, make: () => ({
      title: 'Flüchtlingswelle', kind: 'warn',
      text: 'Ein Bürgerkrieg in der Region treibt Hunderttausende Menschen an deine Grenzen.',
      options: [
        { label: 'Menschen aufnehmen', hint: 'Kostet 0,3 % des BIP · Ansehen +8 · Bevölkerung −3', fn: () => { oneTimeCost(0.3); G.ansehen += 8; addMod('volk', -3, 4, 'Sorgen wegen Zuwanderung'); G.pop *= 1.003; return 'Die Welt lobt deine Menschlichkeit. Zuhause gibt es Streit.'; } },
        { label: 'Grenzen schließen', hint: 'Ansehen −6 · Bevölkerung +2', fn: () => { G.ansehen -= 6; addMod('volk', 2, 3, 'Harte Grenzpolitik'); return 'Die Grenzen bleiben zu. Bilder von gestrandeten Familien gehen um die Welt.'; } },
      ]
    })
  },
  {
    id: 'investors', w: 0.9, make: () => ({
      title: 'Konzern-Gipfel', kind: 'info',
      text: 'Die Chefs der größten Konzerne verlangen Steuererleichterungen – sonst drohen sie mit Abwanderung.',
      options: [
        { label: 'Steuergeschenke machen', hint: 'Kostet 0,4 % des BIP · Elite +8 · Bevölkerung −3', fn: () => { oneTimeCost(0.4); addMod('elite', 8, 4, 'Steuergeschenke'); addMod('volk', -3, 3, 'Geschenke für Konzerne'); return 'Die Konzerne bleiben – und jubeln.'; } },
        { label: 'Nein sagen', hint: 'Elite −5 · Bevölkerung +2', fn: () => { addMod('elite', -5, 4, 'Abfuhr für Konzerne'); addMod('volk', 2, 3, 'Standhaft gegen Lobby'); return 'Zwei Firmen verlegen ihren Sitz ins Ausland.'; } },
      ]
    })
  },
  {
    id: 'drought', w: 0.7, make: () => ({
      title: 'Dürresommer', kind: 'warn',
      text: 'Monatelang kein Regen. Die Ernten verdorren, die Lebensmittelpreise steigen.',
      options: [
        { label: 'Bauern unterstützen', hint: 'Kostet 0,3 % des BIP · Bevölkerung +2', fn: () => { oneTimeCost(0.3); addMod('volk', 2, 3, 'Dürrehilfe'); addMod('growth', -0.4, 2, ''); return 'Die Hilfen dämpfen den Schaden.'; } },
        { label: 'Nichts tun', hint: 'Bevölkerung −4 · Wachstum leidet', fn: () => { addMod('volk', -4, 3, 'Teure Lebensmittel'); addMod('growth', -1, 2, ''); return 'Brot wird teurer, die Stimmung schlechter.'; } },
      ]
    })
  },
  {
    id: 'terror', w: 0.6, cond: () => G.ind.sicherheit < 55, make: () => ({
      title: 'Terroranschlag', kind: 'bad',
      text: 'Ein Anschlag in der Hauptstadt fordert viele Opfer. Das Land steht unter Schock.',
      options: [
        { label: 'Überwachung massiv ausbauen', hint: 'Sicherheit +10 · Ansehen −2' + (G.regime === 'D' ? ' · Bevölkerung −2' : ''), fn: () => { G.ind.sicherheit = Math.min(100, G.ind.sicherheit + 10); G.ansehen -= 2; if (G.regime === 'D') addMod('volk', -2, 3, 'Überwachungsstaat'); addMod('militaer', 3, 3, 'Mehr Befugnisse'); return 'Kameras an jeder Ecke. Viele fühlen sich sicherer, manche beobachtet.'; } },
        { label: 'Besonnen reagieren', hint: 'Bevölkerung −4', fn: () => { addMod('volk', -4, 3, 'Angst nach Anschlag'); return 'Du rufst zu Zusammenhalt auf. Viele finden das zu wenig.'; } },
      ]
    })
  },
  {
    id: 'opposition', w: 0.9, cond: () => G.regime !== 'D', make: () => ({
      title: 'Charismatischer Oppositioneller', kind: 'warn',
      text: 'Ein junger Oppositionsführer füllt Hallen und Plätze. Seine Videos gehen viral.',
      options: [
        { label: 'Verhaften lassen', hint: 'Groll +10 · Ansehen −8', fn: () => { G.groll += 10; G.ansehen -= 8; G.fearQ = Math.max(G.fearQ, 2); return 'Er verschwindet hinter Gittern. Seine Anhänger vergessen das nicht.'; } },
        { label: 'Dulden', hint: 'Bevölkerung +3 · Militär −3', fn: () => { addMod('volk', 3, 3, 'Etwas mehr Freiheit'); addMod('militaer', -3, 3, 'Zu nachgiebig'); addMod('protest', 0.05, 4, ''); return 'Du lässt ihn reden. Das Volk schöpft Hoffnung.'; } },
      ]
    })
  },
  {
    id: 'sports', w: 0.5, make: () => ({
      title: 'Sportlicher Triumph', kind: 'good',
      text: `Die Nationalmannschaft von ${cname()} gewinnt sensationell ein großes Turnier. Das ganze Land feiert.`,
      options: [
        { label: 'Mitfeiern und Team empfangen', hint: 'Bevölkerung +5', fn: () => { addMod('volk', 5, 3, 'Sportlicher Triumph'); return 'Du badest in der Menge. Ein guter Tag.'; } },
      ]
    })
  },
  {
    id: 'pension', w: 0.8, cond: () => devLevel(G.gdp, G.pop) > 0.6, make: () => ({
      title: 'Rentenreform-Debatte', kind: 'info',
      text: 'Die Bevölkerung altert. Experten warnen, dass das Rentensystem bald nicht mehr finanzierbar ist.',
      options: [
        { label: 'Rentenalter anheben', hint: 'Bevölkerung −6 · Elite +4 · Soziales wird günstiger', fn: () => { addMod('volk', -6, 5, 'Höheres Rentenalter'); addMod('elite', 4, 4, 'Mutige Reform'); G.budget.soz = Math.max(0, Math.round((G.budget.soz - 0.5) * 10) / 10); return 'Die Reform kommt. Die Wut auch. Der Sozialetat sinkt um 0,5 Prozentpunkte.'; } },
        { label: 'Alles beim Alten lassen', hint: 'Elite −3', fn: () => { addMod('elite', -3, 3, 'Reformstau'); return 'Das Problem wird vertagt.'; } },
      ]
    })
  },
  {
    id: 'smuggle', w: 0.6, cond: () => G.ind.sicherheit < 40, make: () => ({
      title: 'Organisierte Kriminalität', kind: 'warn',
      text: 'Kartelle kontrollieren ganze Stadtviertel. Polizisten werden bestochen oder bedroht.',
      options: [
        { label: 'Großoffensive der Polizei', hint: 'Kostet 0,3 % des BIP · Sicherheit +12', fn: () => { oneTimeCost(0.3); G.ind.sicherheit = Math.min(100, G.ind.sicherheit + 12); addMod('volk', 3, 3, 'Kampf gegen Kartelle'); return 'Razzien im ganzen Land. Die Kartelle sind geschwächt.'; } },
        { label: 'Wegsehen', hint: 'Bevölkerung −4 · Wachstum leidet', fn: () => { addMod('volk', -4, 4, 'Kriminalität'); addMod('growth', -0.5, 3, ''); return 'Die Kriminalität breitet sich weiter aus.'; } },
      ]
    })
  },
];

function queueRandomEvent() {
  const pool = RANDOM_EVENTS.filter(e => !e.cond || e.cond()).filter(e => e.id !== G.lastEventId);
  const total = pool.reduce((s, e) => s + e.w, 0);
  let r = Math.random() * total;
  for (const e of pool) { r -= e.w; if (r <= 0) { G.queue.push({ random: e.id }); G.lastEventId = e.id; return; } }
}
const EVENT_ICONS = {
  weltmacht: '🌍', election: '🗳️', noconfidence: '⚖️', coup: '🪖', revolution: '🔥', protest: '📢',
  flood: '🌊', bank: '🏦', scandal: '🕵️', boom: '💎', strike: '✊', pandemic: '🦠', tech: '🚀', generals: '🎖️',
  refugees: '🧳', investors: '💼', drought: '☀️', terror: '💥', opposition: '📣', sports: '🏆', pension: '👵', smuggle: '🔫'
};
function buildEvent(entry) {
  let ev = null;
  if (entry.diplo) return buildDiploEvent(entry);
  if (entry.special) { ev = SPECIAL[entry.special](entry); if (ev) ev.icon = EVENT_ICONS[entry.special]; return ev; }
  const e = RANDOM_EVENTS.find(x => x.id === entry.random);
  if (e) { ev = e.make(); ev.icon = EVENT_ICONS[e.id]; }
  return ev;
}
