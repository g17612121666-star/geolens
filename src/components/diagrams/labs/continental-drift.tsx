import { useT } from "@/lib/i18n";
import { C, DiagramFigure, Label } from "../kit";

/** South America and Africa fitted together, with matching fossils and rocks. */
export default function ContinentalDriftDiagram() {
  const t = useT();
  const sa =
    "M70,60 C110,40 150,46 170,60 C176,100 150,130 156,160 C160,180 154,196 150,200 C140,230 124,260 110,282 C96,260 86,220 74,180 C60,140 48,100 70,60 Z";
  const af =
    "M170,60 C210,40 270,44 300,70 C320,96 316,130 300,160 C284,196 262,230 240,256 C226,266 214,250 206,236 C190,216 170,206 150,200 C154,196 160,180 156,160 C150,130 176,100 170,60 Z";
  return (
    <DiagramFigure
      title={t("Evidence that the continents moved")}
      caption={t(
        "The coastlines of South America and Africa fit together like puzzle pieces. Fossils of the same land reptiles and plants, such as Mesosaurus and Glossopteris, are found on both, and rocks of the same age and type line up across the join. Alfred Wegener used this evidence in 1915 to argue that the continents were once joined.",
      )}
    >
      <rect width={480} height={300} fill={C.sea} />
      {/* Joined (left) */}
      <g transform="translate(0 20) scale(0.8)">
        <path d={sa} fill={C.land} stroke={C.leaf} transform="translate(-3 0)" />
        <path d={af} fill="#c7d79e" stroke={C.leaf} transform="translate(3 0)" />
        <path d="M120,140 L200,140 L200,190 L120,190 Z" fill={C.warm} opacity={0.35} />
        <path d="M120,80 L230,80 L230,100 L120,100 Z" fill={C.cool} opacity={0.35} />
      </g>
      <Label
        x={20}
        y={24}
        text={t("Joined about 200 million years ago")}
        size={12}
        weight={700}
        max={40}
      />
      <Label x={280} y={70} text={t("Matching rock belts")} size={11} max={14} to={[180, 92]} />
      <Label
        x={280}
        y={118}
        text={t("Mesosaurus fossils on both sides")}
        size={11}
        max={18}
        to={[150, 152]}
      />
      {/* Today (right, small) */}
      <g transform="translate(320 150) scale(0.4)">
        <path d={sa} fill={C.land} stroke={C.leaf} transform="translate(-60 0)" />
        <path d={af} fill="#c7d79e" stroke={C.leaf} transform="translate(60 0)" />
      </g>
      <Label
        x={395}
        y={156}
        anchor="middle"
        text={t("Today: an ocean between them")}
        size={11}
        max={16}
      />
      <Label x={20} y={270} text={t("South America")} size={11} />
      <Label x={180} y={262} text={t("Africa")} size={11} />
    </DiagramFigure>
  );
}
