import { msg, useT } from "@/lib/i18n";
import { C, DiagramFigure, Label } from "../kit";

const REGIMES = [
  {
    title: msg("Rain-fed river"),
    text: msg("Flow follows the rain, so the wet season is high"),
    color: C.cool,
    // Discharge by month, Jan to Dec (0 to 1)
    q: [0.8, 0.75, 0.65, 0.5, 0.35, 0.25, 0.2, 0.22, 0.35, 0.55, 0.7, 0.8],
  },
  {
    title: msg("Snow-fed river"),
    text: msg("Snow stores winter water; melt makes a spring and early summer peak"),
    color: C.warm,
    q: [0.1, 0.1, 0.12, 0.3, 0.75, 0.95, 0.6, 0.35, 0.22, 0.16, 0.12, 0.1],
  },
  {
    title: msg("River below a dam"),
    text: msg("The reservoir stores floods and releases water evenly"),
    color: C.leaf,
    q: [0.45, 0.45, 0.46, 0.48, 0.5, 0.52, 0.52, 0.5, 0.48, 0.46, 0.45, 0.45],
  },
];

/** Three river regimes: discharge through the year for rain-fed, snow-fed and dammed rivers. */
export default function RiverHydrologyDiagram() {
  const t = useT();
  return (
    <DiagramFigure
      title={t("Three river regimes")}
      caption={t(
        "A river regime is the pattern of a river's flow through the year. A rain-fed river is highest in the rainy season. In a snow-fed river, winter snow is stored and released when it melts, so flow peaks in late spring. A dam stores high flows in its reservoir and releases them slowly, so the river below it flows more evenly. The curves show typical shapes for the Northern Hemisphere.",
      )}
    >
      <rect width={480} height={300} fill="#ffffff" />
      {REGIMES.map((r, i) => {
        const x0 = 16 + i * 156;
        const w = 140;
        const y0 = 190;
        const h = 120;
        const pts = r.q.map((v, m) => `${x0 + (m + 0.5) * (w / 12)},${y0 - v * h}`).join(" ");
        return (
          <g key={r.title}>
            <line x1={x0} y1={y0} x2={x0 + w} y2={y0} stroke={C.ink} />
            <line x1={x0} y1={y0} x2={x0} y2={y0 - h - 10} stroke={C.ink} />
            <polygon
              points={`${x0 + w / 24},${y0} ${pts} ${x0 + w - w / 24},${y0}`}
              fill={r.color}
              opacity={0.2}
            />
            <polyline points={pts} fill="none" stroke={r.color} strokeWidth={3} />
            <text x={x0} y={y0 + 14} fontSize={10} fill={C.muted}>
              {t("Jan")}
            </text>
            <text x={x0 + w / 2} y={y0 + 14} fontSize={10} fill={C.muted} textAnchor="middle">
              {t("Jul")}
            </text>
            <text x={x0 + w} y={y0 + 14} fontSize={10} fill={C.muted} textAnchor="end">
              {t("Dec")}
            </text>
            <Label
              x={x0 + w / 2}
              y={36}
              anchor="middle"
              text={t(r.title)}
              size={13}
              weight={700}
              color={r.color}
              max={22}
            />
            <Label x={x0 + w / 2} y={228} anchor="middle" text={t(r.text)} size={11} max={22} />
          </g>
        );
      })}
      <Label
        x={10}
        y={20}
        text={t("River discharge through the year")}
        size={11}
        color={C.muted}
        max={60}
      />
    </DiagramFigure>
  );
}
