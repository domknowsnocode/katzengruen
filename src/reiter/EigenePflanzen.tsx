import { useState } from 'preact/hooks';
import type { Lichtstufe, Pflanze, Pflegeaufwand } from '../typen';
import { bestaetigeSicherheit, findeGiftigenNamensvetter, neueEigenePflanze } from '../sicherheit/pflanzen';
import { ANERKANNTE_QUELLEN } from '../sicherheit/pflanzen';
import { DATENBANK } from '../lib/pflanzenquelle';
import { loesche, schreibe } from '../lib/speicher';
import { dateiZuDataUrl } from '../lib/bild';
import { PflanzenKarte } from '../komponenten/PflanzenKarte';

const LICHT: { wert: Lichtstufe; text: string }[] = [
  { wert: 'hell', text: 'Hell' },
  { wert: 'halbschattig', text: 'Halbschattig' },
  { wert: 'schattig', text: 'Schattig' },
];

function Bestaetigen({ p, fertig }: { p: Pflanze; fertig: () => void }) {
  const [einstufung, setEinstufung] = useState<'ungiftig' | 'giftig'>('ungiftig');
  const [quelleName, setQuelleName] = useState('ASPCA Toxic and Non-Toxic Plant List – Cats');
  const [url, setUrl] = useState('');
  const [fehler, setFehler] = useState('');

  async function speichern(e: Event) {
    e.preventDefault();
    const r = bestaetigeSicherheit(p, { einstufung, quelleName, url }, DATENBANK);
    if (!r.ok) return setFehler(r.fehler);
    await schreibe('pflanzen', p.id, r.pflanze);
    fertig();
  }

  return (
    <form class="stapel" onSubmit={speichern} style="border-top:1px solid var(--rand);padding-top:.75rem">
      <strong>Katzensicherheit mit Quelle bestätigen</strong>
      <p class="leise" style="margin:0">
        Suche die Pflanze in der{' '}
        <a href="https://www.aspca.org/pet-care/animal-poison-control/cats-plant-list" target="_blank" rel="noopener noreferrer">
          ASPCA-Liste für Katzen
        </a>{' '}
        und kopiere den Link zur Pflanzenseite hierher. „Ungiftig“ wird nur mit einer dieser anerkannten Quellen
        akzeptiert: {ANERKANNTE_QUELLEN.map((q) => q.name).join(', ')}. Steht die Pflanze nirgends, lass sie ungeprüft – dann
        gilt sie als nicht sicher.
      </p>
      <label>
        Ergebnis laut Quelle
        <select value={einstufung} onChange={(e) => setEinstufung((e.target as HTMLSelectElement).value as 'ungiftig' | 'giftig')}>
          <option value="ungiftig">ungiftig für Katzen („Non-Toxic to Cats“)</option>
          <option value="giftig">giftig für Katzen („Toxic to Cats“)</option>
        </select>
      </label>
      <label>
        Name der Quelle
        <input value={quelleName} onInput={(e) => setQuelleName((e.target as HTMLInputElement).value)} />
      </label>
      <label>
        Link zur Quelle
        <input type="url" placeholder="https://www.aspca.org/…" value={url} onInput={(e) => setUrl((e.target as HTMLInputElement).value)} />
      </label>
      {fehler && <div class="hinweis gefahr">{fehler}</div>}
      <button type="submit" class="primaer">Bestätigen</button>
    </form>
  );
}

