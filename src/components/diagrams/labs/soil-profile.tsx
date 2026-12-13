import { msg, useT } from "@/lib/i18n";
import { C, DiagramFigure, Label, Tree } from "../kit";

const HORIZONS = [
  { code: "O", h: 24, fill: "#3d2a1d", text: msg("Leaf litter and humus") },
  {
    code: "A",
    h: 50,
    fill: "#5b3f2a",
    text: msg("Topsoil: dark, mineral grains mixed with humus, most roots"),
  },
  { code: "E", h: 30, fill: "#b8a48a", text: msg("Leached layer: water washes minerals down") },
  { code: "B", h: 64, fill: "#a0663e", text: msg("Subsoil: clay, iron and minerals collect") },
  { code: "C", h: 52, fill: "#bfa77f", text: msg("Weathered pieces of the rock below") },
  { code: "R", h: 40, fill: "#8d8f8a", text: msg("Bedrock") },
];

/** A soil profile with its horizons from leaf litter down to bedrock. */
export default function SoilProfileDiagram() {
  const t = useT();
  let y = 40;
  return (
    <DiagramFigure
      title={t("The layers of a soil profile")}
      caption={t(
        "Over thousands of years, a soil develops layers called horizons. Plant remains build up on top, water carries dissolved minerals and clay down from the upper layers into the subsoil, and the lowest layers are rock still breaking down. Not every soil has every horizon; the E horizon is common under forests.",
      )}
    >
      <rect width={480} height={300} fill={C.sky} />
      <Tree x={60} y={40} s={1.6} />
      <Tree x={110} y={40} s={1.2} />
      {HORIZONS.map((hz) => {
        const top = y;
        y += hz.h;
        const light = hz.code === "E" || hz.code === "C";
        return (
          <g key={hz.code}>
            <rect x={20} y={top} width={160} height={hz.h} fill={hz.fill} />
            <text
              x={100}
              y={top + hz.h / 2 + 6}
              fontSize={16}
              fontWeight={700}
              textAnchor="middle"
              fill={light ? C.ink : "#ffffff"}
            >
              {hz.code}
            </text>
            <line x1={180} x2={200} y1={top + hz.h / 2} y2={top + hz.h / 2} stroke={C.ink} />
            <Label x={206} y={top + hz.h / 2 + 4} text={t(hz.text)} size={11} max={44} />
          </g>
        );
      })}
      {/* Roots */}
      <path
        d="M60,40 C56,70 64,100 58,120 M110,40 C114,60 106,90 112,110"
        stroke={C.soilDark}
        strokeWidth={2}
        fill="none"
      />
    </DiagramFigure>
  );
}
