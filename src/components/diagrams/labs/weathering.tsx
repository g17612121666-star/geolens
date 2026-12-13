import { useT } from "@/lib/i18n";
import { Arrow, C, DiagramFigure, Label, PanelGaps, Rain } from "../kit";

/** Three kinds of weathering: freeze–thaw, root wedging and carbonation. */
export default function WeatheringDiagram() {
  const t = useT();
  return (
    <DiagramFigure
      title={t("Three ways rock is weathered")}
      caption={t(
        "Freeze–thaw: water in a crack expands by about 9% when it freezes, pushing the crack wider each time. Root wedging: growing roots force cracks apart. Both break rock without changing its minerals (physical weathering). Carbonation: rain absorbs carbon dioxide to form weak carbonic acid, which dissolves limestone (chemical weathering).",
      )}
    >
      <rect width={480} height={300} fill={C.sky} />
      {/* Freeze-thaw */}
      <rect x={0} y={120} width={155} height={180} fill={C.stone} />
      <path d="M70,120 L80,230 L90,120 Z" fill={C.ice} stroke={C.iceEdge} strokeWidth={1.5} />
      <Arrow from={[66, 180]} to={[36, 180]} color={C.warm} width={2.5} head={8} />
      <Arrow from={[94, 180]} to={[124, 180]} color={C.warm} width={2.5} head={8} />
      <Label x={78} y={30} anchor="middle" text={t("Freeze–thaw")} size={13} weight={700} />
      <Label
        x={78}
        y={70}
        anchor="middle"
        text={t("Water freezes and expands in a crack")}
        size={11}
        max={18}
      />
      <Label x={80} y={270} anchor="middle" text={t("Ice")} size={11} to={[80, 210]} />
      {/* Root wedging */}
      <rect x={165} y={120} width={150} height={180} fill={C.stone} />
      <path d="M232,120 L242,240 L252,120 Z" fill={C.soil} />
      <path
        d="M242,120 C240,150 244,190 242,236"
        stroke={C.soilDark}
        strokeWidth={6}
        fill="none"
        strokeLinecap="round"
      />
      <circle cx={242} cy={92} r={26} fill={C.leaf} />
      <rect x={238} y={100} width={8} height={22} fill={C.soilDark} />
      <Arrow from={[228, 190]} to={[196, 190]} color={C.warm} width={2.5} head={8} />
      <Arrow from={[256, 190]} to={[288, 190]} color={C.warm} width={2.5} head={8} />
      <Label x={240} y={30} anchor="middle" text={t("Root wedging")} size={13} weight={700} />
      <Label x={240} y={270} anchor="middle" text={t("Roots grow and push")} size={11} max={20} />
      {/* Carbonation */}
      <path d="M325,120 L480,120 L480,300 L325,300 Z" fill="#e8e1cf" />
      <path
        d="M350,120 C356,150 370,160 380,150 C388,140 396,170 410,160 C420,150 430,130 436,120 Z"
        fill={C.sky}
      />
      <Rain x={360} y={60} w={80} n={7} />
      <Label x={402} y={30} anchor="middle" text={t("Carbonation")} size={13} weight={700} />
      <Label
        x={402}
        y={210}
        anchor="middle"
        text={t("Rain + CO₂ = weak acid that dissolves limestone")}
        size={11}
        max={18}
      />
      <PanelGaps at={[160, 320]} />
    </DiagramFigure>
  );
}
