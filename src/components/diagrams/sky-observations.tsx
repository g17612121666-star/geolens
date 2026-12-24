import { useCallback, useMemo, useState } from "react";
import type { Tr } from "./live-diagram";
import type { LabParams } from "../../lib/store/lab-controls";
import {
  clock,
  degree,
  localSky,
  plotFrame,
  plotPosition,
  seasonAngle,
  shadowMetres,
  newYorkHour,
} from "../../lib/sky-lab";
import { skyPosition } from "../../labs/solar-altitude/sky";
import { orbitPosition } from "../../labs/shared/science-geometry";
import { daylight } from "../../lib/solar";
import { dailyMeanIrradiance, noonIrradiance } from "../../lib/insolation-science";
import {
  illuminatedFraction,
  lunarPosition,
  phaseName,
  PHASE_NAMES,
} from "../../lib/lunar-science";

type Frame = { params: LabParams; t: number };
type Props = Frame & {
  slug: string;
  L: Tr;
  apply: (frame: Frame) => void;
  compare: (frame: Frame) => void;
};
type Plot = {
  title: string;
  names: string[];
  labels: string[];
  unit: string;
  min: number;
  max: number;
  sample: (x: number) => (number | null)[];
};

function profile(slug: string, p: LabParams, day: number, L: Tr): Plot {
  const hours = ["00", "06", "12", "18", "24"];
  const ny = L("New York", "Nueva York", "纽约");
  switch (slug) {
    case "rotation":
      return {
        title: L("Sun angle through the day", "Altura solar durante el día", "一天中的太阳高度"),
        names: [ny, "Greenwich"],
        labels: hours,
        unit: "°",
        min: -60,
        max: 60,
        sample: (x) =>
          [
            [40.7, newYorkHour(x)],
            [51.48, 6 + x * 24],
          ].map(([lat, h]) => Math.asin(skyPosition(lat, 0, h, 1)[1]) / degree),
      };
    case "seasons":
      return {
        title: L("Daylight through the year", "Horas de luz durante el año", "全年昼长变化"),
        names: [ny, L("Sydney", "Sídney", "悉尼")],
        labels: ["0%", "25%", "50%", "75%", "100%"],
        unit: "h",
        min: 0,
        max: 24,
        sample: (x) => {
          const [a, , z] = orbitPosition(x, p.ecc ?? 0);
          const d = seasonAngle(a, z, p.tilt ?? 23.44);
          return [40.7, -33.87].map((lat) => daylight(lat, d).hours);
        },
      };
    case "solar-altitude": {
      const d = localSky(day, p.latitude ?? 40.7, 12).declination;
      return {
        title: L("Measure the shadow", "Mide la sombra", "测量影长"),
        names: [L("Shadow", "Sombra", "影长")],
        labels: hours,
        unit: "m",
        min: 0,
        max: 8,
        sample: (x) => [
          shadowMetres(
            Math.asin(skyPosition(p.latitude ?? 40.7, d, x * 24, 1)[1]) / degree,
            p.rodHeight ?? 1,
          ),
        ],
      };
    }
    case "sun-earth":
      return {
        title: L("Sunlight by latitude", "Radiación por latitud", "不同纬度的太阳辐射"),
        names: [L("Noon", "Mediodía", "正午"), L("Daily mean", "Media diaria", "日均")],
        labels: ["−90°", "−45°", "0°", "45°", "90°"],
        unit: "W/m²",
        min: 0,
        max: 1400,
        sample: (x) =>
          [noonIrradiance, dailyMeanIrradiance].map((f) => f(180 * x - 90, p.declination ?? 0)),
      };
    default:
      return {
        title: L("Find a phase", "Elige una fase", "选择月相"),
        names: [L("Lit", "Iluminada", "亮面")],
        labels: ["0", "7.4", "14.8", "22.1", "29.5"],
        unit: "%",
        min: 0,
        max: 100,
        sample: (x) => [
          100 * illuminatedFraction(lunarPosition(x, p.node ?? 60, p.align > 0.5, p.distance)),
        ],
      };
  }
}
function phaseLabel(i: number, L: Tr) {
  return L(
    PHASE_NAMES[i],
    [
      "Luna nueva",
      "Creciente",
      "Cuarto creciente",
      "Gibosa creciente",
      "Luna llena",
      "Gibosa menguante",
      "Cuarto menguante",
      "Menguante",
    ][i],
    ["新月", "蛾眉月", "上弦月", "盈凸月", "满月", "亏凸月", "下弦月", "残月"][i],
  );
}
function positionLabel(slug: string, { params: p, t }: Frame, L: Tr) {
  switch (slug) {
    case "rotation":
      return L("New York", "Nueva York", "纽约") + " " + clock(newYorkHour(t));
    case "solar-altitude":
      return (
        localSky(t, p.latitude ?? 40.7, p.hour ?? 12)
          .date.toISOString()
          .slice(5, 10) +
        "　" +
        (p.latitude ?? 40.7) +
        "°　" +
        clock(p.hour ?? 12) +
        "   " +
        (p.rodHeight ?? 1) +
        " m"
      );
    case "seasons":
      return L("Year", "Año", "年进度") + " " + (100 * t).toFixed(1) + "%";
    case "moon-phases":
      return (
        L("Day", "Día", "天") +
        " " +
        (29.53059 * t).toFixed(1) +
        "　" +
        (p.southUp === 1
          ? L("South up", "Sur arriba", "南朝上")
          : L("North up", "Norte arriba", "北朝上"))
      );
    default:
      return (p.latitude ?? 40.7) + "°";
  }
}
const colors = ["var(--gl-accent)", "var(--gl-gold)"];
function reading(value: number | null, unit: string, L: Tr) {
  return value === null
    ? L("No shadow", "Sin sombra", "无影子")
    : value.toFixed(unit === "m" ? 2 : unit === "W/m²" ? 0 : 1) + " " + unit;
}
function Chart({ slug, params: p, t, L, apply }: Props) {
  const [hidden, hide] = useState(-1);
  const day = slug === "solar-altitude" ? t : 0;
  const plot = useMemo(() => profile(slug, p, day, L), [slug, p, day, L]);
  const x = plotPosition(slug, t, p);
  const X = (f: number) => 34 + 306 * f;
  const Y = useCallback(
    (v: number) => 108 - (96 * (Math.min(plot.max, v) - plot.min)) / (plot.max - plot.min),
    [plot.min, plot.max],
  );
  const paths = useMemo(() => {
    const samples = Array.from({ length: 145 }, (_, i) => plot.sample(i / 144));
    return plot.names.map((_, n) =>
      samples
        .map((values, i) => {
          const v = values[n];
          if (v === null) return "";
          return (
            (i && samples[i - 1][n] !== null ? "L" : "M") +
            X(i / 144).toFixed(2) +
            " " +
            Y(v).toFixed(2)
          );
        })
        .join(""),
    );
    // Paths only change when a model parameter changes.
  }, [plot, Y]);
  const now = plot.sample(x);
  const phase =
    slug === "moon-phases" ? PHASE_NAMES.indexOf(phaseName(x, (now[0] ?? 0) / 100)) : -1;
  const select = (f: number) => apply(plotFrame(slug, t, p, f));
  const label = positionLabel(slug, { params: p, t }, L);
  return (
    <>
      {slug === "solar-altitude" && (
        <label>
          {L("Rod height", "Altura de la varilla", "杆高")}
          <input
            type="range"
            min={0.5}
            max={2}
            step={0.25}
            value={p.rodHeight ?? 1}
            onChange={(e) =>
              apply({ t, params: { ...p, rodHeight: e.currentTarget.valueAsNumber } })
            }
          />
          {p.rodHeight ?? 1} m
        </label>
      )}
      {slug === "moon-phases" && (
        <div className="sky-phases">
          {PHASE_NAMES.map((name, i) => {
            const f = (1 - Math.cos((i * Math.PI) / 4)) / 2;
            return (
              <button
                type="button"
                key={name}
                aria-label={phaseLabel(i, L)}
                title={phaseLabel(i, L)}
                aria-pressed={phase === i}
                onClick={() => select(i / 8)}
              >
                <svg viewBox="-13 -13 26 26" aria-hidden="true">
                  <circle r="11" fill="#283c50" stroke="#93adc2" />
                  <path
                    transform={i > 4 !== (p.southUp === 1) ? "scale(-1 1)" : undefined}
                    fill="#ffe2ad"
                    d={`M0 -11A11 11 0 0 1 0 11A${Math.abs(1 - 2 * f) * 11} 11 0 0 ${f > 0.5 ? 1 : 0} 0 -11`}
                  />
                </svg>
              </button>
            );
          })}
        </div>
      )}
      <div className="sky-keys">
        {plot.names.map((name, i) => {
          const key = (
            <>
              <i style={{ background: colors[i] }} />
              {name} {reading(now[i], plot.unit, L)}
            </>
          );
          return now.length === 1 ? (
            <span key={name}>{key}</span>
          ) : (
            <button
              key={name}
              type="button"
              aria-pressed={hidden !== i}
              onClick={() => hide(hidden === i ? -1 : i)}
            >
              {key}
            </button>
          );
        })}
      </div>
      <div className="sky-graph">
        <svg viewBox="0 0 360 134" aria-hidden="true">
          {[plot.min, (plot.max + plot.min) / 2, plot.max].map((v) => (
            <g key={v}>
              <path
                d={`M34 ${Y(v)}H340`}
                stroke="currentColor"
                opacity=".19"
                strokeDasharray={v === 0 ? "" : "3 4"}
              />
              <text x="29" y={Y(v) + 4} textAnchor="end">
                {v}
              </text>
            </g>
          ))}
          {plot.labels.map((l, i) => (
            <text key={l} x={X(i / 4)} y="127" textAnchor="middle">
              {l}
            </text>
          ))}
          {paths.map((d, i) => (
            <path
              key={i}
              d={d}
              stroke={colors[i]}
              strokeWidth="2.4"
              fill="none"
              opacity={hidden === i ? 0 : 1}
            />
          ))}
          <path d={`M${X(x)} 6V109`} stroke="currentColor" opacity=".7" />
          {now.map((v, i) =>
            v !== null && hidden !== i ? (
              <circle
                key={i}
                cx={X(x)}
                cy={Y(v)}
                r="4.3"
                fill={colors[i]}
                stroke="var(--gl-surface)"
              />
            ) : null,
          )}
        </svg>
        <input
          type="range"
          aria-label={plot.title}
          aria-valuetext={label}
          min="0"
          max="1"
          step="any"
          value={x}
          onChange={(e) => select(e.currentTarget.valueAsNumber)}
          onKeyDown={(e) => {
            const step =
              slug === "solar-altitude"
                ? 1 / 96
                : slug === "sun-earth"
                  ? 1 / 360
                  : slug === "rotation"
                    ? 1 / 96
                    : slug === "moon-phases"
                      ? 1 / 32
                      : 1 / 365;
            const dest = (
              {
                ArrowRight: x + step,
                ArrowUp: x + step,
                ArrowDown: x - step,
                ArrowLeft: x - step,
                Home: 0,
                End: 1,
              } as Record<string, number>
            )[e.key];
            if (dest !== undefined) {
              e.preventDefault();
              e.stopPropagation();
              select(dest);
            }
          }}
        />
      </div>
      <p>
        {slug === "rotation"
          ? L(
              "Hours since the start. Greenwich time is ",
              "Horas transcurridas. Hora solar en Greenwich ",
              "经过小时数，格林尼治太阳时 ",
            ) + clock(6 + t * 24)
          : slug === "solar-altitude"
            ? L(
                "Local solar time. The plot stops at 8 m. At night the line disappears.",
                "Hora solar local. La curva se corta a 8 m y desaparece de noche.",
                "横轴为地方太阳时。影长超过 8 米时曲线封顶，夜间不显示。",
              )
            : slug === "moon-phases"
              ? phaseLabel(phase, L) + "   " + label
              : label}
      </p>
    </>
  );
}

