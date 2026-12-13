import { useT } from "@/lib/i18n";
import { Arrow, C, DiagramFigure, Label, Rain } from "../kit";

/** A cross-section of an aquifer, the water table, a well and a spring. */
export default function GroundwaterDiagram() {
  const t = useT();
  return (
    <DiagramFigure
      title={t("Groundwater and the water table")}
      caption={t(
        "Rain soaks into the ground and seeps down through permeable rock until it reaches the saturated zone, where every pore and crack is full of water. The top of that zone is the water table. A well must reach below the water table to find water, and where the water table meets the surface, water flows out as a spring or feeds a river.",
      )}
    >
      <rect width={480} height={300} fill={C.sky} />
      {/* Ground */}
      <path
        d="M0,90 C80,80 160,70 240,82 C320,96 380,140 480,150 L480,300 L0,300 Z"
        fill={C.rockLight}
      />
      {/* Saturated zone */}
      <path
        d="M0,150 C100,142 200,136 280,148 C340,158 390,170 480,172 L480,250 L0,250 Z"
        fill={C.waterLight}
      />
      {/* Impermeable layer */}
      <path d="M0,250 L480,250 L480,300 L0,300 Z" fill={C.stoneDark} />
      <path
        d="M0,150 C100,142 200,136 280,148 C340,158 390,170 480,172"
        fill="none"
        stroke={C.cool}
        strokeWidth={2.5}
        strokeDasharray="8 5"
      />
      {/* River at right */}
      <path
        d="M440,150 C450,166 470,166 480,160 L480,172 C466,172 452,170 440,150 Z"
        fill={C.water}
      />
      {/* Well */}
      <rect x={170} y={60} width={10} height={128} fill={C.stoneDark} />
      <rect x={172} y={142} width={6} height={46} fill={C.water} />
      <Rain x={200} y={20} w={80} n={8} />
      <Arrow from={[220, 92]} to={[220, 140]} color={C.cool} width={2.5} dashed />
      <Arrow from={[180, 200]} to={[380, 210]} color={C.cool} width={3} />
      <Label x={186} y={56} text={t("Well reaches below the water table")} size={11} max={20} />
      <Label x={230} y={120} text={t("Infiltration and percolation")} size={11} max={16} />
      <Label x={10} y={140} text={t("Water table")} size={13} weight={700} color={C.cool} />
      <Label
        x={8}
        y={108}
        text={t("Unsaturated zone: air and water in pores")}
        size={11}
        max={22}
      />
      <Label
        x={220}
        y={234}
        anchor="middle"
        text={t("Saturated zone (aquifer): groundwater flows slowly")}
        size={12}
        max={50}
      />
      <Label
        x={240}
        y={282}
        anchor="middle"
        text={t("Impermeable rock: water cannot pass")}
        size={12}
        color="#ffffff"
        halo={false}
      />
      <Label
        x={470}
        y={124}
        anchor="end"
        text={t("Water table meets the surface: river or spring")}
        size={11}
        max={20}
        to={[450, 158]}
      />
    </DiagramFigure>
  );
}
