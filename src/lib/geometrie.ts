/** Maßstab und Perspektive. Reine Funktionen, getestet in tests/geometrie.test.ts. */

export type Punkt = { x: number; y: number };
export type Matrix3 = [number, number, number, number, number, number, number, number, number];

export class GeometrieFehler extends Error {}

/** Pixel pro Zentimeter aus einer Referenzlinie (frontales Wandfoto). */
export function pxProCm(a: Punkt, b: Punkt, laengeCm: number): number {
  if (!(laengeCm > 0)) throw new GeometrieFehler('Das Referenzmaß muss größer als 0 cm sein.');
  const d = Math.hypot(b.x - a.x, b.y - a.y);
  if (d < 5) throw new GeometrieFehler('Die beiden Referenzpunkte liegen zu nah beieinander.');
  return d / laengeCm;
}

/** Löst A·x = b (Gauß mit Pivotsuche). */
function loese(A: number[][], b: number[]): number[] {
  const n = b.length;
  const M = A.map((z, i) => [...z, b[i]]);
  for (let s = 0; s < n; s++) {
    let p = s;
    for (let i = s + 1; i < n; i++) if (Math.abs(M[i][s]) > Math.abs(M[p][s])) p = i;
    if (Math.abs(M[p][s]) < 1e-10) throw new GeometrieFehler('Die vier Punkte bilden kein gültiges Viereck (drei liegen auf einer Linie).');
    [M[s], M[p]] = [M[p], M[s]];
    for (let i = s + 1; i < n; i++) {
      const f = M[i][s] / M[s][s];
      for (let j = s; j <= n; j++) M[i][j] -= f * M[s][j];
    }
  }
  const x = new Array(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    let sum = M[i][n];
    for (let j = i + 1; j < n; j++) sum -= M[i][j] * x[j];
    x[i] = sum / M[i][i];
  }
  return x;
}

/** Homographie H mit H·quelle[i] ≈ ziel[i] für vier Punktpaare. */
export function homographie(quelle: Punkt[], ziel: Punkt[]): Matrix3 {
  if (quelle.length !== 4 || ziel.length !== 4) throw new GeometrieFehler('Es werden genau vier Punkte benötigt.');
  const A: number[][] = [];
  const b: number[] = [];
  for (let i = 0; i < 4; i++) {
    const { x, y } = quelle[i];
    const { x: u, y: v } = ziel[i];
    A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]);
    b.push(u);
    A.push([0, 0, 0, x, y, 1, -v * x, -v * y]);
    b.push(v);
  }
  const h = loese(A, b);
  return [h[0], h[1], h[2], h[3], h[4], h[5], h[6], h[7], 1];
}

export function anwenden(H: Matrix3, p: Punkt): Punkt {
  const w = H[6] * p.x + H[7] * p.y + H[8];
  if (Math.abs(w) < 1e-12) throw new GeometrieFehler('Punkt liegt auf dem Horizont.');
  return { x: (H[0] * p.x + H[1] * p.y + H[2]) / w, y: (H[3] * p.x + H[4] * p.y + H[5]) / w };
}

/**
 * Kalibrierung eines schrägen Fotos über ein Boden-Rechteck mit bekannter Größe.
 * bildPunkte in Reihenfolge: vorne-links, vorne-rechts, hinten-rechts, hinten-links.
 * Weltkoordinaten in cm: Ursprung vorne-links, x nach rechts, y nach hinten.
 */
export function bodenKalibrierung(bildPunkte: Punkt[], breiteCm: number, tiefeCm: number) {
  if (!(breiteCm > 0) || !(tiefeCm > 0)) throw new GeometrieFehler('Breite und Tiefe müssen größer als 0 cm sein.');
  const welt: Punkt[] = [
    { x: 0, y: 0 },
    { x: breiteCm, y: 0 },
    { x: breiteCm, y: tiefeCm },
    { x: 0, y: tiefeCm },
  ];
  const zuWelt = homographie(bildPunkte, welt);
  const zuBild = homographie(welt, bildPunkte);
  return { zuWelt, zuBild };
}

/**
 * Projiziert ein Möbelstück (b×t×h cm), das mit der Vorderkanten-Mitte auf dem Bodenpunkt steht.
 * Grundfläche ist exakt; die Höhe wird mit dem horizontalen Maßstab an der Vorderkante angenähert
 * (gilt bei ungefähr waagrecht gehaltener Kamera).
 */
export function projiziereMoebel(zuWelt: Matrix3, zuBild: Matrix3, anker: Punkt, b: number, t: number, h: number) {
  const w = anwenden(zuWelt, anker);
  const grund = [
    { x: w.x - b / 2, y: w.y },
    { x: w.x + b / 2, y: w.y },
    { x: w.x + b / 2, y: w.y + t },
    { x: w.x - b / 2, y: w.y + t },
  ].map((p) => anwenden(zuBild, p));
  const breitePx = Math.hypot(grund[1].x - grund[0].x, grund[1].y - grund[0].y);
  const pxProCmHier = breitePx / b;
  const hoehePx = h * pxProCmHier;
  return { welt: w, grund, front: { links: grund[0], rechts: grund[1], hoehePx }, pxProCm: pxProCmHier };
}
