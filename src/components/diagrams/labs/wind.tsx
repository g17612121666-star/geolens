import { useT } from "@/lib/i18n";
import { Arrow, C, DiagramFigure, Label } from "../kit";

/** Northern Hemisphere: the pressure-gradient force starts air moving, Coriolis turns it. */
export default function WindDiagram() {
  const t = useT();
  const isobars = [70, 130, 190, 250];
  return (
    <DiagramFigure
      title={t("Why wind blows across the isobars at an angle")}
      caption={t(
        "Air starts moving from high toward low pressure (the pressure-gradient force). Earth's rotation deflects it to the right in the Northern Hemisphere (Coriolis effect). High above the ground the two balance and the wind blows along the isobars; near the ground friction slows it, so it crosses them toward low pressure.",
      )}
    >
      <rect width={480} height={300} fill={C.sky} />
      {isobars.map((y, i) => (
        <g key={y}>
          <line x1={0} x2={480} y1={y} y2={y} stroke={C.muted} strokeWidth={1.5} />
          <text x={6} y={y - 5} fontSize={11} fill={C.muted}>
            {1004 + i * 4} hPa
          </text>
        </g>
      ))}
      <Label
        x={470}
        y={24}
        anchor="end"
        text={t("Low pressure")}
        weight={700}
        color={C.warm}
        size={14}
      />
      <Label x={10} y={284} text={t("High pressure")} weight={700} color={C.cool} size={14} />
      {/* Pressure gradient force */}
      <Arrow from={[90, 230]} to={[90, 110]} color={C.warm} width={4} />
      <Label
        x={100}
        y={170}
        text={t("Pressure-gradient force")}
        size={12}
        max={12}
        color={C.warm}
      />
      {/* Upper-level wind: along the isobars */}
      <Arrow from={[200, 160]} to={[300, 160]} color={C.ink} width={4} />
      <Label
        x={250}
        y={150}
        anchor="middle"
        text={t("Wind aloft: along the isobars")}
        size={12}
        max={30}
      />
      {/* Surface wind: crosses toward low pressure */}
      <Arrow from={[300, 236]} to={[420, 196]} color={C.cool} width={4} />
      <Label
        x={474}
        y={268}
        anchor="end"
        text={t("Surface wind: friction turns it toward low pressure")}
        size={12}
        max={32}
      />
      <Arrow from={[230, 120]} to={[230, 96]} color={C.warm} width={2} head={8} />
      <Arrow from={[260, 120]} to={[260, 144]} color={C.leaf} width={2} head={8} />
      <Label
        x={270}
        y={112}
        text={t("Coriolis: to the right of the motion")}
        size={11}
        max={22}
        color={C.leaf}
      />
    </DiagramFigure>
  );
}
