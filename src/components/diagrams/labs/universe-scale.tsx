import { msg, useT } from "@/lib/i18n";
import { C, DiagramFigure, Label } from "../kit";

const STEPS = [
  { name: msg("Earth to Moon"), time: msg("1.3 light-seconds"), km: msg("384,400 km") },
  { name: msg("Sun to Earth"), time: msg("8.3 light-minutes"), km: msg("1 AU, 150 million km") },
  { name: msg("Sun to Neptune"), time: msg("4.2 light-hours"), km: msg("30 AU") },
  {
    name: msg("Sun to the nearest star"),
    time: msg("4.24 light-years"),
    km: msg("Proxima Centauri"),
  },
  {
    name: msg("Across the Milky Way"),
    time: msg("About 100,000 light-years"),
    km: msg("Hundreds of billions of stars"),
  },
];

/** How long light takes to cross each step of the cosmic distance ladder. */
export default function UniverseScaleDiagram() {
  const t = useT();
  return (
    <DiagramFigure
      title={t("Distances measured in light travel time")}
      caption={t(
        "Light travels about 300,000 km every second. Measuring a distance by how long light takes to cross it keeps the huge numbers manageable. Each step on this ladder is many times bigger than the one before, so the steps are drawn evenly spaced rather than to scale.",
      )}
    >
      <rect width={480} height={300} fill={C.space} />
      {STEPS.map((s, i) => {
        const y = 40 + i * 54;
        return (
          <g key={s.name}>
            <circle cx={36} cy={y} r={6 + i * 2} fill={C.sun} opacity={0.9} />
            <text x={70} y={y - 2} fontSize={14} fontWeight={700} fill="#ffffff">
              {t(s.name)}
            </text>
            <text x={70} y={y + 16} fontSize={12} fill="#c7d2e0">
              {t(s.km)}
            </text>
            <text x={466} y={y + 6} fontSize={14} fontWeight={700} fill={C.sun} textAnchor="end">
              {t(s.time)}
            </text>
            {i < STEPS.length - 1 && (
              <line
                x1={36}
                x2={36}
                y1={y + 14 + i * 2}
                y2={y + 40}
                stroke="#5d6b80"
                strokeDasharray="3 3"
              />
            )}
          </g>
        );
      })}
      <Label
        x={240}
        y={292}
        anchor="middle"
        text={t("Each step is drawn the same size, but each is far bigger than the last")}
        size={10}
        max={80}
        color="#c7d2e0"
        halo={false}
      />
    </DiagramFigure>
  );
}
