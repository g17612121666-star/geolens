import { useT } from "@/lib/i18n";
import { C, DiagramFigure, Label } from "../kit";

/** Latitude and longitude on a globe. */
export default function GraticuleDiagram() {
  const t = useT();
  const cx = 170;
  const cy = 150;
  const r = 120;
  const lats = [-60, -30, 0, 30, 60];
  const lons = [-60, -30, 0, 30, 60];
  return (
    <DiagramFigure
      title={t("Latitude and longitude")}
      caption={t(
        "Lines of latitude (parallels) run east–west and measure how far north or south of the equator a place is, from 0° to 90°. Lines of longitude (meridians) run from pole to pole and measure how far east or west of the prime meridian through Greenwich, England, a place is, from 0° to 180°. Together they give every place a unique address.",
      )}
    >
      <rect width={480} height={300} fill={C.paper} />
      <circle cx={cx} cy={cy} r={r} fill={C.sea} stroke={C.line} strokeWidth={1.5} />
      {lats.map((lat) => {
        const y = cy - r * Math.sin((lat * Math.PI) / 180);
        const w = r * Math.cos((lat * Math.PI) / 180);
        return (
          <ellipse
            key={lat}
            cx={cx}
            cy={y}
            rx={w}
            ry={w * 0.12}
            fill="none"
            stroke={lat === 0 ? C.warm : C.cool}
            strokeWidth={lat === 0 ? 2.5 : 1}
          />
        );
      })}
      {lons.map((lon) => (
        <ellipse
          key={lon}
          cx={cx}
          cy={cy}
          rx={Math.abs(r * Math.sin((lon * Math.PI) / 180)) || 0.5}
          ry={r}
          fill="none"
          stroke={lon === 0 ? C.leaf : C.muted}
          strokeWidth={lon === 0 ? 2.5 : 1}
        />
      ))}
      <circle cx={cx} cy={cy - r} r={3} fill={C.ink} />
      <circle
        cx={cx + r * Math.sin(Math.PI / 6) * Math.cos(Math.PI / 6)}
        cy={cy - r * Math.sin(Math.PI / 6)}
        r={5}
        fill={C.ink}
      />
      <Label x={cx} y={cy - r - 10} anchor="middle" text={t("North Pole 90° N")} size={11} />
      <Label
        x={310}
        y={140}
        text={t("Equator 0°")}
        size={13}
        weight={700}
        color={C.warm}
        to={[cx + r, cy]}
      />
      <Label
        x={310}
        y={250}
        text={t("Prime meridian 0°")}
        size={13}
        weight={700}
        color={C.leaf}
        to={[cx, cy + r - 8]}
      />
      <Label
        x={310}
        y={70}
        text={t("Parallel 30° N")}
        size={12}
        color={C.cool}
        to={[cx + r * 0.866, cy - 60]}
      />
      <Label
        x={310}
        y={200}
        text={t("A place at 30° N, 30° E")}
        size={12}
        max={14}
        to={[cx + 52, cy - 60]}
      />
    </DiagramFigure>
  );
}