export function EigenePflanzen({ eigene, neuLaden }: { eigene: Pflanze[]; neuLaden: () => void }) {
  const [name, setName] = useState('');
  const [botanisch, setBotanisch] = useState('');
  const [licht, setLicht] = useState<Lichtstufe[]>(['halbschattig']);
  const [gMin, setGMin] = useState(5);
  const [gMax, setGMax] = useState(7);
  const [pflege, setPflege] = useState<Pflegeaufwand>('gering');
  const [foto, setFoto] = useState<string | undefined>();
  const [fehler, setFehler] = useState('');
  const [offen, setOffen] = useState<string | null>(null);

  const vetter = name.trim().length >= 4 ? findeGiftigenNamensvetter(`${name} ${botanisch}`, DATENBANK) : undefined;
  const bekannt = DATENBANK.find(
    (p) => name.trim().length >= 3 && (p.name.toLowerCase() === name.trim().toLowerCase() || p.botanisch.toLowerCase().startsWith(botanisch.trim().toLowerCase() || '#')),
  );

  async function anlegen(e: Event) {
    e.preventDefault();
    if (!name.trim()) return setFehler('Bitte einen Namen eingeben.');
    if (licht.length === 0) return setFehler('Bitte mindestens einen Lichtbedarf wählen.');
    if (gMin < 1 || gMax < gMin) return setFehler('Gießintervall: „bis“ muss mindestens so groß wie „von“ sein.');
    const id = `eigen-${Date.now()}`;
    await schreibe('pflanzen', id, neueEigenePflanze({ name, botanisch, licht, giessintervallTage: { min: gMin, max: gMax }, pflege, foto }, id));
    setName(''); setBotanisch(''); setFoto(undefined); setFehler('');
    neuLaden();
  }

  return (
    <div class="stapel">
      <h2>➕ Eigene Pflanzen</h2>
      <div class="hinweis">
        Neue Pflanzen sind zuerst <strong>„ungeprüft“</strong> und erscheinen nicht in den Vorschlägen. Erst wenn du ihre
        Katzensicherheit mit einer Quelle bestätigst, werden sie berücksichtigt.
      </div>
      <form class="karte stapel" onSubmit={anlegen}>
        <div class="spalten">
          <div>
            <label>
              Name *
              <input value={name} onInput={(e) => setName((e.target as HTMLInputElement).value)} placeholder="z. B. Ufopflanze" />
            </label>
            <label>
              Botanischer Name (falls bekannt)
              <input value={botanisch} onInput={(e) => setBotanisch((e.target as HTMLInputElement).value)} placeholder="z. B. Pilea peperomioides" />
            </label>
            {vetter && <div class="hinweis gefahr">⚠ Achtung: Der Name passt zu „{vetter.name}“ – laut ASPCA giftig für Katzen!</div>}
            {bekannt && !vetter && (
              <div class="hinweis warnung">Diese Pflanze steht schon in der Datenbank als „{bekannt.name}“ ({bekannt.katzensicher}).</div>
            )}
            <label>
              Foto
              <input type="file" accept="image/*" onChange={async (e) => {
                const f = (e.target as HTMLInputElement).files?.[0];
                if (f) setFoto(await dateiZuDataUrl(f, 800));
              }} />
            </label>
            {foto && <img src={foto} alt="Vorschau" style="max-height:160px;border-radius:10px" />}
          </div>
          <div>
            <fieldset style="border:none;padding:0;margin:0 0 .75rem">
              <legend style="font-weight:600">Lichtbedarf *</legend>
              {LICHT.map((l) => (
                <label class="zeile">
                  <input type="checkbox" checked={licht.includes(l.wert)} onChange={(e) =>
                    setLicht((e.target as HTMLInputElement).checked ? [...licht, l.wert] : licht.filter((x) => x !== l.wert))
                  } />
                  {l.text}
                </label>
              ))}
            </fieldset>
            <div style="display:flex;gap:.5rem">
              <label style="flex:1">
                Gießen alle … Tage (von)
                <input type="number" min={1} value={gMin} onInput={(e) => setGMin(Number((e.target as HTMLInputElement).value))} />
              </label>
              <label style="flex:1">
                bis
                <input type="number" min={1} value={gMax} onInput={(e) => setGMax(Number((e.target as HTMLInputElement).value))} />
              </label>
            </div>
            <label>
              Pflegeaufwand
              <select value={pflege} onChange={(e) => setPflege((e.target as HTMLSelectElement).value as Pflegeaufwand)}>
                <option value="gering">gering</option>
                <option value="mittel">mittel</option>
                <option value="hoch">hoch</option>
              </select>
            </label>
          </div>
        </div>
        {fehler && <div class="hinweis gefahr">{fehler}</div>}
        <button type="submit" class="primaer">Pflanze anlegen</button>
      </form>

      <h3>Meine Pflanzen ({eigene.length})</h3>
      {eigene.length === 0 && <p class="leise">Noch keine eigenen Pflanzen angelegt.</p>}
      <div class="raster">
        {eigene.map((p) => (
          <PflanzenKarte p={p} kinder={
            <div class="stapel">
              <div style="display:flex;gap:.5rem;flex-wrap:wrap">
                {p.status === 'ungeprueft' && (
                  <button class="klein primaer" onClick={() => setOffen(offen === p.id ? null : p.id)}>Sicherheit bestätigen</button>
                )}
                <button class="klein" onClick={async () => {
                  if (confirm(`„${p.name}“ wirklich löschen?`)) { await loesche('pflanzen', p.id); neuLaden(); }
                }}>Löschen</button>
              </div>
              {offen === p.id && <Bestaetigen p={p} fertig={() => { setOffen(null); neuLaden(); }} />}
            </div>
          } />
        ))}
      </div>
    </div>
  );
}
