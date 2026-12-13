import { useT } from "@/lib/i18n";
import { Arrow, C, DiagramFigure, Label, LitBody } from "../kit";

/** How the Moon looks from Earth (northern hemisphere) at phase angle `phase` in degrees. */
function Phase({ x, y, r, phase }: { x: number; y: number; r: number; phase: number }) {
  const p = ((phase % 360) + 360) % 360;
  const waxing = p <= 180;
  const q = waxing ? p : 360 - p;
  const rx = Math.abs(Math.cos((q * Math.PI) / 180)) * r;
  // Lit limb on the right while waxing, then the terminator back as a half-ellipse.
  const sweep = q < 90 ? 0 : 1;
  const d = `M0,${-r} A${r},${r} 0 0 1 0,${r} A${rx},${r} 0 0 ${sweep} 0,${-r} Z`;
  return (
    <g transform={`translate(${x} ${y}) scale(${waxing ? 1 : -1} 1)`}>
      <circle r={r} fill="#3a4252" />
      {q > 0.5 && <path d={d} fill="#f1ead2" />}
      <circle r={r} fill="none" stroke="#8a93a3" strokeWidth={1} />
    </g>
  );
}

/** The Moon's orbit with the Sun to the left, and the phase seen from Earth at each point. */
export default function MoonPhasesDiagram() {
  const t = useT();
  const cx = 280;
  const cy = 150;
  const orbit = 66;
  const outer = 110;
  const names = [
    t("New"),
    t("Waxing crescent"),
    t("First quarter"),
    t("Waxing gibbous"),
    t("Full"),
    t("Waning gibbous"),
    t("Third quarter"),
    t("Waning crescent"),
  ];
  return (
    <DiagramFigure
      title={t("Why the Moon has phases")}
      caption={t(
        "Half the Moon is always lit by the Sun (inner ring). How much of that lit half faces Earth changes as the Moon orbits, which gives the phases seen from the Northern Hemisphere (outer ring). One cycle takes about 29.5 days.",
      )}
      scale="schematic"
      height={300}
    >
      <rect width={480} height={300} fill={C.space} />
      {[50, 100, 150, 200, 250].map((y) => (
        <Arrow key={y} from={[6, y]} to={[66, y]} color={C.sun} width={2} head={8} />
      ))}
      <Label x={8} y={22} text={t("Sunlight")} color={C.sun} halo={false} weight={700} size={14} />
      <circle cx={cx} cy={cy} r={orbit} fill="none" stroke="#6c7a91" strokeDasharray="4 4" />
      <LitBody x={cx} y={cy} r={18} toward={180} />
      {names.map((name, i) => {
        // New moon sits between Earth and the Sun (left); the Moon moves counterclockwise.
        const a = Math.PI + (i * Math.PI) / 4;
        const x = cx + Math.cos(a) * orbit;
        const y = cy - Math.sin(a) * orbit;
        const ox = cx + Math.cos(a) * outer;
        const oy = cy - Math.sin(a) * outer;
        return (
          <g key={name}>
            <LitBody x={x} y={y} r={9} toward={180} lit="#f1ead2" dark="#3a4252" edge="#8a93a3" />
            <Phase x={ox} y={oy} r={13} phase={i * 45} />
            <Label
              x={ox + (Math.cos(a) < -0.3 ? -18 : 18)}
              y={oy + 4}
              anchor={Math.cos(a) < -0.3 ? "end" : "start"}
              text={name}
              size={11}
              max={10}
              color="#dfe7f2"
              halo={false}
            />
          </g>
        );
      })}
      <Label
        x={cx}
        y={cy + 36}
        anchor="middle"
        text={t("Earth")}
        color="#ffffff"
        halo={false}
        size={12}
      />
    </DiagramFigure>
  );
}
