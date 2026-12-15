import { useState } from 'preact/hooks';
import type { Katzenprofil } from '../typen';

export const STANDARD_PROFIL: Katzenprofil = {
  anzahl: 1,
  jungeKatze: false,
  kletterfreudig: true,
  knabbertGern: true,
  seniorOderEingeschraenkt: false,
};

export function KatzenprofilDialog({
  start,
  speichern,
  abbrechen,
}: {
  start?: Katzenprofil;
  speichern: (p: Katzenprofil) => void;
  abbrechen?: () => void;
}) {
  const [p, setP] = useState<Katzenprofil>(start ?? STANDARD_PROFIL);
  const setze = <K extends keyof Katzenprofil>(k: K, v: Katzenprofil[K]) => setP({ ...p, [k]: v });
  return (
    <div class="dialog-hg" role="dialog" aria-modal="true" aria-labelledby="profil-titel">
      <form
        class="dialog stapel"
        onSubmit={(e) => {
          e.preventDefault();
          speichern(p);
        }}
      >
        <h2 id="profil-titel">🐈 Deine Katzen</h2>
        <p class="leise">
          Damit die App passend warnt (z. B. bei hohen Möbeln), ein paar kurze Fragen. Die Angaben bleiben nur auf diesem
          Gerät und lassen sich jederzeit oben über „Katzenprofil“ ändern.
        </p>
        <label>
          Wie viele Katzen leben bei dir?
          <input
            type="number"
            min={1}
            max={20}
            value={p.anzahl}
            onInput={(e) => setze('anzahl', Math.max(1, Number((e.target as HTMLInputElement).value) || 1))}
          />
        </label>
        <label class="zeile">
          <input type="checkbox" checked={p.jungeKatze} onChange={(e) => setze('jungeKatze', (e.target as HTMLInputElement).checked)} />
          Eine junge Katze (unter 1 Jahr) ist dabei
        </label>
        <label class="zeile">
          <input type="checkbox" checked={p.kletterfreudig} onChange={(e) => setze('kletterfreudig', (e.target as HTMLInputElement).checked)} />
          Klettert und springt gern auf Möbel
        </label>
        <label class="zeile">
          <input type="checkbox" checked={p.knabbertGern} onChange={(e) => setze('knabbertGern', (e.target as HTMLInputElement).checked)} />
          Knabbert gern an Pflanzen oder Kabeln
        </label>
        <label class="zeile">
          <input
            type="checkbox"
            checked={p.seniorOderEingeschraenkt}
            onChange={(e) => setze('seniorOderEingeschraenkt', (e.target as HTMLInputElement).checked)}
          />
          Ältere oder bewegungseingeschränkte Katze (springt nicht mehr hoch)
        </label>
        <div style="display:flex;gap:.5rem;justify-content:flex-end">
          {abbrechen && (
            <button type="button" onClick={abbrechen}>
              Abbrechen
            </button>
          )}
          <button type="submit" class="primaer">
            Speichern
          </button>
        </div>
      </form>
    </div>
  );
}
