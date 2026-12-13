import { msg, useT } from "@/lib/i18n";
import { C, DiagramFigure, Label } from "../kit";

const FAMILIES = [
  {
    letter: "A",
    name: msg("Tropical"),
    color: "#3f9e5a",
    text: msg("Hot all year, every month above 18 °C; often very wet"),
    example: msg("Miami, Honolulu"),
  },
  {
    letter: "B",
    name: msg("Dry"),
    color: "#d9a441",
    text: msg("More water could evaporate than falls as rain"),
    example: msg("Phoenix, Las Vegas"),
  },
  {
    letter: "C",
    name: msg("Temperate"),
    color: "#7cb342",
    text: msg("Mild winters, warm or hot summers"),
    example: msg("Atlanta, Seattle"),
  },
  {
    letter: "D",
    name: msg("Continental"),
    color: "#5c8ac6",
    text: msg("Cold, snowy winters and warm summers"),
    example: msg("Chicago, Minneapolis"),
  },
  {
    letter: "E",
    name: msg("Polar"),
    color: "#9fb8c8",
    text: msg("Even the warmest month stays below 10 °C"),
    example: msg("Utqiagvik, Alaska"),
  },
] as const;

/** The five main Köppen climate families, with a US example of each. */
export default function ClimateTypesDiagram() {
  const t = useT();
  return (
    <DiagramFigure
      title={t("The five main climate families")}
      caption={t(
        "The Köppen system sorts climates by their monthly temperature and precipitation. Each family is split further, for example into deserts and steppes within the dry climates.",
      )}
      scale="none"
    >
      <Label x={70} y={24} text={t("Family")} size={12} weight={700} color={C.muted} />
      <Label x={180} y={24} text={t("What defines it")} size={12} weight={700} color={C.muted} />
      <Label x={384} y={24} text={t("US example")} size={12} weight={700} color={C.muted} />
      {FAMILIES.map((f, i) => {
        const y = 36 + i * 52;
        return (
          <g key={f.letter}>
            <rect x={10} y={y} width={460} height={46} rx={8} fill={f.color} opacity={0.16} />
            <rect x={10} y={y} width={46} height={46} rx={8} fill={f.color} />
            <text
              x={33}
              y={y + 31}
              textAnchor="middle"
              fontSize={22}
              fontWeight={800}
              fill="#ffffff"
            >
              {f.letter}
            </text>
            <Label x={70} y={y + 28} text={t(f.name)} size={13} weight={700} halo={false} />
            <Label x={180} y={y + 20} text={t(f.text)} size={11} max={30} halo={false} />
            <Label x={384} y={y + 20} text={t(f.example)} size={11} max={14} halo={false} />
          </g>
        );
      })}
    </DiagramFigure>
  );
}
