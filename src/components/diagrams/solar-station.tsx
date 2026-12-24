import type { Tr } from "./live-diagram";
import type { LabParams } from "../../lib/store/lab-controls";
import { daylight } from "../../lib/solar";
import {
  bearing,
  clock,
  degree,
  localSky,
  seasonDates,
  shadowMetres,
  yearFraction,
} from "../../lib/sky-lab";

type Frame = { params: LabParams; t: number };
export function SolarStation({
  params,
  t,
  L,
  apply,
}: {
  params: LabParams;
  t: number;
  L: Tr;
  apply: (frame: Frame) => void;
}) {
  const lat = params.latitude ?? 40.7;
  const { date, selected, altitude, declination } = localSky(t, lat, params.hour ?? 12);
  const current = date.toISOString().slice(0, 10);
  const { hours, polar } = daylight(lat, declination);
  const sun = Math.abs(lat) === 90 ? null : bearing(selected);
  const shadow = shadowMetres(altitude, params.rodHeight ?? 1);
  const both = params.seasonPaths === 1;
  const change = (patch: LabParams) => apply({ params: { ...params, ...patch }, t });
  const dates = [
    L("Mar", "Mar", "三月"),
    L("Jun", "Jun", "六月"),
    L("Sep", "Sep", "九月"),
    L("Dec", "Dic", "十二月"),
  ];
  const sites: [string, number][] = [
    [L("Equator", "Ecuador", "赤道"), 0],
    [L("New York", "Nueva York", "纽约"), 40.7],
    [L("Sydney", "Sídney", "悉尼"), -33.9],
    ["Tromsø", 69.6],
    [L("South Pole", "Polo sur", "南极点"), -90],
  ];
  const noon = 90 - Math.abs(lat - declination / degree);
  const az = (value: number) => (Math.round(value + 360) % 360) + "°";
  return (
    <details className="sky-notes solar-station">
      <summary>
        {L("Place and date", "Lugar y fecha", "地点与日期")} {lat}° {current}
      </summary>
      <div className="station-sites">
        {sites.map(([name, value]) => (
          <button
            type="button"
            key={name}
            aria-pressed={lat === value}
            onClick={() => change({ latitude: value })}
          >
            {name}
          </button>
        ))}
      </div>
      <label>
        {L("Latitude", "Latitud", "纬度")}
        <input
          type="range"
          min={-90}
          max={90}
          step={0.1}
          value={lat}
          onChange={(e) => change({ latitude: e.currentTarget.valueAsNumber })}
        />
        {lat}°
      </label>
      <label>
        {L("Date", "Fecha", "日期")}
        <input
          type="date"
          value={current}
          min="2026-01-01"
          max="2027-01-01"
          onChange={(e) => {
            if (e.currentTarget.value && e.currentTarget.validity.valid)
              apply({ params, t: yearFraction(e.currentTarget.value) });
          }}
        />
      </label>
      <div className="station-sites">
        {seasonDates.map((value, i) => (
          <button
            key={value}
            type="button"
            aria-pressed={current === value}
            onClick={() => apply({ params, t: yearFraction(value) })}
          >
            {dates[i]} {Number(value.slice(-2))}
          </button>
        ))}
      </div>
      <button
        type="button"
        className="station-overlay"
        aria-pressed={both}
        onClick={() => change({ seasonPaths: both ? 0 : 1 })}
      >
        {L("Overlay June and December", "Superponer junio y diciembre", "叠加六月与十二月轨迹")}
      </button>
      {both && (
        <p>
          {L(
            "June is green and December is blue. Only the parts above the horizon appear.",
            "Junio en verde y diciembre en azul. Solo se ven los tramos sobre el horizonte.",
            "绿色是六月，蓝色是十二月。虚线仅显示地平线以上的部分。",
          )}
        </p>
      )}
      <p>
        {polar === "day"
          ? L("The Sun stays up all day.", "El Sol no se pone.", "太阳全天不落。")
          : polar === "night"
            ? L("The Sun never rises today.", "Hoy no sale el Sol.", "今天太阳不会升起。")
            : polar === "horizon"
              ? L("The Sun skims the horizon.", "El Sol roza el horizonte.", "太阳贴着地平线移动。")
              : L("Sunrise", "Amanecer", "日出") +
                " " +
                clock(12 - hours / 2) +
                "　" +
                L("Sunset", "Atardecer", "日落") +
                " " +
                clock(12 + hours / 2)}
      </p>
      <div className="station-instruments">
        <svg viewBox="0 0 120 120" aria-hidden="true">
          <circle cx="60" cy="60" r="43" fill="none" stroke="currentColor" opacity=".4" />
          {Array.from({ length: 24 }, (_, i) => (
            <path
              key={i}
              transform={`rotate(${15 * i} 60 60)`}
              stroke="currentColor"
              opacity=".5"
              d={i % 6 === 0 ? "M60 17v9" : "M60 17v4"}
            />
          ))}
          {["N", "E", "S", L("W", "O", "W")].map((c, i) => (
            <text
              key={i}
              fontSize="11"
              x={[60, 114, 60, 6][i]}
              y={[10, 64, 118, 64][i]}
              fill="currentColor"
              textAnchor="middle"
            >
              {c}
            </text>
          ))}
          {sun !== null && (
            <g transform={`rotate(${sun} 60 60)`}>
              <path d="M60 60V28" stroke="#f6c065" strokeDasharray="3 2" />
              <circle cx="60" cy="28" r="6" fill="#f6c065" />
              {shadow !== null && (
                <path
                  d="M60 60V95l-4 -6m4 6l4 -6"
                  fill="none"
                  stroke="var(--gl-accent)"
                  strokeWidth="3"
                />
              )}
            </g>
          )}
          <circle cx="60" cy="60" r="3" fill="currentColor" />
        </svg>
        <dl>
          <dt>{L("Sun bearing", "Acimut solar", "太阳方位")}</dt>
          <dd>{sun === null ? "—" : az(sun)}</dd>
          <dt>{L("Shadow bearing", "Rumbo de la sombra", "影子方位")}</dt>
          <dd>{sun === null || shadow === null ? "—" : az(sun + 180)}</dd>
          <dt>{L("Shadow length", "Longitud de la sombra", "影长")}</dt>
          <dd>{shadow === null ? "—" : shadow.toFixed(2) + " m"}</dd>
        </dl>
      </div>
      <details>
        <summary>
          {L("How high at noon?", "¿A qué altura al mediodía?", "如何计算正午太阳高度？")}
        </summary>
        <p>
          {L(
            "Subtract the angle between your latitude and the subsolar latitude from 90°.",
            "Resta de 90° la diferencia absoluta entre tu latitud y la del punto subsolar.",
            "用 90° 减去观测地纬度与太阳直射点纬度之差的绝对值。",
          )}
        </p>
        <p>
          90° − |{lat}° − ({(declination / degree).toFixed(1)}°)| ≈ {noon.toFixed(1)}°
        </p>
      </details>
    </details>
  );
}
