import { useMemo, useState } from 'preact/hooks';
import type { Pflanze, Pflegeaufwand } from '../typen';
import { sichereVorschlaege, findeGiftigenNamensvetter } from '../sicherheit/pflanzen';
import {
  ABSTAENDE, RICHTUNGEN, TAGESZEITEN, LICHT_TEXT, bestimmeLicht, fotoHelligkeit,
  type Abstand, type Richtung, type Tageszeit,
} from '../lib/licht';
import { dateiZuDataUrl, ladeBild } from '../lib/bild';
import { PflanzenKarte } from '../komponenten/PflanzenKarte';
import { KiErkennung } from '../komponenten/KiErkennung';
import type { Erkennung } from '../lib/ki';

function tageszeitAusUhrzeit(d: Date): Tageszeit {
  const h = d.getHours();
  if (h < 9) return 'morgen';
  if (h < 11) return 'vormittag';
  if (h < 15) return 'mittag';
  if (h < 18) return 'nachmittag';
  return 'abend';
}

const PFLEGE_REIHENFOLGE: Record<Pflegeaufwand, number> = { gering: 0, mittel: 1, hoch: 2 };

export function Beratung({ pflanzen }: { pflanzen: Pflanze[] }) {
  const [foto, setFoto] = useState<string | null>(null);
  const [helligkeit, setHelligkeit] = useState<number | null>(null);
  const [richtung, setRichtung] = useState<Richtung>('S');
  const [tageszeit, setTageszeit] = useState<Tageszeit>('mittag');
  const [abstand, setAbstand] = useState<Abstand>('mittel');
  const [fenster, setFenster] = useState<Erkennung[]>([]);
  const [maxPflege, setMaxPflege] = useState<Pflegeaufwand>('hoch');
  const [suche, setSuche] = useState('');
  const [fehler, setFehler] = useState('');

  async function fotoGewaehlt(datei?: File) {
    if (!datei) return;
    setFehler('');
    try {
      const url = await dateiZuDataUrl(datei);
      setFoto(url);
      setFenster([]);
      setHelligkeit(await fotoHelligkeit(await ladeBild(url)));
      if (datei.lastModified) setTageszeit(tageszeitAusUhrzeit(new Date(datei.lastModified)));
    } catch {
      setFehler('Das Foto konnte nicht gelesen werden. Bitte ein JPG- oder PNG-Foto wählen.');
    }
  }

  const fensterAnteil = fenster.filter((f) => f.label === 'Fenster').reduce((s, f) => s + f.box.b * f.box.h, 0);
  const ergebnis = bestimmeLicht({ helligkeit, richtung, tageszeit, abstand, fensterAnteil });

  const vorschlaege = useMemo(
    () =>
      sichereVorschlaege(pflanzen)
        .filter((p) => p.licht.includes(ergebnis.stufe))
        .filter((p) => PFLEGE_REIHENFOLGE[p.pflege] <= PFLEGE_REIHENFOLGE[maxPflege])
        .sort((a, b) => PFLEGE_REIHENFOLGE[a.pflege] - PFLEGE_REIHENFOLGE[b.pflege] || a.name.localeCompare(b.name, 'de')),
    [pflanzen, ergebnis.stufe, maxPflege],
  );

  const treffer = useMemo(() => {
    const q = suche.trim().toLowerCase();
    if (q.length < 2) return [];
    return pflanzen.filter((p) => p.name.toLowerCase().includes(q) || p.botanisch.toLowerCase().includes(q)).slice(0, 12);
  }, [suche, pflanzen]);
  const namensvetter = suche.trim().length >= 4 ? findeGiftigenNamensvetter(suche, pflanzen) : undefined;

  return (
    <div class="stapel">
      <h2>🌿 Welche Pflanze passt in meinen Raum?</h2>
      <div class="spalten">
        <section class="karte stapel">
          <h3>1. Foto vom Raum (optional)</h3>
          <p class="leise">
            Das Foto wird nur in deinem Browser ausgewertet. Es zeigt das Licht nur ungefähr, weil Handykameras die
            Helligkeit automatisch ausgleichen – deshalb fragen wir zusätzlich nach Fenster und Uhrzeit.
          </p>
          <input type="file" accept="image/*" onChange={(e) => fotoGewaehlt((e.target as HTMLInputElement).files?.[0])} />
          {fehler && <div class="hinweis gefahr">{fehler}</div>}
          {foto && (
            <KiErkennung foto={foto} labels={['window']} erkennungen={fenster} setErkennungen={setFenster} knopfText="Fenster im Foto suchen (KI)" />
          )}
          {helligkeit !== null && <p class="leise">Gemessene Foto-Helligkeit: {Math.round(helligkeit * 100)} %</p>}
        </section>
        <section class="karte stapel">
          <h3>2. Fenster und Aufnahmezeit</h3>
          <label>
            In welche Himmelsrichtung zeigt das Fenster?
            <select value={richtung} onChange={(e) => setRichtung((e.target as HTMLSelectElement).value as Richtung)}>
              {RICHTUNGEN.map((r) => <option value={r.wert}>{r.text}</option>)}
            </select>
          </label>
          <p class="leise" style="margin-top:-.5rem">
            Tipp: Kompass-App am Handy öffnen, mit dem Rücken zum Raum ans Fenster stellen und ablesen.
          </p>
          <label>
            Wann wurde das Foto aufgenommen?
            <select value={tageszeit} onChange={(e) => setTageszeit((e.target as HTMLSelectElement).value as Tageszeit)}>
              {TAGESZEITEN.map((t) => <option value={t.wert}>{t.text}</option>)}
            </select>
          </label>
          <label>
            Wo soll die Pflanze stehen?
            <select value={abstand} onChange={(e) => setAbstand((e.target as HTMLSelectElement).value as Abstand)}>
              {ABSTAENDE.map((a) => <option value={a.wert}>{a.text}</option>)}
            </select>
          </label>
        </section>
      </div>

      <section class="karte stapel">
        <h3>Ergebnis: {LICHT_TEXT[ergebnis.stufe]}</h3>
        <ul class="leise" style="margin:0">
          {ergebnis.begruendung.map((b) => <li>{b}</li>)}
        </ul>
        <div class="filter">
          <label>
            Höchster Pflegeaufwand
            <select value={maxPflege} onChange={(e) => setMaxPflege((e.target as HTMLSelectElement).value as Pflegeaufwand)}>
              <option value="gering">nur gering</option>
              <option value="mittel">gering bis mittel</option>
              <option value="hoch">alle</option>
            </select>
          </label>
        </div>
      </section>

      {richtung === 'keins' ? (
        <div class="hinweis warnung">Ohne Tageslicht können wir keine Pflanze guten Gewissens empfehlen.</div>
      ) : (
        <>
          <p>
            <strong>{vorschlaege.length} katzensichere Pflanzen</strong> passen zu diesem Licht. Angezeigt werden nur
            Pflanzen, die laut Quelle ungiftig für Katzen sind.
          </p>
          <div class="raster">{vorschlaege.map((p) => <PflanzenKarte key={p.id} p={p} />)}</div>
        </>
      )}

      <section class="karte stapel">
        <h3>🔎 Ist meine Pflanze katzensicher?</h3>
        <input type="search" placeholder="Name eingeben, z. B. Monstera oder Grünlilie" value={suche} onInput={(e) => setSuche((e.target as HTMLInputElement).value)} />
        {namensvetter && !treffer.some((t) => t.id === namensvetter.id) && (
          <div class="hinweis gefahr">⚠ Achtung: „{suche}“ erinnert an {namensvetter.name} – diese Pflanze ist giftig für Katzen.</div>
        )}
        {suche.trim().length >= 2 && treffer.length === 0 && (
          <div class="hinweis warnung">
            Nicht in der Datenbank. Behandle die Pflanze als nicht sicher, bis du sie in der{' '}
            <a href="https://www.aspca.org/pet-care/animal-poison-control/cats-plant-list" target="_blank" rel="noopener noreferrer">
              ASPCA-Liste
            </a>{' '}
            geprüft hast.
          </div>
        )}
        <div class="raster">{treffer.map((p) => <PflanzenKarte key={p.id} p={p} />)}</div>
      </section>
    </div>
  );
}
