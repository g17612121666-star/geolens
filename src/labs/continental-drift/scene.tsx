import { useEffect, useState, useMemo, useRef } from "react";
import { Line } from "@react-three/drei";
import * as T from "three";
import { useLabControls, useLabState } from "@/lib/store/lab-controls";
import { useLabTick, useLabFrame } from "../tick";
import { useLang, useT } from "@/lib/i18n";
import { ScienceStudio, ScienceReadout } from "../shared/science-kit";
import { StudyButton } from "../shared/study-button";
import { Atmosphere } from "@/components/globe/earth";
import fossils from "./fossil-sites.json";
import { step, unit, measure } from "./evidence";

const colors = ["#49ffe1", "#c1ff49", "#ffae36", "#ff638a"];
const pairs = [
  [0, 2],
  [0, 2],
  [0, 1],
  [0, 1],
];
function survey(index: number, kind: number) {
  const taxon = fossils.taxa[kind];
  const [a, b] = pairs[kind].map((i) => taxon.sites[i].positions[index]);
  return measure(a, b);
}
const radius = 1.42;
// Only keep the two displayed epochs in GPU memory. Closing decoded bitmaps
// is important on phones when stepping through all 26 original 4K maps.
function useEpoch(index: number) {
  const [frame, setFrame] = useState<{ index: number; map: T.Texture<ImageBitmap> } | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, retry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      const url = index
        ? "/geo/reconstruction/paleo-" + index * 10 + ".webp"
        : "/textures/earth-day.webp";
      const response = await fetch(url, { signal: controller.signal });
      if (!response.ok) throw Error(String(response.status));
      const image = await createImageBitmap(await response.blob(), {
        resizeWidth: 1536,
        resizeHeight: 768,
        imageOrientation: "flipY",
        resizeQuality: "high",
      });
      if (controller.signal.aborted) {
        image.close();
        return;
      }
      const map = new T.Texture<ImageBitmap>(image);
      map.colorSpace = T.SRGBColorSpace;
      map.needsUpdate = true;
      setFrame({ index, map });
    }
    setFailed(false);
    load().catch(() => {
      if (!controller.signal.aborted) setFailed(true);
    });
    return () => controller.abort();
  }, [index, attempt]);
  useEffect(
    () => () => {
      if (frame) {
        frame.map.dispose();
        frame.map.image.close();
      }
    },
    [frame],
  );
  return { frame, failed, retry: () => retry((x) => x + 1) };
}
function Pulse({ points }: { points: T.Vector3[] }) {
  const marker = useRef<T.Mesh>(null);
  useLabFrame((t) => {
    if (marker.current)
      marker.current.position
        .copy(points[Math.floor(t * 64) % 64])
        .lerp(points[(Math.floor(t * 64) % 64) + 1], (t * 64) % 1);
  });
  return (
    <mesh ref={marker} position={points[0]}>
      <sphereGeometry args={[0.028, 12, 10]} />
      <meshBasicMaterial color="#fffbc5" />
    </mesh>
  );
}
type Frame = NonNullable<ReturnType<typeof useEpoch>["frame"]>;
function World({ frame, kind, show, x }: { frame: Frame; kind: number; show: boolean; x: number }) {
  const { map, index } = frame;
  const { rotation, path } = useMemo(() => {
    const result = survey(index, show ? kind : 0);
    const mid = result.arc[32];
    const center = show
      ? mid
      : mid.clone().lerp(unit(fossils.taxa[1].sites[1].positions[index]), 0.36).normalize();
    const lon = Math.atan2(center.x, center.z);
    const rotation = new T.Quaternion().setFromEuler(
      new T.Euler(Math.asin(center.y), -lon, 0, "XYZ"),
    );
    rotation.premultiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), -x * 0.11));
    return { rotation, path: result.arc.map((p) => p.clone().multiplyScalar(radius + 0.025)) };
  }, [index, kind, show, x]);
  return (
    <group position={[x, 0, 0]} quaternion={rotation}>
      <mesh rotation={[0, Math.PI / 2, 0]}>
        <sphereGeometry args={[radius, 156, 96]} />
        <meshStandardMaterial
          map={map}
          emissiveMap={map}
          emissive="#ffffff"
          emissiveIntensity={0.53}
          roughness={0.94}
          bumpMap={map}
          bumpScale={0.007}
        />
      </mesh>
      <Atmosphere radius={radius + 0.049} />
      {show && (
        <>
          <Line
            points={path}
            color="#fff4ac"
            lineWidth={2}
            dashed
            dashSize={0.044}
            gapSize={0.021}
          />
          <Pulse points={path} />
          {fossils.taxa[kind].sites.map((site, i) => {
            const p = unit(site.positions[index]);
            const active = pairs[kind].includes(i);
            return (
              <group
                key={site.label}
                position={p.clone().multiplyScalar(radius + 0.016)}
                quaternion={new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), p)}
              >
                <mesh>
                  <sphereGeometry args={[0.032, 16, 12]} />
                  <meshBasicMaterial color={colors[kind]} />
                </mesh>
                {active && (
                  <mesh>
                    <torusGeometry args={[0.057, 0.011, 8, 28]} />
                    <meshBasicMaterial color="#fffbdc" />
                  </mesh>
                )}
              </group>
            );
          })}
        </>
      )}
    </group>
  );
}
export default function ContinentalDrift() {
  const tr = useT(),
    es = useLang() === "es";
  const { params, setParam, playing, play, pause } = useLabState(
    "params",
    "setParam",
    "playing",
    "play",
    "pause",
  );
  const index = step(params.ageMa ?? 200),
    reference = params.anchor === 250 ? 25 : 0;
  const kind = Math.min(3, Math.max(0, Math.round(params.taxon ?? 0))),
    show = params.fossils > 0.5;
  const left = useEpoch(index),
    right = useEpoch(reference);
  const current = left.frame?.index ?? index,
    anchor = right.frame?.index ?? reference;
  const busy = left.frame?.index !== index || right.frame?.index !== reference;
  const distance = survey(current, kind).km,
    base = survey(anchor, kind).km;
  useLabTick(1 / 5);
  useEffect(() => {
    if (!playing || busy) return;
    if (index === 0) {
      pause();
      return;
    }
    const timer = setTimeout(
      () => setParam("ageMa", (index - 1) * 10),
      1100 / useLabControls.getState().speed,
    );
    return () => clearTimeout(timer);
  }, [busy, index, playing, pause, setParam]);
  const age = (i: number) => (i ? i * 10 + " Ma" : tr("Today"));
  const choose = (i: number) => {
    pause();
    setParam("ageMa", i * 10);
  };
  return (
    <>
      <ScienceStudio
        slug="continental-drift"
        camera={[0, 0, 8]}
        space
        scale={tr(
          "GPlates MULLER2019 · 10 Ma snapshots · modern coastlines moved back in time · land relief and colors illustrative",
        )}
        trueScale={tr("Globe to scale · positions shown only at reconstructed 10 Ma steps")}
      >
        {left.frame && <World x={-1.58} frame={left.frame} kind={kind} show={show} />}
        {right.frame && <World x={1.58} frame={right.frame} kind={kind} show={show} />}
      </ScienceStudio>
      <ScienceReadout>
        <div className="grid grid-cols-2 text-center font-bold">
          {[current, anchor].map((s, i) => (
            <span key={i}>
              {age(s)}
              {show && " · " + (i ? base : distance) + " km"}
            </span>
          ))}
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2 my-1">
          {left.failed || right.failed ? (
            <StudyButton
              onClick={() => {
                left.retry();
                right.retry();
              }}
            >
              {es ? "Reintentar" : "Retry"}
            </StudyButton>
          ) : (
            busy && <span>{es ? "Cargando…" : "Loading…"}</span>
          )}
          <StudyButton
            aria-pressed={playing}
            onClick={() => {
              if (playing) pause();
              else {
                if (!index) setParam("ageMa", 250);
                play();
              }
            }}
          >
            {playing ? tr("Pause") : es ? "Separación" : "Play breakup"}
          </StudyButton>
          {[25, 20, 12, 7, 0].map((i) => (
            <StudyButton key={i} aria-pressed={index === i} onClick={() => choose(i)}>
              {age(i)}
            </StudyButton>
          ))}
          <StudyButton
            aria-pressed={reference === 25}
            onClick={() => setParam("anchor", reference ? 0 : 250)}
          >
            {es ? "Fijar Pangea" : "Pin Pangaea"}
          </StudyButton>
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          {fossils.taxa.map((taxon, i) => (
            <StudyButton
              key={taxon.key}
              aria-pressed={show && i === kind}
              onClick={() => {
                setParam("taxon", i);
                setParam("fossils", +(i !== kind || !show));
              }}
            >
              {taxon.name}
            </StudyButton>
          ))}
        </div>
        {show ? (
          <p>
            {tr(fossils.taxa[kind].kind)} ·{" "}
            {pairs[kind].map((i) => fossils.taxa[kind].sites[i].label).join(" ↔ ")} ·{" "}
            {es ? "Diferencia" : "Difference"} {Math.abs(distance - base)} km
          </p>
        ) : (
          <p>
            {es
              ? "Elige un fósil para comparar las mismas dos localidades. A la izquierda cambia la edad y a la derecha queda la referencia."
              : "Select a fossil to measure between the same two sites. Change the age on the left and keep a reference on the right."}
          </p>
        )}
        {tr(
          "The reconstruction moves modern coastlines; ancient shorelines also changed with sea level and landscape development.",
        )}
      </ScienceReadout>
    </>
  );
}
