import { useT } from "@/lib/i18n";
import { C, DiagramFigure, Label, Sun } from "../kit";

/** The noon Sun's height at 40° N in June, at the equinoxes and in December. */
export default function SolarAltitudeDiagram() {
  const t = useT();
  const ox = 140;
  const oy = 250;
  const len = 175;
  const suns = [
    { alt: 73.5, name: t("June: 73.5°, about 15 h of daylight") },
    { alt: 50, name: t("Equinoxes: 50°, 12 h of daylight") },
    { alt: 26.5, name: t("December: 26.5°, about 9 h 20 min") },
  ];
  return (
    <DiagramFigure
      title={t("The noon Sun's height through the year at 40° N")}
      caption={t(
        "At latitude 40° N, about the latitude of Denver and Philadelphia, the noon Sun stands 90° − 40° = 50° above the southern horizon at the equinoxes, 23.5° higher at the June solstice and 23.5° lower at the December solstice. A higher Sun takes a longer path across the sky, so days are longer.",
      )}
      scale="none"
    >
      <rect width={480} height={oy} fill={C.sky} />
      <rect y={oy} width={480} height={300 - oy} fill={C.land} />
      {suns.map((s) => {
        const a = (s.alt * Math.PI) / 180;
        const x = ox + Math.cos(a) * len;
        const y = oy - Math.sin(a) * len;
        return (
          <g key={s.alt}>
            <line
              x1={ox}
              y1={oy}
              x2={x}
              y2={y}
              stroke={C.sun}
              strokeWidth={2}
              strokeDasharray="6 4"
            />
            <Sun x={x} y={y} r={11} />
            <Label x={x + 20} y={y + 4} text={s.name} size={12} max={20} />
          </g>
        );
      })}
      <path
        d={`M${ox + 60},${oy} A60,60 0 0 0 ${ox + 60 * Math.cos(0.8727)},${oy - 60 * Math.sin(0.8727)}`}
        fill="none"
        stroke={C.ink}
        strokeWidth={1.5}
      />
      <circle cx={ox} cy={oy - 12} r={6} fill={C.ink} />
      <line x1={ox} y1={oy - 6} x2={ox} y2={oy} stroke={C.ink} strokeWidth={3} />
      <Label x={ox} y={oy + 22} anchor="middle" text={t("You, at 40° N")} size={13} />
      <Label x={470} y={oy + 22} anchor="end" text={t("South")} size={13} weight={700} />
      <Label x={10} y={oy + 22} text={t("North")} size={13} weight={700} />
    </DiagramFigure>
  );
}
