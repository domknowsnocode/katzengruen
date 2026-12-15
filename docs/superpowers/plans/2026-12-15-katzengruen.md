# Katzengrün Implementation Plan

> Ausführung: nativ, Reiter für Reiter, Commit nach jedem Task (Vorgabe des Nutzers).

**Goal:** Katzensichere Pflanzen-, Makeover- und DIY-Web-App, komplett im Browser.
**Architecture:** Preact-SPA mit Reitern; reine Logik in `src/lib` und `src/sicherheit` (getestet mit Vitest), Daten als JSON in `src/daten`, Nutzerdaten in IndexedDB.
**Tech Stack:** Vite, TypeScript, Preact, Vitest, idb, @huggingface/transformers, vite-plugin-pwa.
**Spec:** `docs/superpowers/specs/2026-12-15-katzengruen-design.md`

## Global Constraints
- Siehe CLAUDE.md: nur `ungiftig` + Quelle-URL + `status: geprueft` ist vorschlagbar; keine API-Schlüssel/Kosten.
- `base: '/katzengruen/'` für GitHub Pages.

## Review Focus
- Pflanze ohne `katzensicher`-Feld / mit Tippfehler im Wert → nie vorschlagbar (Test in Task 1).
- Eigene Pflanze vom Nutzer, die einen giftigen Datenbank-Namen trägt → Warnung (Test in Task 3).
- Import einer manipulierten Exportdatei mit `status: geprueft` ohne Quelle → nicht vorschlagbar (Task 1/3).
- Referenzmaß 0 oder negativ / 4 kollineare Bodenpunkte → Fehlermeldung statt NaN (Task 4).
- Budget 0 oder leer → keine Projekte bzw. alle (Task 5).

---

### Task 1: Grundgerüst + Sicherheitskern
Files: `package.json`, `vite.config.ts`, `src/main.tsx`, `src/app.tsx`, `src/sicherheit/pflanzen.ts`, `src/daten/pflanzen.json`, `src/typen.ts`, `tests/sicherheit.test.ts`
Produces: `istVorschlagbar(p: Pflanze): boolean`, `sichereVorschlaege(ps: Pflanze[]): Pflanze[]`, `findeGiftigenNamensvetter(name: string, db: Pflanze[]): Pflanze | undefined`, `validierePflanzendatei(ps: unknown[]): string[]`.
Tests: jede DB-Pflanze valide; giftig/unklar/ungeprüft/ohne Quelle/ohne Feld → false; alle Datei-Pflanzen mit `ungiftig` haben ASPCA-URL.

### Task 2: Reiter 1 Pflanzenberatung
Files: `src/lib/licht.ts`, `src/reiter/Beratung.tsx`, `tests/licht.test.ts`
Produces: `fotoHelligkeit(imageData): number (0..1)`, `bestimmeLicht({helligkeit, richtung, tageszeit}): Lichtstufe`.
Tests: Nordfenster+dunkles Foto → schattig; Südfenster+helles Foto mittags → hell; Abendfoto wird hochkorrigiert.

### Task 3: Speicher + Reiter 2 + Reiter 3
Files: `src/lib/speicher.ts`, `src/lib/export.ts`, `src/reiter/EigenePflanzen.tsx`, `src/reiter/Anpflanzen.tsx`, `src/daten/anleitungen.json`, `public/bilder/*`, `tests/export.test.ts`
Tests: neue Pflanze → status ungeprueft → nicht vorschlagbar; Export→Import Roundtrip; Import erzwingt Validierung.

### Task 4: Reiter 4 Makeover
Files: `src/lib/massstab.ts`, `src/lib/homographie.ts`, `src/lib/kippsicherheit.ts`, `src/lib/ki.ts`, `src/daten/moebel.json`, `src/daten/stile.json`, `src/reiter/Makeover.tsx`, `src/reiter/Grundriss.tsx`, tests
Produces: `pxProCm(px, cm)`, `homographie(bildPunkte[4], weltPunkte[4])`, `bildZuWelt`, `weltZuBild`, `kippRisiko(moebel, profil)`, `passtInRaum`, `kollisionen`.

### Task 5: Reiter 5 DIY
Files: `src/daten/diy-projekte.json`, `src/sicherheit/diy.ts`, `src/reiter/Diy.tsx`, tests
Tests: kein Projekt enthält verbotene Materialien; Budgetfilter.

### Task 6: README, PWA, GitHub Pages
Files: `README.md`, `.github/workflows/deploy.yml`.
