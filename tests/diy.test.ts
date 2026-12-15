import { describe, expect, it } from 'vitest';
import projekte from '../src/daten/diy-projekte.json';
import pflanzen from '../src/daten/pflanzen.json';
import type { Pflanze } from '../src/typen';
import { passendeProjekte, projektBefunde, projektKosten, type DiyProjekt } from '../src/sicherheit/diy';

const db = (pflanzen as unknown as { pflanzen: Pflanze[] }).pflanzen;
const liste = projekte as DiyProjekt[];
const basis: DiyProjekt = {
  id: 't', titel: 'Test', bereich: 'Küche', kurz: '', schwierigkeit: 'leicht', zeit: '1 h',
  material: [{ name: 'Holzbrett', menge: '1', preisEuro: 10 }], werkzeug: [], schritte: ['a'], katzensicherheit: ['b'],
};

describe('DIY-Projekte – Datenbestand', () => {
  it('jedes Projekt besteht die Sicherheitsprüfung', () => {
    for (const p of liste) expect(projektBefunde(p, db), p.id).toEqual([]);
  });
  it('IDs sind eindeutig und Pflichtfelder gefüllt', () => {
    expect(new Set(liste.map((p) => p.id)).size).toBe(liste.length);
    for (const p of liste) {
      expect(p.schritte.length, p.id).toBeGreaterThan(0);
      expect(p.material.length, p.id).toBeGreaterThan(0);
      expect(['leicht', 'mittel', 'anspruchsvoll']).toContain(p.schwierigkeit);
    }
  });
  it('deckt mehrere Bereiche ab', () => {
    expect(new Set(liste.map((p) => p.bereich)).size).toBeGreaterThanOrEqual(4);
  });
});

describe('projektBefunde', () => {
  it('blockiert giftige Materialien', () => {
    expect(projektBefunde({ ...basis, material: [{ name: 'Epoxidharz', menge: '1', preisEuro: 20 }] }, db).length).toBe(1);
    expect(projektBefunde({ ...basis, material: [{ name: 'Kunstharzlack weiß', menge: '1', preisEuro: 20 }] }, db).length).toBe(1);
    expect(projektBefunde({ ...basis, werkzeug: ['Sekundenkleber'] }, db).length).toBe(1);
  });
  it('blockiert verschluckbare Kleinteile', () => {
    expect(projektBefunde({ ...basis, material: [{ name: 'Glitzer', menge: '1', preisEuro: 2 }] }, db).length).toBe(1);
  });
  it('blockiert giftige oder unbestätigte Pflanzen', () => {
    expect(projektBefunde({ ...basis, pflanzen: ['monstera'] }, db).length).toBe(1);
    expect(projektBefunde({ ...basis, pflanzen: ['katzenminze'] }, db).length).toBe(1);
    expect(projektBefunde({ ...basis, pflanzen: ['gibtsnicht'] }, db).length).toBe(1);
    expect(projektBefunde({ ...basis, pflanzen: ['gruenlilie'] }, db)).toEqual([]);
  });
  it('verlangt Kippschutz bei hohen freistehenden Bauten', () => {
    expect(projektBefunde({ ...basis, freistehendHoeheCm: 150 }, db).length).toBe(1);
    expect(projektBefunde({ ...basis, freistehendHoeheCm: 150, kippschutz: 'An der Wand verschrauben' }, db)).toEqual([]);
  });
  it('verlangt einen Katzen-Sicherheitshinweis', () => {
    expect(projektBefunde({ ...basis, katzensicherheit: [] }, db).length).toBe(1);
  });
});

describe('Budgetfilter', () => {
  it('rechnet Kosten und filtert nach Budget', () => {
    expect(projektKosten({ ...basis, material: [{ name: 'a', menge: '', preisEuro: 10.4 }, { name: 'b', menge: '', preisEuro: 5 }] })).toBe(15);
    const billig = passendeProjekte(liste, db, 20);
    expect(billig.length).toBeGreaterThan(0);
    for (const p of billig) expect(projektKosten(p)).toBeLessThanOrEqual(20);
    expect(passendeProjekte(liste, db, null).length).toBe(liste.length);
  });
  it('unsichere Projekte erscheinen nie, auch ohne Budget', () => {
    const boese = { ...basis, id: 'x', material: [{ name: 'Lösemittel', menge: '', preisEuro: 1 }] };
    expect(passendeProjekte([...liste, boese], db, null).some((p) => p.id === 'x')).toBe(false);
  });
});

import { pruefeMaterial } from '../src/sicherheit/material';
describe('Materialprüfung – Wolle', () => {
  it('Baumwoll-Kissen ist erlaubt, Wollknäuel nicht', () => {
    expect(pruefeMaterial(['Kissen aus Baumwolle'])).toEqual([]);
    expect(pruefeMaterial(['Wollknäuel']).length).toBe(1);
    expect(pruefeMaterial(['Häkelgarn']).length).toBe(1);
    expect(pruefeMaterial(['Wolle zum Basteln']).length).toBe(1);
  });
});
