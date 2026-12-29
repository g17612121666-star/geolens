import { ModelControls, type Choice } from "./process-figure";
import { useLang } from "@/lib/i18n";
import { useLabState } from "@/lib/store/lab-controls";
import { wellHead } from "@/lib/hydrology-science";
import { waveExperiment } from "@/lib/seismic-science";
import { recipes } from "@/lib/eruption-model";

function Well() {
  const { params, setParam } = useLabState("params", "setParam");
  const es = useLang() === "es",
    r = params.probeRadius ?? 10,
    h = params.head ?? 31,
    rate = params.pump ?? 0;
  const drop = (m: number) => h - wellHead(m, rate / 800, h, params.confined > 0.5);
  return (
    <ModelControls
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
    />
  );
}

function Waves() {
  const { params, t, setT } = useLabState("params", "t", "setT");
  const es = useLang() === "es",
    depth = params.depth ?? 20,
    seconds = t * 30;
  const { pArrival: p, sArrival: s } = waveExperiment(seconds, depth);
  return (
    <ModelControls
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
    />
  );
}

function Eruption() {
  const { params, setParam } = useLabState("params", "setParam");
  const es = useLang() === "es",
    v = params.visc ?? 0.25,
    g = params.gas ?? 0.45;
  if (params.real > 0.5) return null;
  const names = es ? ["Colada", "Fuente", "Domo", "Ceniza"] : ["Flow", "Fountain", "Dome", "Ash"];
  return (
    <ModelControls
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
    />
  );
}

function Cycle() {
  const { params, setParam } = useLabState("params", "setParam");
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
    <ModelControls
      title={names[focus]}
      caption={
        es
          ? "Sigue el punto. ¿Por dónde vuelve el agua al mar después de la lluvia?"
          : "Follow the water in the model. Which two routes can rain take back to the sea?"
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
    />
  );
}

function Coast() {
  const { params, setParam } = useLabState("params", "setParam");
  const es = useLang() === "es",
    mode = Math.round(params.view ?? 0),
    stage = Math.round(params.stage ?? 1),
    barrier = params.groyne > 0.5;
  const names = es ? ["Cueva", "Arco", "Farallón", "Tocón"] : ["Cave", "Arch", "Stack", "Stump"];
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
    <ModelControls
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
    />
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
