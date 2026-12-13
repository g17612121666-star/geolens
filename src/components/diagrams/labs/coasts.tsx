import { useT } from "@/lib/i18n";
import { Arrow, C, DiagramFigure, Label } from "../kit";

/** Cliff retreat: a wave-cut notch undercuts the cliff, it collapses, and a platform is left. */
export default function CoastsDiagram() {
  const t = useT();
  const high = 196;
  const low = 222;
  return (
    <DiagramFigure
      title={t("How a cliff retreats and leaves a wave-cut platform")}
      caption={t(
        "Waves attack the cliff foot between low and high tide, cutting a notch. The overhang above collapses, the waves carry the rubble away, and the cliff moves inland, leaving a gently sloping rock platform.",
      )}
      height={310}
    >
      <rect width={480} height={high} fill={C.sky} />
      {/* Sea at high tide over the platform */}
      <path d={`M100,${high} L480,${high} L480,300 L120,300 Z`} fill={C.waterLight} />
      {/* Bedrock: land and the platform */}
      <path
        d={`M0,64 L96,74 C112,80 116,96 114,130 C112,160 118,178 106,186 C98,192 100,${high} 112,${high + 6} C140,${high + 14} 300,${low + 8} 480,${low + 26} L480,310 L0,310 Z`}
        fill={C.rock}
        stroke={C.rockDark}
        strokeWidth={1.5}
      />
      {/* Earlier cliff positions */}
      <path
        d="M112,72 L290,94 C304,100 306,130 304,160 C302,186 296,196 306,206"
        fill="none"
        stroke={C.line}
        strokeWidth={1.6}
        strokeDasharray="7 6"
      />
      <path
        d="M200,83 C214,90 216,120 214,150 C212,176 206,190 216,200"
        fill="none"
        stroke={C.line}
        strokeWidth={1.6}
        strokeDasharray="7 6"
      />
      {/* Tide lines */}
      <line x1={104} y1={high} x2={480} y2={high} stroke={C.water} strokeWidth={2} />
      <line
        x1={300}
        y1={low}
        x2={480}
        y2={low}
        stroke={C.water}
        strokeWidth={2}
        strokeDasharray="5 4"
      />
      <Label x={476} y={high - 6} anchor="end" text={t("High tide")} size={14} color={C.cool} />
      <Label x={476} y={low - 6} anchor="end" text={t("Low tide")} size={14} color={C.cool} />
      {/* Waves */}
      <Arrow from={[200, high - 16]} to={[124, high - 8]} color={C.cool} width={3} />
      <Label x={16} y={28} text={t("Cliff today")} max={14} to={[96, 74]} />
      <Label
        x={300}
        y={36}
        anchor="middle"
        text={t("Earlier cliff positions")}
        max={24}
        to={[290, 94]}
      />
      <Label x={132} y={130} text={t("Cliff retreats inland")} max={26} size={14} />
      <Arrow from={[250, 146]} to={[140, 146]} color={C.ink} width={2.5} />
      <Label x={14} y={250} text={t("Wave-cut notch")} max={10} to={[104, 192]} />
      <Label
        x={250}
        y={292}
        anchor="middle"
        text={t("Wave-cut platform, uncovered at low tide")}
        max={44}
      />
      <Arrow from={[190, 264]} to={[124, 250]} color={C.ink} width={2} head={8} />
      <Arrow from={[310, 266]} to={[440, 278]} color={C.ink} width={2} head={8} />
    </DiagramFigure>
  );
}
