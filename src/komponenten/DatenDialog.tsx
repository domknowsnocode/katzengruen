import { useState } from 'preact/hooks';
import { alle, ersetzeAlles, STORES, type StoreName } from '../lib/speicher';
import { baueExport, pruefeImport } from '../lib/export';

export function DatenDialog({ schliessen, nachImport }: { schliessen: () => void; nachImport: () => void }) {
  const [meldung, setMeldung] = useState<{ art: 'ok' | 'fehler'; text: string } | null>(null);

  async function exportieren() {
    const daten = {} as Record<StoreName, Record<string, unknown>>;
    for (const s of STORES) daten[s] = await alle(s);
    const blob = new Blob([JSON.stringify(baueExport(daten))], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `katzengruen-sicherung-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    setMeldung({ art: 'ok', text: 'Sicherung wurde heruntergeladen.' });
  }

  async function importieren(datei: File | undefined) {
    if (!datei) return;
    const r = pruefeImport(await datei.text());
    if (!r.ok) {
      setMeldung({ art: 'fehler', text: r.fehler });
      return;
    }
    if (!confirm('Achtung: Alle aktuellen Daten in der App werden durch die Sicherung ersetzt. Fortfahren?')) return;
    await ersetzeAlles(r.daten);
    setMeldung({ art: 'ok', text: 'Sicherung wurde eingespielt.' });
    nachImport();
  }

  return (
    <div class="dialog-hg" role="dialog" aria-modal="true" aria-labelledby="daten-titel">
      <div class="dialog stapel">
        <h2 id="daten-titel">💾 Daten sichern</h2>
        <p class="leise">
          Alle deine Daten (Katzenprofil, eigene Pflanzen, Raumfotos, Makeover-Entwürfe) sind nur in diesem Browser
          gespeichert. Lade regelmäßig eine Sicherung herunter – zum Beispiel, bevor du den Browser-Verlauf löschst oder
          auf ein anderes Gerät wechselst.
        </p>
        <button class="primaer" onClick={exportieren}>
          Sicherung herunterladen
        </button>
        <label>
          Sicherung einspielen
          <input type="file" accept="application/json,.json" onChange={(e) => importieren((e.target as HTMLInputElement).files?.[0])} />
        </label>
        {meldung && <div class={`hinweis ${meldung.art === 'fehler' ? 'gefahr' : ''}`}>{meldung.text}</div>}
        <div style="text-align:right">
          <button onClick={schliessen}>Schließen</button>
        </div>
      </div>
    </div>
  );
}
