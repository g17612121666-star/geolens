import { useT } from "@/lib/i18n";
import { Arrow, C, DiagramFigure, Label } from "../kit";

/** The Hadley, Ferrel and polar cells from the equator to the North Pole. */
export default function ThreeCellDiagram() {
  const t = useT();
  // Latitude 0° at x=30, 90° at x=450.
  const x = (lat: number) => 30 + (lat / 90) * 420;
  const top = 70;
  const ground = 200;
  const loop = (a: number, b: number, clockwise: boolean, color: string) => {
    const x0 = x(a) + 10;
    const x1 = x(b) - 10;
    const y0 = top + 14;
    const y1 = ground - 14;
    return (
      <g>
        <rect
          x={x0}
          y={y0}
          width={x1 - x0}
          height={y1 - y0}
          rx={30}
          fill="none"
          stroke={color}
          strokeWidth={3}
        />
        {clockwise ? (
          <>
            <Arrow from={[x0 + 30, y0]} to={[x1 - 30, y0]} color={color} width={3} />
            <Arrow from={[x1 - 30, y1]} to={[x0 + 30, y1]} color={color} width={3} />
          </>
        ) : (
          <>
            <Arrow from={[x1 - 30, y0]} to={[x0 + 30, y0]} color={color} width={3} />
            <Arrow from={[x0 + 30, y1]} to={[x1 - 30, y1]} color={color} width={3} />
          </>
        )}
      </g>
    );
  };
  return (
    <DiagramFigure
      title={t("The three-cell model of the Northern Hemisphere")}
      caption={t(
        "Air rises at the equator and near 60°, bringing cloud and rain, and sinks near 30° and at the pole, bringing dry weather. The surface part of each loop gives the trade winds, the westerlies and the polar easterlies; Earth's rotation turns these winds sideways.",
      )}
    >
      <rect width={480} height={ground} fill={C.sky} />
      <rect y={ground} width={480} height={100} fill={C.land} />
      {loop(0, 30, true, C.warm)}
      {loop(30, 60, false, C.leaf)}
      {loop(60, 90, true, C.cool)}
      <Label
        x={(x(0) + x(30)) / 2}
        y={top - 10}
        anchor="middle"
        text={t("Hadley cell")}
        weight={700}
        size={13}
        color={C.warm}
      />
      <Label
        x={(x(30) + x(60)) / 2}
        y={top - 10}
        anchor="middle"
        text={t("Ferrel cell")}
        weight={700}
        size={13}
        color={C.leaf}
      />
      <Label
        x={(x(60) + x(90)) / 2}
        y={top - 10}
        anchor="middle"
        text={t("Polar cell")}
        weight={700}
        size={13}
        color={C.cool}
      />
      {[0, 30, 60, 90].map((lat) => (
        <g key={lat}>
          <line
            x1={x(lat)}
            x2={x(lat)}
            y1={ground}
            y2={ground + 8}
            stroke={C.ink}
            strokeWidth={2}
          />
          <text
            x={x(lat)}
            y={ground + 22}
            textAnchor="middle"
            fontSize={12}
            fill={C.ink}
            fontWeight={700}
          >
            {lat}°
          </text>
        </g>
      ))}
      <Label x={x(0) + 4} y={ground + 44} text={t("Rising air: rain")} size={11} max={10} />
      <Label
        x={x(30)}
        y={ground + 44}
        anchor="middle"
        text={t("Sinking air: deserts")}
        size={11}
        max={12}
      />
      <Label
        x={x(60)}
        y={ground + 44}
        anchor="middle"
        text={t("Rising air: storms")}
        size={11}
        max={12}
      />
      <Label
        x={x(90) - 4}
        y={ground + 44}
        anchor="end"
        text={t("Sinking: cold, dry")}
        size={11}
        max={10}
      />
      <Label
        x={(x(0) + x(30)) / 2}
        y={ground - 22}
        anchor="middle"
        text={t("Trade winds")}
        size={11}
      />
      <Label
        x={(x(30) + x(60)) / 2}
        y={ground - 22}
        anchor="middle"
        text={t("Westerlies")}
        size={11}
      />
      <Label
        x={(x(60) + x(90)) / 2}
        y={ground - 22}
        anchor="middle"
        text={t("Polar easterlies")}
        size={11}
      />
      <Label x={10} y={26} text={t("Equator")} size={12} />
      <Label x={470} y={26} anchor="end" text={t("North Pole")} size={12} />
    </DiagramFigure>
  );
}
