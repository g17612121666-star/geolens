import { useT } from "@/lib/i18n";
import { Arrow, C, Cloud, DiagramFigure, Label, PanelGaps, Sun } from "../kit";

/** Northern Hemisphere low and high pressure seen from above. */
export default function CycloneAnticycloneDiagram() {
  const t = useT();
  const spiral = (cx: number, cy: number, inward: boolean) =>
    [0, 90, 180, 270].map((deg) => {
      const a = (deg * Math.PI) / 180;
      const r0 = inward ? 86 : 34;
      const r1 = inward ? 40 : 82;
      // Low: counterclockwise and inward. High: clockwise and outward.
      const turn = inward ? -0.9 : 0.9;
      return (
        <Arrow
          key={deg}
          from={[cx + Math.cos(a) * r0, cy + Math.sin(a) * r0]}
          to={[cx + Math.cos(a + turn) * r1, cy + Math.sin(a + turn) * r1]}
          color={inward ? C.warm : C.cool}
          width={3}
          bend={inward ? 14 : -14}
        />
      );
    });
  const rings = (cx: number, cy: number) =>
    [30, 60, 90].map((r) => (
      <circle key={r} cx={cx} cy={cy} r={r} fill="none" stroke={C.muted} strokeWidth={1.2} />
    ));
  return (
    <DiagramFigure
      title={t("Cyclone and anticyclone, Northern Hemisphere")}
      caption={t(
        "Seen from above in the Northern Hemisphere, air spirals counterclockwise into a low (cyclone), rises and forms clouds and rain. Around a high (anticyclone) air sinks and spirals clockwise outward, so skies are usually clear and winds light. In the Southern Hemisphere the directions are reversed.",
      )}
    >
      <rect width={480} height={300} fill={C.sky} />
      {rings(120, 150)}
      {rings(360, 150)}
      {spiral(120, 150, true)}
      {spiral(360, 150, false)}
      <text x={120} y={160} textAnchor="middle" fontSize={30} fontWeight={800} fill={C.warm}>
        L
      </text>
      <text x={360} y={160} textAnchor="middle" fontSize={30} fontWeight={800} fill={C.cool}>
        H
      </text>
      <Cloud x={160} y={44} s={0.6} />
      <Sun x={416} y={36} r={12} />
      <Label x={120} y={24} anchor="middle" text={t("Low: cyclone")} weight={700} size={14} />
      <Label x={360} y={24} anchor="middle" text={t("High: anticyclone")} weight={700} size={14} />
      <Label
        x={120}
        y={270}
        anchor="middle"
        text={t("Counterclockwise, inward, rising: cloud and rain")}
        size={12}
        max={24}
      />
      <Label
        x={360}
        y={270}
        anchor="middle"
        text={t("Clockwise, outward, sinking: clear and calm")}
        size={12}
        max={24}
      />
      <PanelGaps at={[240]} />
    </DiagramFigure>
  );
}
