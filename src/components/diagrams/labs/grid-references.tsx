import { useT } from "@/lib/i18n";
import { Arrow, C, DiagramFigure, Label } from "../kit";

/** Four- and six-figure grid references on a small map grid. */
export default function GridReferencesDiagram() {
  const t = useT();
  const x0 = 70;
  const y0 = 250;
  const s = 70;
  return (
    <DiagramFigure
      title={t("Reading a grid reference")}
      caption={t(
        "Give the easting first (along the bottom), then the northing (up the side): along the corridor, then up the stairs. A four-figure reference names the square whose bottom-left corner the lines meet at. A six-figure reference splits that square into tenths to pin down a point inside it.",
      )}
    >
      <rect width={480} height={300} fill={C.paper} />
      <rect x={x0} y={y0 - 3 * s} width={3 * s} height={3 * s} fill={C.land} opacity={0.5} />
      <rect x={x0 + s} y={y0 - 2 * s} width={s} height={s} fill={C.sun} opacity={0.45} />
      {[0, 1, 2, 3].map((i) => (
        <g key={i}>
          <line x1={x0 + i * s} x2={x0 + i * s} y1={y0} y2={y0 - 3 * s} stroke={C.cool} />
          <line x1={x0} x2={x0 + 3 * s} y1={y0 - i * s} y2={y0 - i * s} stroke={C.cool} />
          <text x={x0 + i * s} y={y0 + 16} fontSize={12} textAnchor="middle" fill={C.ink}>
            {String(41 + i)}
          </text>
          <text x={x0 - 8} y={y0 - i * s + 4} fontSize={12} textAnchor="end" fill={C.ink}>
            {String(22 + i)}
          </text>
        </g>
      ))}
      {/* Tenths inside the highlighted square */}
      {Array.from({ length: 9 }, (_, i) => (
        <g key={i}>
          <line
            x1={x0 + s + (i + 1) * 7}
            x2={x0 + s + (i + 1) * 7}
            y1={y0 - s}
            y2={y0 - s - 4}
            stroke={C.ink}
            strokeWidth={0.8}
          />
          <line
            x1={x0 + s}
            x2={x0 + s + 4}
            y1={y0 - s - (i + 1) * 7}
            y2={y0 - s - (i + 1) * 7}
            stroke={C.ink}
            strokeWidth={0.8}
          />
        </g>
      ))}
      {/* Church at 426 237 */}
      <circle cx={x0 + s + 42} cy={y0 - s - 49} r={5} fill={C.warm} />
      <Arrow from={[x0, y0 + 26]} to={[x0 + 3 * s, y0 + 26]} color={C.ink} width={2} head={8} />
      <Arrow from={[x0 - 40, y0]} to={[x0 - 40, y0 - 3 * s]} color={C.ink} width={2} head={8} />
      <Label
        x={x0 + 1.5 * s}
        y={y0 + 44}
        anchor="middle"
        text={t("1. Eastings: along first")}
        size={12}
        max={40}
      />
      <Label x={20} y={20} text={t("2. Northings: then up")} size={12} max={40} />
      <Label
        x={300}
        y={110}
        text={t("Four-figure reference of the yellow square: 4223")}
        size={12}
        max={22}
        weight={700}
      />
      <Label
        x={300}
        y={170}
        text={t("Six-figure reference of the red dot: 426237")}
        size={12}
        max={22}
        weight={700}
        color={C.warm}
      />
      <Label
        x={300}
        y={226}
        text={t("Six figures divide the square into tenths")}
        size={11}
        max={24}
      />
    </DiagramFigure>
  );
}
