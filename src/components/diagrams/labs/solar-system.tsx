import { msg, useT } from "@/lib/i18n";
import { C, DiagramFigure, Label } from "../kit";

const PLANETS = [
  { name: msg("Mercury"), km: 4879, x: 70, color: "#a39a8f", au: "0.39", year: msg("88 days") },
  { name: msg("Venus"), km: 12104, x: 92, color: "#e3c27a", au: "0.72", year: msg("225 days") },
  { name: msg("Earth"), km: 12742, x: 116, color: "#4f8fd6", au: "1", year: msg("365 days") },
  { name: msg("Mars"), km: 6779, x: 138, color: "#c4623d", au: "1.52", year: msg("1.9 years") },
  {
    name: msg("Jupiter"),
    km: 139820,
    x: 196,
    color: "#d6a77a",
    au: "5.2",
    year: msg("11.9 years"),
  },
  { name: msg("Saturn"), km: 116460, x: 300, color: "#e6cf91", au: "9.5", year: msg("29.5 years") },
  { name: msg("Uranus"), km: 50724, x: 386, color: "#9fd6dc", au: "19.2", year: msg("84 years") },
  { name: msg("Neptune"), km: 49244, x: 440, color: "#4f6fd6", au: "30.1", year: msg("165 years") },
] as const;

/** Planet sizes to scale with one another, with their distance from the Sun and year length. */
export default function SolarSystemDiagram() {
  const t = useT();
  const k = 40 / 139820;
  return (
    <DiagramFigure
      title={t("The planets: sizes, distances and years")}
      caption={t(
        "The planets are drawn to scale with one another, but not with their distances. Distances are in astronomical units (AU), the Earth–Sun distance. The farther a planet is from the Sun, the longer its orbit and the slower it moves, so the longer its year.",
      )}
      scale="none"
      height={320}
    >
      <rect width={480} height={150} fill={C.space} />
      <circle cx={-250} cy={80} r={290} fill={C.sun} />
      {PLANETS.map((p) => {
        const r = Math.max(1.2, (p.km / 2) * k);
        return (
          <g key={p.name}>
            {p.name === PLANETS[5].name && (
              <ellipse
                cx={p.x}
                cy={80}
                rx={r * 2.2}
                ry={r * 0.5}
                fill="none"
                stroke="#cdb57a"
                strokeWidth={4}
              />
            )}
            <circle cx={p.x} cy={80} r={r} fill={p.color} />
          </g>
        );
      })}
      <rect y={150} width={480} height={170} fill={C.paper} />
      <Label
        x={70}
        y={124}
        text={t("Inner planets")}
        size={11}
        color="#dfe7f2"
        halo={false}
        max={8}
      />
      <Label x={4} y={84} text={t("Sun")} size={12} color={C.ink} halo={false} weight={700} />
      <Label x={10} y={176} text={t("Planet")} size={12} weight={700} />
      <Label x={190} y={176} text={t("From the Sun")} size={12} weight={700} />
      <Label x={330} y={176} text={t("One orbit (its year)")} size={12} weight={700} max={30} />
      {PLANETS.map((p, i) => (
        <g key={p.name}>
          <circle cx={16} cy={194 + i * 16} r={5} fill={p.color} />
          <Label x={28} y={198 + i * 16} text={t(p.name)} size={12} />
          <Label x={190} y={198 + i * 16} text={`${p.au} AU`} size={12} />
          <Label x={330} y={198 + i * 16} text={t(p.year)} size={12} />
        </g>
      ))}
    </DiagramFigure>
  );
}
