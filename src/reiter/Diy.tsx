import { useMemo, useState } from 'preact/hooks';
import type { Pflanze } from '../typen';
import daten from '../daten/diy-projekte.json';
import { passendeProjekte, projektKosten, type DiyProjekt } from '../sicherheit/diy';

const PROJEKTE = daten as DiyProjekt[];
const BEREICHE = [...new Set(PROJEKTE.map((p) => p.bereich))];
const SCHWIERIGKEIT = { leicht: '🟢 leicht', mittel: '🟡 mittel', anspruchsvoll: '🔴 anspruchsvoll' } as const;

function euro(n: number) {
  return n.toLocaleString('de-AT', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
}

export function Diy({ pflanzen }: { pflanzen: Pflanze[] }) {
  const [budget, setBudget] = useState<number | null>(null);
  const [bereich, setBereich] = useState('');
  const [schwierigkeit, setSchwierigkeit] = useState('');
  const [offen, setOffen] = useState<string | null>(null);
  const [erledigt, setErledigt] = useState<Record<string, boolean>>({});

  const sicher = useMemo(() => passendeProjekte(PROJEKTE, pflanzen, budget), [pflanzen, budget]);
  const liste = sicher.filter((p) => (!bereich || p.bereich === bereich) && (!schwierigkeit || p.schwierigkeit === schwierigkeit));
  const projekt = PROJEKTE.find((p) => p.id === offen);

  if (projekt) {
    const kosten = projektKosten(projekt);
    return (
      <div class="stapel">
        <button class="klein" style="align-self:flex-start" onClick={() => setOffen(null)}>← Alle Projekte</button>
        <h2 style="margin:0">{projekt.titel}</h2>
        <p style="margin:0">{projekt.kurz}</p>
        <div style="display:flex;gap:.5rem;flex-wrap:wrap">
          <span class="marke">{projekt.bereich}</span>
          <span class="marke">{SCHWIERIGKEIT[projekt.schwierigkeit]}</span>
          <span class="marke">⏱ {projekt.zeit}</span>
          <span class="marke">≈ {euro(kosten)}</span>
        </div>
        <div class="hinweis">
          <strong>🐈 Katzensicherheit</strong>
          <ul style="margin:.3rem 0 0">{projekt.katzensicherheit.map((t) => <li>{t}</li>)}</ul>
          {projekt.kippschutz && <p style="margin:.3rem 0 0"><strong>Kippschutz:</strong> {projekt.kippschutz}</p>}
        </div>
        <div class="spalten">
          <section class="karte">
            <h3>Material</h3>
            <table style="width:100%;border-collapse:collapse">
              <tbody>
                {projekt.material.map((m) => (
                  <tr style="border-bottom:1px solid var(--rand)">
                    <td style="padding:.3rem 0">{m.name}<div class="leise">{m.menge}</div></td>
                    <td style="text-align:right;white-space:nowrap">{m.preisEuro ? euro(m.preisEuro) : 'vorhanden'}</td>
                  </tr>
                ))}
                <tr>
                  <td style="padding:.3rem 0"><strong>Summe (Schätzung)</strong></td>
                  <td style="text-align:right"><strong>{euro(kosten)}</strong></td>
                </tr>
              </tbody>
            </table>
            <p class="leise">Schätzpreise für österreichische Baumärkte, Stand 2026. Werkzeug ist nicht eingerechnet.</p>
          </section>
          <section class="karte">
            <h3>Werkzeug</h3>
            <ul>{projekt.werkzeug.map((w) => <li>{w}</li>)}</ul>
          </section>
        </div>
        <section class="karte">
          <h3>Schritt für Schritt</h3>
          <ol class="schritte" style="padding-left:0;list-style:none">
            {projekt.schritte.map((s, i) => {
              const k = `${projekt.id}-${i}`;
              return (
                <li style="margin:.4rem 0">
                  <label style="display:flex;gap:.6rem;align-items:flex-start;margin:0;font-weight:normal;cursor:pointer">
                    <input type="checkbox" style="width:auto;margin-top:.25rem" checked={!!erledigt[k]} onChange={() => setErledigt({ ...erledigt, [k]: !erledigt[k] })} />
                    <span style={{ textDecoration: erledigt[k] ? 'line-through' : 'none', opacity: erledigt[k] ? 0.6 : 1 }}>
                      <strong>{i + 1}.</strong> {s}
                    </span>
                  </label>
                </li>
              );
            })}
          </ol>
        </section>
      </div>
    );
  }

  return (
    <div class="stapel">
      <h2>🔨 DIY & Budget</h2>
      <p class="leise" style="margin:0">
        Alle Projekte sind kippsicher geplant, ohne verschluckbare Kleinteile und nur mit speichelechten (EN 71-3) oder
        lösemittelfreien Farben, Ölen und Klebern. Pflanzen kommen nur vor, wenn sie als katzensicher bestätigt sind.
      </p>
      <div class="filter">
        <label>
          Budget: {budget === null ? 'beliebig' : `bis ${euro(budget)}`}
          <input
            type="range" min={10} max={210} step={10} value={budget ?? 210}
            onInput={(e) => { const v = Number((e.target as HTMLInputElement).value); setBudget(v >= 210 ? null : v); }}
          />
        </label>
        <label>
          Bereich
          <select value={bereich} onChange={(e) => setBereich((e.target as HTMLSelectElement).value)}>
            <option value="">alle</option>
            {BEREICHE.map((b) => <option>{b}</option>)}
          </select>
        </label>
        <label>
          Schwierigkeit
          <select value={schwierigkeit} onChange={(e) => setSchwierigkeit((e.target as HTMLSelectElement).value)}>
            <option value="">alle</option>
            {Object.entries(SCHWIERIGKEIT).map(([k, t]) => <option value={k}>{t}</option>)}
          </select>
        </label>
      </div>
      <p style="margin:0">{liste.length} {liste.length === 1 ? 'Projekt passt' : 'Projekte passen'}.</p>
      <div class="raster">
        {liste.map((p) => (
          <button class="karte" style="text-align:left;display:flex;flex-direction:column;gap:.4rem;cursor:pointer" onClick={() => { setOffen(p.id); window.scrollTo(0, 0); }}>
            <strong>{p.titel}</strong>
            <span class="leise">{p.kurz}</span>
            <span style="display:flex;gap:.4rem;flex-wrap:wrap;margin-top:auto">
              <span class="marke">{p.bereich}</span>
              <span class="marke">{SCHWIERIGKEIT[p.schwierigkeit]}</span>
              <span class="marke">⏱ {p.zeit}</span>
              <span class="marke">≈ {euro(projektKosten(p))}</span>
            </span>
          </button>
        ))}
      </div>
      {liste.length === 0 && <div class="hinweis">Kein Projekt in diesem Rahmen – erhöhe das Budget oder entferne einen Filter.</div>}
    </div>
  );
}
