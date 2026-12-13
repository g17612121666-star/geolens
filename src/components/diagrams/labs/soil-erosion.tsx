import { useT } from "@/lib/i18n";
import { Arrow, C, DiagramFigure, Label, Rain, Tree } from "../kit";

/** Rain on a bare slope: splash, sheet wash, rills and gullies, and deposition at the foot. */
export default function SoilErosionDiagram() {
  const t = useT();
  return (
    <DiagramFigure
      title={t("How water erodes soil on a slope")}
      caption={t(
        "Raindrops hitting bare soil knock grains loose (rain splash). Water running off as a thin sheet carries them away (sheet wash), and as it gathers it cuts small channels called rills, which can deepen into gullies. Much of the soil is dropped lower down when the water slows. Plants and leaf litter shield the soil and slow the water.",
      )}
    >
      <rect width={480} height={300} fill={C.sky} />
      <path d="M0,70 L120,80 C220,110 320,190 400,230 L480,240 L480,300 L0,300 Z" fill={C.soil} />
      <path d="M0,64 L120,74 L120,80 L0,70 Z" fill={C.grass} />
      <Tree x={30} y={66} s={1.4} />
      <Tree x={80} y={70} s={1.2} />
      {/* Deposition fan */}
      <path d="M380,222 C420,226 460,232 480,234 L480,240 L400,230 Z" fill={C.rockLight} />
      <Rain x={180} y={20} w={100} n={9} />
      {/* Splash */}
      <path
        d="M170,104 l-8,-10 M170,104 l8,-10 M170,104 l0,-12"
        stroke={C.soilDark}
        strokeWidth={1.5}
      />
      {/* Rill and gully */}
      <path d="M250,150 l10,4 l-4,6 Z" fill={C.soilDark} />
      <path d="M310,180 l18,6 l-10,14 Z" fill={C.soilDark} />
      <Arrow from={[200, 120]} to={[340, 196]} color={C.water} width={2.5} />
      <Label x={130} y={62} text={t("Plants protect the soil")} size={11} max={30} />
      <Label
        x={160}
        y={140}
        anchor="end"
        text={t("Rain splash loosens soil")}
        size={11}
        max={12}
        to={[168, 104]}
      />
      <Label x={230} y={110} text={t("Sheet wash")} size={11} />
      <Label x={230} y={200} text={t("Rill")} size={11} to={[254, 156]} />
      <Label x={300} y={240} text={t("Gully")} size={11} to={[318, 190]} />
      <Label
        x={470}
        y={210}
        anchor="end"
        text={t("Soil is deposited where the water slows")}
        size={11}
        max={18}
      />
      <Label
        x={20}
        y={280}
        text={t("Bare soil erodes much faster than soil under plants")}
        size={11}
        max={40}
        color="#ffffff"
        halo={false}
      />
    </DiagramFigure>
  );
}
