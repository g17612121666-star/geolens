import { useMemo } from "react";
import { useLang } from "@/lib/i18n";
import { useLabState } from "@/lib/store/lab-controls";
import { basinRoute, basinStops, grainDepth } from "@/lib/river-observations";
import { waterfallLip, waterfallBed, settlingDistance } from "@/lib/fluvial-science";
import { annualRiverRegime } from "@/lib/river-regime-science";
import { bend } from "@/labs/rivers/bend";
import { riverBed, riverStage } from "@/labs/shared/river-terrain";
import { useStudyChoice } from "@/labs/shared/use-study-choice";
import { Figure, type Choice } from "./process-figure";

const blue = "#268bb6",
  amber = "#db892d",
  ice = "#a3e5f7";
function Retreat() {
  const { params, setParam, t } = useLabState("params", "setParam", "t");
  const es = useLang() === "es";
  if ((params.feature ?? 0) !== 0) return null;
  const r = params.retreat ?? 0.36,
    lip = waterfallLip(r),
    x = 160 + 50 * lip,
    top = 139 - 58 * waterfallBed(lip - 0.001, r);
  const floor = Array.from({ length: 65 }, (_, i) => {
    const u = lip + ((3.2 - lip) * i) / 64;
    return [160 + 50 * u, 139 - 58 * waterfallBed(u, r)];
  });
  const bed = floor.join(" L");
  const pool = floor.findIndex(([u]) => u >= x + 12);
  const stream = `M0 46 L${x} ${top} Q${x + 10} ${top} ${floor[pool]} L${floor.slice(pool + 1).join(" L")}`;
  return (
    <Figure
      title={es ? "Retroceso de la cascada" : "Waterfall retreat"}
      choices={[0, 0.4, 0.8, 1].map((n) => [
        n * 25 + " m",
        Math.abs(n - r) < 0.001,
        () => setParam("retreat", n),
      ])}
      caption={
        es
          ? "El agua fluye a la derecha. ¿Por qué retrocede el borde hacia la izquierda?"
          : "Water flows right. Why does the lip move left as the softer rock wears away?"
      }
    >
      <path
        d={
          "M0 45 L" +
          x +
          " " +
          top +
          " V60 Q" +
          (x - 23) +
          " 72 " +
          (x - 8) +
          " 98 L" +
          bed +
          "V166H0Z"
        }
        fill="#a77a57"
      />
      <path d={"M0 46 L" + x + " " + top + " V60L0 56Z"} fill="#715346" />
      <path
        d={"M0 83 L" + (x - 16) + " 87 M0 103L" + (x - 8) + " 107 M0 144H320"}
        stroke="#815733"
        strokeWidth="3"
        opacity=".55"
      />
      <path d="M220 35V138" stroke="currentColor" strokeDasharray="3 4" opacity=".55" />
      <path d={stream} fill="none" stroke={blue} strokeWidth="9" />
      <path
        d={stream}
        fill="none"
        pathLength="1"
        stroke={ice}
        strokeDasharray=".035 .065"
        strokeDashoffset={-t}
        strokeWidth="2.5"
      />
      {r > 0.06 && (
        <path d={"M220 31H" + x + "l7 -4m-7 4l7 4"} fill="none" stroke={amber} strokeWidth="2" />
      )}
      <text x="160" textAnchor="middle" y="19">
        {es ? "Retroceso" : "Retreat"} {(25 * r).toFixed(1)} m
      </text>
      <text x="12" y="78" fill="white">
        {es ? "Lutita" : "Mudstone"}
      </text>
      <text x="305" y="98" textAnchor="end">
        {es ? "Garganta" : "Gorge"}
      </text>
    </Figure>
  );
}

