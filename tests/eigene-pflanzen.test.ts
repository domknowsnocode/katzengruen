import { describe, it, expect } from 'vitest';
import daten from '../src/daten/pflanzen.json';
import { neueEigenePflanze, bestaetigeSicherheit, sichereVorschlaege, istVorschlagbar } from '../src/sicherheit/pflanzen';
import type { Pflanze } from '../src/typen';

const db = daten.pflanzen as Pflanze[];
const eingabe = { name: 'Meine Pflanze', botanisch: '', licht: ['hell' as const], giessintervallTage: { min: 3, max: 5 }, pflege: 'gering' as const };

describe('Eigene Pflanzen', () => {
  it('neue Pflanzen sind ungeprüft und erscheinen nicht in Vorschlägen', () => {
    const p = neueEigenePflanze(eingabe, 'e1');
    expect(p.status).toBe('ungeprueft');
    expect(p.katzensicher).toBe('unklar');
    expect(sichereVorschlaege([p])).toEqual([]);
  });
  it('wird nach Bestätigung mit Quelle vorschlagbar', () => {
    const r = bestaetigeSicherheit(neueEigenePflanze(eingabe, 'e1'), { einstufung: 'ungiftig', quelleName: 'ASPCA', url: 'https://www.aspca.org/x' }, db);
    expect(r.ok).toBe(true);
    if (r.ok) expect(istVorschlagbar(r.pflanze)).toBe(true);
  });
  it('verweigert Bestätigung ohne gültigen Link oder Quellnamen', () => {
    const p = neueEigenePflanze(eingabe, 'e1');
    expect(bestaetigeSicherheit(p, { einstufung: 'ungiftig', quelleName: 'ASPCA', url: 'aspca.org' }, db).ok).toBe(false);
    expect(bestaetigeSicherheit(p, { einstufung: 'ungiftig', quelleName: 'ASPCA', url: '' }, db).ok).toBe(false);
    expect(bestaetigeSicherheit(p, { einstufung: 'ungiftig', quelleName: ' ', url: 'https://x.org' }, db).ok).toBe(false);
  });
  it('verweigert "ungiftig" mit nicht anerkannter Quelle', () => {
    const r = bestaetigeSicherheit(neueEigenePflanze(eingabe, 'e1'), { einstufung: 'ungiftig', quelleName: 'Blog', url: 'https://example.org' }, db);
    expect(r.ok).toBe(false);
  });
  it('akzeptiert eine Zweitquelle von der Liste (z. B. Texas A&M)', () => {
    const r = bestaetigeSicherheit(neueEigenePflanze(eingabe, 'e1'), { einstufung: 'ungiftig', quelleName: 'TAMU', url: 'https://vetmed.tamu.edu/news/x' }, db);
    expect(r.ok).toBe(true);
  });
  it('verweigert "ungiftig" für Namen giftiger Pflanzen (z. B. Monstera)', () => {
    const p = neueEigenePflanze({ ...eingabe, name: 'Monstera Thai Constellation' }, 'e2');
    const r = bestaetigeSicherheit(p, { einstufung: 'ungiftig', quelleName: 'ASPCA', url: 'https://www.aspca.org/x' }, db);
    expect(r.ok).toBe(false);
  });
  it('erlaubt "giftig" immer und setzt eine Warnung; giftige werden nie vorgeschlagen', () => {
    const p = neueEigenePflanze({ ...eingabe, name: 'Monstera' }, 'e3');
    const r = bestaetigeSicherheit(p, { einstufung: 'giftig', quelleName: 'ASPCA', url: 'https://aspca.org' }, db);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.pflanze.warnung).toBeTruthy();
      expect(istVorschlagbar(r.pflanze)).toBe(false);
    }
  });
});
