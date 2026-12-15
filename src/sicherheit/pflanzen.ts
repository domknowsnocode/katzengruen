/**
 * Zentrale Katzensicherheits-Prüfung. JEDE Vorschlagsliste muss hier durch.
 * Regel: Nur "ungiftig" + Quelle einer ANERKANNTEN tiermedizinischen Stelle (src/daten/quellen.json)
 * + Status "geprueft" ist vorschlagbar. Bei Widerspruch zwischen Quellen gilt die strengere Einstufung.
 * Alles andere – auch fehlende oder falsch geschriebene Werte – gilt als NICHT sicher.
 */
import type { Pflanze } from '../typen';
import quellenDatei from '../daten/quellen.json';

export const ANERKANNTE_QUELLEN = quellenDatei.quellen;

/** true, wenn die URL zu einer anerkannten tiermedizinischen Quelle gehört (Domain oder Subdomain, nur https). */
export function istAnerkannteQuelle(url: string): boolean {
  try {
    const u = new URL(url);
    if (u.protocol !== 'https:') return false;
    const host = u.hostname.toLowerCase();
    return ANERKANNTE_QUELLEN.some((q) => host === q.domain || host.endsWith('.' + q.domain));
  } catch {
    return false;
  }
}

const LICHT = new Set(['hell', 'halbschattig', 'schattig']);
const PFLEGE = new Set(['gering', 'mittel', 'hoch']);
const EINSTUFUNG = new Set(['ungiftig', 'giftig', 'unklar']);