// Mobile guide tabs remount. Keep a small notebook for this page session only.
const notebooks = new Map<string, Frame[]>();
export function SkyObservations(props: Props) {
  const { slug, params, t, L, apply, compare } = props;
  const [open, setOpen] = useState(false);
  const [rows, setRows] = useState(() => notebooks.get(slug) ?? []);
  function update(next: Frame[]) {
    notebooks.set(slug, next);
    setRows(next);
  }
  const title = useMemo(() => profile(slug, {}, 0, L).title, [slug, L]);
  const full = rows.length >= 6;
  const [order, setOrder] = useState(0);
  const records = useMemo(() => {
    const list = rows.map((frame, i) => {
      const plot = profile(slug, frame.params, frame.t, L);
      return { frame, i, plot, values: plot.sample(plotPosition(slug, frame.t, frame.params)) };
    });
    if (order)
      list.sort((a, b) => {
        const x = a.values[0],
          y = b.values[0];
        if (x === null || y === null) return Number(x === null) - Number(y === null);
        return order * (x - y);
      });
    return list;
  }, [rows, slug, L, order]);
  return (
    <details className="sky-notes" onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary>{title}</summary>
      {open && (
        <>
          <Chart {...props} />
          <div className="sky-log">
            <button
              type="button"
              disabled={full}
              onClick={() => update([...rows, { params: { ...params }, t }])}
            >
              {L("Save reading", "Guardar lectura", "保存读数")}
            </button>
            <span>
              {rows.length} {L("of 6 this visit", "de 6 en esta visita", "条记录，本次最多 6 条")}
            </span>
          </div>
          {rows.length > 0 && (
            <p>
              {L(
                "Choose a reading to return to it. Compare it with the current model.",
                "Elige una lectura para volver a ella. Compárala con el modelo actual.",
                "点选读数恢复当时的模型。也可以直接跟当前模型对照。",
              )}
            </p>
          )}
          {rows.length > 1 && (
            <label className="sky-order">
              {L("Order by", "Ordenar por", "排序")}
              <select value={order} onChange={(e) => setOrder(Number(e.target.value))}>
                <option value={0}>{L("When saved", "Orden de registro", "记录顺序")}</option>
                {[1, -1].map((n) => (
                  <option key={n} value={n}>
                    {records[0].plot.names[0]}{" "}
                    {n === 1
                      ? L("low to high", "ascendente", "从低到高")
                      : L("high to low", "descendente", "从高到低")}
                  </option>
                ))}
              </select>
            </label>
          )}
          {records.map(({ frame, i, plot, values }) => {
            return (
              <div className="sky-row" key={i}>
                <button type="button" onClick={() => apply(frame)}>
                  <strong>{positionLabel(slug, frame, L)}</strong>
                  <small>
                    {values
                      .map((v, j) => plot.names[j] + " " + reading(v, plot.unit, L))
                      .join("　")}
                  </small>
                </button>
                <button type="button" onClick={() => compare(frame)}>
                  {L("Compare", "Comparar", "对照")}
                </button>
                <button
                  type="button"
                  aria-label={L("Remove reading", "Eliminar lectura", "删除读数") + " " + (i + 1)}
                  onClick={() => update(rows.filter((_, j) => i !== j))}
                >
                  ×
                </button>
              </div>
            );
          })}
        </>
      )}
    </details>
  );
}
