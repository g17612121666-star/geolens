import { useT } from "@/lib/i18n";
import { C, DiagramFigure, Label, PanelGaps, Sun } from "../kit";

function Earth({ x, y, angle, big }: { x: number; y: number; angle: number; big: boolean }) {
  return (
    <g>
      <ellipse
        cx={x}
        cy={y}
        rx={big ? 52 : 44}
        ry={big ? 32 : 37}
        fill={C.waterLight}
        opacity={0.9}
        transform={`rotate(${angle} ${x} ${y})`}
      />
      <circle cx={x} cy={y} r={30} fill={C.land} stroke={C.leaf} />
    </g>
  );
}

/** Spring tides with the Sun and Moon in line; neap tides with them at right angles. */
export default function TidesDiagram() {
  const t = useT();
  return (
    <DiagramFigure
      title={t("Spring and neap tides")}
      caption={t(
        "The Moon's pull raises two bulges of water, one facing the Moon and one on the far side. When the Sun and Moon line up (new and full Moon) their pulls add, giving spring tides with the biggest range. At first and third quarter they pull at right angles, giving neap tides with the smallest range.",
      )}
    >
      <rect width={480} height={300} fill={C.space} />
      <Label
        x={120}
        y={26}
        anchor="middle"
        text={t("Spring tide")}
        color="#ffffff"
        halo={false}
        weight={700}
      />
      <Label
        x={360}
        y={26}
        anchor="middle"
        text={t("Neap tide")}
        color="#ffffff"
        halo={false}
        weight={700}
      />
      {/* Spring: Sun, Earth, Moon in a line */}
      <Sun x={26} y={150} r={16} />
      <Earth x={120} y={150} angle={0} big />
      <circle cx={210} cy={150} r={9} fill="#d9d4c3" />
      <Label
        x={210}
        y={178}
        anchor="middle"
        text={t("Moon")}
        color="#dfe7f2"
        halo={false}
        size={12}
      />
      <Label
        x={120}
        y={236}
        anchor="middle"
        text={t("Pulls add: highest highs, lowest lows")}
        color="#dfe7f2"
        halo={false}
        size={12}
        max={20}
      />
      {/* Neap: Moon at right angles */}
      <Sun x={266} y={150} r={16} />
      <Earth x={370} y={150} angle={90} big={false} />
      <circle cx={370} cy={62} r={9} fill="#d9d4c3" />
      <Label x={392} y={66} text={t("Moon")} color="#dfe7f2" halo={false} size={12} />
      <Label
        x={370}
        y={236}
        anchor="middle"
        text={t("Pulls partly cancel: small tidal range")}
        color="#dfe7f2"
        halo={false}
        size={12}
        max={20}
      />
      <Label
        x={240}
        y={292}
        anchor="middle"
        text={t("Water bulges exaggerated; not to scale")}
        color="#9fb0c6"
        halo={false}
        size={11}
        max={60}
      />
      <PanelGaps at={[240]} height={270} />
    </DiagramFigure>
  );
}
