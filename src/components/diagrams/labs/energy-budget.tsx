import { useT } from "@/lib/i18n";
import { Arrow, C, DiagramFigure, Label, Sun } from "../kit";

/** Where incoming sunlight goes, and the infrared heat the surface and air give off. */
export default function EnergyBudgetDiagram() {
  const t = useT();
  return (
    <DiagramFigure
      title={t("Earth's energy budget")}
      caption={t(
        "Of the sunlight reaching Earth, about 30% is reflected straight back by clouds, air and bright surfaces, about 20% is absorbed by the atmosphere and about 50% warms the surface. The warm surface gives off infrared heat; greenhouse gases absorb much of it and send part back down, which keeps the surface warmer than it would otherwise be. Percentages are rounded global averages.",
      )}
      scale="none"
    >
      <rect width={480} height={60} fill={C.space} />
      <rect y={60} width={480} height={190} fill={C.sky} />
      <rect y={250} width={480} height={50} fill={C.land} />
      <Sun x={40} y={30} r={14} />
      <Label
        x={70}
        y={24}
        text={t("Sunlight in: 100%")}
        color={C.sun}
        halo={false}
        weight={700}
        size={13}
        max={30}
      />
      <Label
        x={476}
        y={24}
        anchor="end"
        text={t("Infrared out to space")}
        color="#f3a58f"
        halo={false}
        weight={700}
        size={13}
        max={30}
      />
      {/* Incoming */}
      <Arrow from={[80, 40]} to={[150, 246]} color={C.sun} width={8} head={16} />
      <Arrow from={[96, 70]} to={[130, 150]} color={C.sun} width={4} head={10} />
      {/* Reflected */}
      <Arrow from={[150, 120]} to={[210, 30]} color="#9fb0c6" width={5} head={12} />
      <path
        d="M118,120 C130,104 170,104 182,120 C190,132 110,132 118,120 Z"
        fill={C.cloud}
        stroke={C.cloudEdge}
      />
      {/* Infrared */}
      <Arrow from={[320, 246]} to={[320, 150]} color={C.warm} width={6} head={13} />
      <Arrow from={[360, 150]} to={[360, 236]} color={C.warm} width={4} head={10} dashed />
      <Arrow from={[420, 140]} to={[440, 36]} color={C.warm} width={5} head={12} />
      <rect x={290} y={120} width={170} height={30} rx={8} fill="#f5d6c7" opacity={0.8} />
      <Label x={375} y={140} anchor="middle" text={t("Greenhouse gases")} size={12} weight={700} />
      <Label x={216} y={74} text={t("About 30% reflected")} size={12} max={16} />
      <Label
        x={22}
        y={170}
        text={t("About 20% absorbed by the air")}
        size={12}
        max={16}
        to={[128, 146]}
      />
      <Label
        x={306}
        y={214}
        anchor="end"
        text={t("Surface gives off infrared")}
        size={12}
        max={14}
      />
      <Label x={372} y={200} text={t("Some sent back down")} size={12} max={12} />
      <Label
        x={240}
        y={282}
        anchor="middle"
        text={t("About 50% absorbed by the ground and oceans")}
        size={12}
        max={60}
      />
    </DiagramFigure>
  );
}
