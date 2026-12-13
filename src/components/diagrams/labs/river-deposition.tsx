import { useT } from "@/lib/i18n";
import { Arrow, C, DiagramFigure, Label } from "../kit";

/** A meander from above, and a cross-section through its bend. */
export default function RiverDepositionDiagram() {
  const t = useT();
  return (
    <DiagramFigure
      title={t("Erosion and deposition on a meander")}
      caption={t(
        "Water flows fastest around the outside of a bend, eroding a steep river cliff. On the inside it is slow and shallow, so sand and gravel settle as a point bar. The cross-section below cuts across the bend from A to B.",
      )}
      height={330}
    >
      <rect width={480} height={180} fill={C.land} />
      {/* Channel, seen from above */}
      <path
        d="M0,40 C90,40 150,40 190,80 C230,120 230,160 280,160 C330,160 340,110 380,80 C410,58 440,52 480,52"
        fill="none"
        stroke={C.water}
        strokeWidth={30}
      />
      {/* Point bar on the inside of the bend */}
      <path
        d="M232,122 C244,146 262,140 280,140 C298,140 310,130 318,116 C300,126 286,130 272,128 C258,126 244,124 232,122 Z"
        fill="#e9d79f"
      />
      {/* Fastest flow */}
      <path
        d="M0,30 C90,30 158,30 200,74 C240,116 238,172 280,174 C320,176 330,118 370,90"
        fill="none"
        stroke={C.warm}
        strokeWidth={2.5}
        strokeDasharray="7 5"
      />
      <Arrow from={[340, 112]} to={[372, 86]} color={C.warm} width={2.5} />
      <Label x={10} y={20} text={t("Fastest flow")} color={C.warm} size={14} />
      <Label
        x={36}
        y={110}
        text={t("Erosion on the outside: river cliff")}
        max={18}
        to={[236, 168]}
      />
      <Label
        x={330}
        y={160}
        text={t("Deposition on the inside: point bar")}
        max={18}
        to={[270, 134]}
      />
      {/* Section line */}
      <line
        x1={278}
        y1={106}
        x2={282}
        y2={178}
        stroke={C.ink}
        strokeWidth={1.5}
        strokeDasharray="3 3"
      />
      <Label x={272} y={102} anchor="end" text="A" weight={700} />
      <Label x={290} y={178} text="B" weight={700} />
      {/* Cross-section */}
      <rect y={186} width={480} height={144} fill={C.sky} />
      <path
        d="M40,232 L150,232 C190,234 230,250 280,282 C300,294 320,290 330,270 C336,250 338,234 340,212 L440,210 L440,330 L40,330 Z"
        fill={C.rock}
      />
      <path
        d="M150,236 C190,238 230,252 280,284 C300,296 320,292 330,272 C335,256 337,246 338,240 Z"
        fill={C.water}
      />
      <path
        d="M150,232 C190,234 230,250 262,270 L240,276 C210,262 180,248 150,238 Z"
        fill="#e9d79f"
      />
      <Label x={40} y={208} text="A" weight={700} />
      <Label x={432} y={204} text="B" weight={700} />
      <Label
        x={60}
        y={268}
        text={t("Gentle slip-off slope (point bar)")}
        max={18}
        size={14}
        to={[200, 246]}
      />
      <Label x={360} y={258} text={t("Steep river cliff")} max={10} size={14} to={[336, 232]} />
      <Label
        x={250}
        y={322}
        anchor="middle"
        text={t("Deepest water near the outside bank")}
        max={44}
        size={13}
        color={C.muted}
      />
    </DiagramFigure>
  );
}
