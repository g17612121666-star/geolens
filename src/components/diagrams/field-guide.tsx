import { TexturePoint, TextureSliders } from "./texture-point";
import { useEffect, useRef, useState } from "react";
import { useT } from "@/lib/i18n";
import { useLabControls } from "@/lib/store/lab-controls";
import { usePrefersReducedMotion } from "@/hooks/use-media";
import { plates } from "./field-plates";
import "./field-guide.css";

const base = "/field-guides/";
const hops = ["M 206 103 Q 187 38 122 41", "M 119 103 Q 111 61 76 59", "M 159 105 Q 131 52 12 107"];

function Tracer({ path, active }: { path: string; active: boolean }) {
  return (
    <>
      <path
        d={path}
        stroke="#102729"
        strokeWidth="4"
        vectorEffect="non-scaling-stroke"
        fill="none"
        opacity=".6"
      />
      <path
        d={path}
        stroke="#ffcf6e"
        strokeWidth="2"
        vectorEffect="non-scaling-stroke"
        fill="none"
      />
      {active && (
        <circle
          r="1.2%"
          fill="#ffeb99"
          stroke="#19302e"
          strokeWidth="1.5"
          vectorEffect="non-scaling-stroke"
        >
          <animateMotion dur="2.4s" repeatCount="indefinite" path={path} />
        </circle>
      )}
    </>
  );
}

