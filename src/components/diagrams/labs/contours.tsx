import { useT } from "@/lib/i18n";
import { C, DiagramFigure, Label } from "../kit";

/** A hill seen from the side and from above: contour lines join points of equal height. */
export default function ContoursDiagram() {
  const t = useT();
  const levels = [0, 100, 200, 300, 400];
  // Side view: steep west slope, gentle east slope. x of each contour on each side.
  const west = [20, 70, 100, 124, 144];
  const east = [440, 380, 320, 262, 200];
  const hy = (h: number) => 130 - h * 0.25;
  return (
    <DiagramFigure
      title={t("How contour lines show a hill")}
      caption={t(
        "A contour line joins points at the same height above sea level. Seen from above, the hill becomes a set of closed rings. Where the lines are close together the slope is steep; where they are far apart the slope is gentle. The 100 m contour interval is the height difference between neighboring lines.",
      )}
    >
      <rect width={480} height={300} fill={C.paper} />
      {/* Side view */}
      <path
        d="M20,130 L70,105 L100,80 L124,55 L144,30 L172,22 L200,30 L262,55 L320,80 L380,105 L440,130 Z"
        fill={C.rock}
      />
      {levels.slice(1).map((h, i) => (
        <g key={h}>
          <line
            x1={west[i + 1]}
            x2={east[i + 1]}
            y1={hy(h)}
            y2={hy(h)}
            stroke={C.rockDark}
            strokeDasharray="4 3"
          />
          <line
            x1={west[i + 1]}
            x2={west[i + 1]}
            y1={hy(h)}
            y2={180}
            stroke={C.muted}
            strokeWidth={0.8}
            strokeDasharray="2 3"
          />
          <line
            x1={east[i + 1]}
            x2={east[i + 1]}
            y1={hy(h)}
            y2={180}
            stroke={C.muted}
            strokeWidth={0.8}
            strokeDasharray="2 3"
          />
          <text x={458} y={hy(h) + 4} fontSize={10} fill={C.muted}>
            {h} m
          </text>
        </g>
      ))}
      <line x1={10} x2={470} y1={130} y2={130} stroke={C.ink} />
      {/* Map view */}
      <rect
        x={10}
        y={180}
        width={460}
        height={110}
        fill="#ffffff"
        stroke={C.line}
        strokeWidth={0.8}
      />
      {levels.map((h, i) => {
        const cx = (west[i] + east[i]) / 2;
        const rx = (east[i] - west[i]) / 2;
        return (
          <ellipse
            key={h}
            cx={cx}
            cy={235}
            rx={rx}
            ry={46 - i * 9}
            fill="none"
            stroke={C.soil}
            strokeWidth={1.5}
          />
        );
      })}
      <circle cx={172} cy={235} r={3} fill={C.ink} />
      <Label x={18} y={20} text={t("Side view")} size={12} weight={700} />
      <Label x={18} y={174} text={t("Map view (from above)")} size={12} weight={700} max={40} />
      <Label
        x={60}
        y={60}
        anchor="middle"
        text={t("Steep: lines close together")}
        size={11}
        max={14}
      />
      <Label x={360} y={60} text={t("Gentle: lines far apart")} size={11} max={14} />
      <Label x={178} y={240} text={t("Summit")} size={10} />
    </DiagramFigure>
  );
}
