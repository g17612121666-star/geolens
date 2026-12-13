import { useT } from "@/lib/i18n";
import { Arrow, C, DiagramFigure, Label, PanelGaps } from "../kit";

const BANDS = [C.rockLight, C.rock, C.stone, C.rockDark, C.rockLight];

/** Folds under compression, a normal fault under tension, and a strike-slip fault. */
export default function FoldsFaultsDiagram() {
  const t = useT();
  // Folds: layer boundaries follow one wave, so the rock bends without breaking.
  const wave = (x: number, y0: number) => y0 + 26 * Math.cos(((x - 10) / 140) * 2 * Math.PI);
  const foldPath = (y0: number, y1: number) => {
    const top = Array.from({ length: 29 }, (_, i) => 10 + i * 5).map((x) => `${x},${wave(x, y0)}`);
    const bottom = Array.from({ length: 29 }, (_, i) => 150 - i * 5).map(
      (x) => `${x},${wave(x, y1)}`,
    );
    return `M${top.join(" L")} L${bottom.join(" L")} Z`;
  };
  // Normal fault: the block above the sloping fault (hanging wall) has slid down.
  const fx = (y: number) => 210 + (y - 110) * (40 / 150);
  const drop = 30;
  const band = (y0: number, y1: number, right: boolean) => {
    const a = right ? Math.min(y0 + drop, 260) : y0;
    const b = right ? Math.min(y1 + drop, 260) : y1;
    if (a >= b) return "";
    return right
      ? `M${fx(a)},${a} L310,${a} L310,${b} L${fx(b)},${b} Z`
      : `M160,${a} L${fx(a)},${a} L${fx(b)},${b} L160,${b} Z`;
  };
  const edges = [110, 140, 170, 200, 230, 260];
  return (
    <DiagramFigure
      title={t("Folds and faults")}
      caption={t(
        "Squeezing bends layers into upfolds (anticlines) and downfolds (synclines) or pushes rock up along reverse faults. Stretching drops the hanging wall down a normal fault. Sideways shear slides blocks past each other along a strike-slip fault.",
      )}
    >
      <rect width={480} height={300} fill={C.sky} />
      <Label x={80} y={24} anchor="middle" text={t("Compression")} weight={700} />
      <Label x={240} y={24} anchor="middle" text={t("Tension")} weight={700} />
      <Label x={400} y={24} anchor="middle" text={t("Sideways shear")} weight={700} />
      {/* Folds */}
      {edges.slice(0, -1).map((y, i) => (
        <path
          key={y}
          d={foldPath(y + 30, edges[i + 1] + 30)}
          fill={BANDS[i]}
          stroke={C.rockDark}
          strokeWidth={0.8}
        />
      ))}
      <Arrow from={[0, 72]} to={[30, 72]} color={C.warm} width={3} />
      <Arrow from={[160, 72]} to={[130, 72]} color={C.warm} width={3} />
      <Label x={80} y={60} anchor="middle" text={t("Anticline")} size={13} to={[80, 124]} />
      <Label x={8} y={290} text={t("Syncline")} size={13} to={[18, 200]} />
      {/* Normal fault */}
      {edges
        .slice(0, -1)
        .flatMap((y, i) => [
          <path
            key={`l${y}`}
            d={band(y, edges[i + 1], false)}
            fill={BANDS[i]}
            stroke={C.rockDark}
            strokeWidth={0.8}
          />,
          <path
            key={`r${y}`}
            d={band(y, edges[i + 1], true)}
            fill={BANDS[i]}
            stroke={C.rockDark}
            strokeWidth={0.8}
          />,
        ])}
      <line x1={fx(100)} y1={100} x2={fx(262)} y2={262} stroke={C.warm} strokeWidth={2.5} />
      <Arrow from={[200, 72]} to={[170, 72]} color={C.warm} width={3} />
      <Arrow from={[280, 72]} to={[310, 72]} color={C.warm} width={3} />
      <Arrow from={[268, 150]} to={[258, 178]} color={C.ink} width={2} head={8} />
      <Label x={240} y={290} anchor="middle" text={t("Normal fault")} size={13} />
      <Label x={290} y={102} anchor="middle" text={t("Hanging wall drops")} size={12} max={10} />
      {/* Strike-slip fault, seen from above */}
      <rect x={330} y={110} width={140} height={150} fill={C.land} stroke={C.leaf} />
      <line x1={400} y1={104} x2={400} y2={266} stroke={C.warm} strokeWidth={2.5} />
      <path d="M330,170 L400,170 M400,200 L470,200" stroke={C.ink} strokeWidth={6} />
      <path
        d="M330,170 L400,170 M400,200 L470,200"
        stroke="#f2f2f2"
        strokeWidth={1.5}
        strokeDasharray="5 4"
      />
      <Arrow from={[365, 236]} to={[365, 206]} color={C.ink} width={2} head={8} />
      <Arrow from={[435, 134]} to={[435, 164]} color={C.ink} width={2} head={8} />
      <Label
        x={400}
        y={60}
        anchor="middle"
        text={t("Seen from above: an offset road")}
        size={12}
        max={18}
      />
      <Label x={400} y={290} anchor="middle" text={t("Strike-slip fault")} size={13} />
      <PanelGaps at={[160, 320]} />
    </DiagramFigure>
  );
}