function hatGueltigeQuelle(p: Pflanze): boolean {
  const q = p.quelle;
  if (!q || typeof q !== 'object') return false;
  if (typeof q.name !== 'string' || q.name.trim() === '') return false;
  if (typeof q.geprueft !== 'string' || q.geprueft.trim() === '') return false;
  if (typeof q.url !== 'string') return false;
  try {
    const u = new URL(q.url);
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
}

export function istVorschlagbar(p: Pflanze): boolean {
  if (!p || typeof p !== 'object') return false;
  return (
    p.katzensicher === 'ungiftig' && p.status === 'geprueft' && hatGueltigeQuelle(p) && istAnerkannteQuelle(p.quelle!.url)
  );
}

export function sichereVorschlaege(pflanzen: readonly Pflanze[]): Pflanze[] {
  return pflanzen.filter(istVorschlagbar);
}

export type SicherheitsStufe = 'sicher' | 'giftig' | 'unsicher';

export function sicherheitsStatus(p: Pflanze): { stufe: SicherheitsStufe; text: string } {
  if (istVorschlagbar(p)) return { stufe: 'sicher', text: 'Ungiftig für Katzen (laut Quelle)' };
  if (p?.katzensicher === 'giftig') return { stufe: 'giftig', text: 'GIFTIG für Katzen' };
  if (p?.status === 'ungeprueft') return { stufe: 'unsicher', text: 'Ungeprüft – gilt als nicht sicher' };
  return { stufe: 'unsicher', text: 'Einstufung unklar – gilt als nicht sicher' };
}

const FUELLWOERTER = new Set(['echte', 'echter', 'spp', 'syn', 'var', 'vera', 'baum', 'pflanze']);

function woerter(text: string): string[] {
  return text
    .toLowerCase()
    .normalize('NFC')
    .split(/[^a-zäöüß]+/)
    .filter((w) => w.length >= 4 && !FUELLWOERTER.has(w));
}

/**
 * Sucht eine giftige Pflanze aus der Datenbank, deren Name (deutsch oder botanisch)
 * als ganzes Wort im eingegebenen Namen vorkommt. "Grünlilie" löst daher keine
 * Lilien-Warnung aus, "Lilie im Topf" schon.
 */
export function findeGiftigenNamensvetter(name: string, db: readonly Pflanze[]): Pflanze | undefined {
  const eingabe = new Set(woerter(name ?? ''));
  if (eingabe.size === 0) return undefined;
  return db.find(
    (p) => p.katzensicher === 'giftig' && woerter(`${p.name} ${p.botanisch}`).some((w) => eingabe.has(w)),
  );
}

/** Prüft eine Pflanzenliste (Datenbankdatei oder Import) und liefert Fehlermeldungen. */
export function validierePflanzendatei(liste: unknown[]): string[] {
  const fehler: string[] = [];
  if (!Array.isArray(liste)) return ['Pflanzenliste ist keine Liste'];
  liste.forEach((roh, i) => {
    const wo = `Pflanze ${i + 1}`;
    if (!roh || typeof roh !== 'object') {
      fehler.push(`${wo}: kein Objekt`);
      return;
    }
    const p = roh as Record<string, unknown>;
    const id = typeof p.id === 'string' ? p.id : wo;
    if (typeof p.id !== 'string' || !p.id) fehler.push(`${wo}: id fehlt`);
    if (typeof p.name !== 'string' || !p.name) fehler.push(`${id}: name fehlt`);
    if (typeof p.botanisch !== 'string') fehler.push(`${id}: botanisch fehlt`);
    if (!EINSTUFUNG.has(p.katzensicher as string)) fehler.push(`${id}: katzensicher ungültig (${String(p.katzensicher)})`);
    if (p.status !== 'geprueft' && p.status !== 'ungeprueft') fehler.push(`${id}: status ungültig`);
    if (!Array.isArray(p.licht) || p.licht.length === 0 || !p.licht.every((l) => LICHT.has(l as string)))
      fehler.push(`${id}: licht ungültig`);
    const g = p.giessintervallTage as { min?: unknown; max?: unknown } | undefined;
    if (!g || typeof g.min !== 'number' || typeof g.max !== 'number' || g.min < 1 || g.max < g.min)
      fehler.push(`${id}: giessintervallTage ungültig`);
    if (!PFLEGE.has(p.pflege as string)) fehler.push(`${id}: pflege ungültig`);
    if (p.katzensicher === 'ungiftig' && p.status === 'geprueft' && !hatGueltigeQuelle(p as unknown as Pflanze))
      fehler.push(`${id}: als ungiftig geprüft, aber ohne gültige Quelle`);
  });
  return fehler;
}

/** Neue eigene Pflanze: immer "ungeprüft" und "unklar", ohne Quelle → nie vorschlagbar. */
export function neueEigenePflanze(
  eingabe: Pick<Pflanze, 'name' | 'botanisch' | 'licht' | 'giessintervallTage' | 'pflege'> & { foto?: string },
  id: string,
): Pflanze {
  return {
    id,
    name: eingabe.name.trim(),
    botanisch: eingabe.botanisch.trim(),
    katzensicher: 'unklar',
    quelle: null,
    status: 'ungeprueft',
    licht: eingabe.licht,
    giessintervallTage: eingabe.giessintervallTage,
    pflege: eingabe.pflege,
    foto: eingabe.foto,
    eigene: true,
  };
}

export type Bestaetigung =
  | { ok: true; pflanze: Pflanze }
  | { ok: false; fehler: string };

/**
 * Bestätigt die Katzensicherheit einer eigenen Pflanze anhand einer Quelle.
 * "ungiftig" wird verweigert, wenn der Name zu einer giftigen Datenbank-Pflanze passt.
 */
export function bestaetigeSicherheit(
  p: Pflanze,
  angabe: { einstufung: 'ungiftig' | 'giftig'; quelleName: string; url: string; heute?: string },
  db: readonly Pflanze[],
): Bestaetigung {
  const url = angabe.url.trim();
  let gueltig = false;
  try {
    gueltig = ['https:', 'http:'].includes(new URL(url).protocol);
  } catch {
    gueltig = false;
  }
  if (!gueltig) return { ok: false, fehler: 'Bitte einen vollständigen Link zur Quelle angeben (beginnt mit https://).' };
  if (!angabe.quelleName.trim()) return { ok: false, fehler: 'Bitte den Namen der Quelle angeben (z. B. ASPCA).' };
  if (angabe.einstufung === 'ungiftig') {
    if (!istAnerkannteQuelle(url))
      return {
        ok: false,
        fehler: `„Ungiftig“ zählt nur mit einem Link zu einer anerkannten tiermedizinischen Quelle: ${ANERKANNTE_QUELLEN.map((q) => q.name).join(', ')}.`,
      };
    const vetter = findeGiftigenNamensvetter(`${p.name} ${p.botanisch}`, db);
    if (vetter)
      return {
        ok: false,
        fehler: `Der Name passt zu „${vetter.name}“, die laut ASPCA giftig ist. Aus Sicherheitsgründen kann diese Pflanze nicht als ungiftig bestätigt werden.`,
      };
  }
  const warnung =
    angabe.einstufung === 'giftig'
      ? 'Laut deiner Quelle giftig für Katzen. Bei Verdacht auf Knabbern sofort Tierarzt kontaktieren.'
      : undefined;
  return {
    ok: true,
    pflanze: {
      ...p,
      katzensicher: angabe.einstufung,
      status: 'geprueft',
      quelle: { name: angabe.quelleName.trim(), url, geprueft: angabe.heute ?? new Date().toISOString().slice(0, 10) },
      warnung,
    },
  };
}
