import { describe, it, expect } from 'vitest';
import { baueExport, pruefeImport } from '../src/lib/export';
import { sichereVorschlaege } from '../src/sicherheit/pflanzen';
import type { Pflanze } from '../src/typen';

const eigene: Pflanze = {
  id: 'eigen-1',
  name: 'Meine Pflanze',
  botanisch: '',
  katzensicher: 'ungiftig',
  quelle: null,
  status: 'ungeprueft',
  licht: ['hell'],
  giessintervallTage: { min: 3, max: 5 },
  pflege: 'gering',
  eigene: true,
};

describe('Export/Import', () => {
  it('Roundtrip erhält alle Daten', () => {
    const daten = { einstellungen: { katzenprofil: { anzahl: 2 } }, pflanzen: { [eigene.id]: eigene }, raeume: {} };
    const r = pruefeImport(JSON.stringify(baueExport(daten)));
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.daten).toEqual(daten);
  });
  it('lehnt kaputtes JSON und fremde Dateien ab', () => {
    expect(pruefeImport('{kaputt').ok).toBe(false);
    expect(pruefeImport('{"app":"anders"}').ok).toBe(false);
    expect(pruefeImport('{"app":"katzengruen","version":2,"daten":{}}').ok).toBe(false);
  });
  it('lehnt fehlerhafte Pflanzen ab', () => {
    const r = pruefeImport(
      JSON.stringify({ app: 'katzengruen', version: 1, daten: { pflanzen: { x: { id: 'x', katzensicher: 'egal' } } } }),
    );
    expect(r.ok).toBe(false);
  });
  it('eine manipulierte Sicherung ("geprueft" ohne Quelle) wird abgelehnt und nie vorgeschlagen', () => {
    const manipuliert = { ...eigene, status: 'geprueft' as const };
    const r = pruefeImport(JSON.stringify(baueExport({ einstellungen: {}, pflanzen: { x: manipuliert }, raeume: {} })));
    expect(r.ok).toBe(false);
    expect(sichereVorschlaege([manipuliert])).toEqual([]);
  });
});
