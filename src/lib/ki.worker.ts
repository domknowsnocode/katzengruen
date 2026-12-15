/// <reference lib="webworker" />
// KI läuft im Hintergrund-Thread, damit die Oberfläche nicht einfriert.
import { pipeline } from '@huggingface/transformers';

export const MODELL = 'Xenova/segformer-b2-finetuned-ade-512-512';

type Segmentierer = (bild: string) => Promise<{ label: string; mask: { data: Uint8Array; width: number; height: number } }[]>;
let seg: Promise<Segmentierer> | null = null;

function laden(): Promise<Segmentierer> {
  if (!seg) {
    const geladen: Record<string, [number, number]> = {};
    seg = pipeline('image-segmentation', MODELL, {
      dtype: 'fp32',
      progress_callback: (info: { status: string; file?: string; loaded?: number; total?: number }) => {
        if (info.status === 'progress' && info.file && info.total) {
          geladen[info.file] = [info.loaded ?? 0, info.total];
          const [l, t] = Object.values(geladen).reduce((a, [x, y]) => [a[0] + x, a[1] + y], [0, 0]);
          postMessage({ typ: 'fortschritt', prozent: Math.round((l / t) * 100) });
        }
      },
    }) as unknown as Promise<Segmentierer>;
    seg.catch(() => (seg = null));
  }
  return seg;
}

self.onmessage = async (e: MessageEvent<{ id: number; bild: string }>) => {
  const { id, bild } = e.data;
  try {
    const s = await laden();
    postMessage({ typ: 'geladen' });
    const r = await s(bild);
    const segmente = r.map((x) => ({ label: x.label, breite: x.mask.width, hoehe: x.mask.height, maske: x.mask.data }));
    postMessage({ typ: 'ergebnis', id, segmente }, { transfer: segmente.map((s) => s.maske.buffer as ArrayBuffer) });
  } catch (err) {
    postMessage({ typ: 'fehler', id, text: String(err) });
  }
};
