/**
 * Lichtschätzung aus Foto-Helligkeit + Fensterrichtung + Tageszeit + Abstand.
 * Ergebnis ist bewusst grob (drei Stufen): Kameras regeln die Belichtung automatisch,
 * deshalb zeigt ein Foto das Licht nur ungefähr.
 */
import type { Lichtstufe } from '../typen';

export type Richtung = 'N' | 'NO' | 'O' | 'SO' | 'S' | 'SW' | 'W' | 'NW' | 'keins';
export type Tageszeit = 'morgen' | 'vormittag' | 'mittag' | 'nachmittag' | 'abend';
export type Abstand = 'nah' | 'mittel' | 'weit';

export const RICHTUNGEN: { wert: Richtung; text: string }[] = [
  { wert: 'S', text: 'Süden' },
  { wert: 'SW', text: 'Südwesten' },
  { wert: 'SO', text: 'Südosten' },
  { wert: 'W', text: 'Westen' },
  { wert: 'O', text: 'Osten' },
  { wert: 'NW', text: 'Nordwesten' },
  { wert: 'NO', text: 'Nordosten' },
  { wert: 'N', text: 'Norden' },
  { wert: 'keins', text: 'Kein Fenster im Raum' },
];

export const TAGESZEITEN: { wert: Tageszeit; text: string }[] = [
  { wert: 'morgen', text: 'Früh morgens (vor 9 Uhr)' },
  { wert: 'vormittag', text: 'Vormittag (9–11 Uhr)' },
  { wert: 'mittag', text: 'Mittag (11–15 Uhr)' },
  { wert: 'nachmittag', text: 'Nachmittag (15–18 Uhr)' },
  { wert: 'abend', text: 'Abends / Dämmerung' },
];

export const ABSTAENDE: { wert: Abstand; text: string }[] = [
  { wert: 'nah', text: 'Direkt am Fenster (unter 1 m)' },
  { wert: 'mittel', text: '1–2 m vom Fenster' },
  { wert: 'weit', text: 'Mehr als 2 m vom Fenster' },
];

/** Punkte nach Himmelsrichtung (Nordhalbkugel, z. B. Österreich). */
const RICHTUNG_PUNKTE: Record<Richtung, number> = {
  S: 3, SW: 3, SO: 2.5, W: 2.5, O: 2, NW: 1.5, NO: 1, N: 1, keins: -99,
};
/** Wie viel Tageslicht zur Aufnahmezeit typischerweise da ist (1 = Maximum). */
const TAGESZEIT_FAKTOR: Record<Tageszeit, number> = {
  morgen: 0.6, vormittag: 0.85, mittag: 1, nachmittag: 0.85, abend: 0.45,
};
const ABSTAND_ABZUG: Record<Abstand, number> = { nah: 0, mittel: 1, weit: 2 };

/** Mittlere relative Luminanz (0..1) aus RGBA-Pixeln. */
export function helligkeitAusPixeln(rgba: Uint8ClampedArray): number {
  const n = Math.floor(rgba.length / 4);
  if (n === 0) return 0;
  let summe = 0;
  for (let i = 0; i < n; i++) {
    const r = rgba[i * 4], g = rgba[i * 4 + 1], b = rgba[i * 4 + 2];
    summe += (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  }
  return summe / n;
}

/** Liest ein Bild ein und misst die Helligkeit auf einer verkleinerten Kopie. */
export async function fotoHelligkeit(bild: HTMLImageElement): Promise<number> {
  const max = 160;
  const s = Math.min(1, max / Math.max(bild.naturalWidth, bild.naturalHeight));
  const w = Math.max(1, Math.round(bild.naturalWidth * s));
  const h = Math.max(1, Math.round(bild.naturalHeight * s));
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  if (!ctx) return 0;
  ctx.drawImage(bild, 0, 0, w, h);
  return helligkeitAusPixeln(ctx.getImageData(0, 0, w, h).data);
}

export interface LichtEingabe {
  /** 0..1 oder null, wenn kein Foto vorhanden */
  helligkeit: number | null;
  richtung: Richtung;
  tageszeit: Tageszeit;
  abstand: Abstand;
  /** Anteil der erkannten Fensterfläche am Foto (0..1), optional aus der KI-Erkennung */
  fensterAnteil?: number;
}

export interface LichtErgebnis {
  stufe: Lichtstufe;
  punkte: number;
  begruendung: string[];
}

export function bestimmeLicht(e: LichtEingabe): LichtErgebnis {
  const begruendung: string[] = [];
  if (e.richtung === 'keins') {
    return { stufe: 'schattig', punkte: 0, begruendung: ['Ohne Fenster reicht das Licht für keine Pflanze dauerhaft – nur mit Pflanzenlampe.'] };
  }
  let punkte = RICHTUNG_PUNKTE[e.richtung];
  begruendung.push(`Fensterrichtung: ${RICHTUNGEN.find((r) => r.wert === e.richtung)?.text} (+${punkte})`);

  if (e.helligkeit !== null && Number.isFinite(e.helligkeit)) {
    const korrigiert = Math.min(1, e.helligkeit / TAGESZEIT_FAKTOR[e.tageszeit]);
    const fp = korrigiert < 0.25 ? 0 : korrigiert < 0.45 ? 1 : 2;
    punkte += fp;
    begruendung.push(
      `Foto-Helligkeit ${Math.round(e.helligkeit * 100)} %, auf die Tageszeit umgerechnet ${Math.round(korrigiert * 100)} % (+${fp})`,
    );
  } else {
    punkte += 1;
    begruendung.push('Kein Foto – mittlere Helligkeit angenommen (+1)');
  }
  if (e.fensterAnteil && e.fensterAnteil > 0.15) {
    punkte += 0.5;
    begruendung.push('Große Fensterfläche im Foto erkannt (+0,5)');
  }
  const abzug = ABSTAND_ABZUG[e.abstand];
  punkte -= abzug;
  if (abzug) begruendung.push(`Abstand zum Fenster (−${abzug})`);

  const stufe: Lichtstufe = punkte >= 4 ? 'hell' : punkte >= 2 ? 'halbschattig' : 'schattig';
  return { stufe, punkte, begruendung };
}

export const LICHT_TEXT: Record<Lichtstufe, string> = {
  hell: 'Hell – viel Tageslicht, teils Sonne',
  halbschattig: 'Halbschattig – hell, aber kaum direkte Sonne',
  schattig: 'Schattig – wenig Tageslicht',
};
