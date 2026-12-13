import { useT } from "@/lib/i18n";
import { Arrow, C, DiagramFigure, Label } from "../kit";

/** A waterfall where hard rock lies over soft rock, and the gorge it leaves as it retreats. */
export default function RiverErosionDiagram() {
  const t = useT();
  return (
    <DiagramFigure
      title={t("How a waterfall retreats and cuts a gorge")}
      caption={t(
        "Water erodes the soft rock under a band of hard rock faster, leaving an overhang. When the overhang collapses, the waterfall moves upstream, and the steep-sided gorge downstream grows longer.",
      )}
    >
      <rect width={480} height={300} fill={C.sky} />
      {/* Hard cap rock */}
      <path d="M0,96 L218,96 L218,130 L0,130 Z" fill={C.stoneDark} />
      {/* Soft rock under it and downstream */}
      <path
        d="M0,130 L196,130 C186,150 180,176 186,198 C196,222 230,236 262,232 L480,232 L480,300 L0,300 Z"
        fill={C.rockLight}
      />
      <path d="M262,232 L480,232 L480,300 L0,300 L0,280" fill="none" />
      {/* Bedding lines */}
      {[150, 180, 210, 260].map((y) => (
        <line
          key={y}
          x1={0}
          x2={y > 230 ? 480 : 175}
          y1={y}
          y2={y}
          stroke={C.rockDark}
          strokeWidth={1}
          opacity={0.6}
        />
      ))}
      <line x1={0} y1={130} x2={218} y2={130} stroke={C.ink} strokeWidth={1.2} />
      {/* River on top and falling water */}
      <path d="M0,88 L222,88 L222,96 L0,96 Z" fill={C.water} />
      <path
        d="M220,90 C240,110 246,160 244,226"
        fill="none"
        stroke={C.water}
        strokeWidth={10}
        strokeLinecap="round"
        opacity={0.9}
      />
      {/* Plunge pool */}
      <path d="M196,226 C210,252 280,256 300,232 Z" fill={C.water} />
      <path d="M262,232 L480,232 L480,244 L300,244 Z" fill={C.water} />
      {/* Fallen blocks */}
      <rect
        x={258}
        y={238}
        width={14}
        height={10}
        fill={C.stoneDark}
        transform="rotate(20 265 243)"
      />
      <rect
        x={226}
        y={242}
        width={12}
        height={9}
        fill={C.stoneDark}
        transform="rotate(-15 232 246)"
      />
      {/* Swirling water undercuts */}
      <Arrow from={[212, 214]} to={[192, 170]} color={C.cool} width={2.5} bend={-14} head={8} />
      <Label x={16} y={78} text={t("Hard rock that resists erosion")} max={34} size={14} />
      <Label x={12} y={222} text={t("Soft rock erodes faster")} max={16} size={14} />
      <Label x={300} y={120} text={t("Overhang")} to={[214, 128]} />
      <Label x={300} y={168} text={t("Undercutting")} to={[196, 176]} />
      <Label x={330} y={286} anchor="middle" text={t("Plunge pool")} to={[248, 244]} />
      <Label x={470} y={30} anchor="end" text={t("Waterfall retreats upstream")} max={30} />
      <Arrow from={[420, 50]} to={[300, 50]} color={C.warm} width={3} />
      <Label x={476} y={204} anchor="end" text={t("Gorge left downstream")} max={14} />
    </DiagramFigure>
  );
}
