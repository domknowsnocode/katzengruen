/** Liest ein Foto ein, verkleinert es (spart Speicher) und liefert eine Data-URL. */
export async function dateiZuDataUrl(datei: File, maxKante = 1600): Promise<string> {
  const url = URL.createObjectURL(datei);
  try {
    const img = await ladeBild(url);
    const s = Math.min(1, maxKante / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * s);
    c.height = Math.round(img.naturalHeight * s);
    c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.85);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function ladeBild(src: string): Promise<HTMLImageElement> {
  return new Promise((ok, fehler) => {
    const img = new Image();
    img.onload = () => ok(img);
    img.onerror = () => fehler(new Error('Bild konnte nicht geladen werden'));
    img.src = src;
  });
}
