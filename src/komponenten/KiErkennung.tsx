import { useState } from 'preact/hooks';
import { erkenne, kiVerfuegbar, type Erkennung } from '../lib/ki';

/** Foto mit optionaler KI-Erkennung. Ohne KI bleibt das Foto voll nutzbar. */
export function KiErkennung({
  foto,
  gesucht,
  erkennungen,
  setErkennungen,
  knopfText,
}: {
  foto: string;
  gesucht: string[];
  erkennungen: Erkennung[];
  setErkennungen: (e: Erkennung[]) => void;
  knopfText: string;
}) {
  const [status, setStatus] = useState<'bereit' | 'laedt' | 'fertig' | 'fehler'>('bereit');
  const [prozent, setProzent] = useState(0);

  async function starten() {
    try {
      setStatus('laedt');
      setProzent(0);
      setErkennungen(await erkenne(foto, gesucht, setProzent));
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
          <>
            <img src={e.maske} alt="" style="position:absolute;inset:0;width:100%;height:100%" />
            <div class="box" style={{ left: `${e.box.x * 100}%`, top: `${e.box.y * 100}%`, width: `${e.box.b * 100}%`, height: `${e.box.h * 100}%` }}>
              <span>{e.label}</span>
            </div>
          </>
        ))}
      </div>
      {kiVerfuegbar() && status !== 'fertig' && (
        <div>
          <button onClick={starten} disabled={status === 'laedt'}>🤖 {knopfText}</button>
          <p class="leise">
            Beim ersten Mal wird ein KI-Modell (ca. 110 MB) einmalig heruntergeladen – am besten im WLAN. Dein Foto bleibt
            dabei im Browser.
          </p>
        </div>
      )}
      {status === 'laedt' && (
        <div>
          {prozent < 100 ? `Modell wird geladen … ${prozent} %` : 'Foto wird analysiert … (dauert am Handy bis zu einer Minute)'}
          <div class="fortschritt"><div style={{ width: `${prozent}%` }} /></div>
        </div>
      )}
      {status === 'fertig' && (
        <div class="leise">
          {erkennungen.length === 0
            ? 'Nichts erkannt – kein Problem, deine Angaben reichen.'
            : `Erkannt: ${erkennungen.map((e) => `${e.label} (${Math.round(e.anteil * 100)} % der Bildfläche)`).join(', ')}. Bitte prüfen – die KI kann sich irren.`}
        </div>
      )}
      {status === 'fehler' && (
        <div class="hinweis warnung">
          Die KI konnte nicht geladen werden (z. B. offline oder zu wenig Speicher). Alles andere funktioniert trotzdem.
        </div>
      )}
    </div>
  );
}
