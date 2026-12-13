import { useT } from "@/lib/i18n";
import { Arrow, C, DiagramFigure, Label } from "../kit";

/** Earth seen from above the North Pole: day, night, the terminator and 15° per hour. */
export default function RotationDiagram() {
  const t = useT();
  const cx = 250;
  const cy = 150;
  const r = 110;
  return (
    <DiagramFigure
      title={t("Day, night and the terminator, seen from above the North Pole")}
      caption={t(
        "Earth turns eastward, counterclockwise when seen from above the North Pole, once in 24 hours. The terminator separates day from night: places crossing it into the light have sunrise, places leaving the light have sunset. 360° ÷ 24 hours = 15° of longitude per hour.",
      )}
      scale="none"
    >
      <rect width={480} height={300} fill={C.space} />
      {/* Sunlight from the left */}
      {[60, 110, 160, 210, 240].map((y) => (
        <Arrow key={y} from={[8, y]} to={[96, y]} color={C.sun} width={2} head={8} />
      ))}
      <circle cx={cx} cy={cy} r={r} fill="#2c3a4d" />
      <path d={`M${cx},${cy - r} A${r},${r} 0 0 0 ${cx},${cy + r} Z`} fill="#7fb2e6" />
      {/* Meridians every 15° */}
      {Array.from({ length: 24 }, (_, i) => {
        const a = (i / 24) * Math.PI * 2;
        return (
          <line
            key={i}
            x1={cx}
            y1={cy}
            x2={cx + Math.cos(a) * r}
            y2={cy + Math.sin(a) * r}
            stroke="#ffffff"
            strokeOpacity={0.35}
            strokeWidth={1}
          />
        );
      })}
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="#dfe7f2" strokeWidth={1.5} />
      <line
        x1={cx}
        y1={cy - r - 10}
        x2={cx}
        y2={cy + r + 10}
        stroke={C.sun}
        strokeWidth={2}
        strokeDasharray="5 4"
      />
      <circle cx={cx} cy={cy} r={4} fill="#ffffff" />
      {/* Rotation arrow, counterclockwise */}
      <path
        d={`M${cx + 128},${cy + 40} A135,135 0 0 0 ${cx + 40},${cy - 128}`}
        fill="none"
        stroke="#ffffff"
        strokeWidth={2.5}
      />
      <polygon
        points={`${cx + 40},${cy - 128} ${cx + 54},${cy - 136} ${cx + 52},${cy - 120}`}
        fill="#ffffff"
      />
      <Label x={20} y={30} text={t("Sunlight")} color={C.sun} halo={false} weight={700} />
      <Label
        x={cx}
        y={cy - r - 18}
        anchor="middle"
        text={t("Sunrise")}
        color="#ffffff"
        halo={false}
        size={14}
      />
      <Label
        x={cx}
        y={cy + r + 26}
        anchor="middle"
        text={t("Sunset")}
        color="#ffffff"
        halo={false}
        size={14}
      />
      <Label
        x={cx - 60}
        y={cy + 4}
        anchor="middle"
        text={t("Day")}
        color={C.ink}
        halo={false}
        weight={700}
      />
      <Label
        x={cx + 60}
        y={cy + 4}
        anchor="middle"
        text={t("Night")}
        color="#ffffff"
        halo={false}
        weight={700}
      />
      <Label
        x={cx + 10}
        y={cy + 22}
        text={t("North Pole")}
        color="#ffffff"
        halo={false}
        size={11}
      />
      <Label
        x={470}
        y={30}
        anchor="end"
        text={t("Turns east: 15° each hour")}
        color="#ffffff"
        halo={false}
        size={13}
        max={14}
      />
      <Label x={20} y={286} text={t("Terminator")} color={C.sun} halo={false} size={13} />
      <line x1={92} y1={282} x2={cx - 4} y2={cy + r + 4} stroke={C.sun} strokeWidth={1} />
    </DiagramFigure>
  );
}
