# Katzengrün 🐈🌿

Katzenfreundlich wohnen: Pflanzenberatung, eigene Pflanzen, Anzucht-Anleitungen, raumgetreues Makeover und
DIY-Projekte. Die App läuft komplett im Browser: ohne Konto, ohne API-Schlüssel und ohne laufende Kosten.

> **Wichtig:** Die App ersetzt keinen Tierarzt. Bei Verdacht auf eine Vergiftung sofort zum Tierarzt oder
> den Tierärztlichen Notdienst anrufen.

## Was die App kann

| Reiter | Inhalt |
|---|---|
| 🌿 **Pflanzenberatung** | Raumfoto hochladen, Fensterrichtung und Tageszeit wählen. Die App schätzt die Lichtstufe und schlägt **nur katzensichere** Pflanzen vor, mit Gießintervall und Pflegeaufwand. Optional erkennt eine lokale KI das Fenster im Foto. Mit Suche „Ist meine Pflanze katzensicher?“. |
| ➕ **Eigene Pflanzen** | Pflanzen ergänzen. Neue Pflanzen sind „ungeprüft“ und erscheinen erst in Vorschlägen, wenn sie mit einer anerkannten tiermedizinischen Quelle (z. B. ASPCA) als ungiftig bestätigt wurden. |
| 🌱 **Selbst anpflanzen** | Schritt-für-Schritt-Anleitungen mit Bildern (Katzengras, Grünlilie, Basilikum, Zitronenmelisse). |
| 🛋️ **Makeover** | Raummaße eingeben, Möbel und Pflanzen maßstabsgetreu im 2D-Grundriss verschieben, Warnungen bei „passt nicht“, Kollision und Kippgefahr. Raumfotos vermessen (Wand: 2 Punkte, schräg: 4 Bodenpunkte) und Möbel aufs Foto ziehen. 5 Einrichtungsstile mit eigenem Farbakzent. |
| 🔨 **DIY & Budget** | 12 katzensichere Projekte mit Materialliste, Schätzpreisen für Österreich, Zeit, Schwierigkeit und Budgetfilter. |

### Sicherheitsregeln

- Vorgeschlagen wird eine Pflanze nur, wenn sie **ungiftig** eingestuft ist, eine **https-Quelle einer
  anerkannten tiermedizinischen Stelle** hat (Liste: `src/daten/quellen.json`) und als **geprüft** markiert ist.
  Unklar oder fehlend gilt als **nicht sicher**.
- Grundlage ist die ASPCA-Liste für Katzen. Zweitquellen gelten nur für Pflanzen, die dort fehlen. Bei
  Widerspruch gilt die strengere Einstufung (darum ist z. B. Katzenminze als giftig eingestuft).
- Giftige Pflanzen werden mit deutlicher Warnung angezeigt, Namensvettern (z. B. „Lilie“) werden erkannt.
- DIY und Makeover: Kippschutz-Hinweise, keine verschluckbaren Kleinteile, nur speichelechte (EN 71-3) oder
  lösemittelfreie Farben, Öle und Kleber. Dies prüfen automatische Tests.

## Installation (Windows)

1. **Node.js** (Version 22 oder neuer) installieren: <https://nodejs.org> (LTS), oder in PowerShell:
   ```powershell
   winget install OpenJS.NodeJS.LTS
   ```
2. Neues PowerShell-Fenster öffnen, in den Projektordner wechseln und die Abhängigkeiten installieren:
   ```powershell
   cd C:\Users\domin\OneDrive\Desktop\diy
   ```
   ```powershell
   npm install
   ```

## Starten

```powershell
npm run dev
```

Danach im Browser öffnen: <http://localhost:5173/katzengruen/>

Beim ersten Start fragt die App nach dem Katzenprofil (Anzahl, junge Katze, Kletterer …). Das Profil kann
jederzeit oben über **Katzenprofil** geändert werden.

## Tests

```powershell
npm test
```

Die Tests stellen unter anderem sicher, dass:

- keine giftige, unklare oder ungeprüfte Pflanze vorgeschlagen wird;
- jede ungiftige Pflanze mit dem ASPCA-Stand übereinstimmt (oder strenger ist);
- Anleitungen und DIY-Projekte keine verbotenen Materialien enthalten;
- Maßstab, Perspektive und Platzprüfung im Makeover korrekt rechnen.

Änderungen an `src/sicherheit/` oder `src/daten/pflanzen.json` nur mit grünen Tests.

## Produktion bauen

```powershell
npm run build
```

Das fertige Ergebnis liegt in `dist/`. Mit `npm run preview` lässt es sich lokal ansehen.

## Veröffentlichen auf GitHub Pages (kostenlos)

1. Auf GitHub ein öffentliches Repository **katzengruen** anlegen.
2. Lokal verbinden und hochladen (`<DEIN-NAME>` ersetzen):
   ```powershell
   git remote add origin https://github.com/<DEIN-NAME>/katzengruen.git
   ```
   ```powershell
   git push -u origin main
   ```
3. Auf GitHub unter **Settings → Pages → Source** „**GitHub Actions**“ auswählen.
4. Der Workflow `.github/workflows/deploy.yml` führt bei jedem Push auf `main` die Tests aus, baut die App und
   veröffentlicht sie unter `https://<DEIN-NAME>.github.io/katzengruen/`.

Heißt das Repository anders, muss `base` in `vite.config.ts` angepasst werden.

## Daten sichern

Alle Eingaben (Katzenprofil, eigene Pflanzen, Räume samt Fotos) bleiben **nur im Browser** (IndexedDB).
Fotos verlassen nie das Gerät. Über **Daten sichern** oben rechts lässt sich alles als JSON-Datei exportieren
und auf einem anderen Gerät oder in einem anderen Browser wieder importieren. Browserdaten löschen entfernt
auch die App-Daten. Darum ab und zu exportieren.

Die App kann als Web-App installiert werden (z. B. „Zum Startbildschirm hinzufügen“) und funktioniert danach
auch offline. Die KI braucht beim ersten Laden Internet.

## Ehrliche Grenzen

- **Lichtschätzung:** Ein Foto misst die Helligkeit nur ungefähr (Kameraautomatik gleicht aus). Darum fließen
  Fensterrichtung, Tageszeit und Abstand stärker ein als das Foto.
- **KI-Erkennung:** Das Modell (SegFormer, ca. 110 MB) wird einmalig von Hugging Face geladen und danach im
  Browser zwischengespeichert. Es läuft lokal; das Foto wird nicht hochgeladen. Auf schwachen Handys kann es
  langsam sein oder gar nicht laden. Dann funktioniert alles über die manuellen Eingaben.
- **Makeover auf schrägen Fotos:** Die Grundfläche wird perspektivisch exakt umgerechnet, die Höhe nur
  angenähert. Genau ist der 2D-Grundriss.
- **Pflanzendatenbank:** 92 Pflanzen, Stand 15.12.2026. Einstufungen können sich ändern; im Zweifel die
  verlinkte Quelle prüfen.
- **Preise:** Schätzwerte für österreichische Baumärkte; tatsächliche Preise schwanken.

## Bildnachweise

Alle Bilder stammen von Wikimedia Commons. Die Lizenzen stehen in `public/bilder/QUELLEN.md` und
in der App bei jeder Anleitung.

## Technik

Vite, TypeScript, Preact, Vitest, IndexedDB (`idb`), Transformers.js (lokale KI), vite-plugin-pwa.
