import { useState } from 'preact/hooks';
import daten from '../daten/anleitungen.json';
import bildquellen from '../daten/bildquellen.json';
import type { Pflanze } from '../typen';
import { istVorschlagbar } from '../sicherheit/pflanzen';
import { DATENBANK } from '../lib/pflanzenquelle';

type Anleitung = (typeof daten.anleitungen)[number];

const ABSCHNITTE: { key: keyof Anleitung['schritte']; titel: string }[] = [
  { key: 'aussaat', titel: '🌱 Aussaat / Ansetzen' },
  { key: 'standort', titel: '☀️ Standort' },
  { key: 'giessen', titel: '💧 Gießen' },
  { key: 'pflege', titel: '✂️ Pflege' },
];

function Bild({ datei }: { datei: string }) {
  const q = bildquellen.find((b) => b.datei === datei);
  return (
    <figure style="margin:0">
      <img src={`${import.meta.env.BASE_URL}bilder/${datei}`} alt={q?.titel ?? ''} loading="lazy" style="border-radius:10px;width:100%;aspect-ratio:4/3;object-fit:cover" />
      {q && (
        <figcaption class="leise" style="font-size:.75rem">
          Foto: {q.autor},{' '}
          <a href={q.lizenzUrl} target="_blank" rel="noopener noreferrer">{q.lizenz}</a>,{' '}
          <a href={q.seite} target="_blank" rel="noopener noreferrer">Wikimedia Commons</a>
        </figcaption>
      )}
    </figure>
  );
}

function Detail({ a, pflanze, zurueck }: { a: Anleitung; pflanze: Pflanze; zurueck: () => void }) {
  return (
    <article class="stapel">
      <button class="klein" onClick={zurueck}>← Alle Anleitungen</button>
      <h2>{a.titel}</h2>
      <p>{a.kurz}</p>
      <p class="leise">⏱ {a.dauer} · Schwierigkeit: {a.schwierigkeit}</p>
      <div class="raster">{a.bilder.map((b) => <Bild datei={b} />)}</div>
      <div class="hinweis">
        🐈 {a.katzenhinweis}{' '}
        {pflanze.quelle && (
          <a href={pflanze.quelle.url} target="_blank" rel="noopener noreferrer">Quelle</a>
        )}
      </div>
      <section class="karte">
        <h3>🧺 Das brauchst du</h3>
        <ul>{a.material.map((m) => <li>{m}</li>)}</ul>
      </section>
      {ABSCHNITTE.map((s) => (
        <section class="karte">
          <h3>{s.titel}</h3>
          <ol class="schritte">{a.schritte[s.key].map((t) => <li>{t}</li>)}</ol>
        </section>
      ))}
      <section class="karte">
        <h3>⚠️ Typische Fehler</h3>
        <ul>{a.fehler.map((f) => <li>{f}</li>)}</ul>
      </section>
    </article>
  );
}

export function Anpflanzen() {
  const [offen, setOffen] = useState<string | null>(null);
  // Sicherheitsfilter: nur Anleitungen für Pflanzen, die vorschlagbar sind
  const liste = daten.anleitungen
    .map((a) => ({ a, p: DATENBANK.find((p) => p.id === a.pflanzeId) }))
    .filter((x): x is { a: Anleitung; p: Pflanze } => !!x.p && istVorschlagbar(x.p));

  const aktiv = liste.find((x) => x.a.id === offen);
  if (aktiv) return <Detail a={aktiv.a} pflanze={aktiv.p} zurueck={() => setOffen(null)} />;

  return (
    <div class="stapel">
      <h2>🌱 Selbst anpflanzen</h2>
      <p>Schritt-für-Schritt-Anleitungen für katzensichere Pflanzen – günstig und mit Material, das für Katzen unbedenklich ist.</p>
      <div class="raster">
        {liste.map(({ a }) => (
          <article class="karte stapel" style="cursor:pointer" onClick={() => setOffen(a.id)}>
            <img src={`${import.meta.env.BASE_URL}bilder/${a.bilder[0]}`} alt="" loading="lazy" style="border-radius:10px;aspect-ratio:4/3;object-fit:cover;width:100%" />
            <h3 style="margin:0">{a.titel}</h3>
            <p class="leise" style="margin:0">{a.kurz}</p>
            <p class="leise" style="margin:0">⏱ {a.dauer} · {a.schwierigkeit}</p>
            <button class="primaer klein">Anleitung öffnen</button>
          </article>
        ))}
      </div>
      <div class="hinweis warnung">
        <strong>Warum keine Katzenminze?</strong> Die ASPCA stuft Echte Katzenminze (Nepeta cataria) als giftig für Katzen
        ein – größere Mengen können Erbrechen und Durchfall auslösen. Nach der Sicherheitsregel dieser App gilt bei
        widersprüchlichen Angaben immer die strengere Einstufung, deshalb gibt es hier keine Anleitung dafür.
      </div>
    </div>
  );
}
