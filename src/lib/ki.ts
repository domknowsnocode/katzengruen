/**
 * Optionale KI-Erkennung im Browser (Transformers.js, Modell OWL-ViT, Zero-Shot).
 * Wird nur auf Knopfdruck geladen (~150 MB, einmalig, danach im Browser-Cache).
 * Die App funktioniert vollständig ohne – jede Funktion hat einen manuellen Weg.
 */

export interface Erkennung {
  label: string;
  score: number;
  /** Box in Bildanteilen 0..1 */
  box: { x: number; y: number; b: number; h: number };
}

type Detektor = (bild: string, labels: string[], opt: { threshold: number; percentage: boolean }) => Promise<
  { label: string; score: number; box: { xmin: number; ymin: number; xmax: number; ymax: number } }[]
>;

let detektor: Promise<Detektor> | null = null;

export function kiVerfuegbar(): boolean {
  return typeof WebAssembly === 'object' && typeof Worker !== 'undefined';
}

export async function ladeDetektor(fortschritt?: (prozent: number) => void): Promise<Detektor> {
  if (!detektor) {
    detektor = (async () => {
      const { pipeline } = await import('@huggingface/transformers');
      const geladen: Record<string, [number, number]> = {};
      const p = await pipeline('zero-shot-object-detection', 'Xenova/owlvit-base-patch32', {
        dtype: 'q8',
        progress_callback: (info: { status: string; file?: string; loaded?: number; total?: number }) => {
          if (info.status === 'progress' && info.file && info.total) {
            geladen[info.file] = [info.loaded ?? 0, info.total];
            const [l, t] = Object.values(geladen).reduce((a, [x, y]) => [a[0] + x, a[1] + y], [0, 0]);
            fortschritt?.(Math.round((l / t) * 100));
          }
        },
      });
      return p as unknown as Detektor;
    })();
    detektor.catch(() => {
      detektor = null;
    });
  }
  return detektor;
}

/** Englische Suchbegriffe fürs Modell → deutsche Anzeige */
export const BEGRIFFE: Record<string, string> = {
  window: 'Fenster',
  door: 'Tür',
  sofa: 'Sofa',
  chair: 'Stuhl',
  table: 'Tisch',
  bed: 'Bett',
  shelf: 'Regal',
  cabinet: 'Schrank',
  'potted plant': 'Topfpflanze',
  television: 'Fernseher',
};

export async function erkenne(bildDataUrl: string, labels: string[], schwelle = 0.12): Promise<Erkennung[]> {
  const d = await ladeDetektor();
  const roh = await d(bildDataUrl, labels, { threshold: schwelle, percentage: true });
  return roh.map((r) => ({
    label: BEGRIFFE[r.label] ?? r.label,
    score: r.score,
    box: { x: r.box.xmin, y: r.box.ymin, b: r.box.xmax - r.box.xmin, h: r.box.ymax - r.box.ymin },
  }));
}
