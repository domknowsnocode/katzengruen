/** Export/Import aller Nutzerdaten als eine JSON-Datei (reine Funktionen, getestet). */
import { validierePflanzendatei } from '../sicherheit/pflanzen';
import type { StoreName } from './speicher';

export interface Exportdatei {
  app: 'katzengruen';
  version: 1;
  exportiert: string;
  daten: Record<StoreName, Record<string, unknown>>;
}

export function baueExport(daten: Record<StoreName, Record<string, unknown>>, jetzt = new Date()): Exportdatei {
  return { app: 'katzengruen', version: 1, exportiert: jetzt.toISOString(), daten };
}

export type ImportErgebnis = { ok: true; daten: Exportdatei['daten'] } | { ok: false; fehler: string };

export function pruefeImport(text: string): ImportErgebnis {
  let roh: unknown;
  try {
    roh = JSON.parse(text);
  } catch {
    return { ok: false, fehler: 'Die Datei ist keine gültige JSON-Datei.' };
  }
  const e = roh as Partial<Exportdatei>;
  if (!e || e.app !== 'katzengruen') return { ok: false, fehler: 'Das ist keine Katzengrün-Sicherung.' };
  if (e.version !== 1) return { ok: false, fehler: `Unbekannte Version der Sicherung (${String(e.version)}).` };
  const d = e.daten as Record<string, unknown> | undefined;
  if (!d || typeof d !== 'object') return { ok: false, fehler: 'Die Sicherung enthält keine Daten.' };
  const daten = {
    einstellungen: objektOderLeer(d.einstellungen),
    pflanzen: objektOderLeer(d.pflanzen),
    raeume: objektOderLeer(d.raeume),
  };
  const fehler = validierePflanzendatei(Object.values(daten.pflanzen));
  if (fehler.length) return { ok: false, fehler: `Eigene Pflanzen fehlerhaft: ${fehler.slice(0, 3).join('; ')}` };
  return { ok: true, daten };
}

function objektOderLeer(x: unknown): Record<string, unknown> {
  return x && typeof x === 'object' && !Array.isArray(x) ? (x as Record<string, unknown>) : {};
}