function Settling() {
  const { params, t, setParam, setT } = useLabState("params", "t", "setParam", "setT");
  const es = useLang() === "es",
    grain = params.grain ?? 40;
  const distance = settlingDistance(grain * 1e-6);
  const grains = [10, 30, 50].includes(grain) ? [10, 30, 50] : [10, grain, 50];
  return (
    <Figure
      title={es ? "Sedimentación en agua quieta" : "Settling in still water"}
      choices={[
        ...[10, 30, 50].map((d): Choice => [d + " μm", d === grain, () => setParam("grain", d)]),
        ...[0, 10, 20].map((m): Choice => [
          m + " min",
          Math.abs(t * 20 - m) < 0.01,
          () => setT(m / 20),
        ]),
      ]}
      caption={
        es
          ? "Con una corriente horizontal de 0,1 m/s, el grano seleccionado recorrería unos " +
            distance.toFixed(0) +
            " m al caer 2 m."
          : "In a horizontal current of 0.1 m/s, the selected grain would travel about " +
            distance.toFixed(0) +
            " m while falling 2 m."
      }
    >
      <text x="12" y="19">
        {(20 * t).toFixed(1)} min
      </text>
      <text x="306" y="19" textAnchor="end">
        {grain} μm ↓ {grainDepth(grain, t).toFixed(2)} m
      </text>
      {[0, 1, 2].map((n) => (
        <g key={n}>
          <text x="10" y={40 + 48 * n}>
            {n} m
          </text>
          <path
            d={"M45 " + (36 + 48 * n) + "H305"}
            stroke="currentColor"
            opacity=".2"
            strokeDasharray="3 3"
          />
        </g>
      ))}
      {grains.map((d, i) => {
        const depth = grainDepth(d, t);
        return (
          <g key={d} transform={"translate(" + (84 + 90 * i) + " 36)"}>
            <rect
              x="-24"
              width="48"
              height="99"
              rx="5"
              fill={blue}
              fillOpacity=".21"
              stroke={grain === d ? amber : blue}
              strokeWidth={grain === d ? 2 : 1}
            />
            <path d={"M0 0V" + depth * 48} stroke={blue} strokeDasharray="2 3" strokeWidth="2" />
            <circle cy={depth * 48} r={3 + d / 14} fill={amber} stroke="#704012" />
            <text textAnchor="middle" y="119">
              {d} μm
            </text>
          </g>
        );
      })}
    </Figure>
  );
}

function Bends() {
  const { params, t, setParam } = useLabState("params", "t", "setParam");
  const [stage, setStage] = useStudyChoice("bendStep", 3);
  const q = params.discharge ?? 0.7,
    es = useLang() === "es";
  const model = useMemo(() => {
    if (stage < 0) return null;
    const { stream, loop } = bend(stage, q);
    const path = (curve: typeof stream) =>
      curve
        .getPoints(100)
        .map((p) => 160 + p.x * 52 + "," + (88 + p.z * 44))
        .join(" ");
    return { stream, main: path(stream), loop: path(loop) };
  }, [stage, q]);
  const names = es ? ["Perfil", "Meandro", "Cuello", "Lago"] : ["Profile", "Bend", "Neck", "Oxbow"];
  const p = model?.stream.getPointAt(t);
  const profile = useMemo(() => {
    const points = (wet: boolean) =>
      Array.from({ length: 81 }, (_, i) => {
        const x = (i * 6) / 80 - 3;
        return 4 * i + "," + (143 - 63 * (wet ? riverStage(x, q) : riverBed(x)));
      }).join(" ");
    return { bed: points(false), water: points(true) };
  }, [q]);
  return (
    <Figure
      title={es ? "Del meandro al lago" : "How a bend becomes a lake"}
      choices={[
        ...names.map((n, i): Choice => [n, stage === i - 1, () => setStage(i - 1)]),
        ...[0.2, 0.7, 1.6].map((v): Choice => [v + "×", q === v, () => setParam("discharge", v)]),
      ]}
      caption={
        stage < 0
          ? es
            ? "Cambia el caudal y compara la profundidad aguas arriba y abajo."
            : "Change the discharge. Compare water depth upstream and downstream."
          : stage === 2
            ? es
              ? "El río toma el atajo. El antiguo meandro queda aislado."
              : "The river takes the shortcut. The old loop is isolated."
            : es
              ? "Sigue el punto y compara el ancho del cuello."
              : "Follow the dot and compare the width of the neck."
      }
    >
      {model && p ? (
        <>
          <rect width="320" height="166" fill="#91ac75" opacity=".28" />
          {stage === 2 && (
            <polyline
              points={model.loop}
              stroke="#4b9186"
              strokeWidth="12"
              strokeLinecap="round"
              fill="none"
            />
          )}
          <polyline points={model.main} stroke="#ba9c68" strokeWidth={16 + 4 * q} fill="none" />
          <polyline points={model.main} stroke={blue} strokeWidth={11 + 4 * q} fill="none" />
          <circle cx={160 + p.x * 52} cy={88 + p.z * 44} r="5" fill="#fff3bd" stroke="#794019" />
          <text x="12" y="20">
            {q.toFixed(2)}×
          </text>
          <text x="160" y="81" textAnchor="middle">
            {names[stage + 1]}
          </text>
        </>
      ) : (
        <>
          <polygon points={"0,166 " + profile.water + " 320,166"} fill={blue} />
          <polygon points={"0,166 " + profile.bed + " 320,166"} fill="#aa865e" />
          <text x="10" y="22">
            {es ? "Nacimiento" : "Source"}
          </text>
          <text x="305" y="22" textAnchor="end">
            {q.toFixed(2)}×
          </text>
          <text x="305" y="110" textAnchor="end">
            {es ? "Aguas abajo" : "Downstream"}
          </text>
        </>
      )}
    </Figure>
  );
}

