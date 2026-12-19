# 👑 Staatschef – Regiere die Welt

Ein Politik-Strategiespiel im Browser: Wähle eines von 196 Ländern und regiere es als Kanzlerin, Präsident oder Diktator.

- 💰 **Haushalt:** Bildung, Gesundheit, Militär, Steuern … mit spürbaren Folgen
- 👥 **Drei Machtgruppen:** Bevölkerung, Wirtschaftselite, Militär – je nach Staatsform unterschiedlich wichtig
- 🤝 **Diplomatie:** Beziehungen, Handel, Bündnisse, Sanktionen
- 👑 **Expansion:** Kleine Länder als Vasallen gewinnen, friedlich vereinigen – oder erobern
- ⚔️ **Krieg:** Kriegsrat, Koalitionen, Frontverlauf; Atommächte schrecken ab
- 🌍 **Ziel:** Werde Weltmacht – ohne festes Ende

## Spielen

Einfach `index.html` im Browser öffnen – keine Installation, kein Build.
Auf dem Handy über GitHub Pages aufrufen und mit **„📲 Als App herunterladen“** auf den Startbildschirm legen (offline spielbar).

## Veröffentlichen mit GitHub Pages

Repository → **Settings → Pages → Source: Deploy from a branch** → Branch `main`, Ordner `/ (root)`.

Nach Änderungen am Spiel in `sw.js` die `VERSION` erhöhen, damit installierte Apps die neuen Dateien laden.

## Daten

Karte: [Natural Earth](https://www.naturalearthdata.com/) über [world-atlas](https://github.com/topojson/world-atlas) (Public Domain), neu erzeugen mit `tools/build-map.js`. Flaggen: [flagcdn.com](https://flagcdn.com). Länderdaten sind gerundete Näherungen; alle Politikernamen im Spiel sind frei erfunden.
