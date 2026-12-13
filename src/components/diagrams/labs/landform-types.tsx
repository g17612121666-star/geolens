import { useT } from "@/lib/i18n";
import { C, DiagramFigure, Label } from "../kit";

/** One profile across mountains, a plateau, hills, a plain and a basin, with sea level marked. */
export default function LandformTypesDiagram() {
  const t = useT();
  return (
    <DiagramFigure
      title={t("Landform types on one profile")}
      caption={t(
        "Elevation is height above sea level; relief is how much the height changes over a short distance. Mountains are high with great relief. A plateau is high but fairly flat on top. Hills are lower with gentle relief, a plain is low and flat, and a basin is lower than the land around it.",
      )}
    >
      <rect width={480} height={300} fill={C.sky} />
      <path
        d="M0,250 L0,200 L20,150 L44,70 L62,120 L80,50 L104,130 L120,110 L136,190 L150,110 L240,104 L256,190 L280,170 L300,186 L320,172 L340,200 L400,206 L414,236 L446,240 L460,206 L480,204 L480,300 L0,300 Z"
        fill={C.rock}
      />
      <line
        x1={0}
        x2={480}
        y1={226}
        y2={226}
        stroke={C.water}
        strokeWidth={1.5}
        strokeDasharray="8 5"
      />
      <Label x={476} y={260} anchor="end" text={t("Sea level")} size={11} color={C.cool} />
      <Label
        x={70}
        y={34}
        anchor="middle"
        text={t("Mountains: high, great relief")}
        size={12}
        max={18}
        weight={700}
      />
      <Label
        x={196}
        y={84}
        anchor="middle"
        text={t("Plateau: high and flat-topped")}
        size={12}
        max={20}
        weight={700}
      />
      <Label x={298} y={150} anchor="middle" text={t("Hills")} size={12} weight={700} />
      <Label
        x={360}
        y={170}
        anchor="middle"
        text={t("Plain: low, flat")}
        size={12}
        max={10}
        weight={700}
      />
      <Label
        x={436}
        y={128}
        anchor="middle"
        text={t("Basin: lower than its surroundings")}
        size={11}
        max={12}
        weight={700}
        to={[430, 234]}
      />
      <line x1={8} x2={8} y1={226} y2={50} stroke={C.ink} />
      <Label x={14} y={210} text={t("Elevation")} size={11} />
    </DiagramFigure>
  );
}
