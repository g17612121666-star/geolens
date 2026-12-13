import { useT } from "@/lib/i18n";
import { C, DiagramFigure, Label } from "../kit";

/** Temperature against height, which defines the four main layers. */
export default function AtmosphereLayersDiagram() {
  const t = useT();
  // Height (km) on the vertical axis: 0 at y=280, 100 km at y=20.
  const y = (km: number) => 280 - km * 2.6;
  // Temperature (°C) on the horizontal axis: -100 at x=150, +20 at x=330.
  const x = (c: number) => 150 + (c + 100) * 1.5;
  const profile: [number, number][] = [
    [15, 0],
    [-56, 12],
    [-56, 20],
    [-2, 50],
    [-2, 52],
    [-90, 85],
    [-90, 90],
    [-40, 100],
  ];
  const layers = [
    { name: t("Troposphere: weather happens here"), top: 12, color: "#cfe5f7" },
    { name: t("Stratosphere: ozone layer"), top: 50, color: "#dcebf6" },
    { name: t("Mesosphere: meteors burn up"), top: 85, color: "#e6eef5" },
    { name: t("Thermosphere"), top: 100, color: "#eef2f6" },
  ];
  let bottom = 0;
  return (
    <DiagramFigure
      title={t("Layers of the atmosphere")}
      caption={t(
        "The layers are named by how temperature changes with height. It falls through the troposphere, rises in the stratosphere because ozone absorbs ultraviolet light, falls again in the mesosphere and rises in the thermosphere. Heights are typical mid-latitude values.",
      )}
      scale="none"
    >
      {layers.map((l) => {
        const b = bottom;
        bottom = l.top;
        return (
          <g key={l.top}>
            <rect x={0} y={y(l.top)} width={480} height={y(b) - y(l.top)} fill={l.color} />
            <line
              x1={0}
              x2={480}
              y1={y(l.top)}
              y2={y(l.top)}
              stroke="#9fb6c9"
              strokeDasharray="4 4"
            />
            <Label
              x={340}
              y={b === 0 ? y(l.top) + 13 : (y(b) + y(l.top)) / 2 + 5}
              text={l.name}
              size={12}
              max={22}
            />
          </g>
        );
      })}
      <rect y={280} width={480} height={20} fill={C.land} />
      <polyline
        points={profile.map(([c, km]) => `${x(c)},${y(km)}`).join(" ")}
        fill="none"
        stroke={C.warm}
        strokeWidth={3}
      />
      <line
        x1={x(0)}
        y1={20}
        x2={x(0)}
        y2={280}
        stroke={C.muted}
        strokeWidth={1}
        strokeDasharray="2 3"
      />
      <path d={`M${x(10)},${y(45)} l0,0`} />
      {[0, 20, 40, 60, 80, 100].map((km) => (
        <g key={km}>
          <line x1={46} x2={52} y1={y(km)} y2={y(km)} stroke={C.ink} />
          <text x={42} y={y(km) + 4} textAnchor="end" fontSize={11} fill={C.ink}>
            {km}
          </text>
        </g>
      ))}
      <line x1={52} y1={y(0)} x2={52} y2={y(100)} stroke={C.ink} />
      <Label x={6} y={14} text={t("Height (km)")} size={11} max={30} />
      {[-80, -40, 0].map((c) => (
        <text key={c} x={x(c)} y={296} textAnchor="middle" fontSize={11} fill={C.ink}>
          {c}°C
        </text>
      ))}
      <Label x={x(-30)} y={y(94)} text={t("Temperature")} size={12} color={C.warm} weight={700} />
      <Label
        x={x(-56) - 6}
        y={y(16)}
        anchor="end"
        text={t("Tropopause")}
        size={11}
        color={C.muted}
      />
    </DiagramFigure>
  );
}
