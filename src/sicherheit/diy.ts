/**
 * Sicherheitsprüfung für DIY-Projekte. Nur Projekte ohne Befund werden angezeigt.
 * - keine verbotenen Materialien (siehe material.ts)
 * - mindestens ein Katzen-Sicherheitshinweis
 * - verwendete Pflanzen müssen katzensicher sein
 * - freistehende Bauten ab 90 cm Höhe brauchen einen Kippschutz-Hinweis
 */
import type { Pflanze } from '../typen';
import { istVorschlagbar } from './pflanzen';
import { pruefeMaterial } from './material';

export interface DiyMaterial {
  name: string;
  menge: string;
  preisEuro: number;
}

export interface DiyProjekt {
  id: string;
  titel: string;
  bereich: string;
  kurz: string;
  schwierigkeit: 'leicht' | 'mittel' | 'anspruchsvoll';
  zeit: string;
  material: DiyMaterial[];
  werkzeug: string[];
  schritte: string[];
  katzensicherheit: string[];
  pflanzen?: string[];
  freistehendHoeheCm?: number;
  kippschutz?: string;
}

export function projektKosten(p: DiyProjekt): number {
  return Math.round(p.material.reduce((s, m) => s + m.preisEuro, 0));
}

export function projektBefunde(p: DiyProjekt, db: readonly Pflanze[]): string[] {
  const b: string[] = [];
  for (const f of pruefeMaterial([...p.material.map((m) => m.name), ...p.werkzeug])) b.push(`Material „${f.text}“: ${f.grund}`);
  if (!p.katzensicherheit?.length) b.push('Kein Katzen-Sicherheitshinweis');
  for (const id of p.pflanzen ?? []) {
    const pf = db.find((x) => x.id === id);
    if (!pf || !istVorschlagbar(pf)) b.push(`Pflanze „${id}“ ist nicht als katzensicher bestätigt`);
  }
  if ((p.freistehendHoeheCm ?? 0) >= 90 && !p.kippschutz?.trim()) b.push('Freistehend ab 90 cm ohne Kippschutz-Hinweis');
  if (p.material.some((m) => !(m.preisEuro >= 0))) b.push('Ungültiger Preis');
  return b;
}

/** Filtert unsichere Projekte heraus und dann nach Budget (null = kein Limit). */
export function passendeProjekte(liste: readonly DiyProjekt[], db: readonly Pflanze[], budget: number | null): DiyProjekt[] {
  return liste
    .filter((p) => projektBefunde(p, db).length === 0)
    .filter((p) => budget === null || projektKosten(p) <= budget)
    .sort((a, b) => projektKosten(a) - projektKosten(b));
}
