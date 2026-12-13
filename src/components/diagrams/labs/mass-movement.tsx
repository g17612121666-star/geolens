import { useT } from "@/lib/i18n";
import { Arrow, C, DiagramFigure, Label, PanelGaps } from "../kit";

/** Three kinds of mass movement: rockfall, slide and slump, and creep. */
export default function MassMovementDiagram() {
  const t = useT();
  return (
    <DiagramFigure
      title={t("Kinds of mass movement")}
      caption={t(
        "Mass movement is rock and soil moving downslope under gravity. Rockfalls drop from steep cliffs. In a slide the material moves along a flat surface; in a slump it rotates along a curved surface, leaving a scar and a tilted block. Soil creep is very slow, but it bends fences and tree trunks over the years. Water in the ground makes all of them more likely.",
      )}
    >
      <rect width={480} height={300} fill={C.sky} />
      {/* Rockfall */}
      <path d="M0,60 L100,60 L104,250 L150,270 L150,300 L0,300 Z" fill={C.stone} />
      <path d="M102,250 C120,258 136,264 150,270 L150,300 L102,300 Z" fill={C.stoneDark} />
      {[
        [118, 120, 10],
        [124, 190, 8],
        [130, 246, 12],
      ].map(([x, y, s]) => (
        <rect
          key={y}
          x={x}
          y={y}
          width={s}
          height={s}
          fill={C.stoneDark}
          transform={`rotate(25 ${x} ${y})`}
        />
      ))}
      <Arrow from={[110, 80]} to={[132, 230]} color={C.warm} width={2.5} dashed />
      <Label x={75} y={30} anchor="middle" text={t("Rockfall")} size={14} weight={700} />
      <Label x={10} y={290} text={t("Scree")} size={11} to={[128, 282]} />
      {/* Slump */}
      <path d="M160,90 L240,90 C258,130 280,170 320,200 L320,300 L160,300 Z" fill={C.rock} />
      <path d="M200,90 C204,140 228,176 276,196 C262,176 244,154 236,130 L220,98 Z" fill={C.soil} />
      <path
        d="M200,90 C204,140 228,176 276,196"
        fill="none"
        stroke={C.warm}
        strokeWidth={2}
        strokeDasharray="6 4"
      />
      <Arrow from={[230, 110]} to={[262, 180]} color={C.warm} width={2.5} bend={-12} />
      <Label x={240} y={30} anchor="middle" text={t("Slump")} size={14} weight={700} />
      <Label x={168} y={58} text={t("Scar")} size={11} to={[204, 96]} />
      <Label x={172} y={250} text={t("Curved slip surface")} size={11} max={12} to={[222, 168]} />
      {/* Creep */}
      <path d="M330,110 L480,190 L480,300 L330,300 Z" fill={C.soil} />
      <path d="M330,110 L480,190 L480,196 L330,116 Z" fill={C.grass} />
      {[360, 400, 440].map((x) => {
        const y = 110 + (x - 330) * (80 / 150);
        return (
          <g key={x}>
            <line x1={x} y1={y + 10} x2={x + 8} y2={y - 22} stroke={C.soilDark} strokeWidth={3} />
          </g>
        );
      })}
      <Arrow from={[372, 180]} to={[440, 216]} color={C.warm} width={2.5} />
      <Label x={405} y={30} anchor="middle" text={t("Soil creep")} size={14} weight={700} />
      <Label
        x={400}
        y={70}
        anchor="middle"
        text={t("Fence posts tilt downslope")}
        size={11}
        max={16}
      />
      <Label
        x={405}
        y={270}
        anchor="middle"
        text={t("Very slow: millimeters a year")}
        size={11}
        max={18}
        color="#ffffff"
        halo={false}
      />
      <PanelGaps at={[155, 325]} />
    </DiagramFigure>
  );
}
