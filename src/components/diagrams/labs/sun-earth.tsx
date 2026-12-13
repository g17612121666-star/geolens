import { Fragment } from "react";
import { useT } from "@/lib/i18n";
import { C, DiagramFigure, Label, LitBody } from "../kit";

/** Equal beams of sunlight spread over a small area near the equator and a large one near a pole. */
export default function SunEarthDiagram() {
  const t = useT();
  const cx = 320;
  const cy = 150;
  const r = 120;
  // Two beams of equal width (40 units), one near the equator and one at high latitude.
  const beams = [
    { y0: 130, y1: 170 },
    { y0: 34, y1: 74 },
  ];
  const hit = (y: number) => cx - Math.sqrt(r * r - (y - cy) ** 2);
  return (
    <DiagramFigure
      title={t("Why the tropics are warmer than the poles")}
      caption={t(
        "Two beams carry the same energy. Near the equator the Sun is high and the beam lands on a small area, so the ground heats strongly. Near the poles the same beam strikes at a low angle and is spread over a much larger area, so each square meter gets less energy.",
      )}
    >
      <rect width={480} height={300} fill={C.space} />
      <LitBody x={cx} y={cy} r={r} toward={180} />
      <line x1={cx - r} y1={cy} x2={cx + r} y2={cy} stroke="#f6f0d8" strokeWidth={1.2} />
      {beams.map((b) => (
        <Fragment key={b.y0}>
          <path
            d={`M10,${b.y0} L${hit(b.y0)},${b.y0} L${hit(b.y1)},${b.y1} L10,${b.y1} Z`}
            fill={C.sun}
            opacity={0.55}
          />
          <line
            x1={hit(b.y0)}
            y1={b.y0}
            x2={hit(b.y1)}
            y2={b.y1}
            stroke={C.warm}
            strokeWidth={5}
            strokeLinecap="round"
          />
        </Fragment>
      ))}
      <Label
        x={14}
        y={24}
        text={t("Equal beams of sunlight")}
        color={C.sun}
        halo={false}
        weight={700}
        size={14}
        max={40}
      />
      <Label
        x={120}
        y={100}
        anchor="middle"
        text={t("Low angle: energy spread over a large area")}
        max={22}
        size={12}
        color="#ffffff"
        halo={false}
      />
      <Label
        x={120}
        y={204}
        anchor="middle"
        text={t("High angle: energy on a small area")}
        max={22}
        size={12}
        color="#ffffff"
        halo={false}
      />
      <Label x={cx + 40} y={cy - 6} text={t("Equator")} size={12} color="#f6f0d8" halo={false} />
    </DiagramFigure>
  );
}
