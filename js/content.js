// ===== Inhalte: Länder-Briefings, Länder-Ereignisse, weitere Zufallsereignisse, Weltnachrichten, Erfolge =====

const relAdd = (id, v) => { if (G.rel && G.rel[id] !== undefined) G.rel[id] = clamp(G.rel[id] + v, -100, 100); };
const relAddWhere = (pred, v) => { for (const id of Object.keys(G.rel)) if (pred(id)) relAdd(id, v); };
const indAdd = (k, v) => { G.ind[k] = clamp(G.ind[k] + v, 0, 100); };
const ARAB = ['682', '818', '400', '422', '760', '368', '012', '504', '788', '434', '784', '414', '634', '048', '512', '887'];

// ---------- Briefings zum Amtsantritt ----------
const COUNTRY_INTRO = {
  '276': 'Die größte Volkswirtschaft Europas – aber die Industrie ächzt unter hohen Energiepreisen, und die Autobauer verlieren den Anschluss. Die Bundeswehr gilt als kaputtgespart. Deine Stärke: Wohlstand, EU und NATO.',
  '840': 'Die mächtigste Nation der Erde. Dein Militär ist unerreicht, deine Wirtschaft riesig – aber die Schulden auch. Das Land ist tief gespalten, und der Kongress blockiert gern.',
  '156': 'Die Fabrik der Welt mit 1,4 Milliarden Menschen. Das Wachstum lässt nach, der Immobilienmarkt wackelt, und die Spannungen mit den USA und um Taiwan steigen. Du hast die Partei – und die Kontrolle.',
  '643': 'Riesig, rohstoffreich, atomar bewaffnet – und vom Westen sanktioniert. Deine Wirtschaft hängt am Ölpreis, die Oligarchen beobachten dich genau. Der Krieg gegen die Ukraine kostet Kraft.',
  '250': 'Atommacht, ständiges Mitglied im Sicherheitsrat, Herz der EU. Aber die Franzosen gehen schnell auf die Straße – jede Reform wird zum Kraftakt.',
  '826': 'Eine stolze Monarchie mit Weltgeltung, Atomwaffen und der Finanzmetropole London. Doch seit dem Brexit knirscht es – und Schottland träumt von der Unabhängigkeit.',
  '380': 'Schön, kulturreich und hoch verschuldet. Die Märkte schauen nervös auf jede deiner Haushaltsentscheidungen. Regierungen halten hier selten lange.',
  '724': 'Sonne, Tourismus und eine kräftige Erholung nach Jahren der Krise. Die Arbeitslosigkeit ist hoch, und Katalonien will eigene Wege gehen.',
  '392': 'Technologie-Riese und alternde Gesellschaft. Die Bevölkerung schrumpft, Erdbeben sind eine ständige Gefahr, und China wird immer selbstbewusster.',
  '356': 'Die bevölkerungsreichste Demokratie der Welt mit enormem Wachstum. Aber Millionen sind arm, und der Monsun entscheidet über Hunger oder Ernte. Mit Pakistan herrscht ein Atom-Patt.',
  '076': 'Riese Südamerikas, Agrarmacht, Hüter des Amazonas. Die Gesellschaft ist gespalten, und die Welt schaut genau hin, was mit dem Regenwald passiert.',
  '792': 'Brücke zwischen Europa und Asien, NATO-Mitglied mit großer Armee. Die Inflation frisst die Ersparnisse der Menschen, und deine Nachbarschaft ist ein Pulverfass.',
  '682': 'Eine absolute Monarchie auf einem Meer aus Öl. Du willst das Land modernisieren und vom Öl unabhängig machen – ohne die Kontrolle zu verlieren.',
  '364': 'Die Islamische Republik, isoliert und sanktioniert. Die Jugend will Freiheit, die Revolutionsgarden wollen Stärke – und dein Atomprogramm hält die Welt in Atem.',
  '408': 'Das abgeschottetste Land der Welt. Du hast Atomwaffen und eine riesige Armee – aber kaum Wirtschaft. Dein einziger echter Freund heißt China.',
  '804': 'Ein Land im Krieg gegen einen übermächtigen Nachbarn. Der Westen hilft, das Volk steht zusammen – aber die Wirtschaft ist zerstört und die Korruption ein Problem.',
  '376': 'Hightech-Nation und militärische Großmacht auf kleinstem Raum. Umgeben von Feinden, gestützt von den USA. Jede Eskalation kann die Region in Brand setzen.',
  '566': 'Afrikas bevölkerungsreichstes Land und größter Ölproduzent. Junge Menschen, große Chancen – aber Korruption, Armut und Gewalt im Norden und im Nigerdelta.',
  '710': 'Die am weitesten entwickelte Wirtschaft Afrikas. Doch ständige Stromausfälle, hohe Arbeitslosigkeit und Kriminalität bremsen das Land.',
  '484': 'Wichtigster Handelspartner der USA, wachsende Industrie. Aber die Kartelle kontrollieren ganze Regionen, und Gewalt gehört zum Alltag.',
  '616': 'Wirtschaftswunder des Ostens und Frontstaat der NATO. Russland ist nah, die Erinnerung an die Geschichte wach – Polen rüstet auf.',
  '360': 'Inselreich mit 280 Millionen Menschen und großem Potenzial. Die Hauptstadt Jakarta versinkt im Meer – ein neues Zentrum wird gebaut.',
  '036': 'Reich an Rohstoffen, fern von allem. Dein wichtigster Kunde ist China, dein wichtigster Verbündeter die USA – ein Spagat. Und die Buschfeuer werden schlimmer.',
  '818': 'Das bevölkerungsreichste arabische Land, Herr über den Suezkanal. Das Militär hat das Sagen, und wenn das Brot teurer wird, brodelt es.',
  '032': 'Fruchtbares Land voller Talente – und eine Inflation, die alles auffrisst. Die Argentinier haben schon viele Krisen erlebt und wenig Geduld.',
  '410': 'Hightech-Exporteur und Popkultur-Großmacht. Aber die Geburtenrate ist die niedrigste der Welt, und im Norden lauert Kim.',
};
function introText(id) {
  if (COUNTRY_INTRO[id]) return COUNTRY_INTRO[id];
  const c = COUNTRIES[id], dev = devLevel(c.gdp, c.pop);
  const size = c.pop > 80 ? 'ein bevölkerungsreiches Land' : c.pop > 20 ? 'ein mittelgroßes Land' : c.pop > 3 ? 'ein kleines Land' : 'ein winziger Staat';
  const rich = dev > 0.75 ? 'mit hohem Wohlstand' : dev > 0.5 ? 'mit solider Wirtschaft' : dev > 0.3 ? 'mit viel Aufholbedarf' : 'mit großer Armut';
  const reg = { D: 'Du musst Wahlen gewinnen – die Bevölkerung entscheidet.', A: 'Du regierst mit harter Hand, aber Elite und Militär müssen mitziehen.', X: 'Deine Macht ist absolut – solange die Generäle loyal bleiben.' }[c.regime];
  return `${c.name} ist ${size} ${rich}. ${reg}`;
}
function introFacts(id) {
  const c = COUNTRIES[id], f = [];
  const nb = (window.MAPDATA.c[id] || { n: [] }).n;
  if (c.debtPct > 100) f.push(['🏦', `Hohe Schulden (${nf(c.debtPct)} %)`, 'bad']);
  else if (c.debtPct < 30) f.push(['🏦', 'Kaum Schulden', 'good']);
  if (c.nuclear) f.push(['☢️', 'Atommacht – niemand greift dich an', 'good']);
  if (c.nato) f.push(['🛡️', 'NATO-Mitglied', 'good']);
  if (c.eu) f.push(['🇪🇺', 'EU-Mitglied', 'good']);
  if (c.milPct >= 5) f.push(['🪖', `Teure Armee (${nf(c.milPct, 1)} % des BIP)`, 'warn']);
  const bigNb = nb.filter(n => COUNTRIES[n] && START_WORLD[n].rank <= 12 && START_WORLD[n].power > START_WORLD[id].power * 2);
  if (bigNb.length) f.push(['👀', `Mächtiger Nachbar: ${bigNb.map(n => COUNTRIES[n].name).join(', ')}`, 'warn']);
  const small = nb.filter(n => COUNTRIES[n] && START_WORLD[n].power * 4 < START_WORLD[id].power);
  if (small.length) f.push(['🐣', `Kleine Nachbarn, die du gewinnen kannst: ${small.slice(0, 3).map(n => COUNTRIES[n].name).join(', ')}`, 'good']);
  if (!nb.length) f.push(['🏝️', 'Keine Landgrenzen – schwer anzugreifen', 'good']);
  return f.slice(0, 5);
}

