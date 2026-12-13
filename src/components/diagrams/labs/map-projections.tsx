import { useT } from "@/lib/i18n";
import { C, DiagramFigure, Label } from "../kit";

/** Tissot-style circles: the same-sized circle drawn at three latitudes on two projections. */
export default function MapProjectionsDiagram() {
  const t = useT();
  const lats = [0, 40, 70];
  const y = (lat: number, merc: boolean) => {
    const phi = (lat * Math.PI) / 180;
    const v = merc ? Math.log(Math.tan(Math.PI / 4 + phi / 2)) : Math.sin(phi);
    return 240 - v * (merc ? 80 : 160);
  };
  return (
    <DiagramFigure
      title={t("Why every flat map distorts the globe")}
      caption={t(
        "Each red shape is the same small circle on the globe, drawn at the equator, 40° N and 70° N. The Mercator projection keeps shapes and directions true, so the circles stay round, but it makes them much larger toward the poles. An equal-area projection keeps every circle the same area, but squashes its shape near the poles. No flat map can keep both.",
      )}
    >
      <rect width={480} height={300} fill={C.paper} />
      {[false, true].map((merc) => {
        const x0 = merc ? 250 : 20;
        return (
          <g key={String(merc)}>
            <rect x={x0} y={44} width={210} height={210} fill={C.sea} />
            {lats.map((lat) => (
              <line
                key={lat}
                x1={x0}
                x2={x0 + 210}
                y1={y(lat, merc)}
                y2={y(lat, merc)}
                stroke="#ffffff"
                strokeWidth={1}
              />
            ))}
            {lats.map((lat) => {
              const k = 1 / Math.cos((lat * Math.PI) / 180);
              const rx = merc ? 12 * k : 12 * k;
              const ry = merc ? 12 * k : 12 / k;
              return (
                <ellipse
                  key={lat}
                  cx={x0 + 105}
                  cy={y(lat, merc)}
                  rx={Math.min(rx, 60)}
                  ry={Math.min(ry, 60)}
                  fill={C.warm}
                  opacity={0.75}
                />
              );
            })}
            {lats.map((lat) => (
              <text key={lat} x={x0 + 6} y={y(lat, merc) - 4} fontSize={10} fill={C.ink}>
                {lat === 0 ? t("Equator") : `${lat}° N`}
              </text>
            ))}
          </g>
        );
      })}
      <Label
        x={125}
        y={18}
        anchor="middle"
        text={t("Equal-area: same size, shape squashed")}
        size={11}
        max={30}
        weight={700}
      />
      <Label
        x={355}
        y={18}
        anchor="middle"
        text={t("Mercator: true shape, size grows")}
        size={11}
        max={30}
        weight={700}
      />
      <Label
        x={240}
        y={280}
        anchor="middle"
        text={t("Each red shape is the same circle on the globe")}
        size={11}
        max={60}
      />
    </DiagramFigure>
  );
}
