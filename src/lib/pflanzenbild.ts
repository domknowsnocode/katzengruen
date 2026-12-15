import type { Pflanze } from '../typen';
import bilder from '../daten/pflanzenbilder.json';

export interface Bildnachweis {
  datei: string;
  titel: string;
  autor: string;
  lizenz: string;
  lizenzUrl: string;
  seite: string;
}

export const PFLANZENBILDER = bilder as Record<string, Bildnachweis>;

/** Foto einer Pflanze: eigenes Foto (nur lokal) oder Wikimedia-Commons-Bild mit Nachweis. */
export function pflanzenBild(p: Pflanze): { src: string; nachweis?: Bildnachweis } | null {
  if (p.foto) return { src: p.foto };
  const b = p.eigene ? undefined : PFLANZENBILDER[p.id];
  if (!b) return null;
  return { src: `${import.meta.env.BASE_URL}bilder/pflanzen/${b.datei}`, nachweis: b };
}
