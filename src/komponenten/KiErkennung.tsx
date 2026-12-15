import { useState } from 'preact/hooks';
import { erkenne, kiVerfuegbar, ladeDetektor, type Erkennung } from '../lib/ki';

/** Foto mit optionaler KI-Erkennung. Ohne KI bleibt das Foto voll nutzbar. */
export function KiErkennung({
  foto,
  labels,
  erkennungen,
  setErkennungen,
  knopfText,
}: {
  foto: string;
  labels: string[];
  erkennungen: Erkennung[];
  setErkennungen: (e: Erkennung[]) => void;
  knopfText: string;
}) {
  const [status, setStatus] = useState<'bereit' | 'laedt' | 'sucht' | 'fertig' | 'fehler'>('bereit');
  const [prozent, setProzent] = useState(0);

  async function starten() {
    try {
      setStatus('laedt');
      await ladeDetektor(setProzent);
      setStatus('sucht');
      setErkennungen(await erkenne(foto, labels));
      setStatus('fertig');
    } catch (e) {
      console.warn('KI-Erkennung fehlgeschlagen', e);
      setStatus('fehler');
    }
  }

  return (
    <div class="stapel">
      <div class="fotofeld">
        <img src={foto} alt="Raumfoto" />
        {erkennungen.map((e) => (
          <div
            class="box"
            style={{ left: `${e.box.x * 100}%`, top: `${e.box.y * 100}%`, width: `${e.box.b * 100}%`, height: `${e.box.h * 100}%` }}
          >
            <span>
              {e.label} {Math.round(e.score * 100)} %
            </span>
          </div>
        ))}
      </div>
      {kiVerfuegbar() && status !== 'fertig' && (
        <div>
          <button onClick={starten} disabled={status === 'laedt' || status === 'sucht'}>
            🤖 {knopfText}
          </button>
          <p class="leise">
            Beim ersten Mal wird ein KI-Modell (ca. 150 MB) einmalig heruntergeladen. Dein Foto bleibt dabei im Browser.
          </p>
        </div>
      )}
      {status === 'laedt' && (
        <div>
          Modell wird geladen … {prozent} %
          <div class="fortschritt"><div style={{ width: `${prozent}%` }} /></div>
        </div>
      )}
      {status === 'sucht' && <div>Suche im Foto läuft … (kann am Handy etwas dauern)</div>}
      {status === 'fertig' && erkennungen.length === 0 && <div class="leise">Nichts erkannt – kein Problem, die Angaben unten reichen.</div>}
      {status === 'fehler' && (
        <div class="hinweis warnung">
          Die KI konnte nicht geladen werden (z. B. offline oder zu wenig Speicher). Alles andere funktioniert trotzdem.
        </div>
      )}
    </div>
  );
}
