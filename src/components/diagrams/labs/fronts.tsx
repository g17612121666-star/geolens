import { useT } from "@/lib/i18n";
import { Arrow, C, Cloud, DiagramFigure, Label, Rain } from "../kit";

/** Cross-sections through a cold front and a warm front, both moving to the right. */
export default function FrontsDiagram() {
  const t = useT();
  return (
    <DiagramFigure
      title={t("Cold and warm fronts in cross-section")}
      caption={t(
        "Fronts are the sloping boundaries between air masses. A cold front is steep: dense cold air wedges under warm air and lifts it fast, building tall clouds and short, heavy showers. A warm front is gentle: warm air glides up over cold air, spreading layered cloud and long, steady rain far ahead of the surface front. Slopes are exaggerated.",
      )}
      height={320}
    >
      <rect width={480} height={320} fill={C.sky} />
      {/* Cold front */}
      <Label x={10} y={20} text={t("Cold front")} weight={700} size={14} color={C.cool} />
      <path d="M0,150 L0,70 C60,72 120,90 180,150 Z" fill="#b9d6f2" />
      <path d="M180,150 C120,90 60,72 0,70" fill="none" stroke={C.cool} strokeWidth={3} />
      <path
        d="M150,120 C150,80 170,42 200,40 C230,40 250,70 246,118 Z"
        fill={C.cloud}
        stroke={C.cloudEdge}
      />
      <path d="M196,40 L280,32 L200,48 Z" fill={C.cloud} stroke={C.cloudEdge} />
      <Rain x={200} y={124} w={40} n={6} />
      <Arrow from={[40, 128]} to={[120, 128]} color={C.cool} width={3} />
      <Arrow from={[230, 140]} to={[256, 70]} color={C.warm} width={3} />
      <Label x={36} y={110} text={t("Cold air")} size={13} />
      <Label
        x={330}
        y={110}
        text={t("Warm air pushed up fast")}
        size={13}
        max={14}
        color={C.warm}
      />
      <Label
        x={290}
        y={60}
        text={t("Tall cumulonimbus: heavy showers, thunder")}
        size={12}
        max={20}
      />
      <line x1={0} x2={480} y1={150} y2={150} stroke={C.leaf} strokeWidth={4} />
      {/* Warm front */}
      <Label x={10} y={182} text={t("Warm front")} weight={700} size={14} color={C.warm} />
      <path d="M480,312 L480,250 C380,252 260,282 120,312 Z" fill="#b9d6f2" />
      <path d="M120,312 C260,282 380,252 480,250" fill="none" stroke={C.warm} strokeWidth={3} />
      <path
        d="M150,284 C230,250 330,222 470,206 L470,230 C340,244 240,268 170,292 Z"
        fill={C.cloud}
        stroke={C.cloudEdge}
      />
      <Cloud x={420} y={196} s={0.7} />
      <Rain x={300} y={262} w={150} n={10} />
      <Arrow from={[30, 290]} to={[110, 280]} color={C.warm} width={3} />
      <Arrow from={[180, 270]} to={[320, 236]} color={C.warm} width={3} />
      <Label x={20} y={272} text={t("Warm air")} size={13} />
      <Label x={400} y={290} text={t("Cold air")} size={13} />
      <Label x={130} y={214} text={t("Layered cloud, long steady rain")} size={12} max={20} />
      <Label
        x={476}
        y={182}
        anchor="end"
        text={t("High wispy cloud far ahead")}
        size={11}
        max={30}
      />
      <line x1={0} x2={480} y1={312} y2={312} stroke={C.leaf} strokeWidth={4} />
      <Label x={476} y={150 - 8} anchor="end" text={t("Fronts move →")} size={11} color={C.muted} />
    </DiagramFigure>
  );
}