// ---------- Länder-Ereignisse (jedes nur einmal pro Spiel) ----------
const COUNTRY_EVENTS = [
  { id: 'de_energy', c: ['276'], icon: '⚡', make: () => ({
    title: 'Energiepreise explodieren', kind: 'warn',
    text: 'Strom und Gas sind so teuer wie nie. Chemie- und Stahlkonzerne drohen, ihre Werke ins Ausland zu verlagern.',
    options: [
      { label: 'Industriestrompreis subventionieren', hint: 'Kostet 0,4 % des BIP · Elite +6 · Wachstum +', fn: () => { oneTimeCost(0.4); addMod('elite', 6, 4, 'Industriestrompreis'); addMod('growth', 0.5, 4, ''); return 'Die Werke bleiben. Die Steuerzahler zahlen.'; } },
      { label: 'Turbo für Erneuerbare', hint: 'Kostet 0,6 % des BIP · Innovation +6 · Ansehen +3', fn: () => { oneTimeCost(0.6); indAdd('innovation', 6); G.ansehen += 3; addMod('growth', -0.2, 2, ''); return 'Windräder und Solarparks schießen aus dem Boden. Kurzfristig bleibt es teuer.'; } },
      { label: 'Der Markt regelt das', hint: 'Elite −5 · Wachstum −', fn: () => { addMod('elite', -5, 4, 'Industrie im Stich gelassen'); addMod('growth', -0.6, 3, ''); return 'Zwei große Werke schließen.'; } },
    ] }) },
  { id: 'de_auto', c: ['276'], icon: '🚗', make: () => ({
    title: 'Autoindustrie in der Krise', kind: 'warn',
    text: 'Chinesische Elektroautos sind billiger und besser. Bei den heimischen Autobauern stehen zehntausende Jobs auf dem Spiel.',
    options: [
      { label: 'Kaufprämie für E-Autos', hint: 'Kostet 0,3 % des BIP · Bevölkerung +3 · Elite +3', fn: () => { oneTimeCost(0.3); addMod('volk', 3, 3, 'E-Auto-Prämie'); addMod('elite', 3, 3, 'Hilfe für Autobauer'); addMod('growth', 0.5, 3, ''); return 'Die Händler melden Rekordverkäufe.'; } },
      { label: 'Strafzölle auf chinesische Autos', hint: 'Elite +4 · China verärgert', fn: () => { addMod('elite', 4, 3, 'Schutzzölle'); relAdd('156', -15); addMod('growth', -0.2, 3, ''); return 'Peking kündigt Gegenmaßnahmen an.'; } },
      { label: 'Strukturwandel begleiten', hint: 'Bildung +5 · Bevölkerung −3', fn: () => { indAdd('bildung', 5); addMod('volk', -3, 3, 'Jobverluste'); return 'Umschulungsprogramme starten – nicht jeder ist begeistert.'; } },
    ] }) },
  { id: 'us_shutdown', c: ['840'], icon: '🏛️', cond: () => G.regime === 'D', make: () => ({
    title: 'Government Shutdown', kind: 'warn',
    text: 'Der Kongress blockiert deinen Haushalt. Behörden schließen, Beamte bekommen kein Gehalt mehr.',
    options: [
      { label: 'Kompromiss mit der Opposition', hint: 'Elite +3 · Bevölkerung −2', fn: () => { addMod('elite', 3, 3, 'Kompromissbereit'); addMod('volk', -2, 3, 'Fauler Kompromiss'); return 'Nach zähen Verhandlungen läuft der Staat wieder.'; } },
      { label: 'Hart bleiben', hint: 'Wachstum − · Bevölkerung −4', fn: () => { addMod('growth', -0.8, 2, ''); addMod('volk', -4, 3, 'Shutdown'); addMod('militaer', -2, 2, 'Sold verspätet'); return 'Wochenlang steht die Verwaltung still. Am Ende gibt der Kongress nach.'; } },
    ] }) },
  { id: 'us_ai', c: ['840'], icon: '🤖', make: () => ({
    title: 'KI-Boom im Silicon Valley', kind: 'good',
    text: 'Amerikanische KI-Firmen sind Billionen wert. Die einen jubeln, die anderen fürchten um ihre Jobs.',
    options: [
      { label: 'Freie Bahn für die Tech-Konzerne', hint: 'Wachstum ++ · Elite +6 · Bevölkerung −2', fn: () => { addMod('growth', 1.5, 4, ''); addMod('elite', 6, 4, 'KI-Boom'); addMod('volk', -2, 3, 'Angst um Jobs'); indAdd('innovation', 4); return 'Die Börse feiert neue Rekorde.'; } },
      { label: 'Klare Regeln aufstellen', hint: 'Wachstum + · Bevölkerung +3', fn: () => { addMod('growth', 0.6, 4, ''); addMod('volk', 3, 3, 'KI-Regeln'); return 'Ein Gesetz zum Schutz der Arbeitnehmer kommt durch.'; } },
    ] }) },
  { id: 'cn_property', c: ['156'], icon: '🏚️', make: () => ({
    title: 'Immobilienriese ist pleite', kind: 'bad',
    text: 'Einer der größten Baukonzerne kann seine Schulden nicht mehr zahlen. Millionen Wohnungen sind bezahlt, aber unfertig.',
    options: [
      { label: 'Staatliches Rettungspaket', hint: 'Kostet 1 % des BIP · Elite +5', fn: () => { oneTimeCost(1); addMod('elite', 5, 3, 'Rettungspaket'); addMod('growth', -0.4, 2, ''); return 'Die Banken atmen auf. Das Problem ist vertagt.'; } },
      { label: 'Pleite zulassen', hint: 'Wachstum −− · Bevölkerung −6', fn: () => { addMod('growth', -1.5, 3, ''); addMod('volk', -6, 4, 'Unfertige Wohnungen'); addMod('elite', -3, 3, 'Immobilienkrise'); return 'Wütende Käufer protestieren vor den Rohbauten.'; } },
    ] }) },
  { id: 'cn_taiwan', c: ['156'], icon: '🚢', cond: () => G.world['158'] && G.world['158'].owner === '158', make: () => ({
    title: 'Spannungen um Taiwan', kind: 'warn',
    text: 'Taiwans Regierung empfängt hochrangige US-Politiker. Die Generäle fordern eine deutliche Antwort.',
    options: [
      { label: 'Großmanöver vor der Küste', hint: 'Militär +6 · USA und Taiwan verärgert · Ansehen −4', fn: () => { addMod('militaer', 6, 4, 'Stärke gezeigt'); relAdd('840', -12); relAdd('158', -15); relAdd('392', -6); G.ansehen -= 4; return 'Kriegsschiffe umkreisen die Insel. Die Welt hält den Atem an.'; } },
      { label: 'Dialog anbieten', hint: 'Militär −4 · Beziehungen besser', fn: () => { addMod('militaer', -4, 3, 'Zu weich gegenüber Taiwan'); relAdd('158', 12); relAdd('840', 6); G.ansehen += 3; return 'Überraschend kommt es zu Gesprächen.'; } },
    ] }) },
  { id: 'ru_oil', c: ['643'], icon: '🛢️', make: () => ({
    title: 'Ölpreis bricht ein', kind: 'bad',
    text: 'Der Ölpreis fällt um ein Drittel. Deinem Haushalt fehlen plötzlich Milliarden.',
    options: [
      { label: 'Reservefonds anzapfen', hint: 'Kostet 0,8 % des BIP · Bevölkerung +2', fn: () => { oneTimeCost(0.8); addMod('volk', 2, 3, 'Renten gesichert'); return 'Die Reserven schmelzen, aber niemand merkt etwas.'; } },
      { label: 'Förderdeal mit Saudi-Arabien', hint: 'Saudi-Arabien +12 · Wachstum −', fn: () => { relAdd('682', 12); addMod('growth', -0.3, 2, ''); return 'Gemeinsam drosseln ihr die Förderung. Der Preis erholt sich langsam.'; } },
      { label: 'Gürtel enger schnallen', hint: 'Bevölkerung −6 · Wachstum −', fn: () => { addMod('volk', -6, 4, 'Sparprogramm'); addMod('growth', -0.8, 2, ''); return 'Löhne im Staatsdienst werden eingefroren.'; } },
    ] }) },
  { id: 'ru_oligarch', c: ['643'], icon: '💼', cond: () => G.regime !== 'D', make: () => ({
    title: 'Oligarch kritisiert den Kurs', kind: 'warn',
    text: 'Einer der reichsten Männer des Landes nennt deine Politik öffentlich „ruinös“. Andere Milliardäre schweigen auffällig.',
    options: [
      { label: 'Konzern verstaatlichen', hint: 'Elite −8 · Bevölkerung +4 · Geld in die Kasse', fn: () => { oneTimeCost(-0.5); addMod('elite', -8, 5, 'Enteignung'); addMod('volk', 4, 3, 'Oligarch entmachtet'); G.groll += 3; return 'Sein Imperium gehört jetzt dem Staat. Die anderen Milliardäre haben verstanden.'; } },
      { label: 'Ins Exil drängen', hint: 'Elite −3 · Ansehen −2', fn: () => { addMod('elite', -3, 3, 'Exil für Kritiker'); G.ansehen -= 2; return 'Er sitzt jetzt in London und gibt Interviews.'; } },
      { label: 'Ignorieren', hint: 'Elite +2 · Militär −3', fn: () => { addMod('elite', 2, 3, 'Freiheit fürs Kapital'); addMod('militaer', -3, 3, 'Schwäche gezeigt'); return 'Du lässt ihn reden. Manche halten das für Schwäche.'; } },
    ] }) },
  { id: 'fr_protest', c: ['250'], icon: '🦺', make: () => ({
    title: 'Gelbwesten sind zurück', kind: 'warn',
    text: 'Deine neue Spritsteuer treibt Hunderttausende in gelben Westen auf die Straßen. Auf den Champs-Élysées brennen Barrikaden.',
    options: [
      { label: 'Steuer zurücknehmen', hint: 'Kostet 0,3 % des BIP · Bevölkerung +5 · Ansehen −2', fn: () => { oneTimeCost(0.3); addMod('volk', 5, 3, 'Spritsteuer gekippt'); G.ansehen -= 2; return 'Die Proteste ebben ab. Klimaschützer sind enttäuscht.'; } },
      { label: 'Durchziehen', hint: 'Bevölkerung −7 · mehr Proteste · Ansehen +3', fn: () => { addMod('volk', -7, 4, 'Gelbwesten'); addMod('protest', 0.1, 4, ''); G.ansehen += 3; return 'Jeden Samstag gehen sie wieder auf die Straße.'; } },
    ] }) },
  { id: 'gb_scotland', c: ['826'], icon: '🏴', cond: () => G.regime === 'D', make: () => ({
    title: 'Schottland will abstimmen', kind: 'warn',
    text: 'Das schottische Parlament fordert ein neues Unabhängigkeitsreferendum.',
    options: [
      { label: 'Referendum erlauben', hint: 'Riskant – aber demokratisch', fn: () => { if (chance(0.35)) { addMod('volk', -8, 5, 'Schottland-Schock'); addMod('elite', -6, 4, 'Unsicherheit'); addMod('growth', -0.8, 4, ''); return 'Knapp verloren! 51 % stimmen für die Unabhängigkeit – es folgen jahrelange Verhandlungen.'; } addMod('volk', 4, 4, 'Union gestärkt'); G.ansehen += 3; return 'Die Schotten stimmen für den Verbleib. Die Union ist gefestigt.'; } },
      { label: 'Ablehnen', hint: 'Bevölkerung −3', fn: () => { addMod('volk', -3, 4, 'Schottland verprellt'); return 'In Edinburgh demonstrieren Zehntausende.'; } },
    ] }) },
  { id: 'it_debt', c: ['380'], icon: '📉', make: () => ({
    title: 'Anleihemärkte werden nervös', kind: 'bad',
    text: 'Die Zinsen für italienische Staatsanleihen steigen rasant. Brüssel mahnt, Investoren ziehen Geld ab.',
    options: [
      { label: 'Sparpaket schnüren', hint: 'Bevölkerung −6 · Elite +5 · Sozialetat −0,5', fn: () => { addMod('volk', -6, 4, 'Sparpaket'); addMod('elite', 5, 4, 'Haushaltsdisziplin'); G.budget.soz = Math.max(0, Math.round((G.budget.soz - 0.5) * 10) / 10); return 'Die Märkte beruhigen sich. Die Gewerkschaften nicht.'; } },
      { label: 'EU-Hilfe beantragen', hint: 'Schulden −1 % des BIP · Ansehen −3', fn: () => { oneTimeCost(-1); G.ansehen -= 3; addMod('elite', 2, 3, 'EU-Rettungsschirm'); return 'Brüssel hilft – unter strengen Auflagen.'; } },
      { label: 'Abwarten', hint: 'Wachstum − · Elite −4', fn: () => { addMod('growth', -0.7, 3, ''); addMod('elite', -4, 3, 'Unsicherheit'); return 'Die Zinsen klettern weiter.'; } },
    ] }) },
  { id: 'es_catalonia', c: ['724'], icon: '🗳️', make: () => ({
    title: 'Katalonien stimmt ab', kind: 'warn',
    text: 'Die katalanische Regierung organisiert eine verbotene Abstimmung über die Unabhängigkeit.',
    options: [
      { label: 'Mehr Autonomie anbieten', hint: 'Bevölkerung +3 · Elite −3 · Militär −2', fn: () => { addMod('volk', 3, 3, 'Dialog mit Katalonien'); addMod('elite', -3, 3, 'Zugeständnisse'); addMod('militaer', -2, 3, 'Einheit gefährdet'); return 'Barcelona verzichtet vorerst auf die Abspaltung.'; } },
      { label: 'Polizei schicken', hint: 'Bevölkerung −5 · Ansehen −5 · Militär +3', fn: () => { addMod('volk', -5, 4, 'Polizeigewalt in Barcelona'); G.ansehen -= 5; addMod('militaer', 3, 3, 'Einheit verteidigt'); return 'Bilder von Schlagstöcken vor Wahllokalen gehen um die Welt.'; } },
    ] }) },
  { id: 'jp_quake', c: ['392'], icon: '🌋', make: () => ({
    title: 'Schweres Erdbeben', kind: 'bad',
    text: 'Ein Beben der Stärke 7,6 erschüttert die Westküste. Häfen und Straßen sind zerstört.',
    options: [
      { label: 'Großer Wiederaufbau', hint: 'Kostet 1 % des BIP · Bevölkerung +4', fn: () => { oneTimeCost(1); addMod('volk', 4, 4, 'Schnelle Hilfe'); return 'Die Aufbauarbeiten laufen vorbildlich.'; } },
      { label: 'Sparsam helfen', hint: 'Bevölkerung −6 · Infrastruktur −8', fn: () => { addMod('volk', -6, 4, 'Zu wenig Erdbebenhilfe'); indAdd('infrastruktur', -8); return 'Viele Betroffene leben monatelang in Notunterkünften.'; } },
    ] }) },
  { id: 'jp_aging', c: ['392', '410'], icon: '👴', make: () => ({
    title: 'Die Gesellschaft altert', kind: 'info',
    text: 'Jeder dritte Mensch ist über 65. Pflegeheime suchen verzweifelt Personal, Fabriken finden keine Arbeiter.',
    options: [
      { label: 'Zuwanderung öffnen', hint: 'Bevölkerung −3 · Elite +3 · Wachstum + (lange)', fn: () => { addMod('volk', -3, 4, 'Mehr Zuwanderung'); addMod('elite', 3, 3, 'Fachkräfte'); addMod('growth', 0.7, 8, ''); G.pop *= 1.005; return 'Die ersten Arbeitskräfte aus dem Ausland kommen.'; } },
      { label: 'Roboter-Offensive', hint: 'Kostet 0,4 % des BIP · Innovation +6', fn: () => { oneTimeCost(0.4); indAdd('innovation', 6); addMod('growth', 0.4, 4, ''); return 'Pflegeroboter und autonome Fabriken werden gefördert.'; } },
      { label: 'Familienbonus', hint: 'Kostet 0,5 % des BIP · Bevölkerung +4', fn: () => { oneTimeCost(0.5); addMod('volk', 4, 4, 'Familienbonus'); return 'Junge Familien freuen sich. Ob mehr Kinder kommen, zeigt sich erst in Jahren.'; } },
    ] }) },
  { id: 'in_monsoon', c: ['356', '050', '586'], icon: '🌧️', make: () => ({
    title: 'Der Monsun bleibt aus', kind: 'bad',
    text: 'Die Regenzeit fällt fast komplett aus. Hunderte Millionen Bauern bangen um ihre Ernte.',
    options: [
      { label: 'Nahrungsmittelhilfe', hint: 'Kostet 0,4 % des BIP · Bevölkerung +3', fn: () => { oneTimeCost(0.4); addMod('volk', 3, 3, 'Ernte-Hilfe'); addMod('growth', -0.5, 2, ''); return 'Staatliche Lager werden geöffnet. Niemand muss hungern.'; } },
      { label: 'Exportstopp für Reis', hint: 'Bevölkerung +2 · Ansehen −4', fn: () => { addMod('volk', 2, 3, 'Reis bleibt im Land'); G.ansehen -= 4; addMod('growth', -0.6, 2, ''); return 'Die Weltmarktpreise für Reis explodieren.'; } },
      { label: 'Nichts tun', hint: 'Bevölkerung −8', fn: () => { addMod('volk', -8, 4, 'Hunger auf dem Land'); addMod('growth', -1, 2, ''); G.groll += 2; return 'Auf dem Land wächst die Wut.'; } },
    ] }) },
  { id: 'br_amazon', c: ['076'], icon: '🔥', make: () => ({
    title: 'Der Amazonas brennt', kind: 'warn',
    text: 'Satelliten zeigen Tausende Brände im Regenwald – viele davon gelegt, um Weideland zu schaffen.',
    options: [
      { label: 'Großes Schutzprogramm', hint: 'Kostet 0,3 % des BIP · Ansehen +8 · Elite −4', fn: () => { oneTimeCost(0.3); G.ansehen += 8; addMod('elite', -4, 3, 'Agrarlobby verärgert'); relAddWhere(id => COUNTRIES[id].eu, 6); return 'Europa lobt dich. Die Großgrundbesitzer schäumen.'; } },
      { label: 'Agrarflächen ausbauen', hint: 'Wachstum + · Elite +5 · Ansehen −8', fn: () => { addMod('growth', 0.6, 4, ''); addMod('elite', 5, 3, 'Agrarboom'); G.ansehen -= 8; relAddWhere(id => COUNTRIES[id].eu, -8); return 'Die Rinderexporte steigen. Europa droht mit Handelsbarrieren.'; } },
    ] }) },
  { id: 'tr_inflation', c: ['792'], icon: '💸', make: () => ({
    title: 'Inflation über 60 %', kind: 'bad',
    text: 'Die Lira verliert täglich an Wert. Die Menschen können sich kaum noch Brot und Miete leisten.',
    options: [
      { label: 'Leitzins kräftig erhöhen', hint: 'Wachstum −− jetzt, später besser · Elite +5', fn: () => { addMod('growth', -1.2, 3, ''); addMod('growth', 0.5, 10, ''); addMod('elite', 5, 4, 'Seriöse Geldpolitik'); addMod('volk', -3, 3, 'Teure Kredite'); return 'Die Lira stabilisiert sich langsam.'; } },
      { label: 'Zinsen senken', hint: 'Bevölkerung +4 jetzt, später Ärger', fn: () => { addMod('volk', 4, 2, 'Billige Kredite'); addMod('growth', 0.8, 2, ''); addMod('growth', -0.6, 8, ''); addMod('elite', -4, 4, 'Unorthodoxe Geldpolitik'); return 'Kurzer Boom – aber die Inflation steigt weiter.'; } },
      { label: 'Löhne anheben', hint: 'Kostet 0,5 % des BIP · Bevölkerung +6', fn: () => { oneTimeCost(0.5); addMod('volk', 6, 3, 'Lohnerhöhung'); addMod('elite', -3, 3, 'Lohn-Preis-Spirale'); return 'Mindestlohn und Renten steigen kräftig.'; } },
    ] }) },
  { id: 'sa_vision', c: ['682', '784', '634'], icon: '🏙️', make: () => ({
    title: 'Die Zeit nach dem Öl', kind: 'info',
    text: 'Deine Berater legen einen Plan vor: Futuristische Städte, Tourismus und Technologie sollen das Öl ersetzen.',
    options: [
      { label: 'Megaprojekte starten', hint: 'Kostet 1 % des BIP · Wachstum + (lange) · Innovation +4', fn: () => { oneTimeCost(1); addMod('growth', 1, 6, ''); addMod('elite', 4, 4, 'Megaprojekte'); indAdd('innovation', 4); return 'In der Wüste entstehen Städte wie aus einem Science-Fiction-Film.'; } },
      { label: 'Gesellschaft öffnen', hint: 'Bevölkerung +5 · Ansehen +6 · Militär −4', fn: () => { addMod('volk', 5, 4, 'Konzerte und Kinos erlaubt'); G.ansehen += 6; addMod('militaer', -4, 3, 'Konservative verärgert'); return 'Kinos, Konzerte, Frauen am Steuer – die Jugend jubelt.'; } },
      { label: 'Weiter wie bisher', hint: 'Elite +2', fn: () => { addMod('elite', 2, 3, 'Stabilität'); return 'Das Öl fließt weiter. Noch.'; } },
    ] }) },
  { id: 'ir_nuke', c: ['364'], icon: '☢️', cond: () => !G.world[G.id].nuclear && !G.nukeQ, make: () => ({
    title: 'Das Atomprogramm am Scheideweg', kind: 'warn',
    text: 'Deine Wissenschaftler melden: In zwei Jahren könntet ihr die Bombe haben. Der Westen bietet im Gegenzug für einen Verzicht die Lockerung der Sanktionen an.',
    options: [
      { label: 'Die Bombe bauen', hint: 'In 8 Quartalen Atommacht · Ansehen −15 · Westen und Israel wütend', fn: () => { G.nukeQ = 8; G.ansehen -= 15; addMod('militaer', 8, 6, 'Atomprogramm'); relAdd('840', -25); relAdd('376', -30); relAddWhere(id => G.world[id].regime === 'D', -10); return 'Die Zentrifugen laufen auf Hochtouren. Die Welt ist alarmiert.'; } },
      { label: 'Abkommen mit dem Westen', hint: 'Ansehen +8 · Wachstum + · Militär −6', fn: () => { G.ansehen += 8; relAdd('840', 15); relAddWhere(id => COUNTRIES[id].eu, 12); addMod('growth', 0.8, 8, ''); addMod('militaer', -6, 4, 'Atomverzicht'); addMod('volk', 4, 4, 'Hoffnung auf Öffnung'); for (const id of Object.keys(G.sanctionsOnMe)) if (COUNTRIES[id].eu) delete G.sanctionsOnMe[id]; return 'Ein historisches Abkommen. Die ersten europäischen Firmen kehren zurück.'; } },
    ] }) },
  { id: 'kp_missile', c: ['408'], icon: '🚀', make: () => ({
    title: 'Neuer Raketentest', kind: 'warn',
    text: 'Deine Ingenieure haben eine Interkontinentalrakete fertiggestellt. Die Generäle wollen sie testen.',
    options: [
      { label: 'Test durchführen', hint: 'Militär +8 · Ansehen −6 · Nachbarn wütend', fn: () => { addMod('militaer', 8, 4, 'Erfolgreicher Raketentest'); G.ansehen -= 6; relAdd('410', -12); relAdd('392', -12); relAdd('840', -10); relAdd('156', -4); return 'Die Rakete landet im Japanischen Meer. Der Sicherheitsrat tagt.'; } },
      { label: 'Absagen und Hilfe fordern', hint: 'Geld aus China · Militär −6', fn: () => { oneTimeCost(-0.8); addMod('militaer', -6, 3, 'Test abgesagt'); relAdd('156', 8); return 'Peking belohnt deine Zurückhaltung mit Reis und Öl.'; } },
    ] }) },
  { id: 'ua_rebuild', c: ['804'], icon: '🏗️', make: () => ({
    title: 'Wiederaufbaukonferenz', kind: 'info',
    text: 'Die EU und die USA wollen Milliarden für den Wiederaufbau geben – verlangen aber harte Reformen gegen Korruption.',
    options: [
      { label: 'Reformen umsetzen', hint: 'Elite −5 · Ansehen +8 · Wachstum + (lange)', fn: () => { addMod('elite', -5, 4, 'Anti-Korruptions-Reformen'); G.ansehen += 8; relAddWhere(id => COUNTRIES[id].eu, 8); relAdd('840', 6); addMod('growth', 0.7, 8, ''); return 'Oligarchen verlieren Einfluss. Die Geldgeber sind begeistert.'; } },
      { label: 'Geld nehmen, Reformen vertagen', hint: 'Schulden −1 % des BIP · Elite +4 · Ansehen −4', fn: () => { oneTimeCost(-1); addMod('elite', 4, 3, 'Alles bleibt beim Alten'); G.ansehen -= 4; return 'Das Geld kommt – das Vertrauen schwindet.'; } },
    ] }) },
  { id: 'il_escalation', c: ['376'], icon: '🚨', make: () => ({
    title: 'Raketenangriff auf deine Städte', kind: 'bad',
    text: 'Militante Gruppen feuern hunderte Raketen ab. Das Abwehrsystem fängt die meisten ab – aber nicht alle.',
    options: [
      { label: 'Großoffensive', hint: 'Militär +6 · Bevölkerung +3 · Ansehen −10', fn: () => { addMod('militaer', 6, 3, 'Harte Antwort'); addMod('volk', 3, 2, 'Sicherheit zuerst'); G.ansehen -= 10; relAddWhere(id => ARAB.includes(id), -10); return 'Deine Armee schlägt hart zurück. Die internationale Kritik ist laut.'; } },
      { label: 'Begrenzte Reaktion', hint: 'Militär −4 · Bevölkerung −3 · Ansehen +3', fn: () => { addMod('militaer', -4, 3, 'Zu zögerlich'); addMod('volk', -3, 3, 'Angst vor Raketen'); G.ansehen += 3; return 'Gezielte Schläge, dann Waffenruhe. Die Hardliner toben.'; } },
    ] }) },
  { id: 'ng_delta', c: ['566'], icon: '🛢️', make: () => ({
    title: 'Sabotage im Nigerdelta', kind: 'warn',
    text: 'Milizen sprengen Pipelines. Die Ölproduktion bricht ein, die Einwohner klagen über verseuchtes Land.',
    options: [
      { label: 'Amnestie und Beteiligung', hint: 'Kostet 0,3 % des BIP · Wachstum +', fn: () => { oneTimeCost(0.3); addMod('growth', 0.6, 4, ''); addMod('militaer', -3, 3, 'Deal mit Milizen'); addMod('volk', 2, 3, 'Frieden im Delta'); return 'Die Milizen legen die Waffen nieder – für einen Anteil am Öl.'; } },
      { label: 'Militäreinsatz', hint: 'Militär +4 · Bevölkerung −3 · Ansehen −3', fn: () => { addMod('militaer', 4, 3, 'Härte im Delta'); addMod('volk', -3, 3, 'Gewalt im Delta'); G.ansehen -= 3; addMod('growth', 0.2, 2, ''); return 'Die Armee sichert die Pipelines. Die Wut bleibt.'; } },
    ] }) },
  { id: 'za_power', c: ['710'], icon: '🔌', make: () => ({
    title: 'Stromausfälle im ganzen Land', kind: 'bad',
    text: 'Der staatliche Stromkonzern schaltet täglich für Stunden den Strom ab. Betriebe stehen still.',
    options: [
      { label: 'Kraftwerke sanieren', hint: 'Kostet 0,6 % des BIP · Infrastruktur +8 · Bevölkerung +3', fn: () => { oneTimeCost(0.6); indAdd('infrastruktur', 8); addMod('volk', 3, 3, 'Licht an'); return 'Langsam wird es heller.'; } },
      { label: 'Solar auf jedes Dach', hint: 'Kostet 0,2 % des BIP · Innovation +3 · Elite +3', fn: () => { oneTimeCost(0.2); indAdd('innovation', 3); addMod('elite', 3, 3, 'Solarboom'); addMod('growth', 0.3, 4, ''); return 'Ein privater Solarboom beginnt.'; } },
      { label: 'Weiter so', hint: 'Bevölkerung −6 · Wachstum −', fn: () => { addMod('volk', -6, 4, 'Stromausfälle'); addMod('growth', -0.8, 4, ''); return 'Kerzen sind ausverkauft.'; } },
    ] }) },
  { id: 'mx_cartel', c: ['484', '170'], icon: '🔫', make: () => ({
    title: 'Kartellkrieg eskaliert', kind: 'bad',
    text: 'Zwei Kartelle bekriegen sich offen. In mehreren Städten herrscht Ausgangssperre.',
    options: [
      { label: 'Armee gegen die Kartelle', hint: 'Kostet 0,3 % des BIP · Sicherheit +8 · Militär +3', fn: () => { oneTimeCost(0.3); indAdd('sicherheit', 8); addMod('militaer', 3, 3, 'Kampfeinsatz'); addMod('volk', -2, 2, 'Blutige Gefechte'); return 'Schwere Kämpfe – aber die Kartelle weichen zurück.'; } },
      { label: 'USA um Hilfe bitten', hint: 'USA +8 · Sicherheit +5 · Bevölkerung −3', fn: () => { relAdd('840', 8); indAdd('sicherheit', 5); addMod('volk', -3, 3, 'Souveränität verkauft'); return 'US-Berater und Drohnen helfen mit. Nicht alle finden das gut.'; } },
      { label: 'Heimlich verhandeln', hint: 'Sicherheit −5 · Bevölkerung +2 · Ansehen −3', fn: () => { indAdd('sicherheit', -5); addMod('volk', 2, 2, 'Ruhe auf den Straßen'); G.ansehen -= 3; return 'Die Gewalt ebbt ab. Der Preis wird geheim gehalten.'; } },
    ] }) },
  { id: 'pl_rearm', c: ['616', '233', '428', '440'], icon: '🛡️', make: () => ({
    title: 'Bedrohung aus dem Osten', kind: 'warn',
    text: 'Russland verlegt Truppen an deine Grenze. Die Bevölkerung verlangt Schutz.',
    options: [
      { label: 'Massive Aufrüstung', hint: 'Kostet 0,8 % des BIP · Militär +8 · Russland verärgert', fn: () => { oneTimeCost(0.8); G.E += G.gdp * 0.008 * 0.9; addMod('militaer', 8, 4, 'Aufrüstung'); addMod('volk', 3, 3, 'Sicherheit'); relAdd('643', -10); relAdd('840', 6); return 'Panzer und Kampfjets werden bestellt.'; } },
      { label: 'Auf Diplomatie setzen', hint: 'Militär −4 · Russland +5', fn: () => { addMod('militaer', -4, 3, 'Zu weich'); relAdd('643', 5); addMod('volk', -2, 3, 'Angst vor Russland'); return 'Gespräche beruhigen die Lage – vorerst.'; } },
    ] }) },
  { id: 'id_capital', c: ['360'], icon: '🏗️', make: () => ({
    title: 'Jakarta versinkt', kind: 'info',
    text: 'Die Hauptstadt sinkt jedes Jahr um bis zu 25 cm. Eine neue Hauptstadt im Dschungel von Borneo ist halb fertig.',
    options: [
      { label: 'Neue Hauptstadt fertig bauen', hint: 'Kostet 0,8 % des BIP · Infrastruktur +6 · Wachstum +', fn: () => { oneTimeCost(0.8); indAdd('infrastruktur', 6); addMod('growth', 0.4, 6, ''); addMod('elite', 3, 3, 'Bauboom'); return 'Die ersten Ministerien ziehen um.'; } },
      { label: 'Deiche für Jakarta', hint: 'Kostet 0,4 % des BIP · Bevölkerung +3', fn: () => { oneTimeCost(0.4); addMod('volk', 3, 3, 'Jakarta geschützt'); return 'Ein riesiger Seedeich wird gebaut.'; } },
      { label: 'Verschieben', hint: 'Bevölkerung −3', fn: () => { addMod('volk', -3, 3, 'Überschwemmungen'); return 'Bei der nächsten Flut stehen ganze Viertel unter Wasser.'; } },
    ] }) },
  { id: 'au_fires', c: ['036', '554'], icon: '🔥', make: () => ({
    title: 'Verheerende Buschfeuer', kind: 'bad',
    text: 'Millionen Hektar brennen. Rauch legt sich über die Städte, Tiere fliehen zu Tausenden.',
    options: [
      { label: 'Klimaschutz-Wende', hint: 'Ansehen +6 · Bevölkerung +3 · Elite −5', fn: () => { G.ansehen += 6; addMod('volk', 3, 3, 'Klimaschutz'); addMod('elite', -5, 4, 'Kohlelobby verärgert'); return 'Der Kohleausstieg wird beschlossen.'; } },
      { label: 'Feuerwehr aufrüsten', hint: 'Kostet 0,3 % des BIP · Bevölkerung +3', fn: () => { oneTimeCost(0.3); addMod('volk', 3, 3, 'Löschflugzeuge'); return 'Neue Löschflugzeuge und tausende Helfer.'; } },
      { label: 'Kohle bleibt', hint: 'Elite +4 · Bevölkerung −4 · Ansehen −4', fn: () => { addMod('elite', 4, 3, 'Kohle bleibt'); addMod('volk', -4, 3, 'Tatenlos bei Feuern'); G.ansehen -= 4; return 'Die Bergbaukonzerne danken. Die Jugend geht auf die Straße.'; } },
    ] }) },
  { id: 'eg_bread', c: ['818', '788', '012', '504'], icon: '🍞', make: () => ({
    title: 'Brotpreise steigen', kind: 'warn',
    text: 'Weizen ist auf dem Weltmarkt teuer geworden. Die staatlichen Brotsubventionen sprengen den Haushalt.',
    options: [
      { label: 'Subventionen erhöhen', hint: 'Kostet 0,5 % des BIP · Bevölkerung +5', fn: () => { oneTimeCost(0.5); addMod('volk', 5, 3, 'Billiges Brot'); return 'Das Brot bleibt billig. Das Defizit wächst.'; } },
      { label: 'Subventionen streichen', hint: 'Geld vom IWF · Bevölkerung −10 · Protestgefahr', fn: () => { oneTimeCost(-0.8); addMod('volk', -10, 4, 'Brotpreise'); addMod('protest', 0.15, 3, ''); addMod('elite', 4, 3, 'Reformkurs'); return 'Der IWF zahlt. Auf den Märkten wird es laut.'; } },
    ] }) },
  { id: 'ar_inflation', c: ['032', '862'], icon: '💸', make: () => ({
    title: 'Hyperinflation droht', kind: 'bad',
    text: 'Die Preise verdoppeln sich fast jedes Jahr. Die Menschen tauschen ihr Geld sofort in Dollar.',
    options: [
      { label: 'Schocktherapie', hint: 'Bevölkerung −8 · Elite +7 · erst Rezession, dann Aufschwung', fn: () => { addMod('volk', -8, 5, 'Schocktherapie'); addMod('elite', 7, 5, 'Mutige Reformen'); addMod('growth', -1.2, 3, ''); addMod('growth', 0.9, 12, ''); return 'Staatsausgaben werden radikal gekürzt. Es tut weh.'; } },
      { label: 'Geld drucken', hint: 'Bevölkerung +4 jetzt, später schlimmer', fn: () => { addMod('volk', 4, 2, 'Geldsegen'); addMod('growth', -0.8, 8, ''); addMod('elite', -5, 4, 'Notenpresse'); return 'Kurz wird gefeiert. Dann steigen die Preise noch schneller.'; } },
    ] }) },
];

