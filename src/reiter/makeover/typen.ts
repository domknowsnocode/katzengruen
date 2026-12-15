import type { Element, Raum } from '../../lib/raum';
import type { Punkt } from '../../lib/geometrie';

export interface Platzierung {
  elementId: string;
  /** Ankerpunkt (Mitte der Unterkante / Vorderkante) in Bildpixeln */
  x: number;
  y: number;
}

export interface RaumFoto {
  id: string;
  bild: string;
  breitePx: number;
  hoehePx: number;
  modus: 'wand' | 'boden';
  referenz?: { a: Punkt; b: Punkt; cm: number };
  boden?: { punkte: Punkt[]; breite: number; tiefe: number };
  platzierungen: Platzierung[];
}

export interface Entwurf {
  raum: Raum;
  elemente: Element[];
  stilId: string;
  akzent: string;
  fotos: RaumFoto[];
  geaendert: string;
}
