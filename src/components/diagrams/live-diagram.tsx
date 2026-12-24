import { SolarStation } from "./solar-station";
import { SkyObservations } from "./sky-observations";
import { skyPanels, skyPairs } from "./sky-guides";
import { Palette, Coast, Loop, Range, Glacier, OceanPlate, WindMap } from "./landscapes";
import { useRef, useState, useMemo, type ReactNode } from "react";
import { useLabControls, type LabParams } from "../../lib/store/lab-controls";
import { coastalContrast } from "../../lib/circulation-science";
import { mountainParcel } from "../../lib/atmosphere-science";
import { pressureWind } from "../../lib/energy-wind-science";
import { isostaticColumn } from "../../lib/isostasy-science";
import { ridge, cloudEdge } from "../../labs/rain-shadow/terrain";
import { hotspotProgress } from "../../labs/hotspots/progress";
import "./live-diagram.css";

const ink = "#18343d",
  red = "#b24424",
  blue = "#126398";
export type Tr = (en: string, es: string, zh: string) => string;
type Choice = [label: string, patch: LabParams, time?: number];
export type Panel = {
  condition: string;
  metric: [name: string, value: number, unit: string, decimals: number];
  title: string;
  art: ReactNode;
  reading: string;
  detail?: string;
  reason: string;
  choices: Choice[];
  range?: [string, number, number, number, number, string?];
  source: [string, string];
};
function arrow(x: number, y: number, u: number, v: number, color = ink, width = 3) {
  const len = Math.hypot(u - x, v - y);
  if (len < 1) return null;
  const head = Math.min(10, len * 0.6);
  return (
    <g
      transform={`translate(${x} ${y}) rotate(${(Math.atan2(v - y, u - x) * 180) / Math.PI})`}
      fill={color}
    >
      <path
        d={`M0 0H${len - head * 0.6}`}
        stroke={color}
        strokeWidth={width}
        strokeLinecap="round"
      />
      <path d={`M${len} 0 l${-head} -5 v10 Z`} />
    </g>
  );
}
function label(x: number, y: number, text: string, fill = ink) {
  return (
    <text
      x={x}
      y={y}
      textAnchor="middle"
      style={{ paintOrder: "stroke" }}
      stroke={fill === "white" ? "#122d3bcc" : "#f8fcf0d9"}
      strokeWidth="3"
      strokeLinejoin="round"
      fontSize={14}
      fontWeight={600}
      fill={fill}
    >
      {text}
    </text>
  );
}
const clock = (t: number) => {
  const m = Math.round(t * 1440) % 1440;
  return [Math.floor(m / 60), m % 60].map((n) => String(n).padStart(2, "0")).join(":");
};
function thermal(p: LabParams, t: number, L: Tr): Panel {
  const urban = p.urban > 0.5,
    sea = !urban && (p.landsea ?? 1) > 0.5;
  const { left, right, contrast } = coastalContrast(t * 24, urban, sea),
    calm = Math.abs(contrast) < 0.05,
    day = t > 0.25 && t < 0.75;
  const flow = (cold: number, hot: number) => <Loop cold={cold} hot={hot} />;
  return {
    condition:
      clock(t) +
      "\u2003" +
      (urban
        ? L("City", "Ciudad", "城市")
        : sea
          ? L("Coast", "Costa", "海岸")
          : L("Land", "Tierra", "陆地")),
    metric: [
      L(
        "Temperature contrast (land or city minus surroundings)",
        "Diferencia térmica (tierra o ciudad menos entorno)",
        "温差（陆地或城市减去周边）",
      ),
      contrast,
      "°C",
      1,
    ],
    detail: calm
      ? L("Calm", "Calma", "近地面静风")
      : urban
        ? L("Toward the city", "Hacia la ciudad", "郊外吹向城市")
        : contrast > 0
          ? L("Sea breeze blows onshore", "Brisa marina hacia tierra", "海风吹向陆地")
          : L("Land breeze blows offshore", "Brisa terrestre hacia el mar", "陆风吹向海洋"),
    title: L("Where does the breeze start?", "¿De dónde sopla la brisa?", "风从哪里吹来？"),
    art: (
      <>
        <Coast sea={sea} night={!day} urban={urban} />
        {label(180, 25, clock(t), day ? ink : "white")}
        {!calm &&
          (urban ? (
            <>
              {flow(43, 168)}
              {flow(317, 192)}
            </>
          ) : contrast > 0 ? (
            flow(64, 296)
          ) : (
            flow(296, 64)
          ))}
        {label(
          68,
          181,
          urban
            ? L("Rural", "Campo", "郊外")
            : sea
              ? L("Sea", "Mar", "海洋")
              : L("Land", "Tierra", "陆地"),
          "white",
        )}
        {label(
          urban ? 180 : 288,
          181,
          urban ? L("City", "Ciudad", "城市") : L("Land", "Tierra", "陆地"),
          "white",
        )}
        {label(68, 202, left.toFixed(1) + " °C", "white")}
        {label(urban ? 180 : 288, 202, right.toFixed(1) + " °C", "white")}
      </>
    ),
    reading:
      L("Temperature gap", "Diferencia térmica", "两地温差") +
      "  " +
      Math.abs(contrast).toFixed(1) +
      " °C",
    reason: calm
      ? L(
          "Both sides are at the same temperature. What happened to the breeze?",
          "Los dos lados están a la misma temperatura. ¿Qué pasó con la brisa?",
          "两地几乎没有温差，模型中不形成热力环流。",
        )
      : urban
        ? L(
            "Air rises over the warmer city. Cooler rural air moves inward.",
            "El aire asciende sobre la ciudad cálida y entra aire del campo.",
            "城内气温较高，空气上升，郊外空气从两侧补入。",
          )
        : contrast > 0
          ? L(
              "Land is warmer. Follow the blue surface arrow from sea to land.",
              "La tierra está más caliente. La brisa llega del mar.",
              "陆地更热，空气上升，近地面蓝色箭头从海洋指向陆地。",
            )
          : L(
              "The sea is warmer now. The surface breeze heads offshore.",
              "El mar está más caliente. La brisa sopla hacia el mar.",
              "现在海洋更暖，近地面风转向海洋。",
            ),
    choices: [
      ["15:00", { urban: 0, landsea: 1 }, 15 / 24],
      ["03:00", { urban: 0, landsea: 1 }, 3 / 24],
      [L("City", "Ciudad", "城市"), { urban: 1 }],
    ],
    range: [L("Local time", "Hora local", "当地时间"), t, 0, 1, 1 / 1440],
    source: [
      "NWS",
      "https://www.weather.gov/media/owlie/scouts/Weather_Merit_Badge--A_concise_study_guide.pdf#page=10",
    ],
  };
}
function rain(p: LabParams, t: number, L: Tr): Panel {
  const h = p.ridge ?? 2100,
    rh = (p.wind ?? 70) / 100,
    x = -3 + 6 * t;
  const parcel = mountainParcel(ridge(x, h), h, rh, x > 0),
    end = mountainParcel(0, h, rh, true);
  const cloud = h > parcel.lcl,
    profile = (u: number) => 168 - ridge(u * 6 - 3, h) * 0.033;
  const points = Array.from(
    { length: 101 },
    (_, i) => (i ? "L" : "M") + (15 + 3.3 * i) + " " + profile(i / 100),
  );
  const path = points.join(" ");

  const edge = 180 + 55 * cloudEdge(h, parcel.lcl);
  return {
    condition:
      L("Initial RH", "HR inicial", "初始湿度") + " " + Math.round(rh * 100) + "%\u2003" + h + " m",
    metric: [L("Leeward foot", "Pie de sotavento", "背风坡山脚气温"), end.temperature, "°C", 1],
    title: L(
      "Will a cloud form over the ridge?",
      "¿Se formará una nube sobre la montaña?",
      "这团空气能形成降水吗？",
    ),
    art: (
      <>
        <Range crest={h} wet={cloud} edge={edge} />
        <path
          d={path}
          transform="translate(0 -14)"
          fill="none"
          stroke={ink}
          strokeWidth="2.4"
          strokeDasharray="5 4"
        />
        {arrow(40, 151, 76, 146, blue)}
        {arrow(279, 144, 320, 152, red)}
        <circle
          cx={15 + 330 * t}
          cy={profile(t) - 14}
          r={8}
          stroke="white"
          strokeWidth={3}
          fill={parcel.relativeHumidity > 0.99 ? blue : red}
        />
        {label(59, 26, "20 °C")}
        {label(300, 26, end.temperature.toFixed(1) + " °C")}
        {label(78, 194, L("Windward", "Barlovento", "迎风坡"), "white")}
        {label(278, 194, L("Leeward", "Sotavento", "背风坡"), "white")}
      </>
    ),
    reading:
      L("Air parcel", "Parcela", "气团") +
      "  " +
      parcel.temperature.toFixed(1) +
      " °C   " +
      Math.round(parcel.relativeHumidity * 100) +
      "% RH",
    reason: cloud
      ? L(
          `The cloud starts near ${Math.round(parcel.lcl)} m. The air loses water on the way up and warms on the way down.`,
          `La nube empieza a unos ${Math.round(parcel.lcl)} m. El aire pierde agua al subir y se calienta al bajar.`,
          `云底约在 ${Math.round(parcel.lcl)} 米。气团上升凝结失水，下山时增温。对比两侧山脚的温度。`,
        )
      : L(
          "The ridge is below cloud base. The parcel returns to its starting temperature.",
          "La cima queda bajo la base de la nube. El aire vuelve a la temperatura inicial.",
          "山顶低于凝结高度，气团到达另一侧山脚后回到原温度。",
        ),
    choices: [
      [L("Dry air", "Aire seco", "干空气"), { wind: 20 }],
      [L("Moist air", "Aire húmedo", "湿空气"), { wind: 85 }],
      [L("Summit", "Cima", "到山顶"), {}, 0.5],
    ],
    range: [L("Parcel position", "Posición", "气团位置"), t, 0, 1, 0.005],
    source: [
      "GLOBE",
      "https://cdn.serc.carleton.edu/files/earthlabs/climate/globe_programs_intro_earth.pdf#page=13",
    ],
  };
}
function wind(p: LabParams, t: number, L: Tr): Panel {
  const sh = p.sh > 0.5,
    drag = p.friction > 0.5,
    rotation = (p.coriolis ?? 1) > 0.5;
  const w = pressureWind(t * 86400, rotation, drag, sh, !(p.transient > 0.5));
  const scale = Math.min(
    10,
    76 / Math.max(0.01, Math.abs(w.v)),
    140 / Math.max(0.01, Math.abs(w.u)),
  );
  return {
    condition:
      (drag
        ? L("Friction", "Rozamiento", "有摩擦")
        : L("No friction", "Sin rozamiento", "无摩擦")) +
      "\u2003" +
      (rotation
        ? sh
          ? L("South", "Sur", "南半球")
          : L("North", "Norte", "北半球")
        : L("No rotation", "Sin rotación", "无自转")) +
      (!w.steady ? "\u2003" + (t * 24).toFixed(1) + " h" : ""),
    metric: [L("Northward velocity", "Velocidad hacia el norte", "向北的风速分量"), w.v, "m/s", 1],
    title: L("Does wind cross isobars?", "¿Cruza el viento las isobaras?", "风会穿过等压线吗？"),
    art: (
      <>
        <WindMap u={w.u} v={w.v} />
        {label(180, 21, L("Low pressure", "Baja presión", "低压"))}
        {label(180, 199, L("High pressure", "Alta presión", "高压"))}
        {arrow(25, 152, 25, 59, red, 3)}
        {arrow(180, 106, 180 + w.u * scale, 106 - w.v * scale, blue, 5)}
        <circle cx="180" cy="106" r="5" fill={ink} />
      </>
    ),
    reading:
      L("Wind", "Viento", "风速") +
      " " +
      w.speed.toFixed(1) +
      " m/s\u2003" +
      (sh ? L("South", "Sur", "南半球") : L("North", "Norte", "北半球")),
    reason: !rotation
      ? L(
          "Without rotation, wind follows the red pressure force toward low pressure.",
          "Sin rotación el viento sigue la fuerza roja hacia la baja presión.",
          "关闭自转，风沿红色气压梯度力方向吹向低压。",
        )
      : !w.steady
        ? L(
            "Watch the blue wind turn as it accelerates from rest. Red shows the pressure force.",
            "Mira cómo gira el viento azul al acelerar. La fuerza de presión está en rojo.",
            "从静止释放，观察蓝色风向如何偏转。红色是气压梯度力。",
          )
        : drag
          ? L(
              "Friction slows the wind and weakens the Coriolis force. The blue arrow now points across the lines toward lower pressure.",
              "La fricción frena el viento y debilita la fuerza de Coriolis. La flecha azul cruza las líneas hacia la presión baja.",
              "摩擦使风速降低，科里奥利力减弱。蓝色风箭头开始斜穿等压线，指向低压。",
            )
          : L(
              "The two forces balance. The blue arrow follows a line of equal pressure.",
              "Las dos fuerzas se equilibran. La flecha azul sigue una línea de igual presión.",
              "科里奥利力与红色气压梯度力平衡，蓝色风箭头沿等压线延伸。",
            ),
    choices: [
      [L("Aloft", "Altura", "高空"), { coriolis: 1, friction: 0, transient: 0 }],
      [L("Surface", "Superficie", "近地面"), { coriolis: 1, friction: 1, transient: 0 }],
      [L("Switch hemisphere", "Cambiar hemisferio", "换半球"), { sh: +!sh, coriolis: 1 }],
      [L("Release", "Soltar", "从静止释放"), { coriolis: 1, transient: 1 }, 0],
    ],
    range: w.steady
      ? undefined
      : [L("Elapsed", "Tiempo", "经过时间") + " " + (24 * t).toFixed(1) + " h", t, 0, 1, 0.001],
    source: ["Penn State", "https://courses.ems.psu.edu/meteo300/node/786"],
  };
}
function ice(p: LabParams, _t: number, L: Tr): Panel {
  const depth = p.ice ?? 1650,
    drop = isostaticColumn(depth).depression,
    y = 100 + drop * 0.032;
  return {
    condition: L("Ice", "Hielo", "冰厚") + " " + depth + " m",
    metric: [L("Crustal depression", "Hundimiento", "地壳下沉量"), drop, "m", 0],
    detail: L("Below unloaded level", "Bajo el nivel sin hielo", "相对无冰地面"),
    title: L("How far does the crust sink?", "¿Cuánto baja la corteza?", "冰盖能把地壳压低多少？"),
    art: (
      <>
        <Glacier depth={depth} drop={drop} />
        {label(180, 21, depth + " m " + L("of ice", "de hielo", "冰层"))}
        {arrow(180, 100, 180, y, red)}
        {label(180, y + 29, L("Crust", "Corteza", "地壳"), "white")}
        {label(180, 199, L("Mantle", "Manto", "地幔"), "white")}
      </>
    ),
    reading: L("Depression", "Hundimiento", "地壳下沉") + " " + Math.round(drop) + " m",
    reason: L(
      "The dashed line shows where the ground was before the ice arrived. Remove the ice. How far does the ground rise?",
      "La línea discontinua marca el suelo antes de la llegada del hielo. Quita el hielo. ¿Cuánto sube el terreno?",
      "虚线是无冰时的地面。试着从厚冰盖开始，把冰层减半，再全部融化。这里比较的是平衡高度，真实回弹需要时间。",
    ),
    choices: [
      [L("Full ice", "Máximo", "厚冰盖"), { ice: 3000 }],
      [L("1500 m", "1500 m", "1500 米"), { ice: 1500 }],
      [L("Melt", "Fundir", "全部融化"), { ice: 0 }],
    ],
    range: [L("Ice thickness", "Espesor", "冰厚") + " " + depth + " m", depth, 0, 3000, 50, "ice"],
    source: [
      "University of Alaska Fairbanks",
      "https://www.gps.alaska.edu/jeff/Classes/GEOS655-old/Lecture17_GIA.pdf#page=10",
    ],
  };
}
function volcano(p: LabParams, t: number, L: Tr): Panel {
  const { shift, dying, newborn } = hotspotProgress(t),
    x = 70 + shift * 99;
  const land = p.yellowstone > 0.5 && !(p.hawaii > 0.5),
    active = land || p.hawaii > 0.5;
  const focus: LabParams = active ? {} : { hawaii: 1 };
  return {
    condition: active
      ? (land ? "Yellowstone" : "Hawaiʻi") + "\u2003" + Math.round(100 * t) + "%"
      : L("No track", "Sin cadena", "未选择热点"),
    metric: [L("Lesson progress", "Avance del modelo", "演示进度"), t * 100, "%", 0],
    title: L("What stays in place?", "¿Qué queda fijo?", "板块移动时，什么留在原地？"),
    art: (
      <>
        {active ? (
          <OceanPlate x={x} land={land} dying={dying} newborn={newborn} />
        ) : (
          <rect width="360" height="212" fill="#dae8ea" />
        )}
        {active && (
          <>
            {label(
              180,
              21,
              land
                ? L("Plate moves SW", "Placa hacia el SO", "板块向西南移动")
                : L("Plate moves NW", "Placa hacia el NO", "板块向西北移动"),
            )}
            {arrow(64, 35, 297, 35)}
            {label(214, 185, L("Fixed plume", "Pluma fija", "固定的地幔柱"), "white")}
          </>
        )}
        {!active && label(180, 110, L("Pick a stage", "Elige una etapa", "选择下方任一阶段"))}
      </>
    ),
    reading: !active
      ? L("Select a track", "Elige una cadena", "请选择热点")
      : land
        ? L("Plate motion SW", "Placa hacia el SO", "板块向西南移动")
        : newborn > 0.01
          ? L("New seamount forming", "Nace un monte submarino", "新海山形成中")
          : dying < 1
            ? L("Vent fading", "El volcán se apaga", "旧火山逐渐熄灭")
            : L("Active vent", "Volcán activo", "火山活动中"),
    reason: land
      ? L(
          "The plate carries older calderas southwest past the plume.",
          "La placa lleva las calderas antiguas al suroeste.",
          "板块携带较老的破火山口向西南移动。",
        )
      : L(
          "Keep your eye on the first vent. As its glow fades, look for a new volcano on the seafloor.",
          "Sigue el primer cráter. Cuando se apague, busca un nuevo volcán en el fondo del mar.",
          "盯住最初发亮的火山口。它随板块离开热源，熔岩逐渐暗下去，原地的海底开始长出新火山。",
        ),
    choices: [
      [L("Start", "Inicio", "起点"), focus, 0],
      [L("Drift", "Deriva", "漂移"), focus, 0.5],
      [L("Later", "Después", "后来"), focus, 1],
    ],
    range: active ? [L("Stage", "Etapa", "演化阶段"), t, 0, 1, 0.005] : undefined,
    source: ["USGS", "https://pubs.usgs.gov/gip/7000040/report.pdf#page=11"],
  };
}
const panels: Record<string, typeof thermal> = {
  ...skyPanels,
  "thermal-circulation": thermal,
  "rain-shadow": rain,
  wind,
  hotspots: volcano,
  isostasy: ice,
};
type Frame = { params: LabParams; t: number };
// Keep one reference per experiment when the mobile guide unmounts between tabs.
const saved = new Map<string, Frame>();
function counterpart(slug: string, { params: p, t }: Frame): Frame {
  if (skyPairs[slug]) {
    const [a, b] = skyPairs[slug];
    const other =
      Math.abs((a.key ? p[a.key] : t) - a.value) < Math.abs((a.key ? p[a.key] : t) - b.value)
        ? b
        : a;
    return other.key
      ? { params: { ...p, [other.key]: other.value }, t }
      : { params: p, t: other.value };
  }
  switch (slug) {
    case "rain-shadow":
      return { params: { ...p, wind: (p.wind ?? 70) >= 50 ? 20 : 85 }, t };
    case "thermal-circulation":
      return { params: p, t: (t + 0.5) % 1 };
    case "wind":
      return { params: { ...p, friction: p.friction > 0.5 ? 0 : 1 }, t };
    case "isostasy":
      return { params: { ...p, ice: (p.ice ?? 1650) > 0 ? 0 : 3000 }, t };
    default:
      return { params: p, t: t < 0.5 ? 1 : 0 };
  }
}
function example(slug: string, current: Frame): [Frame, Frame] {
  const at = (t: number, patch: LabParams): Frame => ({
    t,
    params: { ...current.params, ...patch },
  });
  const pair = skyPairs[slug];
  if (pair) {
    const frame = ({ key, value, defaults }: (typeof pair)[number]) =>
      at(key ? current.t : value, { ...defaults, ...(key ? { [key]: value } : {}) });
    return [frame(pair[0]), frame(pair[1])];
  }
  switch (slug) {
    case "rain-shadow":
      return [at(0.5, { ridge: 2100, wind: 20 }), at(0.5, { ridge: 2100, wind: 85 })];
    case "thermal-circulation":
      return [at(15 / 24, { urban: 0, landsea: 1 }), at(3 / 24, { urban: 0, landsea: 1 })];
    case "wind":
      return [
        at(0.4, { coriolis: 1, friction: 0, sh: 0, transient: 0 }),
        at(0.4, { coriolis: 1, friction: 1, sh: 0, transient: 0 }),
      ];
    case "isostasy":
      return [at(0.4, { ice: 3000 }), at(0.4, { ice: 0 })];
    default:
      return [at(0, { hawaii: 1, yellowstone: 0 }), at(1, { hawaii: 1, yellowstone: 0 })];
  }
}
function apply(frame: Frame) {
  useLabControls.setState({ ...frame, playing: false });
}
function drawing(panel: Panel) {
  return (
    <svg
      viewBox="0 0 360 212"
      role="img"
      aria-label={panel.title + " " + panel.condition + " " + panel.reading}
    >
      <desc>{panel.reason}</desc>
      {panel.art}
    </svg>
  );
}
function metricText(panel: Panel) {
  const [, v, unit, n] = panel.metric;
  return (
    (unit === "°C" && panel.detail && Number(v.toFixed(n)) > 0 ? "+" : "") +
    v.toFixed(n) +
    " " +
    unit
  );
}
function difference(a: Panel, b: Panel, L: Tr) {
  const [name, value, unit, n] = b.metric;
  const d = Number((Number(value.toFixed(n)) - Number(a.metric[1].toFixed(n))).toFixed(n));
  const suffix = unit === "%" ? L("percentage points", "puntos porcentuales", "个百分点") : unit;
  return (
    <div className="gl-change">
      <span>{name}</span>
      <strong>
        {d > 0 ? "+" : ""}
        {d.toFixed(n)} {suffix}
      </strong>
    </div>
  );
}