function Basin() {
  const { params, t, setParam, setT } = useLabState("params", "t", "setParam", "setT");
  const es = useLang() === "es",
    focus = Math.round(params.feature ?? 0),
    overlay = params.overlay > 0.5;
  const names = es
    ? ["Nacimiento", "Afluente", "Confluencia", "Salida"]
    : ["Source", "Tributary", "Confluence", "Outlet"];
  function at(time: number, side: number) {
    const [x, z] = basinRoute(time, side);
    return [157 + 72 * x, 83 + 45 * z];
  }
  const side = focus === 1 ? 1 : 0,
    [x, y] = at(t, side),
    [a, b] = at(t, 1 - side);
  const [fx, fy] = at(basinStops[focus], side);
  return (
    <Figure
      title={es ? "Red de drenaje" : "Tracing the drainage network"}
      choices={[
        ...names.map((label, i): Choice => [
          label,
          focus === i,
          () => {
            setParam("feature", i);
            setT(basinStops[i]);
          },
        ]),
        [es ? "Divisoria" : "Divide", overlay, () => setParam("overlay", Number(!overlay))],
      ]}
      caption={
        es
          ? "¿Dónde se unen las dos corrientes? Sigue el agua hasta la salida."
          : "Where do the streams meet? Follow the water to the outlet."
      }
    >
      <rect width="320" height="166" fill="#94aa6e" fillOpacity=".3" />
      {[0, 1, 2, 3].map((i) => (
        <path
          key={i}
          d={
            "M315 " +
            (19 + i * 10) +
            "Q" +
            (20 + 25 * i) +
            " " +
            (-12 + i * 10) +
            " " +
            (18 + 18 * i) +
            " 83 T315 " +
            (147 - i * 10)
          }
          fill="none"
          stroke="#879762"
          opacity=".54"
          strokeWidth="1.5"
        />
      ))}
      {overlay && (
        <path
          d="M301 14H17V152H301"
          stroke={amber}
          strokeWidth="3"
          fill="none"
          strokeDasharray="7 4"
        />
      )}
      <path
        d="M27.4 83H157M34.6 29L157 83L34.6 137"
        stroke={blue}
        strokeWidth="5"
        strokeLinecap="round"
        fill="none"
      />
      <path d="M157 83H304" stroke={blue} strokeWidth="10" />
      <polyline
        points={[at(0, side), at(Math.min(t, 0.5), side), [x, y]]
          .map((pair) => pair.join(","))
          .join(" ")}
        stroke="#ffe2a5"
        strokeWidth="2"
        fill="none"
      />
      <circle cx={fx} cy={fy} r="10" fill="none" stroke="currentColor" strokeWidth="1.5" />
      {(focus === 1 || focus === 2) && t < 0.5 && (
        <circle cx={a} cy={b} r="5" fill={ice} stroke="#225679" />
      )}
      <circle cx={x} cy={y} r="5" fill="#ffcf74" stroke="#855119" />
      <text x="285" y="54" textAnchor="end">
        {names[focus]}
      </text>
    </Figure>
  );
}

