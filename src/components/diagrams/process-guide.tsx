import { useRef, type ReactNode } from "react";
import { useLang } from "@/lib/i18n";
import { useLabState } from "@/lib/store/lab-controls";
import { wellHead } from "@/lib/hydrology-science";
import { waveExperiment } from "@/lib/seismic-science";
import { eruptionMode, recipes, STYLE } from "@/lib/eruption-model";

type Choice = [string, boolean, () => void];
function Figure({
  title,
  children,
  caption,
  choices,
}: {
  title: string;
  children: ReactNode;
  caption: string;
  choices: Choice[];
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const es = useLang() === "es";
  const content = (
    <>
      <svg
        viewBox="0 0 320 166"
        role="img"
        aria-label={title}
        className="w-full rounded-xl bg-glacier/5 text-chalk"
        fontSize={12}
        fill="currentColor"
      >
        {children}
      </svg>
      <div className="flex flex-wrap gap-1 my-2">
        {choices.map(([label, on, select]) => (
          <button
            type="button"
            key={label}
            aria-pressed={on}
            onClick={select}
            className="rounded-full border border-current/25 px-3 min-h-11 text-xs text-mist aria-pressed:bg-glacier aria-pressed:text-void"
          >
            {label}
          </button>
        ))}
      </div>
      <p className="text-sm text-chalk">{caption}</p>
    </>
  );
  return (
    <section className="border-b border-current/15 pb-4">
      <div className="flex items-center justify-between gap-2 mb-2">
        <h3 className="font-semibold">{title}</h3>
        <button
          type="button"
          className="min-h-11 text-xs text-glacier underline"
          onClick={() => dialog.current?.showModal()}
        >
          {es ? "Ampliar" : "Expand"}
        </button>
      </div>
      {content}
      <dialog
        ref={dialog}
        aria-label={title}
        className="m-auto w-[min(94vw,740px)] max-h-[92dvh] rounded-xl bg-basalt p-4 text-chalk backdrop:bg-black/70"
      >
        <div className="flex items-center justify-between mb-2">
          {title}
          <button
            type="button"
            className="min-h-11 px-2 text-glacier"
            onClick={() => dialog.current?.close()}
          >
            {es ? "Cerrar" : "Close"}
          </button>
        </div>
        {content}
      </dialog>
    </section>
  );
}

function Well() {
  const { params, setParam } = useLabState("params", "setParam");
  const es = useLang() === "es",
    r = params.probeRadius ?? 10,
    h = params.head ?? 31,
    rate = params.pump ?? 0;
  const drop = (m: number) => h - wellHead(m, rate / 800, h, params.confined > 0.5);
  const x = (m: number) => 22 + 2.7 * m,
    y = (m: number) => 48 + (87 * drop(m)) / Math.max(3, drop(0.2));
  const line = Array.from({ length: 201 }, (_, i) => {
    const m = (i * i) / 400;
    return x(m) + "," + y(m);
  }).join(" ");
  return (
    <Figure
      title={es ? "Descenso del nivel piezométrico" : "Drawdown around a well"}
      caption={
        rate === 0
          ? es
            ? "Activa la bomba y compara dos distancias."
            : "Start the pump, then compare two distances."
          : es
            ? "A " + r + " m del pozo, el nivel baja " + drop(r).toFixed(2) + " m."
            : "At " + r + " m from the well, head falls by " + drop(r).toFixed(2) + " m."
      }
      choices={[
        [
          rate ? (es ? "Detener" : "Stop pump") : "400 m³/d",
          rate > 0,
          () => setParam("pump", rate ? 0 : 400),
        ],
        ...[1, 10, 50, 100].map((m): Choice => [
          m + " m",
          r === m,
          () => setParam("probeRadius", m),
        ]),
      ]}
    >
      <text x="14" y="21">
        {es ? "Nivel inicial" : "Initial head"} {h.toFixed(1)} m
      </text>
      <text x="306" y="21" textAnchor="end">
        {rate} m³/d
      </text>
      <path d="M22 48H292" stroke="currentColor" strokeDasharray="4 4" />
      <polygon points={"22,138 " + line + " 292,138"} fill="#248cba" opacity=".32" />
      <polyline points={line} stroke="#369fcb" fill="none" strokeWidth="2.5" />
      <path d="M17 34V137H22V34Z" fill="#90a1a8" />
      <path d={"M" + x(r) + " 35V138"} stroke="#df892e" strokeDasharray="3 2" />
      <circle cx={x(r)} cy={y(r)} r="5" fill="#f5aa49" stroke="#5b3719" />
      {[0, 25, 50, 75, 100].map((m) => (
        <text key={m} x={x(m)} y="155" textAnchor="middle">
          {m} m
        </text>
      ))}
    </Figure>
  );
}

function Waves() {
  const { params, t, setT } = useLabState("params", "t", "setT");
  const es = useLang() === "es",
    depth = params.depth ?? 20,
    seconds = t * 30;
  const { pArrival: p, sArrival: s } = waveExperiment(seconds, depth);
  return (
    <Figure
      title={es ? "Llegada de las ondas" : "When do the waves arrive?"}
      caption={
        (es ? "La onda S llega " : "The S wave arrives ") +
        (s - p).toFixed(2) +
        (es
          ? " s después de la P. Cambia la profundidad y compara."
          : " s after P. Change the depth and compare.")
      }
      choices={[
        [es ? "Inicio" : "Start", seconds === 0, () => setT(0)],
        ...[p, s].map((a, i): Choice => [
          (i ? "S  " : "P  ") + a.toFixed(2) + " s",
          Math.abs(seconds - a) < 0.001,
          () => setT(a / 30),
        ]),
      ]}
    >
      <text x="12" y="20">
        {es ? "Profundidad" : "Depth"} {depth} km
      </text>
      <text x="305" y="20" textAnchor="end">
        {seconds.toFixed(1)} s
      </text>
      <path d="M0 42H320V166H0Z" fill="#ba9860" opacity=".16" />
      <circle cx="40" cy={42 + depth * 2.2} r="4" fill="currentColor" />
      <path d="M14 42H306" stroke="#72976d" strokeWidth="4" />
      <path
        d={"M40 " + (42 + depth * 2.2) + "L268 42"}
        stroke="currentColor"
        strokeDasharray="3 4"
      />
      <path d="M260 41L268 28L276 41Z" fill="currentColor" />
      {[p, s].map((a, i) => {
        const f = Math.min(1, seconds / a),
          color = i ? "#379bcc" : "#db8826",
          y = 42 + depth * 2.2 * (1 - f);
        return (
          <g key={i}>
            <circle cx={40 + 228 * f} cy={y} r={i ? 5 : 8} fill={color} />
            <text x={40 + 228 * f - 13} y={y + (i ? 12 : -6)} textAnchor="middle">
              {i ? "S" : "P"}
            </text>
          </g>
        );
      })}
      <text x="296" y="151" textAnchor="end">
        {es ? "Distancia horizontal 50 km" : "Horizontal distance 50 km"}
      </text>
    </Figure>
  );
}

function Eruption() {
  const { params, setParam, t } = useLabState("params", "setParam", "t");
  const es = useLang() === "es",
    v = params.visc ?? 0.25,
    g = params.gas ?? 0.45;
  if (params.real > 0.5) return null;
  const { style } = eruptionMode(v, g),
    ash = style === STYLE.explosive;
  const names = es ? ["Colada", "Fuente", "Domo", "Ceniza"] : ["Flow", "Fountain", "Dome", "Ash"];
  const width = 26 + v * 43;
  return (
    <Figure
      title={es ? "Gas y viscosidad" : "Gas and viscosity"}
      caption={
        es
          ? "Viscosidad " +
            v.toFixed(2) +
            " y aporte de gas " +
            g.toFixed(2) +
            ". Compara cómo escapan las burbujas."
          : "Viscosity " +
            v.toFixed(2) +
            " and gas drive " +
            g.toFixed(2) +
            ". Compare how easily bubbles escape."
      }
      choices={recipes.map(([a, b], i) => [
        names[i],
        a === v && b === g && !(params.fissure > 0.5),
        () => {
          setParam("visc", a);
          setParam("gas", b);
          setParam("fissure", 0);
        },
      ])}
    >
      <path fill="#74665d" d="M0 144L70 127L138 78H182L251 126L320 142V166H0Z" />
      <path
        fill="#c64b1c"
        d={
          "M146 78H174V127Q" + (160 + width) + " 139 198 166H122Q" + (160 - width) + " 139 146 127Z"
        }
      />
      {Array.from({ length: Math.round(3 + 21 * g) }, (_, i) => (
        <circle
          key={i}
          cx={152 + 16 * ((i * 0.618) % 1)}
          cy={153 - 71 * ((i * 0.37 + t * (3 - 2 * v)) % 1)}
          r={1 + (i % 4) * 0.65}
          fill="#ffe391"
        />
      ))}
      {ash ? (
        Array.from({ length: 23 }, (_, i) => {
          const f = (i / 23 + 2 * t) % 1;
          return (
            <circle
              key={i}
              cx={160 + Math.sin(i * 4) * f * f * 43}
              cy={78 - 53 * f}
              r={6 + 18 * f}
              fill={i % 2 ? "#8b8785" : "#65646a"}
              opacity={1 - f * 0.56}
            />
          );
        })
      ) : style === STYLE.dome ? (
        <path d="M132 83Q154 34 187 82Z" fill="#a85638" stroke="#ee9031" strokeWidth="3" />
      ) : style === STYLE.fountain ? (
        Array.from({ length: 23 }, (_, i) => {
          const f = (i / 23 + t * 4) % 1;
          return (
            <circle
              key={i}
              cx={160 + Math.sin(i * 8) * 62 * f}
              cy={79 - 190 * f * (1 - f) + 18 * f}
              r="3"
              fill="#f57827"
            />
          );
        })
      ) : (
        <g fill="none" strokeLinecap="round">
          <path d="M169 78L202 94L227 112L252 126L303 139" stroke="#bd4725" strokeWidth="7" />
          <path
            d="M169 78L202 94L227 112L252 126L303 139"
            stroke="#ffc554"
            strokeWidth="3"
            pathLength="1"
            strokeDasharray=".13 .07"
            strokeDashoffset={-t}
          />
        </g>
      )}
      <text x="14" y="22">
        {names[style]}
      </text>
    </Figure>
  );
}

const transfers = [
  "M269 121Q298 58 246 32",
  "M246 32Q171 7 81 31",
  "M81 31L81 87",
  "M81 87Q109 108 161 113T241 127",
  "M81 87L81 142",
  "M81 142Q163 157 241 127",
  "M133 104Q147 70 160 28",
  "M46 61L81 87",
];
function Cycle() {
  const { params, t, setParam } = useLabState("params", "t", "setParam");
  const es = useLang() === "es",
    focus = Math.round(params.transfer ?? 3),
    single = params.singlePath > 0.5;
  const names = es
    ? [
        "Evaporación",
        "Transporte",
        "Precipitación",
        "Escorrentía",
        "Infiltración",
        "Flujo subterráneo",
        "Transpiración",
        "Deshielo",
      ]
    : [
        "Evaporation",
        "Transport",
        "Precipitation",
        "Runoff",
        "Infiltration",
        "Groundwater flow",
        "Transpiration",
        "Snowmelt",
      ];
  return (
    <Figure
      title={names[focus]}
      caption={
        es
          ? "Sigue el punto. ¿Por dónde vuelve el agua al mar después de la lluvia?"
          : "Follow the dot. Which two routes can rain take back to the sea?"
      }
      choices={[
        ...names.map((n, i): Choice => [
          n,
          focus === i && single,
          () => {
            setParam("transfer", i);
            setParam("singlePath", 1);
          },
        ]),
        [es ? "Todas" : "All paths", !single, () => setParam("singlePath", 0)],
      ]}
    >
      <rect width="320" height="166" fill="#85bbce" opacity=".25" />
      <path d="M0 88L46 54L82 84L133 101L198 112L242 123L320 152V166H0Z" fill="#846b50" />
      <path
        d="M0 88L46 54L82 84L133 101L198 112L242 123"
        stroke="#6a9658"
        strokeWidth="9"
        fill="none"
      />
      <path d="M24 66L46 48L67 67L49 62L39 68Z" fill="#eff8ff" />
      <path d="M0 136Q132 153 242 123H320V166H0Z" fill="#256d91" />
      <path d="M130 102V82" stroke="#67462f" strokeWidth="4" />
      <circle cx="130" cy="82" r="11" fill="#4b8055" />
      {[80, 245].map((x) => (
        <path
          key={x}
          d={"M" + (x - 32) + " 37q-8 -15 10 -15q12 -24 31 -5q22 -5 24 20Z"}
          fill="#aec6d1"
        />
      ))}
      {transfers.map((d, i) =>
        single && i !== focus ? null : (
          <g key={i} fill="none" strokeLinecap="round">
            <path d={d} stroke="#133b54" strokeWidth={i === focus ? 5 : 2} opacity=".7" />
            {i === focus && (
              <>
                <path d={d} stroke="#73dfff" strokeWidth="3" />
                <path
                  d={d}
                  pathLength="1"
                  stroke="#ffb449"
                  strokeWidth="8"
                  strokeDasharray=".001 1"
                  strokeDashoffset={-((t + i * 0.13) % 1)}
                />
              </>
            )}
          </g>
        ),
      )}
    </Figure>
  );
}

function Coast() {
  const { params, setParam, t } = useLabState("params", "setParam", "t");
  const es = useLang() === "es",
    mode = Math.round(params.view ?? 0),
    stage = Math.round(params.stage ?? 1),
    barrier = params.groyne > 0.5,
    tip = 105 + 165 * (params.spit ?? 0.6);
  const names = es ? ["Cueva", "Arco", "Farallón", "Tocón"] : ["Cave", "Arch", "Stack", "Stump"];
  const stages = [
    "M0 32L230 41L243 78Q157 64 184 124H0Z",
    "M0 32L230 41L243 125H201Q176 24 130 125H0Z",
    "M0 32L112 36L125 125H0ZM193 52L225 47L243 125H184Z",
    "M0 32L112 36L125 125H0ZM187 103L231 101L243 125H184Z",
  ];
  const title =
    mode === 0
      ? names[stage]
      : mode === 1
        ? es
          ? "Deriva litoral"
          : "Longshore drift"
        : es
          ? "Flecha litoral"
          : "Spit growth";
  const options: Choice[] =
    mode === 0
      ? names.map((n, i) => [n, stage === i, () => setParam("stage", i)])
      : mode === 1
        ? [[es ? "Espigón" : "Groyne", barrier, () => setParam("groyne", Number(!barrier))]]
        : [0.2, 0.6, 1].map((v) => [
            Math.round(v * 100) + "%",
            params.spit === v,
            () => setParam("spit", v),
          ]);
  return (
    <Figure
      title={title}
      caption={
        mode === 0
          ? es
            ? "¿Qué queda al derrumbarse el techo del arco?"
            : "What remains when the roof of the arch collapses?"
          : mode === 1
            ? es
              ? "¿En qué lado del espigón se acumula la arena?"
              : "Which side of the groyne traps sand?"
            : es
              ? "Busca el agua protegida detrás de la flecha."
              : "Find the sheltered water behind the spit."
      }
      choices={options}
    >
      <rect width="320" height="166" fill="#91c2d4" opacity=".25" />
      {mode === 0 ? (
        <>
          <path d="M0 108H320V166H0Z" fill="#477f94" />
          <path d={stages[stage]} fill="#aa8463" stroke="#725641" strokeWidth="3" />
          <path d="M0 31L110 35" stroke="#779457" strokeWidth="7" />
          <path
            d={"M0 128 Q75 " + (122 + 6 * Math.sin(12 * Math.PI * t)) + " 146 129T320 127V166H0Z"}
            stroke="#bce9f7"
            strokeWidth="3"
            fill="#357d98"
          />
        </>
      ) : (
        <>
          <rect width="320" height="166" fill="#377993" />
          {mode === 1 ? (
            <>
              <path
                d={barrier ? "M0 80Q120 78 158 110V56Q222 80 320 80V0H0Z" : "M0 80H320V0H0Z"}
                fill="#dab988"
              />
              {barrier && <path d="M159 33V130" stroke="#594333" strokeWidth="8" />}
              <path
                d="M20 148L62 113V148L104 113V148L146 113M134 114L146 113L145 125"
                stroke="#e7f7ff"
                strokeWidth="3"
                fill="none"
              />
            </>
          ) : (
            <>
              <path d="M0 0H320V21H98L76 90L0 110Z" fill="#698d58" />
              <path
                d={"M0 102L74 87L" + tip + " 87q24 0 25 -21"}
                strokeWidth="14"
                fill="none"
                strokeLinecap="round"
                stroke="#e4c490"
              />
            </>
          )}
        </>
      )}
    </Figure>
  );
}
export default function ProcessGuide({ slug }: { slug: string }) {
  switch (slug) {
    case "groundwater":
      return <Well />;
    case "earthquakes":
      return <Waves />;
    case "water-cycle":
      return <Cycle />;
    case "volcanoes":
      return <Eruption />;
    case "coasts":
      return <Coast />;
    default:
      return null;
  }
}