for (const ce of COUNTRY_EVENTS) {
  RANDOM_EVENTS.push({
    id: ce.id, w: 3, country: true,
    cond: () => ce.c.includes(G.id) && !(G.seen || []).includes(ce.id) && (!ce.cond || ce.cond()),
    make: () => { G.seen = G.seen || []; if (!G.seen.includes(ce.id)) G.seen.push(ce.id); return ce.make(); }
  });
  EVENT_ICONS[ce.id] = ce.icon;
}

// ---------- Weitere allgemeine Ereignisse ----------
const MORE_EVENTS = [
  { id: 'heatwave', w: 0.6, icon: '🥵', make: () => ({
    title: 'Rekord-Hitzewelle', kind: 'warn', text: 'Über 45 Grad. Wälder brennen, Flüsse trocknen aus, Krankenhäuser sind voll.',
    options: [
      { label: 'Hitzeschutzplan', hint: 'Kostet 0,2 % des BIP · Bevölkerung +2', fn: () => { oneTimeCost(0.2); addMod('volk', 2, 3, 'Hitzeschutz'); return 'Kühlräume und Trinkwasser für alle.'; } },
      { label: 'Abwarten', hint: G.ind.gesundheit >= 60 ? 'Bevölkerung −2' : 'Bevölkerung −6', fn: () => { addMod('volk', G.ind.gesundheit >= 60 ? -2 : -6, 3, 'Hitzetote'); return 'Die Welle geht vorbei – mit vielen Opfern.'; } },
    ] }) },
  { id: 'cyber', w: 0.6, icon: '💻', make: () => {
    const strong = G.ind.innovation >= 60 && G.ind.sicherheit >= 55;
    return { title: 'Cyberangriff', kind: 'bad', text: `Hacker legen Krankenhäuser, Banken und Behörden lahm. ${strong ? 'Deine Experten reagieren schnell.' : 'Deine Systeme sind völlig ungeschützt.'}`,
      options: [
        { label: 'Cyber-Abwehr aufbauen', hint: 'Kostet 0,2 % des BIP · Sicherheit +6 · Innovation +3', fn: () => { oneTimeCost(0.2); indAdd('sicherheit', 6); indAdd('innovation', 3); return 'Eine neue Cyber-Behörde entsteht.'; } },
        { label: 'Lösegeld zahlen', hint: 'Kostet 0,05 % des BIP · Ansehen −2', fn: () => { oneTimeCost(0.05); G.ansehen -= 2; return 'Die Systeme laufen wieder. Die Hacker kommen bestimmt zurück.'; } },
        { label: 'Aussitzen', hint: strong ? 'Kaum Schaden' : 'Wachstum − · Bevölkerung −4', fn: () => { if (strong) return 'Deine Experten haben alles in zwei Tagen im Griff.'; addMod('growth', -0.6, 2, ''); addMod('volk', -4, 3, 'Chaos nach Cyberangriff'); return 'Wochenlang geht nichts.'; } },
      ] };
  } },
  { id: 'oilshock', w: 0.5, icon: '⛽', make: () => {
    const exporter = ['682', '643', '364', '368', '784', '414', '566', '024', '012', '862', '634', '512', '434'].includes(G.id);
    return { title: exporter ? 'Ölpreis auf Rekordhoch' : 'Ölpreisschock', kind: exporter ? 'good' : 'warn',
      text: exporter ? 'Ein Konflikt am Golf treibt den Ölpreis nach oben. Deine Staatskasse füllt sich.' : 'Ein Konflikt am Golf treibt den Ölpreis nach oben. Benzin und Heizöl werden unbezahlbar.',
      options: exporter ? [
        { label: 'Staatsfonds auffüllen', hint: 'Schulden −1 % des BIP · Elite +3', fn: () => { oneTimeCost(-1); addMod('elite', 3, 3, 'Ölmilliarden'); return 'Die Milliarden fließen in den Staatsfonds.'; } },
        { label: 'Geschenke ans Volk', hint: 'Bevölkerung +6', fn: () => { addMod('volk', 6, 3, 'Öl-Bonus'); return 'Jeder Bürger erhält einen Anteil.'; } },
      ] : [
        { label: 'Spritpreisbremse', hint: 'Kostet 0,4 % des BIP · Bevölkerung +2', fn: () => { oneTimeCost(0.4); addMod('volk', 2, 2, 'Spritpreisbremse'); addMod('growth', -0.3, 2, ''); return 'Tanken bleibt bezahlbar.'; } },
        { label: 'Durchhalten', hint: 'Bevölkerung −4 · Wachstum −', fn: () => { addMod('volk', -4, 3, 'Teures Benzin'); addMod('growth', -0.8, 2, ''); return 'Die Menschen fahren weniger und schimpfen mehr.'; } },
      ] };
  } },
  { id: 'crash', w: 0.4, icon: '📉', cond: () => devLevel(G.gdp, G.pop) > 0.45, make: () => ({
    title: 'Börsencrash', kind: 'bad', text: 'Die Aktienkurse fallen an einem Tag um 15 %. Panik an den Märkten.',
    options: [
      { label: 'Konjunkturpaket', hint: 'Kostet 1 % des BIP · Wachstum gestützt', fn: () => { oneTimeCost(1); addMod('growth', -0.4, 3, ''); addMod('elite', 3, 3, 'Schnelle Reaktion'); return 'Das Paket wirkt. Die Kurse erholen sich.'; } },
      { label: 'Ruhe bewahren', hint: 'Wachstum −− · Elite −4', fn: () => { addMod('growth', -1.4, 3, ''); addMod('elite', -4, 3, 'Börsencrash'); return 'Die Rezession ist da.'; } },
    ] }) },
  { id: 'royal', w: 0.5, icon: '💍', cond: () => COUNTRIES[G.id].monarchy, make: () => ({
    title: 'Königliche Hochzeit', kind: 'good', text: 'Der Thronfolger heiratet. Millionen verfolgen die Zeremonie live.',
    options: [
      { label: 'Feiertag ausrufen', hint: 'Bevölkerung +5 · Wachstum −', fn: () => { addMod('volk', 5, 3, 'Königliche Hochzeit'); addMod('growth', -0.2, 1, ''); return 'Das ganze Land feiert.'; } },
      { label: 'Normaler Arbeitstag', hint: 'Bevölkerung +2', fn: () => { addMod('volk', 2, 2, 'Royale Hochzeit'); return 'Das Brautpaar winkt vom Balkon.'; } },
    ] }) },
  { id: 'olympics', w: 0.4, icon: '🏟️', cond: () => devLevel(G.gdp, G.pop) > 0.5 && G.gdp > 300, make: () => ({
    title: 'Olympia-Bewerbung', kind: 'info', text: `Das Olympische Komitee fragt, ob ${cname()} die Spiele ausrichten will.`,
    options: [
      { label: 'Bewerben!', hint: 'Kostet 0,6 % des BIP · Bevölkerung +4 · Ansehen +5', fn: () => { oneTimeCost(0.6); addMod('volk', 4, 6, 'Olympia-Fieber'); G.ansehen += 5; indAdd('infrastruktur', 3); return 'Zuschlag! Die Welt kommt zu Besuch.'; } },
      { label: 'Zu teuer', hint: 'Elite +2', fn: () => { addMod('elite', 2, 2, 'Sparsam'); return 'Die Spiele gehen anderswohin.'; } },
    ] }) },
  { id: 'braindrain', w: 0.6, icon: '✈️', cond: () => G.ind.bildung < 50 || G.ind.innovation < 45, make: () => ({
    title: 'Die Klügsten wandern aus', kind: 'warn', text: 'Ärzte, Ingenieure und Programmierer verlassen das Land in Scharen – Richtung besserer Gehälter.',
    options: [
      { label: 'Rückkehrprogramm', hint: 'Kostet 0,3 % des BIP · Innovation +4 · Bildung +3', fn: () => { oneTimeCost(0.3); indAdd('innovation', 4); indAdd('bildung', 3); return 'Steuervorteile locken einige zurück.'; } },
      { label: 'Ausreise erschweren', hint: G.regime === 'D' ? 'Bevölkerung −5 · Ansehen −3' : 'Groll +4 · Ansehen −3', fn: () => { if (G.regime === 'D') addMod('volk', -5, 3, 'Ausreisesperren'); else G.groll += 4; G.ansehen -= 3; return 'Die Grenze wird für Akademiker schwieriger.'; } },
      { label: 'Hinnehmen', hint: 'Innovation −4', fn: () => { indAdd('innovation', -4); return 'Die Lücken werden größer.'; } },
    ] }) },
  { id: 'housing', w: 0.6, icon: '🏘️', cond: () => devLevel(G.gdp, G.pop) > 0.55, make: () => ({
    title: 'Wohnungsnot', kind: 'warn', text: 'Mieten steigen ins Unbezahlbare. Junge Familien finden keine Wohnung mehr.',
    options: [
      { label: 'Staatliches Bauprogramm', hint: 'Kostet 0,5 % des BIP · Bevölkerung +5', fn: () => { oneTimeCost(0.5); addMod('volk', 5, 5, 'Neue Wohnungen'); addMod('growth', 0.3, 4, ''); return 'Kräne überall. Hunderttausende Wohnungen entstehen.'; } },
      { label: 'Mietpreisdeckel', hint: 'Bevölkerung +4 · Elite −5', fn: () => { addMod('volk', 4, 4, 'Mietendeckel'); addMod('elite', -5, 4, 'Mietendeckel'); return 'Die Mieter jubeln, Investoren ziehen sich zurück.'; } },
      { label: 'Nichts tun', hint: 'Bevölkerung −4', fn: () => { addMod('volk', -4, 4, 'Wohnungsnot'); return 'Die Proteste gegen Mietwucher wachsen.'; } },
    ] }) },
  { id: 'farmers', w: 0.6, icon: '🚜', make: () => ({
    title: 'Bauern blockieren die Hauptstadt', kind: 'warn', text: 'Tausende Traktoren legen den Verkehr lahm. Die Landwirte fordern mehr Unterstützung.',
    options: [
      { label: 'Agrarhilfen erhöhen', hint: 'Kostet 0,2 % des BIP · Bevölkerung +3', fn: () => { oneTimeCost(0.2); addMod('volk', 3, 3, 'Hilfe für Bauern'); return 'Die Traktoren rollen nach Hause.'; } },
      { label: 'Blockade räumen lassen', hint: 'Bevölkerung −4 · Militär +2', fn: () => { addMod('volk', -4, 3, 'Bauern geräumt'); addMod('militaer', 2, 2, 'Ordnung'); return 'Die Polizei räumt die Straßen. Die Bilder sind hässlich.'; } },
    ] }) },
  { id: 'space', w: 0.4, icon: '🛰️', cond: () => G.gdp > 800 && G.ind.innovation >= 50, make: () => ({
    title: 'Raumfahrtprogramm', kind: 'info', text: 'Deine Raumfahrtbehörde schlägt eine bemannte Mondmission vor.',
    options: [
      { label: 'Zum Mond!', hint: 'Kostet 0,5 % des BIP · Innovation +6 · Ansehen +6 · Bevölkerung +3', fn: () => { oneTimeCost(0.5); indAdd('innovation', 6); G.ansehen += 6; addMod('volk', 3, 4, 'Mondmission'); addMod('militaer', 2, 3, 'Raketentechnik'); return 'Die Welt schaut zu, wie deine Astronauten landen.'; } },
      { label: 'Lieber Satelliten', hint: 'Kostet 0,1 % des BIP · Innovation +2', fn: () => { oneTimeCost(0.1); indAdd('innovation', 2); return 'Ein solides, unspektakuläres Programm.'; } },
    ] }) },
  { id: 'armygraft', w: 0.6, icon: '🎖️', cond: () => G.regime !== 'D' && G.budget.mil >= 2, make: () => ({
    title: 'Korruption in der Armee', kind: 'warn', text: 'Generäle verkaufen Treibstoff und Munition auf dem Schwarzmarkt. Die Truppe ist schlechter ausgerüstet als gedacht.',
    options: [
      { label: 'Säuberung der Führung', hint: 'Militär −8 · Bereitschaft +8', fn: () => { addMod('militaer', -8, 4, 'Säuberung'); indAdd('bereitschaft', 8); return 'Ein Dutzend Generäle wird abgesetzt. Die anderen sind nervös.'; } },
      { label: 'Wegschauen', hint: 'Militär +3 · Bereitschaft −6', fn: () => { addMod('militaer', 3, 3, 'Loyalität erkauft'); indAdd('bereitschaft', -6); return 'Die Generäle bleiben loyal – und reich.'; } },
    ] }) },
  { id: 'journalist', w: 0.6, icon: '📰', cond: () => G.regime === 'X' || (G.regime === 'A' && chance(0.5)), make: () => ({
    title: 'Enthüllungsjournalist', kind: 'warn', text: 'Ein Journalist veröffentlicht Bilder deiner Luxusvillen. Im Netz verbreiten sie sich rasend schnell.',
    options: [
      { label: 'Internet drosseln', hint: 'Groll +5 · Wachstum −', fn: () => { G.groll += 5; addMod('growth', -0.3, 2, ''); return 'Tagelang ist das Netz kaum benutzbar.'; } },
      { label: 'Alles als Fälschung abtun', hint: 'Bevölkerung −3', fn: () => { addMod('volk', -3, 3, 'Luxusvillen'); return 'Das Staatsfernsehen zeigt „Beweise“ für eine Fälschung.'; } },
      { label: 'Villen dem Volk schenken', hint: 'Bevölkerung +4 · Elite −3', fn: () => { addMod('volk', 4, 3, 'Großzügige Geste'); addMod('elite', -3, 3, 'Verrat an den Eliten'); return 'Die Villen werden Kinderheime. Ein PR-Coup.'; } },
    ] }) },
  { id: 'resources', w: 0.3, icon: '💎', make: () => ({
    title: 'Bodenschätze entdeckt', kind: 'good', text: 'Geologen finden riesige Vorkommen an Lithium und seltenen Erden.',
    options: [
      { label: 'Staatskonzern fördert selbst', hint: 'Kostet 0,3 % des BIP · Wachstum + (lange)', fn: () => { oneTimeCost(0.3); addMod('growth', 0.8, 10, ''); addMod('volk', 2, 3, 'Rohstoffreichtum'); return 'Die Minen entstehen in Rekordzeit.'; } },
      { label: 'Lizenzen versteigern', hint: 'Schulden −0,8 % des BIP · Elite +4', fn: () => { oneTimeCost(-0.8); addMod('elite', 4, 3, 'Rohstoffdeal'); addMod('growth', 0.4, 6, ''); return 'Internationale Konzerne zahlen Milliarden.'; } },
    ] }) },
  { id: 'investoffer', w: 0.6, icon: '🤝', cond: () => devLevel(G.gdp, G.pop) < 0.6, make: () => {
    const big = ['156', '840', '276', '392', '682', '784'].filter(id => id !== G.id && G.world[id].owner === id && G.rel[id] > -40);
    const inv = big.length ? pick(big) : '156';
    return { title: 'Investitionsangebot', kind: 'info', cid: inv, text: `${COUNTRIES[inv].name} bietet an, Häfen, Bahnen und Kraftwerke zu bauen – auf Kredit, versteht sich.`,
      options: [
        { label: 'Annehmen', hint: `Infrastruktur +8 · Schulden +0,6 % des BIP · ${COUNTRIES[inv].name} +10`, fn: () => { oneTimeCost(0.6); indAdd('infrastruktur', 8); relAdd(inv, 10); addMod('growth', 0.5, 6, ''); return 'Die Bagger rollen an.'; } },
        { label: 'Ablehnen', hint: `${COUNTRIES[inv].name} −5`, fn: () => { relAdd(inv, -5); return 'Man nimmt es zur Kenntnis.'; } },
      ] };
  } },
];
for (const e of MORE_EVENTS) { RANDOM_EVENTS.push(e); EVENT_ICONS[e.id] = e.icon; }

