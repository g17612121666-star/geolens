import { useEffect } from "react";
import { useLabControls, useLabState } from "@/lib/store/lab-controls";
import { useLabTick } from "../tick";
import { useLang, useT } from "@/lib/i18n";
import { StudyButton } from "../shared/study-button";
import { ScienceStudio, ScienceReadout } from "../shared/science-kit";
import { Planet } from "./section";
import { targets, probe, R, moments, palette } from "./earth";

export default function EarthInterior() {
  const tr = useT(),
    es = useLang() === "es";
  const { params, slice, explode, trueScale, setSlice, setExplode, setParam } = useLabState(
    "params",
    "slice",
    "explode",
    "trueScale",
    "setSlice",
    "setExplode",
    "setParam",
  );
  const heat = params.thermal > 0,
    waves = params.waves > 0.5,
    oblique = params.oblique > 0;
  const km = params.probeKm ?? -1,
    reading = probe(km);
  const names = [
    tr("Crust"),
    tr("Mantle · solid"),
    tr("Outer core · liquid"),
    tr("Inner core · solid"),
  ];
  const open = () => {
    if (slice <= 0.05) setSlice(0.67);
    setExplode(0);
  };
  function sample(depth: number) {
    open();
    setParam("waves", 0);
    setParam("probeKm", depth);
  }
  const state = es
    ? [
        "Roca sólida",
        "Silicatos sólidos que fluyen lentamente",
        "Aleación de hierro líquida",
        "Aleación de hierro sólida por la presión",
      ]
    : [
        "Solid rock",
        "Solid silicates that creep slowly",
        "Liquid iron alloy",
        "Iron alloy kept solid by pressure",
      ];
  useEffect(() => {
    const store = useLabControls.getState();
    if (!waves || explode > 0.01) store.pause();
    else if (store.slice <= 0.05) store.setSlice(1);
  }, [waves, explode]);
  useEffect(() => {
    if (slice <= 0.05 && useLabControls.getState().slice <= 0.05) setParam("waves", 0);
  }, [slice, setParam]);
  useLabTick(1 / 15);
  return (
    <>
      <ScienceStudio
        slug="earth-interior"
        camera={[0.42, 0.26, 4.8]}
        scale={tr("Crust ×4 thickness · T restores a 35 km reference crust")}
        trueScale={tr("Radii to scale · 35 km reference crust · colors identify materials")}
      >
        <directionalLight position={[-3, 4, 4]} color="#fff4df" intensity={1.9} />
        <Planet
          real={trueScale}
          km={km}
          heat={heat}
          waves={waves}
          slice={slice}
          explode={explode}
          oblique={oblique}
        />
      </ScienceStudio>
      <ScienceReadout>
        <div className="flex flex-wrap justify-center gap-1 mb-1">
          <StudyButton
            aria-pressed={!heat && !waves}
            onClick={() => {
              setParam("thermal", 0);
              setParam("waves", 0);
              if (slice <= 0.05) setSlice(0.6);
            }}
          >
            {tr("Materials")}
          </StudyButton>
          <StudyButton
            aria-pressed={heat && !waves}
            onClick={() => {
              sample(km < 0 ? 1500 : km);
              setParam("thermal", 1);
            }}
          >
            {tr("Temperature")}
          </StudyButton>
          <StudyButton
            aria-pressed={waves}
            onClick={() => {
              open();
              setParam("waves", 1);
              setParam("thermal", 0);
              setSlice(1);
            }}
          >
            {es ? "Ondas P y S" : "P & S"}
          </StudyButton>
          <StudyButton
            aria-pressed={explode > 0.01}
            onClick={() => {
              setParam("waves", 0);
              setSlice(0.78);
              setExplode(explode > 0.01 ? 0 : 1);
            }}
          >
            {es ? "Separar capas" : "Separate layers"}
          </StudyButton>
        </div>
        {waves ? (
          <WaveTools />
        ) : (
          <>
            <div className="flex flex-wrap justify-center gap-1 mb-1">
              {names.map((name, i) => (
                <StudyButton
                  key={name}
                  aria-pressed={km >= 0 && reading.layer === i && explode <= 0.01}
                  onClick={() => sample(targets[i])}
                >
                  <span
                    className="inline-block size-2 rounded-full mr-1 border border-black/25"
                    style={{ background: palette[i] }}
                  />
                  {name}
                </StudyButton>
              ))}
            </div>
            {explode > 0.01 ? (
              tr("Reset layer spacing to compare depths.")
            ) : slice <= 0.05 ? (
              es ? (
                "Elige una capa para abrir el corte."
              ) : (
                "Choose a layer to open the section."
              )
            ) : (
              <label className="flex flex-wrap justify-center gap-x-2 items-center">
                {es ? "Profundidad" : "Depth"}{" "}
                <input
                  aria-label={es ? "Profundidad en km" : "Depth in km"}
                  type="range"
                  min={0}
                  max={R}
                  step={1}
                  className="w-32 accent-glacier"
                  value={Math.max(0, km)}
                  onChange={(e) => sample(e.target.valueAsNumber)}
                />
                {km < 0 ? (
                  es ? (
                    "Toca el corte para medir."
                  ) : (
                    "Tap the section to sample."
                  )
                ) : (
                  <span>
                    {reading.depth} km · ≈{reading.temp} °C · {state[reading.layer]}
                  </span>
                )}
              </label>
            )}
            {heat && (
              <span className="flex justify-center items-center gap-2 text-xs">
                15 °C{" "}
                <span
                  className="h-2 w-36 rounded-full"
                  style={{
                    background:
                      "linear-gradient(90deg,#182752,#57358c,#ae3059,#ef522b,#ffbb31,#fffac1)",
                  }}
                />
                ≈5,400 °C
              </span>
            )}
          </>
        )}
        <br />
        {tr(
          "Earth's radius is 6,371 km. The outer-core boundary lies 3,480 km from the center, and the inner core has a radius of 1,221 km.",
        )}{" "}
        {es
          ? "Las temperaturas son aproximadas. Los colores indican materiales o temperatura. La textura no representa corrientes medidas."
          : "Temperatures are approximate. Colors show material or temperature. Textures do not map measured currents."}
      </ScienceReadout>
    </>
  );
}
function WaveTools() {
  const es = useLang() === "es",
    tr = useT();
  const { params, t, setT, setParam, slice, explode, setSlice, setExplode } = useLabState(
    "params",
    "t",
    "setT",
    "setParam",
    "slice",
    "explode",
    "setSlice",
    "setExplode",
  );
  const oblique = params.oblique > 0,
    times = moments(oblique);
  const hidden = slice <= 0.05 || explode > 0.01;
  const jump = (time: number) => {
    setExplode(0);
    setSlice(1);
    setT(time);
  };
  return (
    <>
      <div className="flex flex-wrap justify-center gap-1">
        {[tr("Through mantle"), tr("P reaches core"), tr("S wave stops"), tr("P crosses core")].map(
          (name, i) => (
            <StudyButton
              key={name}
              aria-pressed={!hidden && Math.abs(t - times[i]) < 0.0001}
              onClick={() => jump(times[i])}
            >
              {name}
            </StudyButton>
          ),
        )}
        <StudyButton
          aria-pressed={oblique}
          onClick={() => {
            setParam("oblique", +!oblique);
            jump(0.5);
          }}
        >
          {es ? "Incidencia oblicua" : "Oblique incidence"}
        </StudyButton>
      </div>
      {hidden
        ? es
          ? "Elige una etapa para reunir las capas y abrir el corte."
          : "Pick a stage to align the layers and open the section."
        : es
          ? "P (azul) se refracta. S (ámbar) no atraviesa el núcleo externo líquido. Velocidades simplificadas."
          : "P (blue) refracts. Direct S (amber) cannot cross the liquid outer core. Speeds are simplified."}
    </>
  );
}
