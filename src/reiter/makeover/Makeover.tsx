import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { Katzenprofil, Pflanze } from '../../typen';
import { alle, loesche, schreibe } from '../../lib/speicher';
import { pruefeRaum, grundflaeche, stehtImWeg, type Element } from '../../lib/raum';
import { MOEBEL, STILE, begleitfarben, elementAusMoebel, elementAusPflanze, neueId, type PflanzenGroesse } from '../../lib/katalog';
import { sichereVorschlaege } from '../../sicherheit/pflanzen';
import { dateiZuDataUrl, ladeBild } from '../../lib/bild';
import { Grundriss } from './Grundriss';
import { FotoEditor } from './FotoEditor';
import type { Entwurf, RaumFoto } from './typen';

function neuerEntwurf(): Entwurf {
  return {
    raum: { id: neueId(), name: 'Wohnzimmer', breite: 400, tiefe: 350, hoehe: 250 },
    elemente: [],
    stilId: 'skandinavisch',
    akzent: STILE[0].farben.akzent,
    fotos: [],
    geaendert: new Date().toISOString(),
  };
}

/** Setzt neue Elemente an die erste freie Stelle entlang der Wände (Raster 10 cm). */
function freierPlatz(e: Element, vorhandene: Element[], breite: number, tiefe: number): Element {
  const { b, t } = grundflaeche(e);
  for (let y = 0; y + t <= tiefe; y += 10)
    for (let x = 0; x + b <= breite; x += 10) {
      const k = { ...e, x, y };
      if (!stehtImWeg(e) || !vorhandene.some((v) => stehtImWeg(v) && v.x < x + b && x < v.x + grundflaeche(v).b && v.y < y + t && y < v.y + grundflaeche(v).t)) return k;
    }
  return { ...e, x: 0, y: 0 };
}

function Zahl({ wert, setze, label }: { wert: number; setze: (n: number) => void; label: string }) {
  return (
    <label style="flex:1;min-width:80px;margin:0">
      {label}
      <input type="number" min={1} value={wert} onInput={(e) => setze(Math.max(0, Number((e.target as HTMLInputElement).value) || 0))} />
    </label>
  );
}

