/** Raum, Möbel-Platzierung, Kollisionen und Kippsicherheit. Reine Funktionen (getestet). */
import type { Katzenprofil } from '../typen';

export interface Masse {
  breite: number; // cm
  tiefe: number; // cm
  hoehe: number; // cm
}

export interface Element extends Masse {
  id: string;
  /** Katalog-ID (moebel.json) oder pflanze:<id> */
  katalogId: string;
  name: string;
  /** Position im Grundriss (linke hintere Ecke, cm ab Raumecke oben links) */
  x: number;
  y: number;
  gedreht: boolean;
  wandmontiert?: boolean;
  farbrolle: Farbrolle;
  art?: 'moebel' | 'pflanze';
}

export type Farbrolle = 'holz' | 'textil' | 'akzent' | 'neutral' | 'pflanze' | 'metall';

export interface Raum extends Masse {
  id: string;
  name: string;
}

/** Grundfläche im Grundriss (bei Drehung um 90° sind Breite und Tiefe vertauscht). */
export function grundflaeche(e: Element) {
  return e.gedreht ? { b: e.tiefe, t: e.breite } : { b: e.breite, t: e.tiefe };
}

export type Warnung = { elementId?: string; art: 'passt-nicht' | 'kollision' | 'zu-hoch' | 'kippen' | 'gang'; text: string };

export function pruefeRaum(raum: Raum, elemente: Element[], profil?: Katzenprofil): Warnung[] {
  const w: Warnung[] = [];
  if (!(raum.breite > 0 && raum.tiefe > 0 && raum.hoehe > 0)) return [{ art: 'passt-nicht', text: 'Bitte gültige Raummaße eingeben.' }];
  for (const e of elemente) {
    const { b, t } = grundflaeche(e);
    if (b > raum.breite || t > raum.tiefe)
      w.push({ elementId: e.id, art: 'passt-nicht', text: `${e.name} (${b} × ${t} cm) ist größer als der Raum (${raum.breite} × ${raum.tiefe} cm).` });
    else if (e.x < 0 || e.y < 0 || e.x + b > raum.breite + 0.01 || e.y + t > raum.tiefe + 0.01)
      w.push({ elementId: e.id, art: 'passt-nicht', text: `${e.name} ragt über die Raumgrenze hinaus.` });
    if (e.hoehe > raum.hoehe) w.push({ elementId: e.id, art: 'zu-hoch', text: `${e.name} ist mit ${e.hoehe} cm höher als der Raum (${raum.hoehe} cm).` });
    const k = kippRisiko(e, profil);
    if (k.stufe !== 'ok') w.push({ elementId: e.id, art: 'kippen', text: `${e.name}: ${k.text}` });
  }
  for (let i = 0; i < elemente.length; i++)
    for (let j = i + 1; j < elemente.length; j++)
      if (stehtImWeg(elemente[i]) && stehtImWeg(elemente[j]) && ueberlappen(elemente[i], elemente[j]))
        w.push({ elementId: elemente[j].id, art: 'kollision', text: `${elemente[i].name} und ${elemente[j].name} überschneiden sich.` });
  return w;
}

export function ueberlappen(a: Element, b: Element): boolean {
  const ga = grundflaeche(a), gb = grundflaeche(b);
  const eps = 0.5;
  return a.x + ga.b > b.x + eps && b.x + gb.b > a.x + eps && a.y + ga.t > b.y + eps && b.y + gb.t > a.y + eps;
}

export function kippRisiko(
  m: Masse & { wandmontiert?: boolean; name?: string; art?: 'moebel' | 'pflanze' },
  profil?: Katzenprofil,
): { stufe: 'ok' | 'befestigen' | 'montage'; text: string } {
  if (m.wandmontiert)
    return {
      stufe: 'montage',
      text: 'Wandmontage mit passenden Dübeln; auf das Sprunggewicht der Katze auslegen (mind. 15 kg pro Brett) und regelmäßig nachziehen.',
    };
  if (m.art === 'pflanze')
    return m.hoehe >= 80
      ? { stufe: 'befestigen', text: 'Große Pflanze: schweren, breiten Übertopf (Keramik/Beton) verwenden, damit die Katze sie nicht umwirft.' }
      : { stufe: 'ok', text: 'Schweren Topf verwenden.' };
  const streng = !!profil && (profil.jungeKatze || profil.kletterfreudig);
  const verhaeltnis = m.hoehe / Math.max(1, Math.min(m.tiefe, m.breite));
  const grenzeVerhaeltnis = streng ? 1.5 : 2;
  const grenzeHoehe = streng ? 90 : 120;
  if (verhaeltnis > grenzeVerhaeltnis || (m.hoehe >= grenzeHoehe && verhaeltnis > 1.2))
    return {
      stufe: 'befestigen',
      text: `Kippgefahr (Höhe ${m.hoehe} cm bei ${Math.min(m.tiefe, m.breite)} cm Standfläche) – unbedingt mit Kippschutz an der Wand befestigen.`,
    };
  return { stufe: 'ok', text: 'Standsicher.' };
}

/** Rastet einen Wert auf ein Raster (cm) ein. */
export function einrasten(wert: number, raster = 5): number {
  return Math.round(wert / raster) * raster;
}

/** Wandmontierte Elemente und flache Teppiche (≤ 2 cm) blockieren keine Stellfläche. */
export function stehtImWeg(e: Element): boolean {
  return !e.wandmontiert && e.hoehe > 2;
}
