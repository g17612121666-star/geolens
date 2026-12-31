import { CollectionView } from "./collection-view";
import { relatedSpecimen } from "./collection";
import { StudyButton } from "../shared/study-button";
import { useLabState, useLabControls } from "@/lib/store/lab-controls";
import { useLabTick } from "../tick";
import { ScienceStudio, ScienceReadout } from "../shared/science-kit";
import { Outcrop } from "./outcrop";
import { Sample } from "./sample";
import { routes } from "./province";
import { useLang, msg, useT } from "@/lib/i18n";
const NAMES = [
  msg("Igneous"),
  msg("Sedimentary"),
  msg("Metamorphic"),
  msg("Sediment"),
  msg("Magma"),
];
const namesOfPaths = [
  msg("Cooling and crystallization"),
  msg("Weathering / erosion of igneous rock"),
  msg("Weathering / erosion of sedimentary rock"),
  msg("Weathering / erosion of metamorphic rock"),
  msg("Deposition, burial and lithification"),
  msg("Metamorphism of igneous rock"),
  msg("Metamorphism of sedimentary rock"),
  msg("Melting of igneous rock"),
  msg("Melting of sedimentary rock"),
  msg("Melting of metamorphic rock"),
];
/**
 * Broad, rounded condition bands. Melting starts near 650 °C only for water-bearing granitic
 * rock; dry basalt needs about 1100 °C or more, so these are guides, not boundaries.
 */
