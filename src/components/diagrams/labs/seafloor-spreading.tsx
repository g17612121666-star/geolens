import { useT } from "@/lib/i18n";
import { Arrow, C, DiagramFigure, Label } from "../kit";

/** A mid-ocean ridge: new crust forms at the center and records magnetic stripes. */
export default function SeafloorSpreadingDiagram() {
  const t = useT();
  const stripes = [0, 1, 2, 3, 4, 5, 6, 7];
  return (
    <DiagramFigure
      title={t("Seafloor spreading at a mid-ocean ridge")}
      caption={t(
        "At a mid-ocean ridge, the plates pull apart and magma rises to fill the gap, making new ocean crust. As the rock cools, iron minerals line up with Earth's magnetic field. The field flips every so often, so the seafloor records matching stripes of normal and reversed magnetism on both sides of the ridge, and the rock gets older away from it.",
      )}
    >
      <rect width={480} height={300} fill={C.sky} />
      <rect y={40} width={480} height={80} fill={C.water} />
      {stripes.map((i) => {
        const w = 30;
        const fill = i % 2 === 0 ? "#2b3a4a" : "#e9edf2";
        return (
          <g key={i}>
            <rect x={240 + 8 + i * w} y={120} width={w} height={40} fill={fill} />
            <rect x={240 - 8 - (i + 1) * w} y={120} width={w} height={40} fill={fill} />
          </g>
        );
      })}
      <rect x={232} y={120} width={16} height={40} fill={C.magma} />
      <path
        d="M0,120 C120,116 200,100 232,92 L248,92 C280,100 360,116 480,120 L480,124 L0,124 Z"
        fill={C.crust}
      />
      <rect y={160} width={480} height={140} fill={C.mantle} />
      <path
        d="M232,300 C236,240 236,190 236,160 L244,160 C244,190 244,240 248,300 Z"
        fill={C.magma}
        opacity={0.8}
      />
      <Arrow from={[200, 190]} to={[80, 190]} color={C.ink} width={3} />
      <Arrow from={[280, 190]} to={[400, 190]} color={C.ink} width={3} />
      <Label
        x={240}
        y={28}
        anchor="middle"
        text={t("Ridge: new crust forms here")}
        size={13}
        weight={700}
        max={40}
      />
      <Label x={20} y={230} text={t("Crust gets older away from the ridge")} size={12} max={20} />
      <Label
        x={470}
        y={230}
        anchor="end"
        text={t("Matching stripes on both sides")}
        size={12}
        max={16}
      />
      <Label x={240} y={278} anchor="middle" text={t("Magma rises")} size={12} weight={700} />
      <rect x={20} y={56} width={14} height={10} fill="#2b3a4a" />
      <Label x={40} y={65} text={t("Normal magnetism")} size={11} color="#ffffff" halo={false} />
      <rect x={20} y={80} width={14} height={10} fill="#e9edf2" />
      <Label x={40} y={89} text={t("Reversed magnetism")} size={11} color="#ffffff" halo={false} />
    </DiagramFigure>
  );
}
