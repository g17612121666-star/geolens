import { useEffect } from "react";
import { useLabControls, useLabState } from "@/lib/store/lab-controls";
import { soilFractions, soilTexture } from "@/lib/soil-science";
import { ScienceStudio, ScienceReadout } from "../shared/science-kit";
import { StudyButton } from "../shared/study-button";
import { useLang, useT } from "@/lib/i18n";
import { useLabTick } from "../tick";
import { Bench } from "./bench";
import { checkpoints } from "./settling";

const mixes = [
  [85, 5],
  [40, 20],
  [10, 10],
  [20, 60],
];
function SamplingTimes() {
  const es = useLang() === "es";
  const { t, setT, playing, toggle } = useLabState("t", "setT", "playing", "toggle");
  const marks = es ? ["Agitar", "1 min", "2 h", "48 h"] : ["Shake", "1 min", "2 h", "48 h"];
  return (
    <div className="flex flex-wrap justify-center gap-1">
      <StudyButton
        aria-pressed={playing}
        onClick={toggle}
        aria-label={
          es
            ? playing
              ? "Pausar sedimentación"
              : "Iniciar sedimentación"
            : playing
              ? "Pause settling"
              : "Start settling"
        }
      >
        {playing ? "Ⅱ" : "▶"}
      </StudyButton>
      {checkpoints.map((time, i) => (
        <StudyButton
          key={time}
          aria-pressed={t >= time && t < (checkpoints[i + 1] ?? 2)}
          onClick={() => setT(time)}
        >
          {marks[i]}
        </StudyButton>
      ))}
    </div>
  );
}
export default function SoilTexture() {
  const tr = useT(),
    es = useLang() === "es";
  const { params, setParam } = useLabState("params", "setParam");
  const { sand, silt, clay } = soilFractions(params.sand ?? 40, params.clay ?? 20);
  useLabTick(1 / 18);
  // Hold the settled specimen for inspection. Explicit replay starts a fresh trial.
  useEffect(
    () =>
      useLabControls.subscribe((s, prev) => {
        if (s.playing && prev.playing && s.t < prev.t) s.setT(1);
        else if (s.playing && !prev.playing && s.t >= checkpoints[3]) {
          s.setT(0);
          s.play();
        }
      }),
    [],
  );
  function choose(a: number, b: number) {
    setParam("clay", 0);
    setParam("sand", a);
    setParam("clay", b);
  }
  return (
    <>
      <ScienceStudio
        slug="soil-texture"
        camera={[0.34, 1.3, 9.6]}
        scale={
          es
            ? "Altura del frasco 18,7 cm · partículas ampliadas y tiempo comprimido"
            : "Jar height 18.7 cm · enlarged grains and compressed time"
        }
        trueScale={
          es
            ? "Frasco de 18,7 cm · partículas ampliadas ocultas · capas esquemáticas"
            : "18.7 cm jar · enlarged particles hidden · schematic layers"
        }
      >
        <Bench sand={sand} clay={clay} choose={choose} />
      </ScienceStudio>
      <ScienceReadout>
        <div className="mb-1 flex flex-wrap items-center justify-center gap-1 [&>button]:px-1.5 sm:[&>button]:px-3">
          {[tr("Sandy mix"), tr("Loam mix"), tr("Silty mix"), tr("Clay-rich mix")].map(
            (label, i) => (
              <StudyButton
                key={label}
                aria-pressed={sand === mixes[i][0] && clay === mixes[i][1]}
                onClick={() => choose(mixes[i][0], mixes[i][1])}
              >
                {label}
              </StudyButton>
            ),
          )}
        </div>
        <SamplingTimes />
        <strong>{tr(soilTexture(sand, clay))}</strong> ·{" "}
        {tr("{sand}% sand + {silt}% silt + {clay}% clay = 100%", {
          sand: sand.toFixed(0),
          silt: silt.toFixed(0),
          clay: clay.toFixed(0),
        })}
        <br />
        <div>
          {es
            ? "Toca el triángulo para cambiar la muestra. Primero se deposita la arena, luego el limo y por último la arcilla."
            : "Tap the triangle to change the sample. Sand settles first, then silt, then clay."}
        </div>
        {es
          ? "El tiempo está comprimido. El espesor representa la fracción en masa de forma idealizada. En un frasco real la compactación altera la lectura."
          : "Time is compressed. Layer thickness represents mass share in this idealized model. Packing affects real jar readings."}{" "}
        USDA · {es ? "arena" : "sand"} 0.05–2 mm · {es ? "limo" : "silt"} 0.002–0.05 mm ·{" "}
        {es ? "arcilla" : "clay"} &lt;0.002 mm.{" "}
        <a
          href="https://hgic.clemson.edu/factsheet/soil-texture-analysis-the-jar-test/"
          className="underline"
        >
          Clemson Extension
        </a>{" "}
        ·{" "}
        <a className="underline" href="/models/scientific/soil-jar.txt">
          {es ? "Frasco adaptado de NVIDIA" : "Jar adapted from NVIDIA"} · CC BY 4.0
        </a>{" "}
        ·{" "}
        <a
          className="underline"
          href="https://opentextbc.ca/geology/chapter/5-4-weathering-and-the-formation-of-soil/"
        >
          USDA
        </a>
      </ScienceReadout>
    </>
  );
}
