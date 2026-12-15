import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import pflanzen from '../src/daten/pflanzen.json';
import anleitungen from '../src/daten/anleitungen.json';
import bildquellen from '../src/daten/bildquellen.json';
import { istVorschlagbar } from '../src/sicherheit/pflanzen';
import { pruefeMaterial } from '../src/sicherheit/material';
import type { Pflanze } from '../src/typen';

const db = pflanzen.pflanzen as Pflanze[];

describe('Anleitungen „Selbst anpflanzen“', () => {
  for (const a of anleitungen.anleitungen) {
    describe(a.titel, () => {
      it('gehört zu einer katzensicheren Pflanze aus der Datenbank', () => {
        const p = db.find((x) => x.id === a.pflanzeId);
        expect(p, a.pflanzeId).toBeDefined();
        expect(istVorschlagbar(p!)).toBe(true);
      });
      it('enthält kein verbotenes Material', () => {
        expect(pruefeMaterial(a.material)).toEqual([]);
      });
      it('hat alle Abschnitte (Material, Aussaat, Standort, Gießen, Pflege, Fehler)', () => {
        expect(a.material.length).toBeGreaterThan(0);
        for (const k of ['aussaat', 'standort', 'giessen', 'pflege'] as const) expect(a.schritte[k].length).toBeGreaterThan(0);
        expect(a.fehler.length).toBeGreaterThan(0);
      });
      it('jedes Bild existiert und hat eine Lizenzangabe', () => {
        expect(a.bilder.length).toBeGreaterThan(0);
        for (const b of a.bilder) {
          expect(fs.existsSync(`public/bilder/${b}`), b).toBe(true);
          const q = bildquellen.find((x) => x.datei === b);
          expect(q?.lizenz, b).toBeTruthy();
          expect(q?.seite, b).toMatch(/^https:\/\/commons\.wikimedia\.org\//);
        }
      });
    });
  }
});

describe('pruefeMaterial', () => {
  it('erkennt verbotene Stoffe', () => {
    expect(pruefeMaterial(['Sekundenkleber'])).toHaveLength(1);
    expect(pruefeMaterial(['Lavendelöl als ätherisches Öl'])).toHaveLength(1);
    expect(pruefeMaterial(['Kunstharzlack, glänzend'])).toHaveLength(1);
    expect(pruefeMaterial(['Glasperlen zur Deko'])).toHaveLength(1);
  });
  it('lässt lösemittelfreie Produkte zu', () => {
    expect(pruefeMaterial(['Lösemittelfreier Holzleim (D3)', 'Leinöl-Firnis ohne Zusätze'])).toEqual([]);
  });
});

describe('pruefeMaterial – Pflanzennamen', () => {
  it('Grünlilie ist erlaubt, Lilie nicht', () => {
    expect(pruefeMaterial(['Grünlilie mit Kindeln'])).toEqual([]);
    expect(pruefeMaterial(['Lilie als Deko'])).toHaveLength(1);
  });
});
