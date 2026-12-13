import { useT } from "@/lib/i18n";
import { Arrow, C, DiagramFigure, Label } from "../kit";

/** The rock cycle: the three rock types, magma and sediment, and the processes linking them. */
export default function RockCycleDiagram() {
  const t = useT();
  const box = (x: number, y: number, fill: string, text: string) => (
    <g>
      <rect
        x={x - 70}
        y={y - 20}
        width={140}
        height={40}
        rx={8}
        fill={fill}
        stroke={C.ink}
        strokeWidth={1}
      />
      <Label
        x={x}
        y={y + 5}
        anchor="middle"
        text={text}
        size={12}
        weight={700}
        halo={false}
        max={18}
      />
    </g>
  );
  return (
    <DiagramFigure
      title={t("The rock cycle")}
      caption={t(
        "Rocks change from one type to another over millions of years. Magma cools to form igneous rock. Weathering and erosion break any rock into sediment, which is buried, compacted and cemented into sedimentary rock. Heat and pressure deep underground turn rock into metamorphic rock, and enough heat melts it back into magma. Rocks can also take shortcuts around the loop.",
      )}
    >
      <rect width={480} height={300} fill={C.paper} />
      {box(100, 50, "#e7b9a6", t("Igneous rock"))}
      {box(380, 50, C.rockLight, t("Sediment"))}
      {box(380, 170, C.rock, t("Sedimentary rock"))}
      {box(240, 262, "#b9b2c9", t("Metamorphic rock"))}
      {box(100, 170, C.magma, t("Magma"))}
      <Arrow from={[100, 148]} to={[100, 72]} color={C.warm} width={2.5} />
      <Arrow from={[164, 50]} to={[316, 50]} color={C.cool} width={2.5} />
      <Arrow from={[380, 72]} to={[380, 148]} color={C.soil} width={2.5} />
      <Arrow from={[360, 192]} to={[290, 240]} color={C.ink} width={2.5} />
      <Arrow from={[190, 240]} to={[120, 192]} color={C.warm} width={2.5} />
      <Arrow from={[150, 72]} to={[220, 240]} color={C.muted} width={1.5} dashed />
      <Label x={108} y={114} text={t("Cooling and crystallizing")} size={11} max={14} />
      <Label x={240} y={40} anchor="middle" text={t("Weathering and erosion")} size={11} max={30} />
      <Label
        x={372}
        y={104}
        anchor="end"
        text={t("Burial, compaction, cementation")}
        size={11}
        max={16}
      />
      <Label x={340} y={232} text={t("Heat and pressure")} size={11} max={10} />
      <Label x={130} y={232} anchor="end" text={t("Melting")} size={11} />
      <Label x={196} y={150} text={t("Heat and pressure")} size={10} max={10} color={C.muted} />
    </DiagramFigure>
  );
}
