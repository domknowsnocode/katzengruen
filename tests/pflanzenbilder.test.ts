import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import bilder from '../src/daten/pflanzenbilder.json';
import daten from '../src/daten/pflanzen.json';

const nachweise = bilder as Record<string, { datei: string; titel: string; autor: string; lizenz: string; seite: string }>;
const ids = new Set(daten.pflanzen.map((p) => p.id));
const quellen = readFileSync('public/bilder/QUELLEN.md', 'utf8');

describe('Pflanzenfotos', () => {
  it('gehören zu Pflanzen aus der Datenbank', () => {
    for (const id of Object.keys(nachweise)) expect(ids.has(id), id).toBe(true);
  });
  it('liegen als Datei vor und stammen von Wikimedia Commons', () => {
    for (const [id, b] of Object.entries(nachweise)) {
      expect(existsSync(`public/bilder/pflanzen/${b.datei}`), id).toBe(true);
      expect(b.seite, id).toMatch(/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/);
    }
  });
  it('haben eine freie Lizenz und einen Urheber', () => {
    for (const [id, b] of Object.entries(nachweise)) {
      expect(b.lizenz, id).toMatch(/^(CC0|Public domain|PD|CC BY(-SA)?( [0-9.]+)?)/i);
      expect(b.autor.trim().length, id).toBeGreaterThan(0);
    }
  });
  it('sind in QUELLEN.md nachgewiesen', () => {
    for (const b of Object.values(nachweise)) expect(quellen).toContain(`pflanzen/${b.datei}`);
  });
  it('fast jede Pflanze hat ein Foto', () => {
    expect(Object.keys(nachweise).length).toBeGreaterThanOrEqual(Math.floor(ids.size * 0.85));
  });
});
