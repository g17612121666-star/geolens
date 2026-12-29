import { useMemo, useRef } from "react";
import * as T from "three";
import { Line } from "@react-three/drei";
import { useLabState } from "@/lib/store/lab-controls";
import { mountainParcel } from "@/lib/atmosphere-science";
import { useLabTick, useLabFrame } from "../tick";
import { useT } from "@/lib/i18n";
import { CloudVolume } from "../atmosphere-layers/weather-volumes";
import { StudyButton } from "../shared/study-button";
import { ScienceStudio, ScienceReadout } from "../shared/science-kit";
import { HabitatMesh } from "../shared/relief";
import { wild, smooth, range, type XYZ } from "../shared/relief-geometry";
import { landscapeRandom as random, landscapeNoise as n } from "../shared/landscape-noise";
import { climate } from "./terrain";
import { crossSection, mountainRange } from "./range";
function Showers({ height, start, freezing }: { height: number; start: number; freezing: number }) {
  const drops = useRef<T.InstancedMesh>(null);
  const seeds = useMemo(
    () =>
      range(760).map((_, i) => {
        const x = start * (0.1 + 0.9 * random(i)),
          z = -0.63 + random(i + 901) * 1.19;
        const from = height * crossSection(x) + 0.3;
        return { x, z, from, to: height * mountainRange(x, z), offset: random(i + 1761) };
      }),
    [start, height],
  );
  const obj = useMemo(() => new T.Object3D(), []);
  useLabFrame((t) => {
    const m = drops.current;
    if (!m) return;
    seeds.forEach(({ x, z, from, to, offset }, i) => {
      const u = (12 * t + offset) % 1,
        y = from + (to - from) * u,
        snow = y > freezing;
      obj.position.set(x - 0.07 * (1 - u), y, z);
      obj.rotation.z = 0.14;
      obj.scale
        .set(snow ? 0.012 : 0.005, snow ? 0.013 : 0.049, snow ? 0.012 : 0.005)
        .multiplyScalar(from > to + 0.1 ? Math.sin(Math.PI * u) : 0);
      obj.updateMatrix();
      m.setMatrixAt(i, obj.matrix);
      m.setColorAt(i, new T.Color(snow ? "#ffffff" : "#249bd4"));
    });
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  });
  return (
    <instancedMesh ref={drops} args={[undefined, undefined, seeds.length]} frustumCulled={false}>
      <boxGeometry args={[1, 2, 1]} />
      <meshBasicMaterial transparent opacity={0.77} />
    </instancedMesh>
  );
}
export default function Parcel() {
  const tr = useT(),
    { params, t, trueScale, setParam } = useLabState("params", "t", "trueScale", "setParam");
  useLabTick(1 / 28);
  const crest = params.ridge ?? 2100,
    humidity = (params.wind ?? 70) / 100,
    f = trueScale ? 1 : 2.5,
    height = (crest * f) / 3000;
  const zones = useMemo(() => climate(crest, humidity), [crest, humidity]);
  const downstream = mountainParcel(0, crest, humidity, true);
  const x = t * 6 - 3,
    metres = crossSection(x) * crest,
    parcel = mountainParcel(metres, crest, humidity, x > 0);
  const start =
    -3 *
    Math.sqrt(
      -Math.log(Math.min(1, (zones.lcl / crest) * (1 - Math.exp(-4.9)) + Math.exp(-4.9))) / 4.9,
    );
  const { land, path, colors } = useMemo(() => {
    const dry = new T.Color("#d39b55"),
      rock = new T.Color("#766f65"),
      snow = new T.Color("#f3faff");
    const land = wild({
      height: (x, z) => mountainRange(x, z) * height,
      paint: (x, z, y, c) => {
        const arid = zones.dryness * smooth(-0.12, 0.74, x);
        c.set("#779548")
          .lerp(dry, arid)
          .lerp(rock, smooth(0.49, 1, y / height + 0.27 * n(x * 8, z * 7)));
        if (zones.snowline < Infinity)
          c.lerp(
            snow,
            smooth(
              zones.snowline - 80,
              zones.snowline + 65,
              (3000 * y) / f + 120 * n(x * 12, z * 13),
            ),
          );
      },
      plant: (x, z) =>
        Math.abs(z) > 0.12 && mountainRange(x, z) * crest < zones.treeline
          ? x < 0
            ? 0.95
            : 0.67 * (1 - zones.dryness)
          : 0.0,
      count: 3800,
      size: 0.06,
    });
    const colors: T.Color[] = [];
    const path = range(145).map((u): XYZ => {
      const x = 6 * u - 3,
        h = crossSection(x),
        temp = mountainParcel(h * crest, crest, humidity, x > 0).temperature;
      colors.push(new T.Color("#2283ce").lerp(new T.Color("#f18428"), smooth(3, 20, temp)));
      return [x, h * height + 0.168, 0];
    });
    return { land, path, colors };
  }, [height, crest, f, humidity, zones]);
  return (
    <>
      <ScienceStudio
        slug="rain-shadow"
        camera={[1.3, 3.55, 7.2]}
        scale={tr(
          "The ridge is 2.5 times taller here. Cooling rates are fixed. Trees and clouds are enlarged",
        )}
        trueScale={tr(
          "One unit represents 3 km in every direction. The marker, plants and clouds are enlarged",
        )}
      >
        <HabitatMesh land={land} />
        <Line
          points={path}
          vertexColors={colors}
          lineWidth={3}
          dashed
          dashSize={0.084}
          gapSize={0.035}
        />
        <mesh position={[x, (metres * f) / 3000 + 0.168, 0]}>
          <sphereGeometry args={[0.085, 20, 14]} />
          <meshStandardMaterial
            color={colors[Math.round(t * 144)]}
            emissive={colors[Math.round(t * 144)]}
            emissiveIntensity={0.36}
          />
        </mesh>
        {zones.cloud && (
          <>
            {[0.88, 0.59, 0.34, 0.12].map((a, i) => (
              <CloudVolume
                key={a}
                seed={2 + i * 8}
                scale={[0.26 - start * 0.135, 0.35 + 0.08 * Math.sin(5 * i), 0.67]}
                position={[
                  a * start,
                  height * crossSection(a * start) + 0.34,
                  -0.12 + 0.24 * Math.cos(i * 3),
                ]}
                tint="#d5e3ee"
                density={23}
                opacity={0.83}
              />
            ))}
            <Showers height={height} start={start} freezing={(zones.snowline * f) / 3000} />
          </>
        )}
      </ScienceStudio>
      <ScienceReadout>
        {[
          [900, 20],
          [2100, 70],
        ].map(([h, r]) => (
          <StudyButton
            key={h}
            aria-pressed={crest === h && humidity === r / 100}
            onClick={() => {
              setParam("wind", r);
              setParam("ridge", h);
            }}
          >
            {h} m · {r}%
          </StudyButton>
        ))}{" "}
        {tr(
          "At {height} m the air is {temp} °C with {rh}% humidity. Cloud base is near {base} m. At the foot of the other slope it reaches {leeTemp} °C and {leeRh}% humidity.",
          {
            height: metres.toFixed(0),
            temp: parcel.temperature.toFixed(1),
            rh: (parcel.relativeHumidity * 100).toFixed(0),
            base: Math.max(0, zones.lcl).toFixed(0),
            leeTemp: downstream.temperature.toFixed(1),
            leeRh: (downstream.relativeHumidity * 100).toFixed(0),
          },
        )}{" "}
        <br />
        {tr("Windward foot (start): 20 °C, {rh}% RH.", { rh: (humidity * 100).toFixed(0) })}{" "}
        {crest <= zones.lcl
          ? tr("This ridge is too low for the air to reach cloud base.")
          : tr("Condensation removes moisture as the air crosses the ridge.")}{" "}
        {Number.isFinite(zones.snowline) &&
          tr("Above about {height} m the air is below freezing, so snow falls there.", {
            height: (Math.round(zones.snowline / 50) * 50).toLocaleString("en-US"),
          }) + " "}
        {tr("Colors along the path show the air's temperature: blue is cold, orange is warm.")}
      </ScienceReadout>
    </>
  );
}