export function Makeover({ pflanzen, profil }: { pflanzen: Pflanze[]; profil?: Katzenprofil }) {
  const [entwuerfe, setEntwuerfe] = useState<Entwurf[] | null>(null);
  const [aktivId, setAktivId] = useState<string | null>(null);
  const [auswahl, setAuswahl] = useState<string | null>(null);
  const [moebelWahl, setMoebelWahl] = useState(MOEBEL[0].id);
  const [pflanzeWahl, setPflanzeWahl] = useState('');
  const [groesse, setGroesse] = useState<PflanzenGroesse>('mittel');
  const speicherTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    alle<Entwurf>('raeume').then((r) => {
      const liste = Object.values(r).sort((a, b) => b.geaendert.localeCompare(a.geaendert));
      setEntwuerfe(liste);
      setAktivId(liste[0]?.raum.id ?? null);
    });
  }, []);

  const sicherePflanzen = useMemo(() => sichereVorschlaege(pflanzen), [pflanzen]);
  const e = entwuerfe?.find((x) => x.raum.id === aktivId);
  const stil = STILE.find((s) => s.id === e?.stilId);
  const warnungen = useMemo(() => (e ? pruefeRaum(e.raum, e.elemente, profil) : []), [e, profil]);

  function aendern(f: (x: Entwurf) => Entwurf) {
    if (!e || !entwuerfe) return;
    const neu = { ...f(e), geaendert: new Date().toISOString() };
    setEntwuerfe(entwuerfe.map((x) => (x.raum.id === neu.raum.id ? neu : x)));
    clearTimeout(speicherTimer.current);
    speicherTimer.current = window.setTimeout(() => schreibe('raeume', neu.raum.id, neu), 400);
  }

  function neu() {
    const n = neuerEntwurf();
    setEntwuerfe([n, ...(entwuerfe ?? [])]);
    setAktivId(n.raum.id);
    schreibe('raeume', n.raum.id, n);
  }

  function elementHinzu(el: Element | null) {
    if (!el || !e) return;
    const platziert = freierPlatz(el, e.elemente, e.raum.breite, e.raum.tiefe);
    aendern((x) => ({ ...x, elemente: [...x.elemente, platziert] }));
    setAuswahl(platziert.id);
  }

  function stilUebernehmen() {
    if (!e || !stil) return;
    let liste = [...e.elemente];
    for (const id of stil.empfohleneMoebel) {
      const m = MOEBEL.find((x) => x.id === id);
      if (m) liste.push(freierPlatz(elementAusMoebel(m), liste, e.raum.breite, e.raum.tiefe));
    }
    for (const id of stil.empfohlenePflanzen) {
      const p = sicherePflanzen.find((x) => x.id === id);
      const el = p && elementAusPflanze(p, 'mittel');
      if (el) liste.push(freierPlatz(el, liste, e.raum.breite, e.raum.tiefe));
    }
    aendern((x) => ({ ...x, elemente: liste }));
  }

  async function fotoHinzu(datei: File | undefined, modus: RaumFoto['modus']) {
    if (!datei || !e) return;
    const bild = await dateiZuDataUrl(datei, 1600);
    const img = await ladeBild(bild);
    const f: RaumFoto = { id: neueId(), bild, breitePx: img.naturalWidth, hoehePx: img.naturalHeight, modus, platzierungen: [] };
    aendern((x) => ({ ...x, fotos: [...x.fotos, f] }));
  }

  if (!entwuerfe) return <p>Lade …</p>;

  const gewaehlt = e?.elemente.find((x) => x.id === auswahl);
  const katalogHinweis = gewaehlt && MOEBEL.find((m) => m.id === gewaehlt.katalogId)?.katzenhinweis;

  return (
    <div class="stapel">
      <h2>🛋️ Raumgetreues Makeover</h2>
      <div class="filter">
        <label>
          Raum
          <select value={aktivId ?? ''} onChange={(ev) => setAktivId((ev.target as HTMLSelectElement).value)}>
            {entwuerfe.map((x) => <option value={x.raum.id}>{x.raum.name}</option>)}
            {entwuerfe.length === 0 && <option value="">– noch kein Raum –</option>}
          </select>
        </label>
        <button class="primaer" onClick={neu}>+ Neuer Raum</button>
        {e && (
          <button onClick={async () => {
            if (!confirm(`Raum „${e.raum.name}“ mit allen Fotos löschen?`)) return;
            await loesche('raeume', e.raum.id);
            const rest = entwuerfe.filter((x) => x !== e);
            setEntwuerfe(rest);
            setAktivId(rest[0]?.raum.id ?? null);
          }}>Raum löschen</button>
        )}
      </div>

      {!e && <p>Lege einen Raum an, um loszulegen.</p>}
      {e && (
        <>
          <section class="karte stapel">
            <h3>1. Raummaße</h3>
            <div style="display:flex;gap:.5rem;flex-wrap:wrap">
              <label style="flex:2;min-width:140px;margin:0">
                Name
                <input value={e.raum.name} onInput={(ev) => aendern((x) => ({ ...x, raum: { ...x.raum, name: (ev.target as HTMLInputElement).value } }))} />
              </label>
              <Zahl label="Breite (cm)" wert={e.raum.breite} setze={(n) => aendern((x) => ({ ...x, raum: { ...x.raum, breite: n } }))} />
              <Zahl label="Tiefe (cm)" wert={e.raum.tiefe} setze={(n) => aendern((x) => ({ ...x, raum: { ...x.raum, tiefe: n } }))} />
              <Zahl label="Höhe (cm)" wert={e.raum.hoehe} setze={(n) => aendern((x) => ({ ...x, raum: { ...x.raum, hoehe: n } }))} />
            </div>
          </section>

          <section class="karte stapel">
            <h3>2. Einrichtungsstil & Farbakzent</h3>
            <div class="raster" style="grid-template-columns:repeat(auto-fill,minmax(180px,1fr))">
              {STILE.map((s) => (
                <button
                  style={{ display: 'block', textAlign: 'left', borderWidth: s.id === e.stilId ? '3px' : '1px', borderColor: s.id === e.stilId ? 'var(--gruen)' : 'var(--rand)' }}
                  onClick={() => aendern((x) => ({ ...x, stilId: s.id, akzent: s.farben.akzent }))}
                >
                  <div style="display:flex;gap:3px;margin-bottom:.3rem">
                    {Object.entries(s.farben).filter(([k]) => k !== 'pflanze').map(([, f]) => <span style={{ background: f, width: '18px', height: '18px', borderRadius: '4px', border: '1px solid #0002' }} />)}
                  </div>
                  <strong>{s.name}</strong>
                  <div class="leise">{s.beschreibung}</div>
                </button>
              ))}
            </div>
            {stil && (
              <div class="spalten">
                <div>
                  <label>
                    Dein Farbakzent
                    <input type="color" value={e.akzent} onInput={(ev) => aendern((x) => ({ ...x, akzent: (ev.target as HTMLInputElement).value }))} style="height:48px" />
                  </label>
                  <p class="leise" style="margin:0">
                    Der Akzent wird gezielt bei Sessel, Kratzbaum und anderen Akzent-Elementen eingesetzt. Passende Begleittöne für Kissen, Übertöpfe und Bilder:
                  </p>
                  <div style="display:flex;gap:.4rem;margin-top:.4rem">
                    {[e.akzent, ...begleitfarben(e.akzent)].map((f) => (
                      <span title={f} style={{ background: f, width: '36px', height: '36px', borderRadius: '8px', border: '1px solid #0002' }} />
                    ))}
                  </div>
                </div>
                <div>
                  <strong>Tipps für {stil.name} mit Katze</strong>
                  <ul class="leise">{stil.tipps.map((t) => <li>{t}</li>)}</ul>
                  <button onClick={stilUebernehmen}>Stil-Vorschläge in den Raum übernehmen</button>
                </div>
              </div>
            )}
          </section>

          <section class="karte stapel">
            <h3>3. Möbel & Pflanzen</h3>
            <div class="filter">
              <label style="flex:2;min-width:200px">
                Möbel aus dem Katalog
                <select value={moebelWahl} onChange={(ev) => setMoebelWahl((ev.target as HTMLSelectElement).value)}>
                  {[...new Set(MOEBEL.map((m) => m.kategorie))].map((k) => (
                    <optgroup label={k}>
                      {MOEBEL.filter((m) => m.kategorie === k).map((m) => <option value={m.id}>{m.name} ({m.breite} × {m.tiefe} × {m.hoehe} cm)</option>)}
                    </optgroup>
                  ))}
                </select>
              </label>
              <button onClick={() => elementHinzu(elementAusMoebel(MOEBEL.find((m) => m.id === moebelWahl)!))}>Hinzufügen</button>
            </div>
            <div class="filter">
              <label style="flex:2;min-width:200px">
                Katzensichere Pflanze
                <select value={pflanzeWahl} onChange={(ev) => setPflanzeWahl((ev.target as HTMLSelectElement).value)}>
                  <option value="">– wählen –</option>
                  {sicherePflanzen.map((p) => <option value={p.id}>{p.name}</option>)}
                </select>
              </label>
              <label>
                Größe
                <select value={groesse} onChange={(ev) => setGroesse((ev.target as HTMLSelectElement).value as PflanzenGroesse)}>
                  <option value="klein">klein (Ø 15, 30 cm hoch)</option>
                  <option value="mittel">mittel (Ø 25, 60 cm hoch)</option>
                  <option value="gross">groß (Ø 35, 120 cm hoch)</option>
                </select>
              </label>
              <button disabled={!pflanzeWahl} onClick={() => elementHinzu(elementAusPflanze(sicherePflanzen.find((p) => p.id === pflanzeWahl)!, groesse))}>Hinzufügen</button>
            </div>

            {gewaehlt && (
              <div class="karte stapel" style="background:var(--gruen-hell)">
                <strong>Ausgewählt: {gewaehlt.name}</strong>
                <div style="display:flex;gap:.5rem;flex-wrap:wrap">
                  {(['breite', 'tiefe', 'hoehe'] as const).map((k) => (
                    <Zahl label={`${{ breite: 'Breite', tiefe: 'Tiefe', hoehe: 'Höhe' }[k]} (cm)`} wert={gewaehlt[k]} setze={(n) => aendern((x) => ({ ...x, elemente: x.elemente.map((el) => (el.id === gewaehlt.id ? { ...el, [k]: n } : el)) }))} />
                  ))}
                </div>
                {katalogHinweis && <div class="leise">🐈 {katalogHinweis}</div>}
                <div style="display:flex;gap:.5rem;flex-wrap:wrap">
                  <button class="klein" onClick={() => aendern((x) => ({ ...x, elemente: x.elemente.map((el) => (el.id === gewaehlt.id ? { ...el, gedreht: !el.gedreht } : el)) }))}>⟳ Drehen</button>
                  <button class="klein" onClick={() => { aendern((x) => ({ ...x, elemente: x.elemente.filter((el) => el.id !== gewaehlt.id), fotos: x.fotos.map((f) => ({ ...f, platzierungen: f.platzierungen.filter((p) => p.elementId !== gewaehlt.id) })) })); setAuswahl(null); }}>Entfernen</button>
                </div>
              </div>
            )}

            <h3 style="margin-top:.5rem">2D-Grundriss</h3>
            <p class="leise" style="margin:0">Maßstabsgetreu (Raster 50 cm). Elemente ziehen zum Verschieben, antippen zum Bearbeiten. Gestrichelt = an der Wand montiert.</p>
            <Grundriss
              raum={e.raum}
              elemente={e.elemente}
              warnungen={warnungen}
              stil={stil}
              akzent={e.akzent}
              auswahl={auswahl}
              setAuswahl={setAuswahl}
              verschiebe={(id, x, y) => aendern((d) => ({ ...d, elemente: d.elemente.map((el) => (el.id === id ? { ...el, x, y } : el)) }))}
            />
            {warnungen.length > 0 ? (
              <div class="stapel">
                {warnungen.map((w) => (
                  <div class={`hinweis ${w.art === 'kippen' ? 'warnung' : 'gefahr'}`} style="cursor:pointer" onClick={() => w.elementId && setAuswahl(w.elementId)}>
                    {w.art === 'kippen' ? '⚠ ' : '⛔ '}{w.text}
                  </div>
                ))}
              </div>
            ) : (
              e.elemente.length > 0 && <div class="hinweis">✓ Alles passt in den Raum.</div>
            )}
          </section>

          <section class="karte stapel">
            <h3>4. Raumfotos</h3>
            <p class="leise" style="margin:0">
              <strong>Frontales Wandfoto:</strong> exakt in der Wandebene, z. B. für Regale, Sofa an der Wand, Bilder.{' '}
              <strong>Schräges Raumfoto:</strong> vier Bodenpunkte vermessen – Möbel werden je nach Entfernung richtig skaliert
              (Grundfläche exakt, Höhe angenähert). Der Grundriss oben bleibt die genaue Kontrolle.
            </p>
            <div class="filter">
              <label>
                Frontales Wandfoto hinzufügen
                <input type="file" accept="image/*" onChange={(ev) => fotoHinzu((ev.target as HTMLInputElement).files?.[0], 'wand')} />
              </label>
              <label>
                Schräges Raumfoto hinzufügen
                <input type="file" accept="image/*" onChange={(ev) => fotoHinzu((ev.target as HTMLInputElement).files?.[0], 'boden')} />
              </label>
            </div>
            {e.fotos.map((f) => (
              <FotoEditor
                key={f.id}
                foto={f}
                setFoto={(neu) => aendern((x) => ({ ...x, fotos: x.fotos.map((y) => (y.id === neu.id ? neu : y)) }))}
                loeschen={() => aendern((x) => ({ ...x, fotos: x.fotos.filter((y) => y.id !== f.id) }))}
                elemente={e.elemente}
                stil={stil}
                akzent={e.akzent}
                raumHoehe={e.raum.hoehe}
              />
            ))}
          </section>
        </>
      )}
    </div>
  );
}