// ---------- Weltnachrichten: die Welt dreht sich auch ohne dich ----------
const WORLD_NEWS = [
  { w: 1, fn: () => { // Putsch in einem armen Land
    const c = pickWorld(w => w.regime !== 'X' && devLevel(w.gdp, w.pop) < 0.35);
    if (!c) return null;
    c.regime = 'X';
    return [`🪖 Militärputsch in ${COUNTRIES[c.id].name}! Generäle übernehmen die Macht.`, 'bad', c.id];
  } },
  { w: 0.8, fn: () => { // Revolution / Demokratisierung
    const c = pickWorld(w => w.regime !== 'D' && devLevel(w.gdp, w.pop) > 0.25 && w.pop < 150);
    if (!c) return null;
    c.regime = c.regime === 'X' ? 'A' : 'D';
    return [`✊ Umbruch in ${COUNTRIES[c.id].name}: Massenproteste erzwingen ${c.regime === 'D' ? 'freie Wahlen' : 'den Sturz des Diktators'}.`, 'good', c.id];
  } },
  { w: 0.6, fn: () => { // Demokratie rutscht ab
    const c = pickWorld(w => w.regime === 'D' && devLevel(w.gdp, w.pop) < 0.55);
    if (!c) return null;
    c.regime = 'A';
    return [`🏛️ ${COUNTRIES[c.id].name}: Die Regierung entmachtet das Verfassungsgericht und knebelt die Presse.`, 'warn', c.id];
  } },
  { w: 1, fn: () => { // Naturkatastrophe
    const c = pickWorld(() => true);
    if (!c) return null;
    c.gdp *= 0.97; c.E *= 0.98;
    return [`🌪️ ${pick(['Schwerer Wirbelsturm', 'Verheerendes Erdbeben', 'Jahrhundertflut', 'Vulkanausbruch'])} in ${COUNTRIES[c.id].name}. Die Wirtschaft leidet.`, 'warn', c.id];
  } },
  { w: 1, fn: () => { // Wirtschaftswunder
    const c = pickWorld(w => w.pop > 2);
    if (!c) return null;
    c.gdp *= 1.04;
    return [`🚀 Wirtschaftswunder in ${COUNTRIES[c.id].name}: Investoren strömen ins Land.`, 'good', c.id];
  } },
  { w: 0.7, fn: () => { // Aufrüstung
    const c = pickWorld(w => w.pop > 5 && w.regime !== 'D');
    if (!c) return null;
    c.E *= 1.15; c.strength = strengthOf(c.E, c.soldiers, 50);
    return [`🪖 ${COUNTRIES[c.id].name} rüstet massiv auf.`, 'warn', c.id];
  } },
];
function pickWorld(pred) {
  const list = Object.values(G.world).filter(w => w.id !== G.id && w.owner === w.id && !(G.treaties[w.id] || {}).vassal && !(G.war && (G.war.enemy === w.id)) && pred(w));
  return list.length ? pick(list) : null;
}
function worldNewsQuarter(report) {
  report.world = [];
  // eigenes Atomprogramm
  if (G.nukeQ) {
    G.nukeQ--;
    if (G.nukeQ === 0) {
      G.world[G.id].nuclear = true;
      G.ansehen -= 5;
      addLog(`☢️ ${COUNTRIES[G.id].name} hat erfolgreich eine Atombombe getestet!`, 'bad');
      report.lines.push(`☢️ Erfolgreicher Atomtest! ${COUNTRIES[G.id].name} ist jetzt eine Atommacht – niemand wird es wagen, euch anzugreifen.`);
      addMod('militaer', 8, 6, 'Atommacht'); addMod('volk', 4, 4, 'Nationaler Stolz');
    }
  }
  if (Math.random() < 0.35) {
    const total = WORLD_NEWS.reduce((s, n) => s + n.w, 0);
    let r = Math.random() * total;
    for (const n of WORLD_NEWS) {
      r -= n.w;
      if (r <= 0) {
        const res = n.fn();
        if (res) { addLog(res[0], 'world'); report.world.push(res); }
        break;
      }
    }
  }
}