const REGIMES = [
  msg("surface conditions, where weathering, erosion and deposition happen"),
  msg(
    "shallow burial, where sediment can compact and cement but most rock is too cool to metamorphose",
  ),
  msg(
    "metamorphic conditions, where rock can recrystallize while staying solid but is too cool for crustal rock to melt",
  ),
  msg(
    "the range where some rocks are partly molten, especially granitic rock containing water; drier rock stays solid",
  ),
  msg("hot enough for many crustal rocks, including dry basalt, to be partly or largely molten"),
];
function regimeFor(temp: number, pressure: number) {
  if (temp >= 1100) return 4;
  if (temp >= 650) return 3;
  if (temp <= 60 && pressure <= 0.05) return 0;
  if (temp < 200 && pressure < 0.3) return 1;
  return 2;
}
/** Condition bands in which each route in routes normally happens. */
const ROUTE_REGIMES = [[3, 4], [0], [0], [0], [0, 1], [2], [2], [3, 4], [3, 4], [3, 4]];
export default function RockCycle() {
  const { params, setParam, setT } = useLabState("params", "setParam", "setT");
  const es = useLang() === "es";
  const steps = [
    [0, 1120, 0.05],
    [1, 20, 0],
    [4, 100, 0.15],
    [6, 500, 0.6],
    [9, 1120, 1],
  ];
  const tr = useT();
  const names = NAMES.map((name) => tr(name));
  useLabTick(1 / 17);
  const k = Math.round(params.process ?? 0),
    [from, to] = routes[k],
    landscape = (params.view ?? 1) === 1,
    temp = params.temp ?? 900,
    pressure = params.pressure ?? 0.6,
    regime = regimeFor(temp, pressure),
    suits = ROUTE_REGIMES[k].includes(regime),
    guides = params.contours === 1;
  const depthKm = (pressure * 1e9) / (2800 * 9.81) / 1000;
  const conditions =
    tr(
      "{route}: {from} → {to}. At {temp} °C and {pressure} GPa (about {depth} km deep): {regime}.",
      {
        route: tr(namesOfPaths[k]).replace(" / ", ", "),
        from: names[from],
        to: names[to],
        temp: temp.toFixed(0),
        pressure: pressure.toFixed(2),
        depth: depthKm.toFixed(1),
        regime: tr(REGIMES[regime]),
      },
    ) +
    " " +
    (suits
      ? tr("These conditions suit this pathway.")
      : tr("This pathway does not normally happen under these conditions."));
  function trace(i: number) {
    const [process, temp, pressure] = steps[i];
    setParam("process", process);
    setParam("temp", temp);
    setParam("pressure", pressure);
    setT(0.62);
  }
  const detail = es
    ? [
        "El magma pierde calor. Los cristales crecen hasta encajar entre sí.",
        "La exposición y la meteorización liberan granos. El agua los lleva al mar.",
        "El enterramiento reduce los poros y los minerales cementan los granos.",
        "Los minerales se reorganizan en bandas sin que se funda la roca.",
        "Las primeras zonas fundidas se conectan y el magma puede ascender.",
      ]
    : [
        "Magma loses heat. Crystals grow until they interlock.",
        "Exposure and weathering free grains. Water carries them to the sea.",
        "Burial closes pores and mineral cement binds the grains.",
        "Minerals reorganize into bands while the rock stays solid.",
        "Pockets of melt connect and magma can rise.",
      ];
  const stage = [0, 1, 1, 1, 2, 3, 3, 4, 4, 4][k];
  return (
    <>
      <ScienceStudio
        slug="rock-cycle"
        fitKey={landscape ? "arc" : "rock"}
        camera={landscape ? [0.5, 4.35, 7.4] : [0.6, 2, 6]}
        horizon
        scale={
          landscape
            ? es
              ? "Corte de 60 km de profundidad · relieve exagerado"
              : "60 km deep section · exaggerated relief"
            : tr("Rock and material examples · positions and specimen sizes are schematic")
        }
      >
        <directionalLight position={[-3, 5, 2]} color="#ffe6cc" intensity={1.12} />
        {landscape ? (
          <Outcrop route={k} temp={temp} pressure={pressure} guides={guides} />
        ) : (
          <Sample route={k} />
        )}
      </ScienceStudio>
      <ScienceReadout>
        <div className="flex justify-center gap-1 flex-wrap mb-1">
          <StudyButton
            aria-pressed={!landscape}
            onClick={() => setParam("view", landscape ? 0 : 1)}
          >
            {landscape
              ? es
                ? "Ver textura"
                : "See texture"
              : es
                ? "Ver paisaje"
                : "See landscape"}
          </StudyButton>
          <Timing />
          <CollectionView initial={relatedSpecimen(from, to)} trace={trace} />
        </div>
        <div className="flex flex-wrap justify-center gap-1 mb-1">
          {[
            tr("Cool magma"),
            tr("Erode rock"),
            tr("Bury sediment"),
            tr("Recrystallize"),
            tr("Melt rock"),
          ].map((label, i) => (
            <StudyButton key={label} aria-pressed={stage === i} onClick={() => trace(i)}>
              {label}
            </StudyButton>
          ))}
          {landscape && (
            <StudyButton aria-pressed={guides} onClick={() => setParam("contours", +!guides)}>
              {es ? "Temperatura y profundidad" : "Temperature & depth"}
            </StudyButton>
          )}
        </div>
        <strong>
          {names[from]} → {names[to]}
        </strong>{" "}
        · {detail[stage]}{" "}
        {!suits && tr("This pathway does not normally happen under these conditions.")}
        {guides && landscape && (
          <div>
            {es
              ? "Naranja = temperatura · blanco = profundidad"
              : "Orange = temperature · white = depth"}{" "}
            · {temp} °C · {depthKm.toFixed(1)} km
          </div>
        )}
        <br />
        {conditions}{" "}
        {es
          ? "El recorrido muestra un proceso posible, sin escala temporal. La presión supone una densidad de 2800 kg/m³. La composición, los fluidos y la historia térmica también influyen. Las texturas son ejemplos ampliados."
          : "The path illustrates a possible process without a time scale. Depth assumes a density of 2,800 kg/m³. Composition, fluids and thermal history also matter. Textures are enlarged examples."}
      </ScienceReadout>
    </>
  );
}
function Timing() {
  const es = useLang() === "es",
    t = useLabControls((s) => s.t),
    setT = useLabControls((s) => s.setT);
  return (
    <>
      {(es ? ["Inicio", "Final"] : ["Start", "Finish"]).map((label, i) => (
        <StudyButton key={label} aria-pressed={t === i} onClick={() => setT(i)}>
          {label}
        </StudyButton>
      ))}
    </>
  );
}
