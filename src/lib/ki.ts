/**
 * Optionale KI-Erkennung im Browser (Transformers.js, Modell SegFormer-B2, trainiert auf ADE20K-Innenräume).
 * Erkennt pro Pixel u. a. Fenster, Boden, Sofa, Bett, Regal, Schrank, Tisch.
 * Wird nur auf Knopfdruck geladen (~110 MB, einmalig, danach im Browser-Cache).
 * Die App funktioniert vollständig ohne – jede Funktion hat einen manuellen Weg.
 *
 * Hinweis: Ursprünglich war OWL-ViT/OWLv2 geplant. Deren ONNX-Export enthält einen Rechenschritt
 * (Cast in class_head), den onnxruntime-web nicht unterstützt – getestet am 15.12.2026.
 */

export interface Erkennung {
  label: string;
  /** Anteil der Fläche am Foto, 0..1 */
  anteil: number;
  /** umschließende Box in Bildanteilen 0..1 */
  box: { x: number; y: number; b: number; h: number };
  /** halbtransparente Einfärbung als Data-URL */
  maske: string;
}

/** ADE20K-Klassen → deutsche Bezeichnung */
export const KLASSEN: Record<string, string> = {
  windowpane: 'Fenster',
  door: 'Tür',
  floor: 'Boden',
  sofa: 'Sofa',
  armchair: 'Sessel',
  chair: 'Stuhl',
  bed: 'Bett',
  table: 'Tisch',
  'coffee table': 'Couchtisch',
  desk: 'Schreibtisch',
  cabinet: 'Schrank',
  wardrobe: 'Kleiderschrank',
  'chest of drawers': 'Kommode',
  shelf: 'Regal',
  bookcase: 'Bücherregal',
  plant: 'Pflanze',
  rug: 'Teppich',
  curtain: 'Vorhang',
  'television receiver': 'Fernseher',
};

const FARBEN: Record<string, [number, number, number]> = {
  Fenster: [80, 170, 255],
  Boden: [200, 160, 90],
};

export function kiVerfuegbar(): boolean {
  return typeof WebAssembly === 'object' && typeof Worker !== 'undefined';
}

let worker: Worker | null = null;
let naechsteId = 1;

function holeWorker(): Worker {
  if (!worker) worker = new Worker(new URL('./ki.worker.ts', import.meta.url), { type: 'module' });
  return worker;
}

type Segment = { label: string; breite: number; hoehe: number; maske: Uint8Array };

function segmentieren(bild: string, fortschritt?: (p: number) => void): Promise<Segment[]> {
  const w = holeWorker();
  const id = naechsteId++;
  return new Promise((ok, fehler) => {
    const h = (e: MessageEvent) => {
      const m = e.data;
      if (m.typ === 'fortschritt') fortschritt?.(m.prozent);
      else if (m.typ === 'geladen') fortschritt?.(100);
      else if (m.id === id) {
        w.removeEventListener('message', h);
        if (m.typ === 'ergebnis') ok(m.segmente);
        else fehler(new Error(m.text));
      }
    };
    w.addEventListener('message', h);
    w.addEventListener('error', (e) => fehler(new Error(e.message)), { once: true });
    w.postMessage({ id, bild });
  });
}

/** Wertet eine Maske aus: Flächenanteil + umschließende Box (reine Funktion, getestet). */
export function maskeAuswerten(maske: ArrayLike<number>, breite: number, hoehe: number) {
  let n = 0, x0 = breite, y0 = hoehe, x1 = -1, y1 = -1;
  for (let y = 0; y < hoehe; y++)
    for (let x = 0; x < breite; x++)
      if (maske[y * breite + x] > 0) {
        n++;
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
  if (n === 0) return { anteil: 0, box: { x: 0, y: 0, b: 0, h: 0 } };
  return {
    anteil: n / (breite * hoehe),
    box: { x: x0 / breite, y: y0 / hoehe, b: (x1 - x0 + 1) / breite, h: (y1 - y0 + 1) / hoehe },
  };
}

function maskeZuBild(s: Segment, farbe: [number, number, number]): string {
  const c = document.createElement('canvas');
  c.width = s.breite;
  c.height = s.hoehe;
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(s.breite, s.hoehe);
  for (let i = 0; i < s.maske.length; i++)
    if (s.maske[i] > 0) img.data.set([...farbe, 110], i * 4);
  ctx.putImageData(img, 0, 0);
  return c.toDataURL();
}

/**
 * Erkennt die gewünschten Dinge (deutsche Namen aus KLASSEN) im Foto.
 * Kleinstflächen unter 0,5 % werden ignoriert.
 */
export async function erkenne(bild: string, gesucht: string[], fortschritt?: (p: number) => void): Promise<Erkennung[]> {
  const segmente = await segmentieren(bild, fortschritt);
  return segmente
    .map((s) => ({ s, label: KLASSEN[s.label] }))
    .filter(({ label }) => label && gesucht.includes(label))
    .map(({ s, label }) => ({ label, ...maskeAuswerten(s.maske, s.breite, s.hoehe), maske: maskeZuBild(s, FARBEN[label] ?? [200, 102, 74]) }))
    .filter((e) => e.anteil >= 0.005)
    .sort((a, b) => b.anteil - a.anteil);
}
