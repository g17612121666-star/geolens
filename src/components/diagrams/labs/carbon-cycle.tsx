import { useT } from "@/lib/i18n";
import { Arrow, C, DiagramFigure, Label, Tree } from "../kit";

/** Carbon stores and the flows between them, fast and slow. */
export default function CarbonCycleDiagram() {
  const t = useT();
  return (
    <DiagramFigure
      title={t("The carbon cycle")}
      caption={t(
        "Carbon moves between stores. Fast flows, such as photosynthesis, respiration and exchange with the sea surface, take days to years. Slow flows, such as rock weathering and volcanoes, take thousands to millions of years. Burning fossil fuels moves carbon from a slow store into the air in a few decades, faster than the fast stores can take it up.",
      )}
    >
      <rect width={480} height={180} fill={C.sky} />
      <rect y={180} width={260} height={120} fill={C.soil} />
      <rect x={260} y={180} width={220} height={120} fill={C.water} />
      <rect x={20} y={240} width={120} height={40} rx={6} fill="#3b2a1e" />
      <ellipse cx={240} cy={40} rx={110} ry={26} fill="#ffffff" stroke={C.cloudEdge} />
      <Label
        x={240}
        y={46}
        anchor="middle"
        text={t("Atmosphere: CO₂")}
        size={14}
        weight={700}
        halo={false}
      />
      {[70, 100, 130].map((x) => (
        <Tree key={x} x={x} y={180} s={1.6} />
      ))}
      {/* Factory */}
      <rect x={176} y={140} width={40} height={40} fill={C.stoneDark} />
      <rect x={200} y={112} width={8} height={30} fill={C.stoneDark} />
      <Arrow from={[96, 70]} to={[96, 140]} color={C.leaf} width={3} />
      <Arrow from={[124, 140]} to={[150, 70]} color={C.muted} width={3} />
      <Arrow from={[204, 108]} to={[214, 70]} color={C.ink} width={4} />
      <Arrow from={[80, 240]} to={[180, 120]} color={C.ink} width={1.5} dashed />
      <Arrow from={[330, 70]} to={[330, 176]} color={C.cool} width={3} both />
      <Arrow from={[430, 160]} to={[400, 70]} color={C.warm} width={3} />
      <path d="M410,180 L430,140 L450,180 Z" fill={C.stoneDark} />
      <Label x={30} y={100} text={t("Photosynthesis")} size={11} max={10} color={C.leaf} />
      <Label x={142} y={100} text={t("Respiration and decay")} size={11} max={11} />
      <Label x={222} y={96} text={t("Burning fossil fuels")} size={11} max={9} weight={700} />
      <Label x={340} y={120} text={t("Ocean takes in and gives off CO₂")} size={11} max={12} />
      <Label x={448} y={110} anchor="middle" text={t("Volcanoes")} size={11} />
      <Label
        x={80}
        y={264}
        anchor="middle"
        text={t("Fossil fuels: coal, oil, gas")}
        size={11}
        max={16}
        color="#ffffff"
        halo={false}
      />
      <Label
        x={160}
        y={210}
        text={t("Soils and plants")}
        size={12}
        max={10}
        color="#ffffff"
        halo={false}
      />
      <Label
        x={370}
        y={250}
        anchor="middle"
        text={t("Ocean: the largest fast-exchanging store")}
        size={12}
        max={24}
        color="#ffffff"
        halo={false}
      />
      <Label
        x={250}
        y={292}
        anchor="end"
        text={t("Limestone and other rocks: the largest store")}
        size={10}
        max={50}
        color="#ffffff"
        halo={false}
      />
    </DiagramFigure>
  );
}
