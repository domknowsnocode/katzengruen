import { useMemo, useRef, useState } from 'preact/hooks';
import type { Element } from '../../lib/raum';
import type { Stil } from '../../lib/katalog';
import { farbeFuer } from '../../lib/katalog';
import { anwenden, bodenKalibrierung, GeometrieFehler, projiziereMoebel, pxProCm, type Punkt } from '../../lib/geometrie';
import { erkenne, kiVerfuegbar, type Erkennung } from '../../lib/ki';
import type { RaumFoto } from './typen';

function svgPunkt(svg: SVGSVGElement, e: PointerEvent | MouseEvent): Punkt {
  const pt = svg.createSVGPoint();
  pt.x = e.clientX;
  pt.y = e.clientY;
  const r = pt.matrixTransform(svg.getScreenCTM()!.inverse());
  return { x: r.x, y: r.y };
}

const BODEN_NAMEN = ['vorne links', 'vorne rechts', 'hinten rechts', 'hinten links'];

export function FotoEditor({
  foto, setFoto, elemente, stil, akzent, raumHoehe, loeschen,
}: {
  foto: RaumFoto;
  setFoto: (f: RaumFoto) => void;
  elemente: Element[];
  stil?: Stil;
  akzent: string;
  raumHoehe: number;
  loeschen: () => void;
}) {
  const svg = useRef<SVGSVGElement>(null);
  const [punkte, setPunkte] = useState<Punkt[]>([]);
  const [cm, setCm] = useState(foto.modus === 'wand' ? 200 : 0);
  const [bodenB, setBodenB] = useState(200);
  const [bodenT, setBodenT] = useState(140);
  const [fehler, setFehler] = useState('');
  const [zug, setZug] = useState<{ id: string; dx: number; dy: number } | null>(null);
  const [ki, setKi] = useState<{ status: 'aus' | 'laedt' | 'fertig' | 'fehler'; prozent: number; e: Erkennung[] }>({ status: 'aus', prozent: 0, e: [] });

  const kalibriert = foto.modus === 'wand' ? !!foto.referenz : !!foto.boden;
  const benoetigt = foto.modus === 'wand' ? 2 : 4;
  const linie = Math.max(2, foto.breitePx / 300);

  const kal = useMemo(() => {
    try {
      if (foto.modus === 'wand' && foto.referenz) return { art: 'wand' as const, s: pxProCm(foto.referenz.a, foto.referenz.b, foto.referenz.cm) };
      if (foto.modus === 'boden' && foto.boden) return { art: 'boden' as const, ...bodenKalibrierung(foto.boden.punkte, foto.boden.breite, foto.boden.tiefe) };
    } catch {
      return null;
    }
    return null;
  }, [foto.modus, foto.referenz, foto.boden]);

  function kalibrierungSpeichern() {
    setFehler('');
    try {
      if (foto.modus === 'wand') {
        pxProCm(punkte[0], punkte[1], cm);
        setFoto({ ...foto, referenz: { a: punkte[0], b: punkte[1], cm } });
      } else {
        bodenKalibrierung(punkte, bodenB, bodenT);
        setFoto({ ...foto, boden: { punkte, breite: bodenB, tiefe: bodenT } });
      }
      setPunkte([]);
    } catch (e) {
      setFehler(e instanceof GeometrieFehler ? e.message : 'Kalibrierung fehlgeschlagen.');
    }
  }

  function klickAufFoto(e: MouseEvent) {
    if (kalibriert || !svg.current || punkte.length >= benoetigt) return;
    setPunkte([...punkte, svgPunkt(svg.current, e)]);
  }

  const platziert = foto.platzierungen
    .map((p) => ({ p, e: elemente.find((x) => x.id === p.elementId) }))
    .filter((x): x is { p: (typeof foto.platzierungen)[number]; e: Element } => !!x.e)
    .sort((a, b) => a.p.y - b.p.y);

  const hinweise: string[] = [];
  const formen = platziert.map(({ p, e }) => {
    const farbe = farbeFuer(e, stil, akzent);
    if (!kal) return null;
    if (kal.art === 'wand') {
      const b = e.breite * kal.s, h = e.hoehe * kal.s;
      if (p.y - h < 0) hinweise.push(`${e.name} ragt oben aus dem Bild – prüfe, ob es unter Decke/Fenster passt (Raumhöhe ${raumHoehe} cm).`);
      return (
        <g key={e.id} data-id={e.id}>
          <rect x={p.x - b / 2} y={p.y - h} width={b} height={h} fill={farbe} fill-opacity={0.8} stroke="#22302b" stroke-width={linie} rx={e.art === 'pflanze' ? b / 3 : linie} />
          <text x={p.x} y={p.y - h / 2} text-anchor="middle" font-size={Math.max(12, b / 8)} fill="#111" pointer-events="none">{e.name}</text>
        </g>
      );
    }
    try {
      const pr = projiziereMoebel(kal.zuWelt, kal.zuBild, p, e.breite, e.tiefe, e.hoehe);
      const fb = foto.boden!;
      if (pr.welt.x < -20 || pr.welt.y < -20 || pr.welt.x > fb.breite + 20 || pr.welt.y > fb.tiefe + 20)
        hinweise.push(`${e.name} steht außerhalb der vermessenen Bodenfläche – dort ist der Maßstab weniger genau.`);
      const { links, rechts, hoehePx } = pr.front;
      const grund = pr.grund.map((q) => `${q.x},${q.y}`).join(' ');
      const front = `${links.x},${links.y} ${rechts.x},${rechts.y} ${rechts.x},${rechts.y - hoehePx} ${links.x},${links.y - hoehePx}`;
      return (
        <g key={e.id} data-id={e.id}>
          <polygon points={grund} fill={farbe} fill-opacity={0.35} stroke="#22302b" stroke-width={linie / 2} />
          <polygon points={front} fill={farbe} fill-opacity={0.8} stroke="#22302b" stroke-width={linie} />
          <text x={(links.x + rechts.x) / 2} y={links.y - hoehePx / 2} text-anchor="middle" font-size={Math.max(12, (rechts.x - links.x) / 8)} fill="#111" pointer-events="none">{e.name}</text>
        </g>
      );
    } catch {
      hinweise.push(`${e.name} liegt hinter dem Horizont des Bodens – bitte weiter nach unten ziehen.`);
      return null;
    }
  });

  function hinzufuegen(id: string) {
    if (!kal) return;
    let y = foto.hoehePx * 0.85;
    if (kal.art === 'boden') {
      // Mitte der vermessenen Fläche
      const m = anwenden(kal.zuBild, { x: foto.boden!.breite / 2, y: foto.boden!.tiefe / 3 });
      setFoto({ ...foto, platzierungen: [...foto.platzierungen, { elementId: id, x: m.x, y: m.y }] });
      return;
    }
    if (foto.referenz) y = Math.max(foto.referenz.a.y, foto.referenz.b.y);
    setFoto({ ...foto, platzierungen: [...foto.platzierungen, { elementId: id, x: foto.breitePx / 2, y }] });
  }

  async function kiStarten() {
    setKi({ status: 'laedt', prozent: 0, e: [] });
    try {
      const e = await erkenne(foto.bild, ['Fenster', 'Tür', 'Boden', 'Sofa', 'Sessel', 'Stuhl', 'Bett', 'Tisch', 'Couchtisch', 'Schrank', 'Kleiderschrank', 'Kommode', 'Regal', 'Bücherregal'], (p) => setKi((k) => ({ ...k, prozent: p })));
      setKi({ status: 'fertig', prozent: 100, e });
    } catch {
      setKi({ status: 'fehler', prozent: 0, e: [] });
    }
  }

  return (
    <div class="karte stapel">
      <div style="display:flex;gap:.5rem;flex-wrap:wrap;align-items:center;justify-content:space-between">
        <strong>{foto.modus === 'wand' ? '📐 Frontales Wandfoto' : '📐 Schräges Raumfoto (Boden)'}</strong>
        <button class="klein" onClick={() => confirm('Foto und Platzierungen löschen?') && loeschen()}>Foto löschen</button>
      </div>

      {!kalibriert && (
        <div class="hinweis">
          {foto.modus === 'wand' ? (
            <>Tippe auf <strong>zwei Punkte</strong> mit bekanntem Abstand, z. B. Ober- und Unterkante der Tür oder linke und rechte Wandecke. ({punkte.length}/2)</>
          ) : (
            <>
              Tippe auf <strong>vier Bodenpunkte</strong> eines Rechtecks mit bekannter Größe (z. B. Teppichecken oder Fliesen) in dieser Reihenfolge:{' '}
              {BODEN_NAMEN.map((n, i) => <strong style={{ opacity: i === punkte.length ? 1 : 0.5 }}>{i + 1}. {n} </strong>)} ({punkte.length}/4)
            </>
          )}
        </div>
      )}

      <svg
        ref={svg}
        viewBox={`0 0 ${foto.breitePx} ${foto.hoehePx}`}
        style={{ width: '100%', borderRadius: '10px', touchAction: kalibriert ? 'none' : 'auto', cursor: kalibriert ? 'default' : 'crosshair' }}
        onClick={klickAufFoto}
        onPointerMove={(e) => {
          if (!zug || !svg.current) return;
          const p = svgPunkt(svg.current, e);
          setFoto({ ...foto, platzierungen: foto.platzierungen.map((x) => (x.elementId === zug.id ? { ...x, x: p.x - zug.dx, y: p.y - zug.dy } : x)) });
        }}
        onPointerUp={() => setZug(null)}
        onPointerDown={(e) => {
          if (!kalibriert || !svg.current) return;
          const g = (e.target as SVGElement).closest('g[data-id]');
          if (!g) return;
          const id = g.getAttribute('data-id')!;
          const pl = foto.platzierungen.find((x) => x.elementId === id)!;
          const p = svgPunkt(svg.current, e);
          svg.current.setPointerCapture(e.pointerId);
          setZug({ id, dx: p.x - pl.x, dy: p.y - pl.y });
        }}
      >
        <image href={foto.bild} x={0} y={0} width={foto.breitePx} height={foto.hoehePx} />
        {ki.e.map((k) => <image href={k.maske} x={0} y={0} width={foto.breitePx} height={foto.hoehePx} preserveAspectRatio="none" opacity={0.8} />)}
        {foto.referenz && <line x1={foto.referenz.a.x} y1={foto.referenz.a.y} x2={foto.referenz.b.x} y2={foto.referenz.b.y} stroke="#c8664a" stroke-width={linie * 1.5} stroke-dasharray={`${linie * 4} ${linie * 2}`} />}
        {foto.boden && <polygon points={foto.boden.punkte.map((p) => `${p.x},${p.y}`).join(' ')} fill="#c8664a22" stroke="#c8664a" stroke-width={linie} stroke-dasharray={`${linie * 4} ${linie * 2}`} />}
        {punkte.map((p, i) => (
          <g>
            <circle cx={p.x} cy={p.y} r={linie * 5} fill="#c8664a" stroke="#fff" stroke-width={linie} />
            <text x={p.x} y={p.y + linie * 2} text-anchor="middle" font-size={linie * 7} fill="#fff">{i + 1}</text>
          </g>
        ))}
        {formen}
      </svg>

      {!kalibriert && punkte.length === benoetigt && (
        <div class="stapel">
          {foto.modus === 'wand' ? (
            <label>
              Abstand zwischen den beiden Punkten in cm
              <input type="number" min={1} value={cm} onInput={(e) => setCm(Number((e.target as HTMLInputElement).value))} />
            </label>
          ) : (
            <div style="display:flex;gap:.5rem">
              <label style="flex:1">Breite (Punkt 1 → 2) in cm<input type="number" min={1} value={bodenB} onInput={(e) => setBodenB(Number((e.target as HTMLInputElement).value))} /></label>
              <label style="flex:1">Tiefe (Punkt 2 → 3) in cm<input type="number" min={1} value={bodenT} onInput={(e) => setBodenT(Number((e.target as HTMLInputElement).value))} /></label>
            </div>
          )}
          <div style="display:flex;gap:.5rem">
            <button class="primaer" onClick={kalibrierungSpeichern}>Maßstab übernehmen</button>
            <button onClick={() => setPunkte([])}>Punkte neu setzen</button>
          </div>
        </div>
      )}
      {fehler && <div class="hinweis gefahr">{fehler}</div>}

      {kalibriert && kal && (
        <>
          <p class="leise" style="margin:0">
            {kal.art === 'wand'
              ? `Maßstab: ${kal.s.toFixed(2)} Pixel pro cm (gilt genau für die Wandebene). Möbel unten auf die Bodenlinie der Wand ziehen.`
              : 'Maßstab aus dem Bodenrechteck: Möbel weiter hinten werden automatisch kleiner. Die Grundfläche ist exakt, die Höhe ist eine Näherung.'}{' '}
            <button class="klein" onClick={() => setFoto({ ...foto, referenz: undefined, boden: undefined, platzierungen: [] })}>Neu vermessen</button>
          </p>
          <div style="display:flex;gap:.4rem;flex-wrap:wrap">
            {elemente.filter((e) => !foto.platzierungen.some((p) => p.elementId === e.id)).map((e) => (
              <button class="klein" onClick={() => hinzufuegen(e.id)}>+ {e.name}</button>
            ))}
            {elemente.length === 0 && <span class="leise">Füge zuerst unten im Grundriss Möbel oder Pflanzen hinzu.</span>}
          </div>
          {foto.platzierungen.length > 0 && (
            <div style="display:flex;gap:.4rem;flex-wrap:wrap">
              {platziert.map(({ e }) => (
                <button class="klein" onClick={() => setFoto({ ...foto, platzierungen: foto.platzierungen.filter((p) => p.elementId !== e.id) })}>✕ {e.name}</button>
              ))}
            </div>
          )}
          {hinweise.map((h) => <div class="hinweis warnung">{h}</div>)}
        </>
      )}

      {kiVerfuegbar() && ki.status !== 'fertig' && (
        <div>
          <button class="klein" onClick={kiStarten} disabled={ki.status === 'laedt'}>🤖 Vorhandene Möbel, Fenster und Boden erkennen (KI)</button>
          {ki.status === 'laedt' && <span class="leise"> {ki.prozent < 100 ? `Modell lädt … ${ki.prozent} %` : 'Analyse läuft …'}</span>}
          {ki.status === 'fehler' && <span class="leise"> KI nicht verfügbar – alles andere funktioniert weiter.</span>}
        </div>
      )}
      {ki.status === 'fertig' && (
        <p class="leise" style="margin:0">
          KI erkannt: {ki.e.length ? ki.e.map((k) => k.label).join(', ') : 'nichts'}. Die Boden-Markierung hilft beim Setzen der vier Punkte.{' '}
          <button class="klein" onClick={() => setKi({ status: 'aus', prozent: 0, e: [] })}>Ausblenden</button>
        </p>
      )}
    </div>
  );
}
