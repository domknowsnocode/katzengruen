import moebelDatei from '../daten/moebel.json';
import stileDatei from '../daten/stile.json';
import type { Element, Farbrolle } from './raum';
import type { Pflanze } from '../typen';
import { istVorschlagbar } from '../sicherheit/pflanzen';

export type KatalogMoebel = (typeof moebelDatei.moebel)[number] & { wandmontiert?: boolean; katzenhinweis?: string };
export type Stil = (typeof stileDatei.stile)[number];

export const MOEBEL = moebelDatei.moebel as KatalogMoebel[];
export const STILE: Stil[] = stileDatei.stile;

export type PflanzenGroesse = 'klein' | 'mittel' | 'gross';
export function pflanzenElementMasse(g: PflanzenGroesse) {
  return { klein: { breite: 15, tiefe: 15, hoehe: 30 }, mittel: { breite: 25, tiefe: 25, hoehe: 60 }, gross: { breite: 35, tiefe: 35, hoehe: 120 } }[g];
}

export function neueId(): string {
  return Math.random().toString(36).slice(2, 10);
}

export function elementAusMoebel(m: KatalogMoebel): Element {
  return {
    id: neueId(),
    katalogId: m.id,
    name: m.name,
    breite: m.breite,
    tiefe: m.tiefe,
    hoehe: m.hoehe,
    x: 0,
    y: 0,
    gedreht: false,
    wandmontiert: !!m.wandmontiert,
    farbrolle: m.farbrolle as Farbrolle,
  };
}

/** Nur katzensichere Pflanzen dürfen als Element eingefügt werden. */
export function elementAusPflanze(p: Pflanze, g: PflanzenGroesse): Element | null {
  if (!istVorschlagbar(p)) return null;
  return {
    id: neueId(),
    katalogId: `pflanze:${p.id}`,
    name: p.name,
    ...pflanzenElementMasse(g),
    x: 0,
    y: 0,
    gedreht: false,
    farbrolle: 'pflanze',
    art: 'pflanze',
  };
}

export function farbeFuer(e: Element, stil: Stil | undefined, akzent: string): string {
  if (e.farbrolle === 'akzent') return akzent;
  const f = stil?.farben as Record<string, string> | undefined;
  return f?.[e.farbrolle] ?? '#c9c1b2';
}

/** Harmonische Begleitfarben zum Akzent (analog ± 30°, heller Ton). */
export function begleitfarben(hex: string): string[] {
  const [h, s, l] = hexZuHsl(hex);
  return [hslZuHex((h + 30) % 360, s, l), hslZuHex((h + 330) % 360, s, l), hslZuHex(h, s * 0.6, Math.min(0.92, l + 0.3))];
}

function hexZuHsl(hex: string): [number, number, number] {
  const n = parseInt(hex.replace('#', ''), 16);
  const r = ((n >> 16) & 255) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}

function hslZuHex(h: number, s: number, l: number): string {
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return '#' + [f(0), f(8), f(4)].map((x) => Math.round(x * 255).toString(16).padStart(2, '0')).join('');
}
