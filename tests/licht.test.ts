import { describe, it, expect } from 'vitest';
import { bestimmeLicht, helligkeitAusPixeln } from '../src/lib/licht';

function bild(grau: number, n = 100): Uint8ClampedArray {
  const a = new Uint8ClampedArray(n * 4);
  for (let i = 0; i < n; i++) a.set([grau, grau, grau, 255], i * 4);
  return a;
}

describe('helligkeitAusPixeln', () => {
  it('liefert 0 für schwarz und 1 für weiß', () => {
    expect(helligkeitAusPixeln(bild(0))).toBeCloseTo(0);
    expect(helligkeitAusPixeln(bild(255))).toBeCloseTo(1);
  });
  it('liefert 0 bei leerem Bild statt NaN', () => {
    expect(helligkeitAusPixeln(new Uint8ClampedArray(0))).toBe(0);
  });
});

describe('bestimmeLicht', () => {
  it('Nordfenster, dunkles Foto, weit weg → schattig', () => {
    expect(bestimmeLicht({ helligkeit: 0.15, richtung: 'N', tageszeit: 'mittag', abstand: 'weit' }).stufe).toBe('schattig');
  });
  it('Südfenster, helles Foto mittags, direkt am Fenster → hell', () => {
    expect(bestimmeLicht({ helligkeit: 0.7, richtung: 'S', tageszeit: 'mittag', abstand: 'nah' }).stufe).toBe('hell');
  });
  it('Ostfenster, mittleres Foto, 1–2 m → halbschattig', () => {
    expect(bestimmeLicht({ helligkeit: 0.4, richtung: 'O', tageszeit: 'vormittag', abstand: 'mittel' }).stufe).toBe('halbschattig');
  });
  it('ein abends dunkles Foto wird hochkorrigiert', () => {
    const abends = bestimmeLicht({ helligkeit: 0.25, richtung: 'S', tageszeit: 'abend', abstand: 'nah' });
    const mittags = bestimmeLicht({ helligkeit: 0.25, richtung: 'S', tageszeit: 'mittag', abstand: 'nah' });
    expect(abends.punkte).toBeGreaterThan(mittags.punkte);
  });
  it('ohne Fenster ist es immer schattig', () => {
    expect(bestimmeLicht({ helligkeit: 0.9, richtung: 'keins', tageszeit: 'mittag', abstand: 'nah' }).stufe).toBe('schattig');
  });
  it('ohne Foto (Helligkeit unbekannt) wird nur aus Richtung und Abstand geschätzt', () => {
    expect(bestimmeLicht({ helligkeit: null, richtung: 'S', tageszeit: 'mittag', abstand: 'nah' }).stufe).toBe('hell');
    expect(bestimmeLicht({ helligkeit: null, richtung: 'N', tageszeit: 'mittag', abstand: 'weit' }).stufe).toBe('schattig');
  });
});
