import { describe, it, expect } from 'vitest';
import daten from '../src/daten/pflanzen.json';
import aspca from './daten/aspca-katzen-2026-12-15.json';
import {
  istVorschlagbar,
  sichereVorschlaege,
  findeGiftigenNamensvetter,
  validierePflanzendatei,
  sicherheitsStatus,
  istAnerkannteQuelle,
} from '../src/sicherheit/pflanzen';
import type { Pflanze } from '../src/typen';

const db = daten.pflanzen as Pflanze[];

const basis: Pflanze = {
  id: 'test',
  name: 'Test',
  botanisch: 'Testus testus',
  katzensicher: 'ungiftig',
  quelle: { name: 'ASPCA', url: 'https://www.aspca.org/x', geprueft: '2026-12-15' },
  status: 'geprueft',
  licht: ['hell'],
  giessintervallTage: { min: 3, max: 5 },
  pflege: 'gering',
};

describe('istVorschlagbar', () => {
  it('akzeptiert eine geprüfte, ungiftige Pflanze mit Quelle', () => {
    expect(istVorschlagbar(basis)).toBe(true);
  });
  it.each([
    ['giftig', { katzensicher: 'giftig' }],
    ['unklar', { katzensicher: 'unklar' }],
    ['Tippfehler im Wert', { katzensicher: 'Ungiftig' }],
    ['fehlende Einstufung', { katzensicher: undefined }],
    ['ungeprüft', { status: 'ungeprueft' }],
    ['fehlender Status', { status: undefined }],
    ['keine Quelle', { quelle: null }],
    ['Quelle ohne URL', { quelle: { name: 'ASPCA', url: '', geprueft: '2026-12-15' } }],
    ['Quelle mit Nicht-HTTP-URL', { quelle: { name: 'x', url: 'javascript:alert(1)', geprueft: '2026-12-15' } }],
    ['nicht anerkannte Quelle (Blog)', { quelle: { name: 'Blog', url: 'https://mein-pflanzenblog.de/x', geprueft: '2026-12-15' } }],
    ['Domain, die nur so ähnlich heißt', { quelle: { name: 'x', url: 'https://fake-aspca.org/x', geprueft: '2026-12-15' } }],
    ['anerkannte Domain nur über http', { quelle: { name: 'x', url: 'http://www.aspca.org/x', geprueft: '2026-12-15' } }],
    ['Quelle ohne Prüfdatum', { quelle: { name: 'ASPCA', url: 'https://aspca.org', geprueft: '' } }],
  ])('lehnt ab: %s', (_, aenderung) => {
    expect(istVorschlagbar({ ...basis, ...(aenderung as object) } as Pflanze)).toBe(false);
  });
  it('lehnt null, undefined und Nicht-Objekte ab', () => {
    expect(istVorschlagbar(null as unknown as Pflanze)).toBe(false);
    expect(istVorschlagbar(undefined as unknown as Pflanze)).toBe(false);
    expect(istVorschlagbar('ungiftig' as unknown as Pflanze)).toBe(false);
  });
});

