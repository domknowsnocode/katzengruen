import { describe, it, expect } from 'vitest';
import moebel from '../src/daten/moebel.json';
import stile from '../src/daten/stile.json';
import pflanzen from '../src/daten/pflanzen.json';
import { istVorschlagbar } from '../src/sicherheit/pflanzen';
import { pflanzenElementMasse } from '../src/lib/katalog';
import type { Pflanze } from '../src/typen';

const db = pflanzen.pflanzen as Pflanze[];

describe('Möbelkatalog', () => {
  it('jedes Möbel hat gültige Maße', () => {
    for (const m of moebel.moebel) {
      expect(m.breite, m.id).toBeGreaterThan(0);
      expect(m.tiefe, m.id).toBeGreaterThan(0);
      expect(m.hoehe, m.id).toBeGreaterThan(0);
    }
  });
});

describe('Einrichtungsstile', () => {
  for (const s of stile.stile) {
    it(`${s.name}: empfohlene Pflanzen sind katzensicher`, () => {
      for (const id of s.empfohlenePflanzen) {
        const p = db.find((x) => x.id === id);
        expect(p, id).toBeDefined();
        expect(istVorschlagbar(p!), id).toBe(true);
      }
    });
    it(`${s.name}: empfohlene Möbel existieren im Katalog`, () => {
      for (const id of s.empfohleneMoebel) expect(moebel.moebel.some((m) => m.id === id), id).toBe(true);
    });
  }
});

describe('Pflanzen als Elemente', () => {
  it('liefert Maße für alle Größen', () => {
    expect(pflanzenElementMasse('gross').hoehe).toBeGreaterThan(pflanzenElementMasse('klein').hoehe);
  });
});

import { elementAusPflanze } from '../src/lib/katalog';
describe('elementAusPflanze', () => {
  it('lässt giftige und unklare Pflanzen nicht ins Makeover', () => {
    for (const p of db.filter((x) => x.katzensicher !== 'ungiftig')) expect(elementAusPflanze(p, 'mittel'), p.id).toBeNull();
  });
  it('erzeugt ein Element für katzensichere Pflanzen', () => {
    expect(elementAusPflanze(db.find((p) => p.id === 'gruenlilie')!, 'klein')?.art).toBe('pflanze');
  });
});