export default function FieldGuide({
  slug,
  onShowModel,
}: {
  slug: string;
  onShowModel?: () => void;
}) {
  const tr = useT(),
    plate = plates[slug],
    stops = plate.stops;
  const modelStop = useLabControls(({ params }) => {
    if (slug === "drainage-basin")
      return stops.findIndex((s) => s.params.feature === params.feature);
    if (slug === "rivers") return stops.findIndex((s) => s.params.bendStep === params.bendStep);
    if (slug === "enso") return params.enso > 0.3 ? 1 : params.enso < -0.3 ? 2 : 0;
    if (slug === "water-cycle")
      return stops.findIndex((s) => s.params.transfer === params.transfer);
    if (slug === "groundwater") return params.confined > 0.5 ? (params.head === 37 ? 2 : 1) : 0;
    return -1;
  });
  const [lastStop, remember] = useState(modelStop);
  const [index, select] = useState(Math.max(0, modelStop)),
    [playing, play] = useState(false),
    [zoom, focus] = useState(slug === "water-cycle");
  const dialog = useRef<HTMLDialogElement>(null);
  const reduced = usePrefersReducedMotion();
  const step = stops[index],
    fold = slug === "folds-faults",
    river = slug === "rivers",
    dune = slug === "aeolian",
    map = slug === "climate-types",
    cycle = slug === "water-cycle";
  const scale = cycle ? 3.4 : map ? 2.8 : 1.65;
  // Center the selected feature without panning outside the printed sheet.
  const origin = (n: number) =>
    cycle ? Math.max(0, Math.min(100, (scale * n - 50) / (scale - 1))) : n;
  const quiz = useLabControls((s) => map && s.params.climateRound >= 0);
  const active = playing && !reduced && !quiz;
  useEffect(() => {
    if (!playing || quiz) return;
    const id = window.setTimeout(() => {
      if (index === stops.length - 1) play(false);
      else select(index + 1);
    }, 4800);
    return () => clearTimeout(id);
  }, [index, playing, quiz, stops.length]);
  if (lastStop !== modelStop) {
    remember(modelStop);
    if (modelStop >= 0) {
      select(modelStop);
      play(false);
    }
  }
  function pick(i: number) {
    select(i);
    play(false);
    if (slug === "drainage-basin" || river) applyStep(stops[i]);
  }
  function applyStep(step: (typeof stops)[number]) {
    const state = useLabControls.getState();
    play(false);
    if (fold) state.setT(0.9);
    if (step.time !== undefined) state.setT(step.time);
    if (step.slice !== undefined) state.setSlice(step.slice);
    if (step.explode !== undefined) state.setExplode(step.explode);
    for (const [key, value] of Object.entries(step.params)) state.setParam(key, value);
  }
  function show() {
    applyStep(step);
    dialog.current?.close();
    onShowModel?.();
  }
  if (quiz)
    return (
      <p className="text-mist">
        {tr("Return to the map after the exercise to compare all five cities.")}
      </p>
    );
  const file = step.frame ?? plate.file;
  const [width, height] = step.frameSize ?? [plate.width, plate.height];
  const photo = file.startsWith("/photos/verified/");
  function content(large: boolean) {
    return (
      <>
        <div className="flex items-center justify-between gap-2 mb-3">
          <strong className="text-chalk leading-5">{tr(plate.title)}</strong>
          <button
            type="button"
            onClick={() => (large ? dialog.current?.close() : dialog.current?.showModal())}
          >
            {large ? tr("Close") : tr("Expand")}
          </button>
        </div>
        <div className="plate-mat">
          <div
            className={
              photo
                ? "flex aspect-[4/3] items-center justify-center overflow-hidden bg-void"
                : "overflow-hidden"
            }
          >
            <div
              className="relative plate-detail"
              style={{
                width: photo ? Math.min(100, (75 * width) / height) + "%" : undefined,
                transformOrigin: origin(step.x) + "% " + origin(step.y) + "%",
                transform: zoom ? "scale(" + scale + ")" : "scale(1)",
              }}
            >
              <img
                className="block w-full"
                src={photo ? file : base + file}
                width={width}
                height={height}
                alt={step.frame ? tr(step.name) : tr(plate.title)}
              />
              {fold && (
                <img
                  src={base + "eroded.png"}
                  alt={tr("The same beds after erosion")}
                  className="absolute inset-0 h-full w-full transition-opacity duration-700 motion-reduce:transition-none"
                  style={{ opacity: index === 0 ? 0 : 1 }}
                />
              )}
              {step.trace && (
                <svg
                  key={index}
                  aria-hidden="true"
                  className="absolute inset-0 w-full h-full"
                  viewBox={"0 0 " + width + " " + height}
                >
                  <Tracer path={step.trace} active={active} />
                </svg>
              )}
              {slug === "soil-texture" && <TexturePoint />}
              {!dune &&
                slug !== "soil-texture" &&
                stops.map((stop, i) =>
                  (fold || zoom || step.frame) && i !== index ? null : (
                    <button
                      key={i}
                      type="button"
                      aria-pressed={index === i}
                      aria-label={tr("Inspect {place}", { place: tr(stop.name) })}
                      className="plate-target"
                      style={{
                        left: stop.x + "%",
                        top: stop.y + "%",
                        scale: zoom ? String(1 / scale) : "1",
                        transformOrigin: "0 0",
                      }}
                      onClick={() => pick(i)}
                    />
                  ),
                )}
            </div>
          </div>
          {river && (
            <div
              className="flex justify-evenly items-center bg-[#dee8e6] py-1"
              aria-label={tr("Stages of a cutoff")}
            >
              {[322, 450, 590].map((y, i) => (
                <button
                  key={y}
                  type="button"
                  className="plate-frame"
                  aria-label={tr("Inspect stage {n}", { n: i + 1 })}
                  aria-pressed={index === i}
                  onClick={() => pick(i)}
                >
                  <svg viewBox={"0 " + (y - 47) + " 250 115"}>
                    <image href={base + "meander.png"} width={250} height={677} />
                  </svg>
                </button>
              ))}
            </div>
          )}
          {dune && (
            <svg
              className="w-full bg-[#e6ebe4]"
              viewBox="0 0 337 129"
              role="img"
              aria-label={tr("Sand grains moving from right to left")}
            >
              <image
                href={base + "saltation.png"}
                width={337}
                height={129}
                style={{ mixBlendMode: "multiply" }}
              />
              <Tracer key={index} path={hops[index]} active={active} />
            </svg>
          )}
        </div>
        <div className="flex gap-1 flex-wrap mt-3">
          {stops.map((s, i) => (
            <button type="button" key={i} aria-pressed={index === i} onClick={() => pick(i)}>
              {tr(s.name)}
            </button>
          ))}
        </div>
        <p className="my-3 leading-5 text-chalk/90" aria-live={playing ? "off" : "polite"}>
          {tr(step.note)}
        </p>
        <div className="flex flex-wrap gap-1">
          <button
            type="button"
            aria-pressed={playing}
            onClick={() => {
              if (!playing && index === stops.length - 1) select(0);
              play(!playing);
            }}
          >
            {playing ? tr("Pause") : tr("Play diagram")}
          </button>
          <button type="button" aria-pressed={zoom} onClick={() => focus(!zoom)}>
            {zoom ? tr("Full view") : tr("Zoom in")}
          </button>
          <button type="button" onClick={show}>
            {tr("Show in 3D")}
          </button>
        </div>
        {slug === "soil-texture" && <TextureSliders />}
        <details className="mt-3 text-xs leading-5 text-mist">
          <summary className="cursor-pointer">{tr("Illustrations and licenses")}</summary>
          {plate.credits.map(([author, url, license, terms]) => (
            <p key={url + author}>
              <a target="_blank" rel="noreferrer" href={url}>
                {author}
              </a>{" "}
              <a target="_blank" rel="noreferrer" href={terms}>
                {license}
              </a>
            </p>
          ))}
          <p>
            {tr(
              "Geolens added highlights, framing and motion. Each adapted figure keeps its original license.",
            )}
          </p>
        </details>
      </>
    );
  }
  return (
    <section className="field-guide" data-plate={slug} aria-label={tr(plate.title)}>
      {content(false)}
      <dialog
        ref={dialog}
        className="m-auto rounded-2xl border border-white/15 bg-basalt p-5 text-chalk backdrop:bg-black/80"
        aria-label={tr(plate.title)}
      >
        {content(true)}
      </dialog>
    </section>
  );
}
