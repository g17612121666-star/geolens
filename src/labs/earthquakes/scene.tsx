import { StudyButton } from "../shared/study-button";
import { useMemo } from "react";
import { Color } from "three";
import { Line } from "@react-three/drei";
import { useLabState } from "@/lib/store/lab-controls";
import { useLabTick } from "../tick";
import { waveExperiment } from "@/lib/seismic-science";
import { ScienceStudio, ScienceReadout } from "../shared/science-kit";
import { Buildings } from "../shared/hazard-parts";
import { settlement } from "../shared/hazard-utils";
import { Woodland } from "../shared/woodland";
import { useT, useLang } from "@/lib/i18n";
import { patch, range, type XYZ, type Ground } from "../shared/relief-geometry";
import { Skin } from "../shared/relief";
import { landscapeNoise as n, landscapeRandom as rand } from "../shared/landscape-noise";
import { ramp } from "../shared/shores";
import { terrain, river, R, record, sample } from "./valley";
const colors = ["#ff972d", "#32b6ff", "#bd51fc"];
const floor = -1.42;
function Basin({
  ground,
  scarp,
  t,
  depth,
  trueScale,
}: {
  ground: Ground;
  scarp: number;
  t: number;
  depth: number;
  trueScale: boolean;
}) {
  const { top, front, wall, town, trees, sizes } = useMemo(() => {
    const top = patch(342, 146, (u, v, c) => {
      const x = R * v * Math.cos(Math.PI * u),
        z = -R * v * Math.sin(Math.PI * u),
        h = ground(x, z);
      const f = n(7 * x, 7 * z),
        dist = Math.abs(x - river(z));
      c.set("#85a34c").lerp(
        new Color("#cfb35c"),
        rand(Math.floor((x + 0.13 * z) * 4) * 76 + Math.floor(z * 4)),
      );
      c.lerp(new Color("#254d31"), ramp((-z - 0.41) * 0.91 + f * 0.53));
      c.lerp(new Color("#837369"), ramp((-z - 1.4) * 0.94 + f * 0.47));
      c.lerp(new Color("#e0ded6"), ramp((-z - 2.36) * 1.33 + f * 0.41));
      if (dist < 0.13) c.set("#c5ac78");
      if (dist < 0.086) c.set("#2488a3");
      const flank = ground(x + 0.026, z) - h;
      c.multiplyScalar(
        (0.74 + 0.41 * n(42 * x, 42 * z)) * Math.max(0.59, Math.min(1.18, 0.94 + 5 * flank)),
      );
      return [x, h, z];
    });
    function rock(x: number, y: number, z: number, c: Color) {
      const f = n(x * 7, y * 12 + z * 3);
      const fault = x - scarp + y / Math.sqrt(3);
      const layer = y + 0.086 * Math.sin(x * 2 + z * 0.3) + (fault > 0 ? -0.103 : 0);
      c.set("#542e33").lerp(new Color("#c78f54"), 0.31 + 0.085 * Math.sin(layer * 19) + 0.18 * f);
      c.lerp(new Color("#352c43"), ramp((-y - 0.67) * 19));
      c.lerp(new Color("#2a1d24"), 0.78 * (1 - ramp(Math.abs(fault) * 22)));
      if (Math.abs(layer + 0.39) < 0.027) c.lerp(new Color("#ddb57f"), 0.69);
      if (Math.abs(fault) < 0.012) c.set("#271922");
      c.multiplyScalar(0.66 + 0.45 * n(x * 37 + z, y * 39));
    }
    const front = patch(320, 108, (u, v, c) => {
      const x = R * (2 * u - 1),
        y = floor + (ground(x, 0) - floor) * v;
      rock(x, y, 0, c);
      return [x, y, 0];
    });
    const wall = patch(210, 49, (u, v, c) => {
      const x = R * Math.cos(Math.PI * u),
        z = -R * Math.sin(Math.PI * u),
        y = floor + v * (ground(x, z) - floor);
      rock(x, y, z, c);
      return [x, y, z];
    });
    const town = settlement(
      0.83,
      -0.62,
      76,
      1.07,
      0.085,
      12,
      (x, z) =>
        z < -0.16 && z > -1.35 && Math.abs(x - scarp) > 0.094 && Math.abs(x - river(z)) > 0.19,
    );
    const trees: XYZ[] = [],
      sizes: number[] = [];
    for (let i = 0; i < 2300; i++) {
      const x = R * (rand(i) * 2 - 1),
        z = -R * rand(i + 4000);
      if (
        Math.hypot(x, z) > R - 0.05 ||
        Math.abs(x - river(z)) < 0.131 ||
        z < -2.63 ||
        z > -0.13 ||
        Math.hypot(x - 0.8, z + 0.57) < 1.18 ||
        n(x * 3, z * 3) < 0.43
      )
        continue;
      trees.push([x, ground(x, z), z]);
      sizes.push(0.021 + 0.045 * rand(i + 341));
    }
    return { top, front, wall, town, trees, sizes };
  }, [ground, scarp]);
  return (
    <>
      <Skin geometry={top} />
      <Skin geometry={wall} />
      <Skin geometry={front} water />
      <Woodland trees={trees} sizes={sizes} />
      <Buildings
        items={town}
        ground={ground}
        revision={t}
        motion={(x, z) => {
          const y = trueScale ? 0 : sample(t, record(depth, 50 * Math.hypot(x, z)));
          return [0.028 * y, 0.12 * y, 0.18 * y];
        }}
      />
    </>
  );
}
function Front({
  radius,
  color,
  ground,
  d,
  surface,
}: {
  radius: number;
  color: string;
  ground: Ground;
  d: number;
  surface: number;
}) {
  // Clip at the free surface and base using the physical radius, then drape
  // the intersection over the teaching relief.
  const alpha = Math.asin(Math.min(1, d / radius)),
    beta = Math.asin(Math.min(1, (-floor - d) / radius));
  const span = radius > R ? Math.acos(R / radius) : 0;
  return (
    <group userData={{ noFit: true }}>
      {surface > 0 && surface < R && (
        <Line
          points={range(165).map((u): XYZ => {
            const x = surface * Math.cos(u * Math.PI),
              z = -surface * Math.sin(u * Math.PI);
            return [x, ground(x, z) + 0.026, z];
          })}
          color={color}
          lineWidth={2.7}
          dashed={color === colors[1]}
          dashSize={0.103}
          gapSize={0.051}
        />
      )}
      {[-1, 1].map((side) =>
        [-1, 1].map((dir) => {
          const end = dir === 1 ? alpha : beta;
          if (end <= span) return null;
          return (
            <Line
              key={dir + side * 3}
              color={color}
              lineWidth={2.7}
              dashed={color === colors[1]}
              dashSize={0.103}
              gapSize={0.051}
              points={range(110).map((u): XYZ => {
                const a = span + (end - span) * u,
                  x = side * radius * Math.cos(a),
                  y = -d + dir * radius * Math.sin(a);
                return [x, y + ground(x, 0) * ramp(1 + y / d), 0.019];
              })}
            />
          );
        }),
      )}
    </group>
  );
}
function Monitor({ times, t, es }: { times: number[]; t: number; es: boolean }) {
  const points = range(700)
    .map((u) =>
      [300 * u, 24 - 20 * sample(u * 30, times)].map((value) => value.toFixed(3)).join(","),
    )
    .join(" ");
  return (
    <svg
      viewBox="0 0 300 48"
      role="img"
      className="mx-auto h-16 w-full max-w-lg"
      aria-label={es ? "Sismograma simulado" : "Simulated station record"}
    >
      <rect width="300" height="48" fill="#122934" rx="4" />
      {range(16).map((u) => (
        <path key={u} d={`M${u * 300} 0v48`} stroke="#33525a" strokeWidth=".5" />
      ))}
      {times.map((time, i) => (
        <g key={i} fill={colors[i]}>
          <path d={`M${time * 10} 10v38`} stroke={colors[i]} strokeDasharray="2 2" />
          <text fontSize="8" x={time * 10} y={8}>
            {["P", "S", "L"][i]}
          </text>
        </g>
      ))}
      <svg width={Math.max(0.1, t * 10)} height={48} overflow="hidden">
        <polyline points={points} stroke="#f6edd6" fill="none" strokeWidth=".9" />
      </svg>
      <path d={`M${t * 10} 0v48`} stroke="#fae18d" />
    </svg>
  );
}
export default function Earthquakes() {
  const tr = useT(),
    es = useLang() === "es";
  const { t, params, trueScale, setT, setParam } = useLabState(
    "t",
    "params",
    "trueScale",
    "setT",
    "setParam",
  );
  useLabTick(1 / 45);
  const km = params.stationKm ?? 50;
  const seconds = 30 * t,
    depth = params.depth ?? 20,
    d = depth / 50,
    w = waveExperiment(seconds, depth, km);
  const scarp = -d / Math.sqrt(3),
    times = record(depth, km),
    rayKm = Math.hypot(depth, km),
    surfaceArrival = times[2];
  const ground = useMemo(
    () => (x: number, z: number) => terrain(x, z, scarp) * (trueScale ? 0.1 : 1),
    [scarp, trueScale],
  );
  const station = km / 50,
    h = ground(station, 0);
  const arrivals = times.map((time) => ({ time }));
  return (
    <>
      <ScienceStudio
        slug="earthquakes"
        camera={[0.48, 4.55, 7.8]}
        ground={false}
        scale={tr(
          "1 scene unit = 50 km · surface relief ×10 · ground motion hugely exaggerated · buildings not to scale",
        )}
        trueScale={tr(
          "Relief at true scale and ground motion hidden · P = 6 km/s · S = 3.5 km/s in a uniform solid",
        )}
      >
        <Basin ground={ground} scarp={scarp} t={seconds} depth={depth} trueScale={trueScale} />
        <Line
          points={[
            [0, -d, 0.035],
            [0, ground(0, 0), 0.035],
          ]}
          dashed
          dashSize={0.039}
          gapSize={0.025}
          color="#fff2cb"
          transparent
          opacity={0.66}
        />
        <Line
          points={[
            [0, -d, 0.04],
            [station, h, 0.04],
          ]}
          color="#f6ddbf"
          transparent
          opacity={0.64}
          lineWidth={1.3}
        />
        {[w.pRadius, w.sRadius, 0].map(
          (r, i) =>
            seconds > 0 && (
              <Front
                key={i}
                ground={ground}
                radius={i === 2 ? Infinity : r / 50}
                color={colors[i]}
                surface={[w.pSurfaceRadius, w.sSurfaceRadius, w.surfaceRadius][i] / 50}
                d={d}
              />
            ),
        )}
        {times.slice(0, 2).map((arrival, i) => {
          const u = Math.min(1, seconds / arrival);
          return (
            <mesh key={i} position={[station * u, -d + (d + h) * u, 0.063]}>
              <sphereGeometry args={[0.043]} />
              <meshBasicMaterial color={colors[i]} />
            </mesh>
          );
        })}
        <mesh position={[0, -d, 0.046]}>
          <sphereGeometry args={[0.072]} />
          <meshBasicMaterial color="#ff5131" />
        </mesh>
        <mesh position={[0, ground(0, 0) + 0.036, 0]} rotation-x={Math.PI / 2}>
          <torusGeometry args={[0.088, 0.018]} />
          <meshBasicMaterial color="#ff5039" />
        </mesh>
        <group position={[station, h, 0.065]}>
          <mesh position-y={0.035}>
            <cylinderGeometry args={[0.108, 0.132, 0.067, 12]} />
            <meshStandardMaterial color="#35404b" />
          </mesh>
          {times.map((time, i) => {
            const u = (seconds - time) / 1.65;
            return u >= 0 && u < 1 ? (
              <mesh position-y={0.285} key={i}>
                <ringGeometry args={[0.11 + u * 0.18, 0.135 + u * 0.18, 36]} />
                <meshBasicMaterial
                  color={colors[i]}
                  transparent
                  opacity={1 - u}
                  depthWrite={false}
                  side={2}
                />
              </mesh>
            ) : null;
          })}
          <mesh position-y={0.243}>
            <cylinderGeometry args={[0.095, 0.085, 0.045, 18]} />
            <meshStandardMaterial color="#142337" />
          </mesh>
          <mesh position-y={0.125}>
            <cylinderGeometry args={[0.024, 0.049, 0.26]} />
            <meshStandardMaterial color="#172a38" />
          </mesh>
          <mesh position-y={0.31}>
            <sphereGeometry args={[0.073, 20, 12]} />
            <meshBasicMaterial
              color={colors[times.filter((time) => seconds >= time).length - 1] ?? "#ffffff"}
            />
          </mesh>
        </group>
      </ScienceStudio>
      <ScienceReadout>
        <div className="flex flex-wrap gap-1 mb-2">
          {[20, 35, 50].map((x) => (
            <StudyButton key={x} aria-pressed={km === x} onClick={() => setParam("stationKm", x)}>
              {x} km
            </StudyButton>
          ))}
          {arrivals.map(({ time }, i) => (
            <StudyButton
              key={i}
              onClick={() => setT(time / 30)}
              aria-pressed={Math.abs(seconds - time) < 0.005}
            >
              {[tr("P arrival"), tr("S arrival"), tr("Surface arrival")][i]}
            </StudyButton>
          ))}
        </div>
        <div className="flex flex-wrap gap-3 justify-center items-center">
          {times.map((time, i) => (
            <span key={i} className="inline-flex items-center gap-1">
              <span
                aria-hidden
                style={{
                  width: 17,
                  borderTop: "3px " + (i === 1 ? "dashed " : "solid ") + colors[i],
                }}
              />
              {["P", "S", es ? "Superficie" : "Surface"][i]}{" "}
              {seconds >= time ? "✓" : (time - seconds).toFixed(1) + " s"}
            </span>
          ))}
        </div>
        <Monitor times={times} t={seconds} es={es} />
        {seconds.toFixed(1)} {"s  "}
        <span className="text-sandstone">
          {"P: "}
          {w.pRadius.toFixed(1)} {"km"}
        </span>{" "}
        {"  "}
        <span className="text-glacier">
          {"S: "}
          {w.sRadius.toFixed(1)} {"km"}
        </span>
        {". "}
        {tr(
          "The station is {ray} km from the focus. P arrives at {p} s, S at {s} s and the surface wave at {surface} s.",
          {
            ray: rayKm.toFixed(1),
            p: w.pArrival.toFixed(2),
            s: w.sArrival.toFixed(2),
            surface: surfaceArrival.toFixed(1),
          },
        )}{" "}
        <br />
        {tr(
          "Follow the orange and blue markers to the station. The rings show where the fronts reach the surface. Watch the buildings as the slower violet ring passes.",
        )}
      </ScienceReadout>
    </>
  );
}