// ---------- Erfolge (bleiben über alle Spiele erhalten) ----------
const ACHIEVEMENTS = [
  { id: 'year1', icon: '🎂', name: 'Erstes Jahr', desc: 'Überstehe 4 Quartale im Amt.', test: () => G.turn >= 4 },
  { id: 'term', icon: '📜', name: 'Volle Amtszeit', desc: 'Regiere 4 Jahre lang.', test: () => G.turn >= 16 },
  { id: 'decade', icon: '🏛️', name: 'Ein Jahrzehnt', desc: 'Regiere 10 Jahre lang.', test: () => G.turn >= 40 },
  { id: 'reelect', icon: '🗳️', name: 'Wiedergewählt', desc: 'Gewinne eine Wahl.', test: () => (G.electionsWon || 0) >= 1 },
  { id: 'loved', icon: '💖', name: 'Volksliebling', desc: 'Erreiche 75 % Rückhalt.', test: () => support() >= 75 },
  { id: 'boom', icon: '📈', name: 'Wirtschaftswunder', desc: 'Erreiche 5 % Wachstum in einem Quartal.', test: () => G.growth >= 5 },
  { id: 'nodebt', icon: '🏦', name: 'Schwäbische Hausfrau', desc: 'Drücke die Schulden unter 20 % des BIP.', test: () => G.debt / G.gdp < 0.2 && G.turn > 0 },
  { id: 'friends', icon: '🛡️', name: 'Bündnisschmied', desc: 'Gewinne 4 neue Verbündete hinzu.', test: () => allies().length >= G.ach0.allies + 4 },
  { id: 'trader', icon: '📦', name: 'Exportweltmeister', desc: 'Schließe 8 neue Handelsabkommen.', test: () => tradePartners().length >= G.ach0.trade + 8 },
  { id: 'vassal', icon: '👑', name: 'Schutzmacht', desc: 'Mache ein Land zu deinem Vasallen.', test: () => vassals().length >= 1 || G.annexed.length >= 1 },
  { id: 'union', icon: '🧩', name: 'Friedliche Vereinigung', desc: 'Vereinige ein Land friedlich mit deinem.', test: () => G.annexed.some(a => a.mode !== 'war') },
  { id: 'conquer', icon: '🗺️', name: 'Eroberer', desc: 'Erobere ein Land im Krieg.', test: () => G.annexed.some(a => a.mode === 'war') },
  { id: 'empire', icon: '🌐', name: 'Imperium', desc: 'Dein Reich umfasst 5 Länder.', test: () => myLand().length >= 5 },
  { id: 'top10', icon: '🥉', name: 'Top 10', desc: 'Steige in die Top 10 der Welt auf.', test: () => G.ach0.rank > 10 && G.world[G.id].rank <= 10 },
  { id: 'top3', icon: '🥈', name: 'Supermacht', desc: 'Steige auf Platz 3 der Weltrangliste auf.', test: () => G.ach0.rank > 3 && G.world[G.id].rank <= 3 },
  { id: 'top1', icon: '🥇', name: 'Weltmacht', desc: 'Werde die neue Nummer eins der Welt.', test: () => G.ach0.rank > 1 && G.world[G.id].rank === 1 },
  { id: 'underdog', icon: '🐣', name: 'Vom Zwerg zum Riesen', desc: 'Starte außerhalb der Top 50 und erreiche die Top 20.', test: () => G.ach0.rank > 50 && G.world[G.id].rank <= 20 },
  { id: 'democrat', icon: '🕊️', name: 'Demokratisierer', desc: 'Führe eine Diktatur oder Autokratie zur Demokratie.', test: () => G.regime === 'D' && COUNTRIES[G.id].regime !== 'D' },
  { id: 'nuke', icon: '☢️', name: 'Abschreckung', desc: 'Werde zur Atommacht.', test: () => G.world[G.id].nuclear && !COUNTRIES[G.id].nuclear },
  { id: 'peace', icon: '🤝', name: 'Jedermanns Freund', desc: 'Gewinne 20 neue Freunde (Beziehung über +50).', test: () => Object.values(G.rel).filter(r => r > 50).length >= G.ach0.friends + 20 },
];
const ACH_KEY = 'staatschef_erfolge';
function achLoad() { try { return JSON.parse(localStorage.getItem(ACH_KEY)) || {}; } catch (e) { return {}; } }
function achSave(a) { try { localStorage.setItem(ACH_KEY, JSON.stringify(a)); } catch (e) { } }
// prüft und liefert neu freigeschaltete Erfolge
function checkAchievements() {
  if (!G || G.over) return [];
  if (!G.ach0) G.ach0 = { allies: allies().length, trade: tradePartners().length, rank: START_WORLD[G.id].rank, friends: Object.values(G.rel).filter(r => r > 50).length };
  const got = achLoad(), fresh = [];
  for (const a of ACHIEVEMENTS) {
    if (got[a.id]) continue;
    let ok = false;
    try { ok = a.test(); } catch (e) { ok = false; }
    if (ok) { got[a.id] = { when: quarterLabel(), country: G.id }; fresh.push(a); }
  }
  if (fresh.length) achSave(got);
  return fresh;
}
