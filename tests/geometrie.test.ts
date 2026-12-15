import { describe, it, expect } from 'vitest';
import { anwenden, bodenKalibrierung, homographie, projiziereMoebel, pxProCm, GeometrieFehler } from '../src/lib/geometrie';
import { kippRisiko, pruefeRaum, ueberlappen, type Element, type Raum } from '../src/lib/raum';

describe('pxProCm', () => {
  it('berechnet den Maßstab aus einer Referenzlinie', () => {
    // Türhöhe 200 cm = 400 px
    expect(pxProCm({ x: 10, y: 50 }, { x: 10, y: 450 }, 200)).toBeCloseTo(2);
  });
  it('wirft bei 0 oder negativem Maß', () => {
    expect(() => pxProCm({ x: 0, y: 0 }, { x: 0, y: 100 }, 0)).toThrow(GeometrieFehler);
    expect(() => pxProCm({ x: 0, y: 0 }, { x: 0, y: 100 }, -5)).toThrow(GeometrieFehler);
    expect(() => pxProCm({ x: 0, y: 0 }, { x: 0, y: 100 }, NaN)).toThrow(GeometrieFehler);
  });
  it('wirft bei zusammenfallenden Punkten', () => {
    expect(() => pxProCm({ x: 5, y: 5 }, { x: 6, y: 6 }, 100)).toThrow(GeometrieFehler);
  });
});

describe('Homographie', () => {
  const bild = [{ x: 100, y: 400 }, { x: 500, y: 400 }, { x: 420, y: 250 }, { x: 180, y: 250 }];
  it('bildet die vier Kalibrierpunkte exakt ab', () => {
    const { zuWelt } = bodenKalibrierung(bild, 200, 300);
    const w = bild.map((p) => anwenden(zuWelt, p));
    expect(w[0].x).toBeCloseTo(0); expect(w[0].y).toBeCloseTo(0);
    expect(w[1].x).toBeCloseTo(200); expect(w[1].y).toBeCloseTo(0);
    expect(w[2].x).toBeCloseTo(200); expect(w[2].y).toBeCloseTo(300);
    expect(w[3].x).toBeCloseTo(0); expect(w[3].y).toBeCloseTo(300);
  });
  it('Hin- und Rückweg ergeben denselben Punkt', () => {
    const { zuWelt, zuBild } = bodenKalibrierung(bild, 200, 300);
    const p = { x: 300, y: 330 };
    const z = anwenden(zuBild, anwenden(zuWelt, p));
    expect(z.x).toBeCloseTo(p.x, 6);
    expect(z.y).toBeCloseTo(p.y, 6);
  });
  it('wirft bei drei Punkten auf einer Linie', () => {
    expect(() => homographie([{ x: 0, y: 0 }, { x: 1, y: 1 }, { x: 2, y: 2 }, { x: 0, y: 5 }], [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }])).toThrow(GeometrieFehler);
  });
  it('Möbel weiter hinten erscheinen kleiner – nichts wird verzerrt', () => {
    const { zuWelt, zuBild } = bodenKalibrierung(bild, 200, 300);
    const vorne = projiziereMoebel(zuWelt, zuBild, anwenden(zuBild, { x: 100, y: 20 }), 80, 40, 100);
    const hinten = projiziereMoebel(zuWelt, zuBild, anwenden(zuBild, { x: 100, y: 250 }), 80, 40, 100);
    expect(hinten.pxProCm).toBeLessThan(vorne.pxProCm);
    // Seitenverhältnis Breite:Höhe bleibt 80:100
    expect(vorne.front.hoehePx / (vorne.pxProCm * 80)).toBeCloseTo(100 / 80);
  });
});

const raum: Raum = { id: 'r', name: 'Wohnzimmer', breite: 400, tiefe: 300, hoehe: 250 };
const el = (o: Partial<Element>): Element => ({
  id: 'e', katalogId: 'x', name: 'Kommode', breite: 80, tiefe: 45, hoehe: 80, x: 0, y: 0, gedreht: false, farbrolle: 'holz', ...o,
});

