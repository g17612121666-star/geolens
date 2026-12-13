import { msg, useT } from "@/lib/i18n";
import { C, DiagramFigure, Label } from "../kit";

type Mix = readonly [sand: number, silt: number, clay: number];

const S: readonly [number, number] = [90, 270];
const SI: readonly [number, number] = [390, 270];
const CL: readonly [number, number] = [240, 10];
const pt = ([a, b, c]: Mix) =>
  [(a * S[0] + b * SI[0] + c * CL[0]) / 100, (a * S[1] + b * SI[1] + c * CL[1]) / 100] as const;
const poly = (mixes: Mix[]) => mixes.map((m) => pt(m).join(",")).join(" ");

/** USDA classes, simplified to the four end-member classes plus loam. */
const CLASSES: { name: string; color: string; mixes: Mix[]; at: Mix }[] = [
  {
    name: msg("Sand"),
    color: "#f0d58c",
    mixes: [
      [100, 0, 0],
      [85, 15, 0],
      [90, 0, 10],
    ],
    at: [86, 6, 8],
  },
  {
    name: msg("Silt"),
    color: "#c9d8a6",
    mixes: [
      [20, 80, 0],
      [0, 100, 0],
      [0, 88, 12],
      [8, 80, 12],
    ],
    at: [6, 86, 8],
  },
  {
    name: msg("Loam"),
    color: "#c7a77d",
    mixes: [
      [52, 41, 7],
      [43, 50, 7],
      [23, 50, 27],
      [45, 28, 27],
      [52, 28, 20],
    ],
    at: [40, 40, 20],
  },
  {
    name: msg("Clay"),
    color: "#c98f6e",
    mixes: [
      [45, 15, 40],
      [20, 40, 40],
      [0, 40, 60],
      [0, 0, 100],
      [45, 0, 55],
    ],
    at: [20, 15, 65],
  },
];

/** The soil texture triangle with its main classes and one example soil plotted. */
export default function SoilTextureDiagram() {
  const t = useT();
  const loam = pt([40, 40, 20]);
  return (
    <DiagramFigure
      title={t("The soil texture triangle")}
      caption={t(
        "Every soil is a mix of sand, silt and clay that adds up to 100%. Each corner of the triangle is 100% of one size, so a point inside it shows a mix. Only five of the twelve USDA texture classes are shaded here. The dot is a soil with 40% sand, 40% silt and 20% clay: a loam, which holds water and air well.",
      )}
      scale="none"
    >
      <rect width={480} height={300} fill={C.paper} />
      <polygon
        points={`${S.join(",")} ${SI.join(",")} ${CL.join(",")}`}
        fill="#ffffff"
        stroke={C.ink}
        strokeWidth={1.5}
      />
      {CLASSES.map((c) => (
        <g key={c.name}>
          <polygon points={poly(c.mixes)} fill={c.color} stroke={C.ink} strokeWidth={0.8} />
        </g>
      ))}
      {[20, 40, 60, 80].map((v) => (
        <g key={v} stroke={C.line} strokeWidth={0.5} opacity={0.35}>
          <line
            x1={pt([100 - v, 0, v])[0]}
            y1={pt([100 - v, 0, v])[1]}
            x2={pt([0, 100 - v, v])[0]}
            y2={pt([0, 100 - v, v])[1]}
          />
        </g>
      ))}
      {CLASSES.map((c) => {
        const [x, y] = pt(c.at);
        return c.name === CLASSES[2].name ? null : (
          <Label
            key={c.name}
            x={x}
            y={y + 4}
            anchor="middle"
            text={t(c.name)}
            size={11}
            weight={700}
            halo={false}
          />
        );
      })}
      <circle cx={loam[0]} cy={loam[1]} r={5} fill={C.ink} />
      <Label x={loam[0] + 8} y={loam[1] + 4} text={t("Loam")} size={11} weight={700} halo={false} />
      <Label
        x={240}
        y={294}
        anchor="middle"
        text={t("Silt increases toward the right corner")}
        size={11}
        max={60}
      />
      <Label x={20} y={140} text={t("Clay increases toward the top")} size={11} max={14} />
      <Label
        x={300}
        y={60}
        text={t("Example: 40% sand, 40% silt, 20% clay")}
        size={11}
        max={18}
        to={[loam[0] + 4, loam[1] - 4]}
      />
    </DiagramFigure>
  );
}
