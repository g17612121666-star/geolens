import { useStudyChoice } from "../shared/use-study-choice";
import { StudyButton } from "../shared/study-button";
import { drift, shelter, fenceX } from "./shelter";
import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import RealGreatSandDunes from "./real-great-sand-dunes";
import { Line } from "@react-three/drei";
import { useLabControls, useLabState } from "@/lib/store/lab-controls";
import { useLabFrame, useLabTick } from "@/labs/tick";
import { duneField, yardangHeight } from "@/lib/aeolian-science";
import { ScienceStudio, ScienceReadout, Arrow } from "../shared/science-kit";
import { GrassPatch } from "../shared/geomorphic-terrain";
import { landscapeNoise as noise, landscapeRandom as random } from "../shared/landscape-noise";
import { useT } from "@/lib/i18n";
import { sampleLand } from "../shared/field-sample";
import { HabitatMesh } from "../shared/relief";
import { range, type XYZ } from "../shared/relief-geometry";
import { ramp } from "../shared/shores";
import { brinkLine, MAIN_BARCHAN } from "@/lib/aeolian-science";
export default function Aeolian() {
  const real = useLabControls((s) => Math.round(s.params.feature ?? 0) === 2);
  return real ? <RealGreatSandDunes /> : <ModelAeolian />;
}

function ModelAeolian() {
  const tr = useT();
  const { params, trueScale } = useLabState("params", "trueScale");
  useLabTick(1 / 40);
  const [choice, setChoice] = useStudyChoice("shelter", 3, 0);
  const mode = Math.round(params.feature ?? 0),
    treatment = mode === 0 ? choice : 0,
    v = trueScale ? 1 : 2,
    shift = mode === 0 ? (params.migration ?? 0.4) - 0.4 : 0;
  const { height, land, paths, plants, brink } = useMemo(() => {
    const height = (x: number, z: number) => {
      const sand = mode ? yardangHeight(x, z) : duneField(x, z, shift).h;
      const ripple = 0.004 * Math.sin(x * 62 + noise(x * 2, z * 3) * 6);
      return 0.045 + sand + drift(treatment, x, z) + 0.015 * noise(x * 3, z * 5) + ripple;
    };
    const land = sampleLand(
      3,
      2,
      -0.093,
      height,
      (x, z, y, c) => {
        const streak = noise(x * 0.52, z * 17),
          dust = noise(x * 38, z * 45);
        const band = Math.sin(x * 62 + 6 * noise(x * 2, z * 3));
        if (mode) {
          c.set("#d89752").lerp(new THREE.Color("#984625"), ramp((y - 0.058) / 0.11));
          if (y > 0.11) c.multiplyScalar(0.89 + 0.19 * Math.sin(y * 85 + x * 0.79));
        } else {
          const dune = duneField(x, z, shift);
          c.set("#a65c2e").lerp(new THREE.Color("#f0b261"), streak);
          c.lerp(
            new THREE.Color(dune.part === "slip" ? "#b44c1d" : "#ffbf62"),
            ramp(dune.h / 0.06),
          );
          c.lerp(new THREE.Color("#ffe49e"), ramp(drift(treatment, x, z) / 0.07));
        }
        c.multiplyScalar(0.82 + 0.19 * dust + 0.09 * band + 0.13 * streak);
      },
      (x, z, y, c) => c.set("#be773a").multiplyScalar(0.88 + 0.13 * Math.cos(58 * y + x + z)),
      undefined,
      240,
    );
    const paths = [0.4, 1.6].map((z) =>
      range(321).map((u): XYZ => {
        const x = -2.69 + 3.28 * u;
        return [
          x,
          height(x, z) +
            0.02 +
            0.15 * Math.abs(Math.sin(u * 9 * Math.PI)) * (1 - 0.94 * shelter(treatment, x, z)),
          z,
        ];
      }),
    );
    const plants = range(770).map((_, i): XYZ => {
      const x = fenceX - 0.19 + random(i + 91) * 1.56,
        z = (random(i + 970) - 0.5) * 2.78;
      return [x, height(x, z), z];
    });
    const brink = brinkLine(MAIN_BARCHAN).map(([x, , z]): XYZ => [
      x + shift,
      height(x + shift, z) + 0.013,
      z,
    ]);
    return { height, land, paths, plants, brink };
  }, [mode, shift, treatment]);
  return (
    <>
      <ScienceStudio
        slug="aeolian"
        key={mode}
        camera={mode ? [3.1, 4.6, 6.4] : [3.28, 6.48, 4.26]}
        scale={tr("The plot measures 60 by 40 m. Relief is doubled and grains are enlarged.")}
        trueScale={tr("Each unit represents 10 m. Ripples and grains are enlarged.")}
      >
        <group scale-y={v}>
          <HabitatMesh land={land} />
          <Saltation height={height} treatment={treatment} />
          {!mode && <Line points={brink} color="#ffe9a0" lineWidth={1.8} />}
          {treatment === 1 && (
            <>
              {range(38).map((u, i) => {
                const z = (u - 0.5) * 2.84;
                return (
                  <mesh key={i} position={[fenceX, height(fenceX, z) + 0.124, z]}>
                    <boxGeometry args={[0.034, 0.269, 0.046]} />
                    <meshStandardMaterial color="#603c25" />
                  </mesh>
                );
              })}
              {[0.14, 0.28].map((y) => (
                <mesh key={y} position={[fenceX, y, 0]}>
                  <boxGeometry args={[0.045, 0.021, 2.88]} />
                  <meshStandardMaterial color="#472c19" />
                </mesh>
              ))}
              {paths.map((path, i) => (
                <Line key={i} points={path} color="#6f2f13" lineWidth={1.9} />
              ))}
            </>
          )}
          {treatment === 2 && <GrassPatch positions={plants} height={0.123} color="#798036" />}
        </group>
        <Arrow from={[-2.37, 0.97, -1.61]} to={[-0.39, 0.97, -1.61]} color="#188ca1" width={3} />
      </ScienceStudio>
      <ScienceReadout>
        {mode === 0 ? (
          <>
            <div className="flex flex-wrap gap-1 mb-2">
              {[tr("Open sand"), tr("Tall sand fence"), tr("Plant cover")].map((a, i) => (
                <StudyButton key={a} aria-pressed={choice === i} onClick={() => setChoice(i)}>
                  {a}
                </StudyButton>
              ))}
            </div>
            {
              [
                tr(
                  "Press Play and watch how high the grains bounce. Which treatment would shelter a wider strip?",
                ),
                tr(
                  "Compare the two brown paths. Grains barely hop behind the fence, but they bounce past its ends.",
                ),
                tr(
                  "Stems slow the wind across the whole patch. Roots help hold the sand, provided the plants can survive here.",
                ),
              ][choice]
            }
          </>
        ) : (
          tr(
            "Yardang: soft, bedded rock carved into streamlined ridges, aligned broadly with the erosive wind, with sand drifting along the corridors between them.",
          )
        )}{" "}
        <br />
        {tr(
          "Hop heights and the sand drift are illustrative. Dune position stays under your control.",
        )}
      </ScienceReadout>
    </>
  );
}

