import { useRef, useState } from 'preact/hooks';
import type { Element, Raum, Warnung } from '../../lib/raum';
import { einrasten, grundflaeche } from '../../lib/raum';
import type { Stil } from '../../lib/katalog';
import { farbeFuer } from '../../lib/katalog';

function svgPunkt(svg: SVGSVGElement, e: PointerEvent) {
  const pt = svg.createSVGPoint();
  pt.x = e.clientX;
  pt.y = e.clientY;
  return pt.matrixTransform(svg.getScreenCTM()!.inverse());
}

/** 2D-Grundriss mit echten Maßen (1 Einheit = 1 cm). Möbel per Drag-and-drop verschiebbar, rastet auf 5 cm ein. */
export function Grundriss({
  raum, elemente, warnungen, stil, akzent, auswahl, setAuswahl, verschiebe,
}: {
  raum: Raum;
  elemente: Element[];
  warnungen: Warnung[];
  stil?: Stil;
  akzent: string;
  auswahl: string | null;
  setAuswahl: (id: string | null) => void;
  verschiebe: (id: string, x: number, y: number) => void;
}) {
  const svg = useRef<SVGSVGElement>(null);
  const [zug, setZug] = useState<{ id: string; dx: number; dy: number } | null>(null);
  const rand = 30;
  const problem = new Set(warnungen.filter((w) => w.art !== 'kippen').map((w) => w.elementId));
  const gitter: preact.JSX.Element[] = [];
  for (let x = 50; x < raum.breite; x += 50) gitter.push(<line x1={x} y1={0} x2={x} y2={raum.tiefe} stroke="#00000012" />);
  for (let y = 50; y < raum.tiefe; y += 50) gitter.push(<line x1={0} y1={y} x2={raum.breite} y2={y} stroke="#00000012" />);
  const schrift = Math.max(9, Math.min(raum.breite, raum.tiefe) / 28);

  // Reihenfolge: Teppiche zuerst, wandmontierte zuletzt
  const sortiert = [...elemente].sort((a, b) => (a.hoehe <= 2 ? -1 : 0) - (b.hoehe <= 2 ? -1 : 0) || Number(!!a.wandmontiert) - Number(!!b.wandmontiert));

  return (
    <svg
      ref={svg}
      viewBox={`${-rand} ${-rand} ${raum.breite + 2 * rand} ${raum.tiefe + 2 * rand}`}
      style="width:100%;max-height:70vh;background:#fff;border-radius:10px;border:1px solid var(--rand);touch-action:none"
      onPointerMove={(e) => {
        if (!zug || !svg.current) return;
        const p = svgPunkt(svg.current, e);
        verschiebe(zug.id, einrasten(p.x - zug.dx), einrasten(p.y - zug.dy));
      }}
      onPointerUp={() => setZug(null)}
      onPointerLeave={() => setZug(null)}
      onPointerDown={(e) => { if (e.target === svg.current) setAuswahl(null); }}
      role="img"
      aria-label={`Grundriss ${raum.name}, ${raum.breite} × ${raum.tiefe} cm`}
    >
      <rect x={0} y={0} width={raum.breite} height={raum.tiefe} fill={stil?.farben.boden ?? '#eee'} fill-opacity={0.35} stroke="#22302b" stroke-width={4} />
      {gitter}
      <text x={raum.breite / 2} y={-8} text-anchor="middle" font-size={schrift}>{raum.breite} cm</text>
      <text x={-8} y={raum.tiefe / 2} text-anchor="middle" font-size={schrift} transform={`rotate(-90 ${-8} ${raum.tiefe / 2})`}>{raum.tiefe} cm</text>
      {sortiert.map((e) => {
        const { b, t } = grundflaeche(e);
        const gewaehlt = auswahl === e.id;
        return (
          <g
            style="cursor:move"
            onPointerDown={(ev) => {
              ev.stopPropagation();
              setAuswahl(e.id);
              const p = svgPunkt(svg.current!, ev);
              svg.current?.setPointerCapture?.(ev.pointerId);
              setZug({ id: e.id, dx: p.x - e.x, dy: p.y - e.y });
            }}
          >
            <rect
              x={e.x} y={e.y} width={b} height={t} rx={e.art === 'pflanze' ? b / 2 : 3}
              fill={farbeFuer(e, stil, akzent)} fill-opacity={e.wandmontiert ? 0.45 : 0.85}
              stroke={problem.has(e.id) ? '#b3261e' : gewaehlt ? '#2f5d50' : '#00000055'}
              stroke-width={problem.has(e.id) || gewaehlt ? 3 : 1}
              stroke-dasharray={e.wandmontiert ? '6 4' : undefined}
            />
            {b > 30 && t > 18 && (
              <text x={e.x + b / 2} y={e.y + t / 2} text-anchor="middle" dominant-baseline="middle" font-size={Math.min(schrift, b / 7)} pointer-events="none">
                {e.name}
              </text>
            )}
            {gewaehlt && (
              <text x={e.x + b / 2} y={e.y + t + schrift} text-anchor="middle" font-size={schrift * 0.85} fill="#2f5d50" pointer-events="none">
                {e.breite} × {e.tiefe} × {e.hoehe} cm
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}