describe('pruefeRaum', () => {
  it('meldet nichts bei passendem, standfestem Möbel', () => {
    expect(pruefeRaum(raum, [el({})])).toEqual([]);
  });
  it('warnt, wenn ein Möbel größer als der Raum ist', () => {
    expect(pruefeRaum(raum, [el({ breite: 450 })]).some((w) => w.art === 'passt-nicht')).toBe(true);
  });
  it('warnt, wenn ein Möbel über die Wand ragt', () => {
    expect(pruefeRaum(raum, [el({ x: 350 })]).some((w) => w.art === 'passt-nicht')).toBe(true);
  });
  it('berücksichtigt Drehung', () => {
    // 80 breit, 45 tief, gedreht → 45 × 80: bei x=355 ist 355+45=400 → passt genau
    expect(pruefeRaum(raum, [el({ x: 355, gedreht: true })]).filter((w) => w.art === 'passt-nicht')).toEqual([]);
  });
  it('warnt bei zu hohem Möbel und bei Überschneidung', () => {
    const w = pruefeRaum(raum, [el({ id: 'a', hoehe: 260, tiefe: 200, breite: 200 }), el({ id: 'b', x: 40, y: 10 })]);
    expect(w.some((x) => x.art === 'zu-hoch')).toBe(true);
    expect(w.some((x) => x.art === 'kollision')).toBe(true);
  });
  it('wandmontierte Elemente kollidieren nicht mit Bodenmöbeln', () => {
    expect(ueberlappen(el({}), el({ x: 10 }))).toBe(true);
    expect(pruefeRaum(raum, [el({ id: 'a' }), el({ id: 'b', x: 10, wandmontiert: true, hoehe: 3 })]).some((w) => w.art === 'kollision')).toBe(false);
  });
  it('ungültige Raummaße → klare Meldung statt Rechenfehler', () => {
    expect(pruefeRaum({ ...raum, breite: 0 }, [el({})])).toHaveLength(1);
  });
});

describe('kippRisiko', () => {
  it('hohes, schmales Regal muss befestigt werden', () => {
    expect(kippRisiko({ breite: 80, tiefe: 30, hoehe: 180 }).stufe).toBe('befestigen');
  });
  it('niedrige Kommode ist standsicher', () => {
    expect(kippRisiko({ breite: 100, tiefe: 45, hoehe: 80 }).stufe).toBe('ok');
  });
  it('bei kletterfreudiger Katze wird strenger bewertet', () => {
    const m = { breite: 60, tiefe: 50, hoehe: 95 };
    expect(kippRisiko(m).stufe).toBe('ok');
    expect(kippRisiko(m, { anzahl: 1, jungeKatze: false, kletterfreudig: true, knabbertGern: false, seniorOderEingeschraenkt: false }).stufe).toBe('befestigen');
  });
  it('Wandmontage bekommt einen Montagehinweis', () => {
    expect(kippRisiko({ breite: 40, tiefe: 25, hoehe: 3, wandmontiert: true }).stufe).toBe('montage');
  });
});

describe('kippRisiko – Pflanzen', () => {
  it('große Pflanze → Hinweis auf schweren Übertopf, kleine ist ok', () => {
    expect(kippRisiko({ breite: 35, tiefe: 35, hoehe: 120, art: 'pflanze' }).text).toMatch(/Übertopf/);
    expect(kippRisiko({ breite: 15, tiefe: 15, hoehe: 30, art: 'pflanze' }).stufe).toBe('ok');
  });
});

describe('kippRisiko – breite, niedrige Möbel', () => {
  it('Sessel (80 × 80 × 90) gilt auch bei kletterfreudiger Katze als standsicher', () => {
    expect(kippRisiko({ breite: 80, tiefe: 80, hoehe: 90 }, { anzahl: 1, jungeKatze: true, kletterfreudig: true, knabbertGern: false, seniorOderEingeschraenkt: false }).stufe).toBe('ok');
  });
});

describe('Teppiche', () => {
  it('ein Teppich unter dem Sofa ist keine Kollision', () => {
    const w = pruefeRaum(raum, [el({ id: 't', hoehe: 1, breite: 200, tiefe: 140 }), el({ id: 's', x: 20, y: 20 })]);
    expect(w.some((x) => x.art === 'kollision')).toBe(false);
  });
});
