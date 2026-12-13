import { useT } from "@/lib/i18n";
import { C, DiagramFigure, Label } from "../kit";

/** Earth's layers to scale, with the S-wave and P-wave shadow zones that reveal a liquid core. */
export default function EarthInteriorDiagram() {
  const t = useT();
  const cx = 170;
  const cy = 160;
  const R = 130;
  const core = R * (3480 / 6371);
  const inner = R * (1220 / 6371);
  // Angles measured from the earthquake at the top, clockwise in degrees.
  const pt = (deg: number, r = R) => {
    const a = ((deg - 90) * Math.PI) / 180;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)] as const;
  };
  const arc = (d0: number, d1: number, r: number) => {
    const [x0, y0] = pt(d0, r);
    const [x1, y1] = pt(d1, r);
    return `M${x0},${y0} A${r},${r} 0 ${Math.abs(d1 - d0) > 180 ? 1 : 0} 1 ${x1},${y1}`;
  };
  const rays = [30, 60, 90, -30, -60, -90];
  return (
    <DiagramFigure
      title={t("Earth's layers and seismic shadow zones")}
      caption={t(
        "Layers are drawn to scale. S waves cannot travel through liquid, so they never reach the far side of Earth: the liquid outer core casts an S-wave shadow beyond about 104° from the earthquake. P waves bend as they enter the core, leaving a P-wave shadow zone between about 104° and 140°.",
      )}
      scale="none"
      height={320}
    >
      <circle cx={cx} cy={cy} r={R} fill={C.mantle} stroke={C.crust} strokeWidth={3} />
      <circle cx={cx} cy={cy} r={core} fill={C.outerCore} />
      <circle cx={cx} cy={cy} r={inner} fill={C.innerCore} />
      {rays.map((d) => {
        const [x, y] = pt(d);
        const [mx, my] = pt(d / 2, R * 0.82);
        return (
          <path
            key={d}
            d={`M${cx},${cy - R} Q${mx},${my} ${x},${y}`}
            fill="none"
            stroke={C.ink}
            strokeWidth={1.2}
            opacity={0.7}
          />
        );
      })}
      {/* S-wave shadow: everything beyond 104° */}
      <path d={arc(104, 256, R + 10)} fill="none" stroke={C.warm} strokeWidth={6} opacity={0.75} />
      {/* P-wave shadow: 104° to 140° on each side */}
      <path d={arc(104, 140, R + 20)} fill="none" stroke={C.cool} strokeWidth={6} />
      <path d={arc(220, 256, R + 20)} fill="none" stroke={C.cool} strokeWidth={6} />
      <path d={`M${cx - 7},${cy - R - 14} l7,10 l7,-10 l-7,-6 z`} fill={C.warm} />
      <Label x={cx} y={cy - R - 18} anchor="middle" text={t("Earthquake")} size={14} weight={700} />
      <Label
        x={330}
        y={40}
        text={t("Crust: 5 to 70 km thick")}
        max={16}
        size={13}
        to={[pt(40)[0], pt(40)[1]]}
      />
      <Label
        x={330}
        y={96}
        text={t("Mantle: solid rock that flows slowly")}
        max={18}
        size={13}
        to={[pt(55, R - 25)[0], pt(55, R - 25)[1]]}
      />
      <Label
        x={330}
        y={160}
        text={t("Outer core: liquid iron and nickel")}
        max={18}
        size={13}
        to={[pt(80, core - 12)[0], pt(80, core - 12)[1]]}
      />
      <Label
        x={330}
        y={216}
        text={t("Inner core: solid")}
        max={18}
        size={13}
        to={[cx + 10, cy + 8]}
      />
      <Label
        x={330}
        y={258}
        text={t("S-wave shadow zone: beyond 104°")}
        max={20}
        size={13}
        color={C.warm}
      />
      <Label
        x={330}
        y={296}
        text={t("P-wave shadow zone: 104° to 140°")}
        max={20}
        size={13}
        color={C.cool}
      />
      <Label
        x={10}
        y={316}
        text={t("Radius 6,371 km; core 3,480 km; inner core 1,220 km")}
        size={11}
        max={70}
        color={C.muted}
      />
    </DiagramFigure>
  );
}
