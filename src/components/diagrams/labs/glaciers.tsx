import { useT } from "@/lib/i18n";
import { Arrow, C, DiagramFigure, Label } from "../kit";

/** Long profile of a valley glacier: where ice is gained and lost, and where it flows. */
export default function GlaciersDiagram() {
  const t = useT();
  return (
    <DiagramFigure
      title={t("A valley glacier from source to snout")}
      caption={t(
        "Snow piles up and turns to ice in the accumulation zone; ice melts in the ablation zone. Ice always flows downhill, even when the snout is retreating because melting outpaces the supply.",
      )}
    >
      <rect width={480} height={300} fill={C.sky} />
      {/* Bedrock valley floor */}
      <path
        d="M0,60 C60,70 110,120 170,150 C240,184 320,216 400,236 L480,246 L480,300 L0,300 Z"
        fill={C.stone}
      />
      {/* Glacier */}
      <path
        d="M20,56 C70,46 130,82 190,112 C250,140 310,170 360,196 C372,204 378,214 376,224 C330,214 260,190 190,160 C130,134 80,100 22,70 Z"
        fill={C.ice}
        stroke={C.iceEdge}
        strokeWidth={1.5}
      />
      {/* Crevasses */}
      {[200, 230, 260].map((x) => (
        <path
          key={x}
          d={`M${x},${118 + (x - 190) * 0.5} l6,12 l4,-10`}
          fill="none"
          stroke={C.iceEdge}
          strokeWidth={1.4}
        />
      ))}
      {/* Equilibrium line */}
      <line
        x1={196}
        y1={70}
        x2={196}
        y2={170}
        stroke={C.ink}
        strokeWidth={1.5}
        strokeDasharray="5 4"
      />
      {/* Moraine at the snout */}
      <path d="M388,234 C396,218 410,216 420,234 Z" fill={C.stoneDark} />
      {/* Flow arrows inside the ice */}
      <Arrow from={[60, 74]} to={[130, 104]} color={C.cool} width={2.5} />
      <Arrow from={[220, 148]} to={[300, 182]} color={C.cool} width={2.5} />
      {/* Snow and melt */}
      {[40, 70, 100, 130].map((x) => (
        <text key={x} x={x} y={36} fontSize={14} fill={C.cool}>
          *
        </text>
      ))}
      <path d="M380,226 C400,240 420,250 470,254" fill="none" stroke={C.water} strokeWidth={4} />
      <Label x={20} y={22} text={t("Snowfall adds ice")} size={14} max={30} />
      <Label
        x={70}
        y={180}
        anchor="middle"
        text={t("Accumulation zone: more snow than melt")}
        max={18}
        size={14}
      />
      <Label
        x={300}
        y={88}
        anchor="middle"
        text={t("Ablation zone: more melt than snow")}
        max={18}
        size={14}
      />
      <Label x={196} y={62} anchor="middle" text={t("Equilibrium line")} size={13} max={30} />
      <Label
        x={330}
        y={150}
        anchor="end"
        text={t("Ice flows downhill")}
        size={14}
        color={C.cool}
        max={12}
      />
      <Label x={290} y={276} anchor="middle" text={t("Snout")} to={[374, 222]} />
      <Label
        x={440}
        y={210}
        anchor="middle"
        text={t("Terminal moraine")}
        max={10}
        size={14}
        to={[406, 226]}
      />
      <Label x={476} y={282} anchor="end" text={t("Meltwater")} size={14} color={C.cool} />
    </DiagramFigure>
  );
}