export default function LiveDiagram({ slug, lang }: { slug: string; lang: string }) {
  return <Experiment key={slug} slug={slug} lang={lang} />;
}
function Experiment({ slug, lang }: { slug: string; lang: string }) {
  const params = useLabControls((s) => s.params),
    t = useLabControls((s) => s.t),
    playing = useLabControls((s) => s.playing);
  const L = useMemo<Tr>(
    () => (en, es, zh) => (lang === "zh" ? zh : lang === "es" ? es : en),
    [lang],
  );
  const dialog = useRef<HTMLDialogElement>(null);
  const original = useRef<{ live: Frame; fixed?: Frame } | null>(null);
  const [fixed, setFixed] = useState(() => saved.get(slug));
  const [expanded, setExpanded] = useState(false);
  const live = panels[slug](params, t, L);
  const reference = useMemo(
    () => fixed && panels[slug](fixed.params, fixed.t, L),
    [slug, fixed, L],
  );
  const { range, choices, source } = live;
  const now = () => {
    const s = useLabControls.getState();
    return { params: s.params, t: s.t };
  };
  function pin(frame?: Frame) {
    if (frame) saved.set(slug, frame);
    else saved.delete(slug);
    setFixed(frame);
  }
  function compare(record?: Frame) {
    const s = useLabControls.getState();
    original.current = { live: now(), fixed };
    s.pause();
    if (record) pin(record);
    else if (!fixed) pin(counterpart(slug, now()));
    setExpanded(true);
    dialog.current?.showModal();
  }
  const buttons = (
    <div className="gl-presets">
      {choices.map(([name, patch, time]) => {
        const match =
          Object.entries(patch).every(
            ([k, v]) => (params[k] ?? (k === "coriolis" || k === "landsea" ? 1 : 0)) === v,
          ) &&
          (time === undefined || Math.abs(time - t) < 0.0004);
        const toggle = slug === "wind" && "sh" in patch;
        return (
          <button
            type="button"
            key={name}
            aria-pressed={toggle ? undefined : match}
            onClick={() => apply({ params: { ...params, ...patch }, t: time ?? t })}
          >
            {name}
          </button>
        );
      })}
    </div>
  );
  const slider = range && (
    <div className="gl-range">
      <label>
        {range[0]}
        <input
          type="range"
          min={range[2]}
          max={range[3]}
          step={range[4]}
          value={range[1]}
          onChange={(e) => {
            const s = useLabControls.getState(),
              n = e.currentTarget.valueAsNumber;
            if (skyPairs[slug]) s.pause();
            if (range[5]) s.setParam(range[5], n);
            else s.setT(n);
          }}
        />
      </label>
      {!range[5] && (
        <button type="button" onClick={() => useLabControls.getState().toggle()}>
          {playing ? L("Pause", "Pausa", "暂停") : L("Play", "Animar", "播放")}
        </button>
      )}
    </div>
  );
  const close = L("Close", "Cerrar", "关闭");
  const pinName = L("Pin current", "Fijar actual", "固定当前");
  const unpin = L("Unpin", "Quitar", "取消固定");
  const swap = L("Swap A and B", "Intercambiar A y B", "交换 A 和 B");
  const unavailable = slug === "hotspots" && !live.range;
  return (
    <figure className="gl-live" data-sky={skyPairs[slug] ? "" : undefined} data-playing={playing}>
      <svg
        width="0"
        height="0"
        aria-hidden="true"
        style={{ position: "absolute", width: 0, height: 0 }}
      >
        <Palette />
      </svg>
      <h3>{live.title}</h3>
      {drawing(live)}
      <div className="gl-read">
        <strong>{live.reading}</strong>
        <span>{live.condition}</span>
      </div>
      {buttons}
      {slider}
      <div className="gl-actions">
        <button
          type="button"
          className="gl-primary"
          disabled={unavailable}
          onClick={() => compare()}
        >
          {L("Compare", "Comparar", "并排对照")}
        </button>
        <button
          type="button"
          disabled={unavailable && !fixed}
          onClick={() => pin(fixed ? undefined : now())}
        >
          {fixed ? unpin : pinName}
        </button>
      </div>
      {reference && (
        <div className="gl-pin" role="status">
          <strong>A</strong>
          <span>{reference.condition}</span>
          <span>
            {reference.metric[0]} {metricText(reference)}
          </span>
        </div>
      )}
      <p>{live.reason}</p>
      {slug === "moon-phases" && (
        <details className="sky-notes moon-views">
          <summary>
            {L("Change the viewing angle", "Cambia la orientación", "转换月面朝向")}
          </summary>
          <div>
            {[L("North up", "Norte arriba", "北朝上"), L("South up", "Sur arriba", "南朝上")].map(
              (name, i) => (
                <button
                  key={name}
                  type="button"
                  aria-pressed={(params.southUp ?? 0) === i}
                  onClick={() => apply({ t, params: { ...params, southUp: i } })}
                >
                  {name}
                </button>
              ),
            )}
          </div>
          <p>
            {L(
              "The gold arc marks the angle between the Sun and Moon as seen from Earth. Turn the view halfway around. Which side looks bright now?",
              "El arco dorado indica el ángulo entre el Sol y la Luna vistos desde la Tierra. Gira la vista media vuelta. ¿Qué lado se ve iluminado ahora?",
              "金色弧线标出从地球看太阳和月球的夹角。把视图转半圈，亮面换到哪一边了？",
            )}
          </p>
        </details>
      )}
      {slug === "solar-altitude" && <SolarStation {...{ params, t, L, apply }} />}
      {skyPairs[slug] && <SkyObservations {...{ slug, params, t, L, apply, compare }} />}
      <a href={source[1]} target="_blank" rel="noopener noreferrer">
        {L("Diagram reference", "Referencia", "示意图参考")} <span>{source[0]} ↗</span>
      </a>
      <dialog
        ref={dialog}
        aria-label={live.title}
        onKeyDown={(e) => e.stopPropagation()}
        onClose={() => setExpanded(false)}
      >
        {expanded && reference && fixed && (
          <>
            <div className="gl-head">
              <h3>{live.title}</h3>
              <button type="button" onClick={() => dialog.current?.close()}>
                {close}
              </button>
            </div>
            <div className="gl-pair">
              {[reference, live].map((panel, i) => (
                <div className="gl-side" key={i} data-frozen={!i}>
                  <div className="gl-caption">
                    <strong>
                      <b>{i ? "B" : "A"}</b>
                      {i ? L("Live", "Actual", "当前") : L("Pinned", "Fijo", "固定")}
                    </strong>
                    <span>{panel.condition}</span>
                  </div>
                  {drawing(panel)}
                  <div className="gl-read">
                    <strong>{metricText(panel)}</strong>
                    <span>{panel.detail ?? panel.reading}</span>
                  </div>
                </div>
              ))}
            </div>
            <div className="gl-result">
              <span>{L("B minus A", "B menos A", "B 减 A")}</span>
              {difference(reference, live, L)}
            </div>
            <div className="gl-adjust">
              <div>
                <strong>{L("Adjust B", "Ajustar B", "调整 B")}</strong>
                {buttons}
              </div>
              {slider}
            </div>
            <p>{live.reason}</p>
            <div className="gl-bottom">
              <button
                type="button"
                onClick={() => {
                  const [a, b] = example(slug, now());
                  pin(a);
                  apply(b);
                }}
              >
                {L("Try example", "Ver ejemplo", "典型案例")}
              </button>
              <button
                type="button"
                onClick={() => {
                  pin(now());
                  apply(fixed);
                }}
              >
                {swap}
              </button>
              <button type="button" onClick={() => pin(now())}>
                {L("Set A to current B", "Fijar B como A", "将当前 B 设为 A")}
              </button>
              <button
                className="gl-restore"
                type="button"
                onClick={() => {
                  if (!original.current) return;
                  apply(original.current.live);
                  pin(original.current.fixed);
                  dialog.current?.close();
                }}
              >
                {L("Restore and close", "Restaurar y cerrar", "恢复原设置并关闭")}
              </button>
            </div>
          </>
        )}
      </dialog>
    </figure>
  );
}
