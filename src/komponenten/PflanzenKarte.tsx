import type { Pflanze } from '../typen';
import { sicherheitsStatus } from '../sicherheit/pflanzen';
import { LICHT_TEXT } from '../lib/licht';
import { pflanzenBild } from '../lib/pflanzenbild';

export function giessText(p: Pflanze): string {
  const { min, max } = p.giessintervallTage;
  return min === max ? `alle ${min} Tage` : `alle ${min}–${max} Tage`;
}

export function PflanzenKarte({ p, kinder }: { p: Pflanze; kinder?: preact.ComponentChildren }) {
  const s = sicherheitsStatus(p);
  const bild = pflanzenBild(p);
  return (
    <article class={`karte pflanze ${s.stufe === 'giftig' ? 'giftig' : ''}`}>
      {bild && (
        <figure class="foto">
          <img src={bild.src} alt={`Foto: ${p.name}`} loading="lazy" decoding="async" />
          {bild.nachweis && (
            <figcaption>
              Foto: {bild.nachweis.autor},{' '}
              <a href={bild.nachweis.seite} target="_blank" rel="noopener noreferrer">{bild.nachweis.lizenz}</a> (Wikimedia Commons)
            </figcaption>
          )}
        </figure>
      )}
      <div>
        <span class={`marke ${s.stufe}`}>{s.stufe === 'giftig' ? '⚠ ' : ''}{s.text}</span>
      </div>
      <h3>{p.name}</h3>
      {p.botanisch && <div class="bot">{p.botanisch}</div>}
      {p.warnung && <div class={`hinweis ${s.stufe === 'giftig' ? 'gefahr' : 'warnung'}`}>{p.warnung}</div>}
      <dl>
        <dt>Licht</dt>
        <dd>{p.licht.map((l) => LICHT_TEXT[l].split(' –')[0]).join(', ')}</dd>
        <dt>Gießen</dt>
        <dd>{giessText(p)}</dd>
        <dt>Pflege</dt>
        <dd>{p.pflege}</dd>
      </dl>
      {p.tipp && <p class="leise" style="margin:0">{p.tipp}</p>}
      <div class="quelle">
        Quelle:{' '}
        {p.quelle?.url ? (
          <a href={p.quelle.url} target="_blank" rel="noopener noreferrer">
            {p.quelle.name}
          </a>
        ) : (
          'keine'
        )}
        {p.quelle?.geprueft && <> · geprüft am {new Date(p.quelle.geprueft).toLocaleDateString('de-AT')}</>}
      </div>
      {kinder}
    </article>
  );
}
