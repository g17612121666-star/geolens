import { useT } from "@/lib/i18n";
import { Arrow, C, Cloud, DiagramFigure, Label, Rain } from "../kit";

/** Moist air forced over a mountain range: wet windward slope, dry leeward side. */
export default function RainShadowDiagram() {
  const t = useT();
  return (
    <DiagramFigure
      title={t("How a rain shadow forms")}
      caption={t(
        "Moist air from the ocean is forced up the windward slope. It cools as it rises, its water vapor condenses into cloud, and rain or snow falls. Having lost much of its moisture, the air sinks down the leeward side and warms, so the land beyond is dry. The Sierra Nevada and Nevada's Great Basin are a US example.",
      )}
    >
      <rect width={480} height={300} fill={C.sky} />
      <rect y={240} width={110} height={60} fill={C.sea} />
      <path
        d="M110,240 C170,230 200,120 250,70 C290,110 330,210 480,236 L480,300 L110,300 Z"
        fill={C.rock}
      />
      <path
        d="M110,240 C170,230 200,120 250,70 L230,90 C200,130 170,220 120,240 Z"
        fill={C.leaf}
        opacity={0.75}
      />
      <Cloud x={196} y={100} s={1.1} />
      <Cloud x={160} y={150} s={0.9} />
      <Rain x={186} y={160} w={60} n={7} />
      <Arrow from={[20, 220]} to={[120, 208]} color={C.cool} width={4} />
      <Arrow from={[150, 190]} to={[230, 70]} color={C.cool} width={4} bend={-10} />
      <Arrow from={[270, 64]} to={[380, 190]} color={C.warm} width={4} bend={-10} />
      <Label x={20} y={196} text={t("Moist ocean air")} size={13} max={10} color={C.cool} />
      <Label
        x={90}
        y={70}
        anchor="middle"
        text={t("Rising air cools: cloud and rain")}
        size={13}
        max={14}
      />
      <Label
        x={350}
        y={110}
        text={t("Sinking air warms and dries")}
        size={13}
        max={14}
        color={C.warm}
      />
      <Label
        x={170}
        y={276}
        anchor="middle"
        text={t("Windward side: wet")}
        size={13}
        weight={700}
      />
      <Label
        x={380}
        y={270}
        anchor="middle"
        text={t("Leeward side: rain shadow, dry")}
        size={13}
        weight={700}
        max={18}
      />
    </DiagramFigure>
  );
}
