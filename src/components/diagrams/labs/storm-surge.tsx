import { useT } from "@/lib/i18n";
import { Arrow, C, DiagramFigure, Label } from "../kit";

/** Wind and low pressure pile water against the coast, highest over a shallow shelf. */
export default function StormSurgeDiagram() {
  const t = useT();
  const normal = 200;
  return (
    <DiagramFigure
      title={t("What makes a storm surge")}
      caption={t(
        "Strong onshore winds push water toward the coast, and low air pressure lets the sea surface bulge up (about 1 cm for each hectopascal of pressure drop). Over a wide, shallow continental shelf the water has nowhere to go but up. A surge that arrives at high tide gives the highest water, the storm tide.",
      )}
    >
      <rect width={480} height={300} fill={C.sky} />
      {/* Surge water */}
      <path
        d={`M0,${normal} C120,${normal} 260,${normal - 10} 400,${normal - 52} L400,300 L0,300 Z`}
        fill={C.waterLight}
      />
      <path d={`M0,${normal} L400,${normal} L400,300 L0,300 Z`} fill={C.water} />
      {/* Sea floor: deep, then a shallow shelf, then the coast */}
      <path
        d="M0,290 L120,286 C160,250 200,240 300,236 L380,226 L420,180 L480,170 L480,300 L0,300 Z"
        fill={C.rock}
      />
      <rect x={430} y={150} width={18} height={22} fill="#e8e2d0" stroke={C.muted} />
      <path d="M428,152 L439,140 L450,152 Z" fill={C.warm} />
      <line
        x1={0}
        x2={420}
        y1={normal}
        y2={normal}
        stroke="#ffffff"
        strokeDasharray="6 5"
        strokeWidth={1.5}
      />
      <Arrow from={[90, 70]} to={[330, 112]} color={C.ink} width={4} />
      <Arrow from={[90, 104]} to={[300, 140]} color={C.ink} width={4} />
      <Label x={90} y={56} text={t("Onshore wind pushes water")} size={13} max={30} />
      <text x={150} y={176} textAnchor="middle" fontSize={26} fontWeight={800} fill={C.warm}>
        L
      </text>
      <Label x={176} y={176} text={t("Low pressure lifts the sea a little")} size={12} max={18} />
      <Label
        x={398}
        y={128}
        anchor="end"
        text={t("Storm surge")}
        size={13}
        weight={700}
        to={[396, 152]}
      />
      <Label x={10} y={220} text={t("Normal high tide")} size={12} color="#ffffff" halo={false} />
      <Label x={60} y={280} text={t("Deep ocean")} size={12} color="#ffffff" halo={false} />
      <Label
        x={250}
        y={266}
        anchor="middle"
        text={t("Shallow shelf: water piles up")}
        size={12}
        max={30}
      />
    </DiagramFigure>
  );
}