function Regime() {
  const { params, t, setT, setParam } = useLabState("params", "t", "setT", "setParam");
  const es = useLang() === "es",
    dam = params.dam > 0.5,
    day = Math.min(364, Math.floor(t * 365));
  const data = useMemo(() => {
    const free = annualRiverRegime(true, false).series,
      regulated = annualRiverRegime(true, true).series;
    const peak = (series: typeof free, key: "snow" | "melt" | "flow") =>
      series.reduce((a, b) => (a[key] >= b[key] ? a : b));
    return {
      free,
      regulated,
      snow: peak(free, "snow"),
      melt: peak(free, "melt"),
      natural: peak(free, "flow"),
      delayed: peak(regulated, "flow"),
    };
  }, []);
  const peak = dam ? data.delayed : data.natural,
    row = (dam ? data.regulated : data.free)[day];
  const snow = row.snow / data.snow.snow,
    melt = row.melt / data.melt.melt,
    flow = row.flow / data.natural.flow;
  const date = (d: number) =>
    new Date(Date.UTC(2001, 0, d + 1)).toLocaleDateString(es ? "es-ES" : "en-US", {
      day: "numeric",
      month: "short",
      timeZone: "UTC",
    });
  const labels = es ? ["Nieve", "Deshielo", "Caudal"] : ["Snow", "Melt", "Flow"];
  return (
    <Figure
      title={es ? "De la nieve al río" : "From snowpack to streamflow"}
      caption={
        (es ? "Máximo caudal el " : "Peak flow on ") +
        date(peak.day) +
        " (" +
        peak.flow.toFixed(2) +
        " m³/s). " +
        (es
          ? "Cada barra usa su propio máximo sin presa."
          : "Each bar uses its own undammed maximum.")
      }
      choices={[
        ...[data.snow, data.melt, peak].map((s, i): Choice => [
          (es ? "Máx. " : "Peak ") + labels[i].toLowerCase(),
          day === s.day,
          () => setT((s.day + 0.5) / 365),
        ]),
        [es ? "Presa" : "Dam", dam, () => setParam("dam", Number(!dam))],
      ]}
    >
      <text x="12" y="21">
        {date(day)}
      </text>
      <text x="307" y="21" textAnchor="end">
        {row.temperature.toFixed(1)} °C
      </text>
      {[snow, melt, flow].map((v, i) => (
        <g key={i} transform={"translate(0 " + (43 + i * 43) + ")"}>
          <text x="12">{labels[i]}</text>
          <text x="307" textAnchor="end">
            {
              [
                row.snow.toFixed(1) + " mm",
                row.melt.toFixed(1) + (es ? " mm/día" : " mm/day"),
                row.flow.toFixed(2) + " m³/s",
              ][i]
            }
          </text>
          <rect x="12" y="7" width="295" height="10" rx="4" fill="currentColor" opacity=".1" />
          <rect
            x="12"
            y="7"
            width={295 * v}
            height="10"
            rx="4"
            fill={["#75aec5", amber, blue][i]}
          />
        </g>
      ))}
    </Figure>
  );
}

export default function RiverGuide({ slug }: { slug: string }) {
  switch (slug) {
    case "river-erosion":
      return <Retreat />;
    case "river-deposition":
      return <Settling />;
    case "rivers":
      return <Bends />;
    case "drainage-basin":
      return <Basin />;
    case "river-hydrology":
      return <Regime />;
    default:
      return null;
  }
}
