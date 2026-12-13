import { msg, useT } from "@/lib/i18n";
import { C, DiagramFigure, Label } from "../kit";

const SPANS = [
  { name: msg("Hadean"), from: 4600, to: 4000, color: "#b04a6c" },
  { name: msg("Archean"), from: 4000, to: 2500, color: "#e05c86" },
  { name: msg("Proterozoic"), from: 2500, to: 539, color: "#e9849f" },
  { name: msg("Phanerozoic"), from: 539, to: 0, color: "#8fb8d6" },
];

const EVENTS = [
  { at: 4540, text: msg("Earth forms") },
  { at: 3700, text: msg("Oldest signs of life") },
  { at: 2400, text: msg("Oxygen builds up in the air") },
  { at: 539, text: msg("Animals with shells spread") },
  { at: 66, text: msg("Dinosaurs (except birds) die out") },
];

/** Earth's 4.6-billion-year history drawn to scale on one bar. */
export default function GeologicTimeDiagram() {
  const t = useT();
  const x0 = 20;
  const w = 440;
  const x = (ma: number) => x0 + ((4600 - ma) / 4600) * w;
  return (
    <DiagramFigure
      title={t("Earth's history to scale")}
      caption={t(
        "Earth formed about 4.54 billion years ago. For most of that time life was only single cells. Animals with hard parts became common only in the last 539 million years, the Phanerozoic eon, which is less than an eighth of the bar, and all of human history would be thinner than a hair at its right end.",
      )}
      scale="none"
    >
      <rect width={480} height={300} fill={C.paper} />
      <Label x={20} y={292} text={t("Millions of years ago")} size={10} color={C.muted} max={40} />
      {SPANS.map((s) => (
        <g key={s.name}>
          <rect x={x(s.from)} y={130} width={x(s.to) - x(s.from)} height={40} fill={s.color} />
          <Label
            x={s.to === 0 ? 460 : (x(s.from) + x(s.to)) / 2}
            y={190}
            anchor={s.to === 0 ? "end" : "middle"}
            text={t(s.name)}
            size={11}
          />
        </g>
      ))}
      {[4000, 3000, 2000, 1000, 0].map((ma) => (
        <text key={ma} x={x(ma)} y={214} fontSize={10} fill={C.muted} textAnchor="middle">
          {ma === 0 ? t("Today") : ma.toLocaleString("en-US")}
        </text>
      ))}
      {EVENTS.map((e, i) => {
        const up = i % 2 === 0;
        const ly = up ? 40 + (i / 2) * 26 : 250 + ((i - 1) / 2) * 22;
        return (
          <g key={e.at}>
            <line
              x1={x(e.at)}
              x2={x(e.at)}
              y1={up ? ly + 6 : 172}
              y2={up ? 128 : ly - 14}
              stroke={C.ink}
              strokeWidth={1}
            />
            <Label
              x={x(e.at)}
              y={ly}
              anchor={x(e.at) > 360 ? "end" : x(e.at) < 80 ? "start" : "middle"}
              text={t(e.text)}
              size={11}
              max={40}
            />
          </g>
        );
      })}
    </DiagramFigure>
  );
}
