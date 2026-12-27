import { StudyButton } from "@/labs/shared/study-button";
import { useEffect, useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { GuideLine as Line } from "@/labs/shared/guide-line";
import { EarthMesh, Atmosphere } from "@/components/globe/earth";
import { StarMesh } from "@/components/globe/star";
import { useLabState } from "@/lib/store/lab-controls";
import { useLabTick } from "@/labs/tick";
import { LUNAR, lunarPosition, illuminatedFraction, phaseName } from "@/lib/lunar-science";
import { useT } from "@/lib/i18n";
import { LunarSurface } from "../shared/lunar-model";
import { ScienceStudio, ScienceReadout } from "../shared/science-kit";
import { FlowWaterMaterial } from "../shared/flow-water";
import { Tag } from "../shared/kit";
import { tidalPotential } from "./tidal-potential";

/** Display only: the tidal surface is drawn at radius × (BASE + GAIN × potential), hugely exaggerated. */
const BASE = 1.12,
  GAIN = 0.14,
  /** Equatorial potential range at spring (Sun–Moon aligned) and neap (at right angles). */
  SPRING_RANGE = 2.19,
  NEAP_RANGE = 0.81;

function PotentialEnvelope({ radius, moon }: { radius: number; moon: [number, number, number] }) {
  const geometry = useMemo(() => new THREE.SphereGeometry(radius, 128, 96), [radius]),
    rest = useMemo(() => Float32Array.from(geometry.attributes.position.array), [geometry]);
  useLayoutEffect(() => {
    const p = geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const n: [number, number, number] = [rest[i * 3], rest[i * 3 + 1], rest[i * 3 + 2]],
        scale = BASE + GAIN * tidalPotential(n, moon);
      p.setXYZ(i, n[0] * scale, n[1] * scale, n[2] * scale);
    }
    p.needsUpdate = true;
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
  }, [geometry, rest, moon]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <mesh geometry={geometry}>
      <FlowWaterMaterial color="#7cc7e2" opacity={0.4} flow={[0, 0]} roughness={0.23} />
    </mesh>
  );
}
export default function Tides() {
  const { params, t, trueScale, setT } = useLabState("params", "t", "trueScale", "setT");
  const tr = useT();
  useLabTick(1 / 32);
  const distance = params.distance ?? LUNAR.distance,
    node = params.node ?? 60,
    aligned = params.align > 0.5,
    moon = lunarPosition(t, node, aligned, distance),
    position = moon.map((v) => (v * 2.8) / distance) as [number, number, number],
    radius = trueScale ? (2.8 * LUNAR.earth) / distance : 0.92,
    fraction = illuminatedFraction(moon);
  const phase = tr(phaseName(t, fraction));
  const trace = Array.from({ length: 193 }, (_, i) => {
    const a = (i / 192) * Math.PI * 2,
      n: [number, number, number] = [Math.cos(a), 0, Math.sin(a)],
      r = radius * (BASE + GAIN * tidalPotential(n, moon));
    return [n[0] * r, 0, n[2] * r] as [number, number, number];
  });
  const potentials = trace.map((p) => tidalPotential([p[0], 0, p[2]], moon)),
    range = Math.max(...potentials) - Math.min(...potentials),
    springness = (range - NEAP_RANGE) / (SPRING_RANGE - NEAP_RANGE),
    tideState =
      springness > 0.85
        ? tr("spring tides (largest range)")
        : springness < 0.15
          ? tr("neap tides (smallest range)")
          : tr("between spring and neap");
  const high = trace[potentials.indexOf(Math.max(...potentials))];
  const reference = useMemo(
    () =>
      Array.from({ length: 193 }, (_, i): [number, number, number] => [
        radius * BASE * Math.cos((i * Math.PI) / 96),
        0,
        radius * BASE * Math.sin((i * Math.PI) / 96),
      ]),
    [radius],
  );
  const moonLength = Math.hypot(...moon),
    farLobe = moon.map((v) => (-v / moonLength) * radius * (BASE + GAIN * 1.2)) as [
      number,
      number,
      number,
    ];
  return (
    <>
      <ScienceStudio
        slug="tides"
        camera={[2, 6.6, 5]}
        lights={false}
        space
        scale={tr(
          "Earth and Moon enlarged · blue surface shows the tidal effect, greatly exaggerated",
        )}
        trueScale={tr(
          "Earth–Moon sizes and separation share one scale · blue tidal surface still exaggerated",
        )}
      >
        <directionalLight position={[10, 3, 2]} intensity={3} />
        <ambientLight intensity={0.16} />
        <group rotation={[0, t * 29.53059 * Math.PI * 2, 0]}>
          <EarthMesh radius={radius} sunDirection={new THREE.Vector3(1, 0.15, 0)} />
        </group>
        {!trueScale && <Atmosphere radius={radius * 1.03} />}
        <PotentialEnvelope radius={radius} moon={moon} />
        {!trueScale && (
          <>
            <Line
              points={reference}
              color="#ffe3a0"
              dashed
              dashSize={0.055}
              gapSize={0.04}
              lineWidth={1.6}
            />
            {[1, -1].map((sign) => (
              <mesh key={sign} position={[sign * high[0], 0, sign * high[2]]}>
                <sphereGeometry args={[0.042, 20, 16]} />
                <meshBasicMaterial color="#ffe3a0" />
              </mesh>
            ))}
          </>
        )}
        <Line points={trace} color="#a5dce6" lineWidth={2} />
        <Line
          points={Array.from(
            { length: 193 },
            (_, i) =>
              lunarPosition(i / 192, node, aligned, distance).map((v) => (v * 2.8) / distance) as [
                number,
                number,
                number,
              ],
          )}
          color="#8aa3aa"
          lineWidth={1.3}
        />
        <LunarSurface
          position={position}
          radius={(radius * LUNAR.moon) / LUNAR.earth}
          angle={t * Math.PI * 2}
        />
        <Line
          points={[[0, 0, 0], position]}
          color="#749fac"
          transparent
          opacity={0.35}
          dashed
          dashSize={0.07}
          gapSize={0.06}
        />
        <Tag
          pos={[position[0], position[1] + radius * 0.4 + 0.22, position[2]]}
          text={phase}
          priority={2}
          note={tr(
            "The blue surface adds the Moon's and the Sun's tidal effects. Over one synodic month the Moon's direction changes relative to the Sun.",
          )}
          occlude={false}
        />
        <Tag
          pos={[farLobe[0], farLobe[1] - radius * 0.35, farLobe[2]]}
          text={tr("Two tidal lobes")}
          priority={1}
          note={tr(
            "The blue surface is an enlarged picture of the tide-raising effect, not a layer of ocean or a predicted water height. Ocean basins, friction and coastlines set real tide times and ranges.",
          )}
          occlude={false}
        />
        <group position={[3.95, 0.6, 0]}>
          <StarMesh radius={0.26} />
        </group>
        <Tag
          pos={[3.95, 1.15, 0]}
          text={tr("Sun direction")}
          note={tr(
            "The Sun stays in one direction in this view. At new and full Moon the lunar and solar effects add; at the quarters they partly cancel.",
          )}
          occlude={false}
        />
      </ScienceStudio>
      <ScienceReadout>
        <div className="mb-1 flex flex-wrap items-center justify-center gap-2">
          {["New Moon", "First quarter", "Full Moon", "Last quarter"].map((name, i) => (
            <StudyButton
              key={name}
              aria-pressed={Math.abs((t % 1) - i / 4) < 0.00001}
              onClick={() => setT(i / 4)}
            >
              {tr(name)}
            </StudyButton>
          ))}
        </div>
        {!trueScale &&
          tr(
            "Watch the two gold markers move against the fixed circle as the Moon travels around Earth.",
          )}{" "}
        {tr(
          "Day {day} of an ideal synodic month · {lit}% illuminated · {tide} · relative equatorial range {range} (spring 2.19, neap 0.81) · Moon {km} thousand km away.",
          {
            day: (t * 29.53059).toFixed(1),
            lit: (fraction * 100).toFixed(1),
            tide: tideState,
            range: range.toFixed(2),
            km: (distance / 1000).toFixed(1),
          },
        )}{" "}
        <br />
        <span className="formula">{tr("Lunar tidal strength ∝ 1/r³")}</span>
        {tr(
          "; the Sun's effect is 0.46 of the Moon's at mean distance. Earth rotates beneath a pattern that follows the Moon and Sun. This is not a forecast of tide times or heights.",
        )}
      </ScienceReadout>
    </>
  );
}
