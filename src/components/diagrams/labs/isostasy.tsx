import { msg, useT } from "@/lib/i18n";
import { Arrow, C, DiagramFigure, Label } from "../kit";

/** Crust floats on the mantle: thick crust stands higher and has a deep root; removing load lets it rise. */
export default function IsostasyDiagram() {
  const t = useT();
  const blocks = [
    { x: 40, top: 70, base: 230, label: msg("Mountains: thick crust, deep root") },
    { x: 190, top: 110, base: 180, label: msg("Lowland: thinner crust") },
    { x: 330, top: 130, base: 160, label: msg("Ocean floor: thin, dense crust") },
  ];
  return (
    <DiagramFigure
      title={t("Isostasy: crust floats on the mantle")}
      caption={t(
        "Earth's crust floats on the denser mantle, a little like wood on water. Thick crust stands higher and also reaches deeper, with a root below mountains. When a heavy load such as an ice sheet melts, or erosion strips rock away, the crust slowly rises; when a load is added, it sinks.",
      )}
    >
      <rect width={480} height={300} fill={C.sky} />
      <rect y={140} width={480} height={160} fill={C.mantle} />
      <line x1={0} x2={480} y1={140} y2={140} stroke={C.water} strokeDasharray="6 4" />
      {blocks.map((b, i) => (
        <g key={b.x}>
          <rect
            x={b.x}
            y={b.top}
            width={110}
            height={b.base - b.top}
            fill={i === 2 ? C.stoneDark : C.crust}
            stroke={C.ink}
            strokeWidth={1}
          />
          <Label
            x={b.x + 55}
            y={b.base + 26}
            anchor="middle"
            text={t(b.label)}
            size={11}
            max={16}
          />
        </g>
      ))}
      <Arrow from={[95, 60]} to={[95, 30]} color={C.warm} width={2.5} />
      <Label x={110} y={36} text={t("Erosion or melting ice: crust rises")} size={11} max={22} />
      <Label
        x={470}
        y={292}
        anchor="end"
        text={t("Mantle: denser rock that flows very slowly")}
        size={11}
        max={50}
      />
    </DiagramFigure>
  );
}