const GRAINS = 145;
/**
 * Saltating grains, hugely enlarged: each hops downwind in a steep rise and a long, low descent,
 * following the ground. Moved every frame without re-rendering the landscape.
 */
function grainPosition(
  u: number,
  i: number,
  treatment: number,
  height: (x: number, z: number) => number,
): [number, number, number] {
  const x = -2.85 + 5.7 * u,
    z = -1.75 + ((i * 7) % 12) * 0.3 + 0.08 * Math.sin(i * 2.3);
  const g = ((u * 19 + random(i + 11)) % 1) ** 0.6;
  const hop = 0.045 * (1 + random(i + 3)) * 4 * g * (1 - g);
  return [x, height(x, z) + 0.014 + hop * (1 - 0.92 * shelter(treatment, x, z)), z];
}

function Saltation({
  height,
  treatment,
}: {
  treatment: number;
  height: (x: number, z: number) => number;
}) {
  const mesh = useRef<THREE.InstancedMesh>(null),
    geometry = useMemo(() => new THREE.SphereGeometry(0.017, 8, 6), []),
    dummy = useMemo(() => new THREE.Object3D(), []);
  useLayoutEffect(() => () => geometry.dispose(), [geometry]);
  useLabFrame((t) => {
    const m = mesh.current;
    if (!m) return;
    for (let i = 0; i < GRAINS; i++) {
      const [x, y, z] = grainPosition((t + i / GRAINS) % 1, i, treatment, height);
      dummy.scale.setScalar(1 - 0.55 * shelter(treatment, x, z));
      dummy.position.set(x, y, z);
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={mesh} args={[geometry, undefined, GRAINS]} frustumCulled={false}>
      <meshBasicMaterial color="#fff2b9" />
    </instancedMesh>
  );
}
