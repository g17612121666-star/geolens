import { useMemo, useState, useRef, useEffect } from "react";
import { Line } from "@react-three/drei";
import { Color, InstancedMesh, Object3D } from "three";
import { useLabControls, useLabState } from "@/lib/store/lab-controls";
import { useLabFrame, useLabTick } from "../tick";
import { ScienceStudio, ScienceReadout } from "../shared/science-kit";
import { StudyButton } from "../shared/study-button";
import { HabitatMesh, Skin, Drift, Channel } from "../shared/relief";
import { wild, patch, range, smooth, type XYZ } from "../shared/relief-geometry";
import { landscapeNoise as n } from "../shared/landscape-noise";
import { axis, span, bed, alpine, icePoint, markerPosition } from "./alpine";
import { ICE_HEAD, iceLength, ELA_SHARE } from "./geometry";
import RealYosemite from "./real-yosemite";
import { useT } from "@/lib/i18n";
const snow = new Color("#effaff"),
  stone = new Color("#766f69");
function mountain(x: number, z: number, y: number, c: Color) {
  const grain = n(11 * x, z * 12),
    v = y + 0.42 * grain + 0.14 * n(34 * x, z * 34);
  c.set("#849650")
    .lerp(stone, smooth(0.58, 1.11, v))
    .lerp(snow, smooth(1.49, 1.74, v));
}
function IceMarkers({ end }: { end: number }) {
  const ref = useRef<InstancedMesh>(null),
    obj = useMemo(() => new Object3D(), []);
  useLabFrame((t) => {
    const m = ref.current;
    if (!m) return;
    for (let i = 0; i < 12; i++) {
      const x = markerPosition(t, i);
      obj.position.set(...icePoint(x, ((i % 3) - 1) * 0.38, end));
      obj.position.y += 0.03;
      obj.scale.setScalar(0.038 * smooth(0, 0.14, end - x) * smooth(-2.71, -2.62, x));
      obj.updateMatrix();
      m.setMatrixAt(i, obj.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, 12]} frustumCulled={false}>
      <sphereGeometry args={[1, 12, 9]} />
      <meshBasicMaterial color="#ff6b0c" />
    </instancedMesh>
  );
}
function Valley({ end, ice }: { end: number; ice: boolean }) {
  const land = useMemo(
    () =>
      wild({
        height: alpine,
        paint: (x, z, h, c) => {
          mountain(x, z, h, c);
          if (Math.abs(z - axis(x)) < span(x) * 1.05) c.lerp(stone, 0.78);
        },
        plant: (x, z) => (alpine(x, z) < 0.95 && Math.abs(z - axis(x)) > span(x) * 1.13 ? 0.85 : 0),
        count: 3500,
      }),
    [],
  );
  const body = useMemo(
    () =>
      patch(240, 56, (u, v, c) => {
        const a = v * 2 - 1,
          x = ICE_HEAD + u * (end - ICE_HEAD);
        const p = icePoint(x, a, end);
        const crack = Math.pow(Math.max(0, Math.sin(42 * x + 2 * a * a + 3 * n(x * 15, a * 3))), 8);
        c.set("#86c6dc")
          .lerp(snow, 0.48 + 0.31 * (1 - u) + 0.16 * n(x * 8, a * 20))
          .lerp(new Color("#267697"), crack * (0.18 + 0.57 * smooth(-1.6, -0.8, x)));
        c.lerp(stone, smooth(0.79, 0.98, Math.abs(a) + 0.09 * n(x * 19, a * 18)));
        p[1] -= 0.42 * smooth(0.88, 1, Math.abs(a));
        return p;
      }),
    [end],
  );
  const stream = range(94).map((u): XYZ => {
    const x = (ice ? end - 0.12 : -2.82) * (1 - u) + 2.96 * u;
    return [x, bed(x) + 0.018, axis(x)];
  });
  const ela = ICE_HEAD + (end - ICE_HEAD) * ELA_SHARE;
  return (
    <>
      <HabitatMesh land={land} />
      <Channel path={stream} width={0.078} count={5} />
      {ice && (
        <>
          <Skin geometry={body} />
          <IceMarkers end={end} />
          <Line
            points={range(36).map((u) => {
              const p = icePoint(ela, (u - 0.5) * 1.64, end);
              p[1] += 0.018;
              return p;
            })}
            color="#175b77"
            lineWidth={2}
          />
          {end < 2.42 && (
            <Line
              points={range(50).map((u): XYZ => {
                const x = end + u * (2.45 - end);
                return [x, bed(x) + 0.11, axis(x)];
              })}
              color="#fda651"
              dashed
              dashSize={0.068}
              gapSize={0.038}
              lineWidth={3}
            />
          )}
        </>
      )}
    </>
  );
}
// Three scalloped basins radial to a pyramidal summit.
function Horn({ ice, extent }: { ice: boolean; extent: number }) {
  const rock = useMemo(
    () =>
      wild({
        length: 3,
        width: 3,
        height: (x, z) => {
          const r = Math.hypot(x, z),
            theta = Math.atan2(z, x),
            f = 0.5 + 0.5 * Math.cos(3 * theta);
          return (
            0.15 +
            Math.max(0, 2.22 - r * 1.02) *
              (0.82 + 0.23 * n(x * 5, z * 5)) *
              (1 - smooth(0.16, 0.96, r) * Math.pow(f, 0.58)) +
            0.28 * Math.exp(-((r - 1.65) ** 2) / 0.052) * f +
            0.07 * n(11 * x, 11 * z)
          );
        },
        paint: mountain,
        plant: (x, z) => (Math.hypot(x, z) > 2 ? 0.52 : 0),
      }),
    [],
  );
  const bowl = useMemo(
    () =>
      patch(76, 60, (u, v, c) => {
        const x = 0.49 + u * (ice ? 1.22 + extent * 0.43 : 1.1);
        c.set(ice ? "#8cc8df" : "#238ba4").lerp(snow, n(u * 19, v * 12) * 0.32 + 0.32 * (1 - u));
        return [
          x,
          ice ? 0.8 - 0.47 * u + 0.018 * n(u * 32, v * 7) : 0.324,
          1.42 * (v - 0.5) * Math.sqrt(4 * u * (1 - u)) * (1 - 0.4 * u + 0.24 * n(u * 8, v * 4)),
        ];
      }),
    [ice, extent],
  );
  useEffect(() => () => bowl.dispose(), [bowl]);
  return (
    <>
      <HabitatMesh land={rock} />
      {[0, 1, 2].map((i) => (
        <group key={i} rotation-y={(i * 2 * Math.PI) / 3}>
          <mesh geometry={bowl}>
            <meshStandardMaterial vertexColors />
          </mesh>
          {ice && (
            <Drift
              path={[
                [0.78, 0.76, 0],
                [1.06, 0.68, 0],
                [1.42, 0.52, 0],
              ]}
              color="#e86721"
              count={2}
            />
          )}
        </group>
      ))}
    </>
  );
}
export default function Glaciers() {
  const view = useLabControls((s) => s.params.view ?? 0);
  return view > 1.5 ? <RealYosemite /> : <Alps horn={view > 0.5} />;
}
function Alps({ horn }: { horn: boolean }) {
  const tr = useT(),
    { params, trueScale, setT, play, setParam } = useLabState(
      "params",
      "trueScale",
      "setT",
      "play",
      "setParam",
    );
  const [observe, setObserve] = useState(false);
  useLabTick(1 / 40);
  const ice = (params.ice ?? 1) > 0.5;
  useEffect(
    () =>
      useLabControls.subscribe((next, old) => {
        if (
          next.params.extent !== old.params.extent ||
          next.params.view !== old.params.view ||
          next.params.ice !== old.params.ice
        )
          setObserve(false);
      }),
    [],
  );
  const stage = useLabControls((s) => (observe && !horn && ice ? Math.round(s.t * 80) / 80 : 0));
  const extent = observe && !horn && ice ? 1 - stage : (params.extent ?? 0.5),
    length = iceLength(extent),
    end = ICE_HEAD + length;
  return (
    <>
      <ScienceStudio
        slug="glaciers"
        camera={horn ? [4, 6, 5] : [4.6, 6.4, 5.4]}
        fitKey={String(horn)}
        scale={tr("Alpine landscape · 1 km per unit · relief ×1.5 · illustrative ice motion")}
        trueScale={tr(
          "1 scene unit = 1 km · equal geometric scales · debris, cracks and vegetation enlarged",
        )}
      >
        <group scale={[1, trueScale ? 1 : 1.5, 1]}>
          {horn ? <Horn ice={ice} extent={extent} /> : <Valley ice={ice} end={end} />}
        </group>
      </ScienceStudio>
      <ScienceReadout>
        {horn ? (
          tr(
            "Three neighboring cirques leave arêtes between them and a horn in the center. Switch off Ice to see the bare rock and the tarns in the cirque floors.",
          )
        ) : !ice ? (
          tr("Turn on Ice to follow the orange markers.")
        ) : (
          <>
            <StudyButton
              aria-pressed={observe}
              onClick={() => {
                if (observe) {
                  setParam("extent", extent);
                  setObserve(false);
                } else {
                  setT(0);
                  setObserve(true);
                  play();
                }
              }}
            >
              {observe ? tr("Manual extent") : tr("Play retreat")}
            </StudyButton>{" "}
            {tr("Glacier length {length} km. Play always moves ice down-valley.", {
              length: length.toFixed(2),
            })}{" "}
            {tr("Retreat {m} m", { m: Math.round((iceLength(1) - length) * 1000) })}
          </>
        )}
        {!horn && ice && <br />}
        {!horn &&
          ice &&
          tr(
            "The blue line separates accumulation and ablation. The dashed gold line measures retreat along the valley axis.",
          )}
      </ScienceReadout>
    </>
  );
}
