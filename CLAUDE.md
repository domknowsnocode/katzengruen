# Katzengrün – Projektregeln

Katzenfreundliche Interior-, Pflanzen- und DIY-Web-App. Oberfläche komplett auf Deutsch.
Stack: Vite + TypeScript + Preact, Vitest, IndexedDB (`idb`), Transformers.js. Hosting: GitHub Pages.

## 1. Oberste Regel: Katzensicherheit (nicht verhandelbar)

- Vorgeschlagen werden **nur** Pflanzen mit `katzensicher: "ungiftig"` **und** einer https-Quelle einer
  anerkannten tiermedizinischen Stelle (`src/daten/quellen.json`) **und** `status: "geprueft"`. Alles andere (`"giftig"`, `"unklar"`, fehlender Wert, fehlende Quelle,
  `status: "ungeprueft"`) gilt als **nicht sicher**.
- Jede Vorschlagsliste läuft durch `src/sicherheit/` (`istVorschlagbar`). Keine Komponente filtert selbst
  oder umgeht diese Funktion.
- Einstufungen nur aus anerkannten tiermedizinischen Quellen. Erste Quelle: ASPCA (Katzenliste). Zweitquellen aus
  `src/daten/quellen.json` nur für Pflanzen, die bei der ASPCA fehlen. Bei Widerspruch gilt immer die strengere Einstufung
  (z. B. Katzenminze: ASPCA giftig → giftig).
  Niemals schätzen oder aus dem Gedächtnis eintragen – im Zweifel `"unklar"`.
- Quelle wird bei jeder Pflanze angezeigt. Giftige Pflanzen bekommen eine deutlich sichtbare Warnung.
- Möbel/DIY: kippsicher (hohe Möbel → Wandbefestigung), keine verschluckbaren Kleinteile,
  keine giftigen Farben/Lacke/Kleber (nur speichelecht/lebensmittelecht nach EN 71-3 bzw. lösemittelfrei).
- Hinweis „ersetzt keinen Tierarzt“ ist immer sichtbar.
- Änderungen an `src/sicherheit/` oder `src/daten/pflanzen.json` nur mit grünen Tests (`npm test`).

## 2. Keine API-Schlüssel, keine Kosten

- Keine API-Schlüssel, kein Benutzerkonto, kein Backend, keine Cloud-KI, keine kostenpflichtigen Dienste.
- KI nur lokal im Browser (Transformers.js). Die App muss **voll funktionieren**, wenn das Modell nicht lädt.
- Nutzerdaten nur lokal (IndexedDB) mit Export/Import. Fotos verlassen nie den Browser.

## 3. Weitere Regeln

- Keine Platzhalter-Funktionen. Was nur eingeschränkt geht, wird in der UI ehrlich erklärt.
- Bilder nur von Wikimedia Commons mit Lizenz in `public/bilder/QUELLEN.md`.
- Preise: Schätzwerte in Euro für Österreich.
- Befehle: `npm run dev` (Start), `npm test` (Tests), `npm run build` (Produktion).
