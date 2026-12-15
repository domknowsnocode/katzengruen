# Katzengrün – Design

## Zweck
Web-App für eine Freundin mit Katze(n): Wohnung katzensicher begrünen, Räume maßstabsgetreu umgestalten,
günstige DIY-Projekte finden. Läuft komplett im Browser, gehostet auf GitHub Pages (öffentliches Repo `katzengruen`).

## Ziele / Nicht-Ziele / Anti-Ziele
- Ziele: fünf Reiter (Beratung, Eigene Pflanzen, Anpflanzen, Makeover, DIY), Deutsch, responsiv, installierbar (PWA).
- Nicht-Ziele: Konten, Sync zwischen Geräten, Live-Preise, Lux-genaue Lichtmessung.
- Anti-Ziel: Eine giftige, unklare oder ungeprüfte Pflanze wird je vorgeschlagen. → zentrale Prüfung + Tests.

## Ansätze (entschieden)
- Vite + TS + Preact (gewählt) vs. reines HTML/JS ohne Build (schwerer wartbar, keine Typprüfung) vs. React (größer).
- Raumerkennung (Fenster, Boden, Möbel): SegFormer-B2 (ADE20K, ~110 MB, lokal im Web Worker). Ursprünglich war OWL-ViT geplant, läuft aber in onnxruntime-web nicht (fehlender Cast-Operator) – daher Segmentierung. Ohne Modell funktioniert alles über manuelle Eingaben.
- Quellen: ASPCA zuerst; Zweitquellen (src/daten/quellen.json) nur für Pflanzen, die bei der ASPCA fehlen. Bei Widerspruch gilt die strengere Einstufung.
  Fallback immer: manuelles Markieren bzw. Eingeben.

## Entscheidungen
- Pflanzendatenbank `src/daten/pflanzen.json`: ~50 Pflanzen inkl. bekannter giftiger, Feld `katzensicher`
  (`ungiftig|giftig|unklar`), `quelle {name,url,geprueft}`, `status`, `licht` (Liste aus `hell|halbschattig|schattig`),
  `giessintervallTage`, `pflege` (`gering|mittel|hoch`).
- Licht: mittlere Helligkeit des Fotos (Luminanz) + Himmelsrichtung + Tageszeit → Stufe hell/halbschattig/schattig.
- Makeover: zwei Modi. (a) Frontale Wand: Referenzlinie mit bekannter Länge → px/cm, exakt in der Wandebene.
  (b) Schräges Foto: 4 Bodenpunkte eines Rechtecks bekannter Größe → Homographie; Möbel stehen auf dem Boden
  und werden je nach Position korrekt skaliert (Unterkante-Mitte als Ankerpunkt). Grundriss 2D mit echten Maßen
  als exakte Kontrolle, Kollisions- und Raumgrenzen-Warnung. Möbelkatalog mit Standardmaßen (anpassbar).
  Einrichtungsstile mit Farbpaletten + Farbakzent-Auswahl.
- Kippsicherheit: Höhe > 2× Tiefe oder Höhe > 120 cm → Warnung „an der Wand befestigen“; strenger bei
  junger/kletternder Katze (Katzenprofil beim ersten Start, gespeichert).
- DIY: Projekte in `src/daten/diy-projekte.json`, Kosten in € (Österreich-Schätzung), Budgetfilter;
  Projekte haben eine Sicherheitsprüfung (verbotene Materialien → Test).
- Speicher: IndexedDB, Export/Import als eine JSON-Datei (Fotos als Data-URL).
- Bilder: Wikimedia Commons, lokal in `public/bilder/`, Lizenz in `QUELLEN.md`.

## Offen für den Builder
Konkrete Layout-Gestaltung, Auswahl der Pflanzen/Projekte innerhalb der Regeln.
