import { useT } from "@/lib/i18n";
import { Arrow, C, DiagramFigure, Label } from "../kit";

/** A plate moving over a fixed mantle plume leaves a chain of volcanoes that get older away from it. */
export default function HotspotsDiagram() {
  const t = useT();
  const islands = [
    { x: 380, h: 70, age: "0" },
    { x: 300, h: 44, age: "1" },
    { x: 220, h: 28, age: "3" },
    { x: 140, h: 10, age: "5" },
    { x: 60, h: -6, age: "7" },
  ];
  return (
    <DiagramFigure
      title={t("How a hotspot builds a chain of islands")}
      caption={t(
        "A plume of hot rock rises from deep in the mantle and stays in roughly the same place. As the plate moves over it, magma breaks through to build a volcano. The plate carries that volcano away, it goes extinct and wears down, and a new one forms over the plume. The Hawaiian Islands formed this way: the Big Island is active and the islands to the northwest are older.",
      )}
    >
      <rect width={480} height={300} fill={C.sky} />
      <rect y={120} width={480} height={34} fill={C.water} />
      <rect y={154} width={480} height={50} fill={C.crust} />
      <rect y={204} width={480} height={96} fill={C.mantle} />
      {islands.map((i) => (
        <g key={i.x}>
          <path
            d={`M${i.x - 40},154 L${i.x},${120 - i.h} L${i.x + 40},154 Z`}
            fill={i.age === "0" ? C.rockDark : C.stoneDark}
          />
          <text
            x={i.age === "0" ? i.x - 26 : i.x}
            y={172}
            fontSize={11}
            textAnchor="middle"
            fill="#ffffff"
          >
            {t("{n} Ma", { n: i.age })}
          </text>
        </g>
      ))}
      {/* Plume */}
      <path
        d="M360,300 C366,260 370,230 374,206 L386,206 C390,230 394,260 400,300 Z"
        fill={C.magma}
      />
      <path d="M380,206 L380,60" stroke={C.magma} strokeWidth={4} />

      <Label
        x={470}
        y={240}
        anchor="end"
        text={t("Mantle plume stays in place")}
        size={12}
        max={14}
        weight={700}
      />
      <Label
        x={470}
        y={30}
        anchor="end"
        text={t("Active volcano over the hotspot")}
        size={12}
        max={16}
        to={[386, 56]}
      />
      <Label x={20} y={30} text={t("Older, extinct, worn-down islands")} size={12} max={20} />
      <Label
        x={20}
        y={228}
        text={t("Plate moves this way")}
        size={12}
        color="#ffffff"
        halo={false}
        max={40}
      />
      <Arrow from={[180, 190]} to={[40, 190]} color="#ffffff" width={3} head={10} />
      <Label
        x={20}
        y={290}
        text={t("Ma = million years ago")}
        size={10}
        color={C.ink}
        halo={false}
        max={40}
      />
    </DiagramFigure>
  );
}