describe('sichereVorschlaege', () => {
  it('liefert nie eine giftige, unklare oder ungeprüfte Pflanze – für die ganze Datenbank', () => {
    const vorschlaege = sichereVorschlaege(db);
    expect(vorschlaege.length).toBeGreaterThan(30);
    for (const p of vorschlaege) {
      expect(p.katzensicher).toBe('ungiftig');
      expect(p.status).toBe('geprueft');
      expect(p.quelle?.url).toMatch(/^https:\/\//);
    }
    for (const p of db.filter((x) => x.katzensicher !== 'ungiftig')) {
      expect(vorschlaege).not.toContain(p);
    }
  });
  it('filtert eine ungeprüfte eigene Pflanze heraus, auch wenn sie "ungiftig" behauptet', () => {
    const eigene: Pflanze = { ...basis, id: 'eigen', eigene: true, status: 'ungeprueft' };
    expect(sichereVorschlaege([eigene])).toEqual([]);
  });
});

describe('Pflanzendatenbank', () => {
  it('ist gültig', () => {
    expect(validierePflanzendatei(daten.pflanzen)).toEqual([]);
  });
  it('hat eindeutige IDs', () => {
    const ids = db.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
  it('stimmt mit dem ASPCA-Schnappschuss überein (oder ist strenger)', () => {
    const eintraege = aspca.eintraege as Record<string, { einstufung: string; botanisch: string }>;
    for (const p of db) {
      const m = p.quelle!.url.match(/toxic-and-non-toxic-plants\/([a-z0-9-]+)$/);
      if (m) {
        const eintrag = eintraege[m[1]];
        expect(eintrag, `${p.id}: ${m[1]} fehlt im Schnappschuss`).toBeDefined();
        // strengere Einstufung gewinnt: "giftig" ist immer erlaubt
        if (p.katzensicher !== 'giftig') expect(p.katzensicher, p.id).toBe(eintrag.einstufung);
        continue;
      }
      // Nicht bei der ASPCA gelistet: "ungiftig" nur mit anerkannter Zweitquelle
      if (p.katzensicher === 'ungiftig') expect(istAnerkannteQuelle(p.quelle!.url), p.id).toBe(true);
      // Ist die Pflanze bei der ASPCA als giftig gelistet (botanischer Name), darf keine Zweitquelle sie freigeben
      const gattung = p.botanisch.split(/[ /]/)[0].toLowerCase();
      const aspcaGiftig = Object.values(eintraege).some(
        (e) => e.einstufung === 'giftig' && e.botanisch.toLowerCase().split(/[ ,]/)[0] === gattung,
      );
      if (aspcaGiftig) expect(p.katzensicher, p.id).not.toBe('ungiftig');
    }
  });
  it('Katzenminze bleibt giftig (ASPCA), Katzengras ist über Zweitquelle freigegeben', () => {
    expect(istVorschlagbar(db.find((p) => p.id === 'katzenminze')!)).toBe(false);
    expect(istVorschlagbar(db.find((p) => p.id === 'katzengras')!)).toBe(true);
  });
  it('giftige und unklare Pflanzen tragen eine Warnung', () => {
    for (const p of db.filter((x) => x.katzensicher !== 'ungiftig')) {
      expect(p.warnung, p.id).toBeTruthy();
    }
  });
});

describe('validierePflanzendatei', () => {
  it('meldet fehlende und falsche Felder', () => {
    const fehler = validierePflanzendatei([{ id: 'x', katzensicher: 'vielleicht' }, 42]);
    expect(fehler.length).toBeGreaterThan(2);
  });
});

describe('findeGiftigenNamensvetter', () => {
  it('erkennt giftige Pflanzen am deutschen oder botanischen Namen', () => {
    expect(findeGiftigenNamensvetter('meine Monstera', db)?.id).toBe('monstera');
    expect(findeGiftigenNamensvetter('Epipremnum aureum', db)?.id).toBe('efeutute');
    expect(findeGiftigenNamensvetter('Lilie im Topf', db)?.id).toBe('lilie');
    expect(findeGiftigenNamensvetter('efeutute', db)?.id).toBe('efeutute');
  });
  it('meldet keine Warnung für eindeutig ungiftige Namen', () => {
    expect(findeGiftigenNamensvetter('Grünlilie', db)).toBeUndefined();
    expect(findeGiftigenNamensvetter('Basilikum', db)).toBeUndefined();
  });
});

describe('sicherheitsStatus', () => {
  it('liefert für jede Einstufung einen verständlichen Text', () => {
    expect(sicherheitsStatus(basis).stufe).toBe('sicher');
    expect(sicherheitsStatus({ ...basis, katzensicher: 'giftig' }).stufe).toBe('giftig');
    expect(sicherheitsStatus({ ...basis, katzensicher: 'unklar' }).stufe).toBe('unsicher');
    expect(sicherheitsStatus({ ...basis, status: 'ungeprueft' }).stufe).toBe('unsicher');
  });
});
