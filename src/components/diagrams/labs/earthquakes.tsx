import { useT } from "@/lib/i18n";
import { C, DiagramFigure, Label } from "../kit";

/** Focus, epicenter, fault and spreading seismic waves in cross-section. */
export default function EarthquakesDiagram() {
  const t = useT();
  const fx = 220;
  const fy = 210;
  return (
    <DiagramFigure
      title={t("Inside an earthquake")}
      caption={t(
        "Stress builds up in rock until it breaks or slips suddenly along a fault. The point underground where the slip starts is the focus, or hypocenter, and the point on the surface right above it is the epicenter. Seismic waves spread out in all directions: P waves arrive first, then S waves, then surface waves, which usually do the most damage.",
      )}
    >
      <rect width={480} height={300} fill={C.sky} />
      <path d="M0,80 L480,80 L480,300 L0,300 Z" fill={C.rockLight} />
      {[110, 150, 190, 230, 270].map((y) => (
        <line
          key={y}
          x1={0}
          x2={480}
          y1={y}
          y2={y}
          stroke={C.rockDark}
          strokeWidth={0.8}
          opacity={0.5}
        />
      ))}
      {/* Fault */}
      <line x1={170} y1={80} x2={290} y2={300} stroke={C.ink} strokeWidth={3} />
      {/* Waves */}
      {[30, 60, 95, 130].map((r) => (
        <circle
          key={r}
          cx={fx + (0.545 * (fy - 80) - (fx - 170))}
          cy={fy}
          r={r}
          fill="none"
          stroke={C.warm}
          strokeWidth={1.8}
          opacity={1 - r / 180}
        />
      ))}
      <circle cx={fx + (0.545 * (fy - 80) - (fx - 170))} cy={fy} r={6} fill={C.warm} />
      {/* Epicenter */}
      <path d="M241,80 l-8,-14 l16,0 Z" fill={C.warm} />
      {/* Buildings */}
      {[60, 90, 360, 400].map((x) => (
        <rect key={x} x={x} y={52} width={20} height={28} fill={C.stoneDark} />
      ))}
      <Label
        x={250}
        y={30}
        text={t("Epicenter: on the surface above the focus")}
        size={12}
        max={22}
        weight={700}
        to={[241, 66]}
      />
      <Label
        x={330}
        y={210}
        text={t("Focus (hypocenter): where the rock first slips")}
        size={12}
        max={18}
        weight={700}
        to={[250, 210]}
      />
      <Label
        x={130}
        y={150}
        anchor="end"
        text={t("Fault")}
        size={13}
        weight={700}
        to={[196, 128]}
      />
      <Label
        x={20}
        y={280}
        text={t("Seismic waves spread out in all directions")}
        size={12}
        max={22}
        color={C.warm}
      />
    </DiagramFigure>
  );
}
