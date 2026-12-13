import { useT } from "@/lib/i18n";
import { C, DiagramFigure, Label } from "../kit";

/** A soil catena: soils change down one slope with drainage and soil movement. */
export default function SoilCatenaDiagram() {
  const t = useT();
  const surface = "M0,60 L90,64 C150,80 200,150 260,200 C300,230 360,244 480,248";
  return (
    <DiagramFigure
      title={t("A soil catena down one slope")}
      caption={t(
        "On one hillside the rock and climate are the same, but the soil still changes from top to bottom. On the flat hilltop the soil is well drained. On the steep slope soil creeps and washes downhill, so it stays thin. Material collects at the foot of the slope, making deeper soil, and in the valley bottom the water table is near the surface, so the soil is waterlogged and gray.",
      )}
    >
      <rect width={480} height={300} fill={C.sky} />
      <path d={`${surface} L480,300 L0,300 Z`} fill={C.stone} />
      {/* Soil band: thickness varies */}
      <path
        d="M0,60 L90,64 C150,80 200,150 260,200 C300,230 360,244 480,248 L480,290 C400,288 340,282 310,268 C280,250 250,210 226,180 C200,148 170,110 130,100 L90,102 L0,100 Z"
        fill={C.soil}
      />
      <path
        d="M380,246 C420,247 450,248 480,248 L480,290 C440,289 410,287 380,284 Z"
        fill="#7a8a86"
      />
      <path d={surface} fill="none" stroke={C.grass} strokeWidth={4} />
      {/* Water table */}
      <path
        d="M0,200 C150,210 300,240 480,252"
        fill="none"
        stroke={C.cool}
        strokeWidth={2}
        strokeDasharray="6 4"
      />
      <Label x={20} y={40} text={t("Hilltop: well-drained soil")} size={11} max={30} weight={700} />
      <Label
        x={250}
        y={120}
        text={t("Steep slope: thin soil, washed and crept downhill")}
        size={11}
        max={22}
        weight={700}
      />
      <Label
        x={60}
        y={250}
        text={t("Foot of slope: deep soil from material above")}
        size={11}
        max={22}
        weight={700}
        to={[300, 256]}
      />
      <Label
        x={470}
        y={196}
        anchor="end"
        text={t("Valley: waterlogged gray soil")}
        size={11}
        max={18}
        weight={700}
        to={[430, 262]}
      />
      <Label x={20} y={196} text={t("Water table")} size={11} color={C.cool} />
    </DiagramFigure>
  );
}
