import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { Line } from "@react-three/drei";
import { useLabState } from "@/lib/store/lab-controls";
import { useLabTick, useLabFrame } from "@/labs/tick";
import { EXPERIMENT_REVERSALS } from "@/lib/spreading-science";
import { ScienceStudio, ScienceReadout, Arrow } from "../shared/science-kit";
import { StudyButton } from "../shared/study-button";
import { useT } from "@/lib/i18n";
import { samplePoint, sampleLand } from "../shared/field-sample";
import { gauss, ramp } from "../shared/shores";
import { Skin, Drift } from "../shared/relief";
import { range, type XYZ } from "../shared/relief-geometry";
import { landscapeNoise as n } from "../shared/landscape-noise";
import { axisAt, crest, flankDistance, marker } from "./ridge";
/** Hydrothermal vents: dark chimneys with shimmering black-smoker plumes. */
function BlackSmokers({ vents }: { vents: [number, number, number][] }) {
  const COUNT = 18;
  const ref = useRef<THREE.InstancedMesh>(null);
  useLabFrame((t) => {
    if (!ref.current) return;
    const m = new THREE.Object3D();
    vents.forEach(([x, y, z], v) => {
      for (let i = 0; i < COUNT; i++) {
        const u = (t * 12 + i / COUNT + v * 0.31) % 1;
        m.position.set(
          x + 0.02 * Math.sin(i * 2.1 + u * 6),
          y + 0.07 + u * 0.38,
          z + 0.02 * Math.cos(i * 1.3),
        );
        m.scale.setScalar(0.012 + u * 0.04);
        m.updateMatrix();
        ref.current!.setMatrixAt(v * COUNT + i, m.matrix);
      }
    });
    ref.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <group>
      {vents.map(([x, y, z], i) => (
        <mesh key={i} position={[x, y + 0.035, z]} castShadow>
          <cylinderGeometry args={[0.008, 0.02, 0.08, 8]} />
          <meshStandardMaterial color="#3a2e27" roughness={0.9} />
        </mesh>
      ))}
      <instancedMesh
        ref={ref}
        args={[undefined, undefined, vents.length * COUNT]}
        frustumCulled={false}
      >
        <icosahedronGeometry args={[1, 1]} />
        <meshStandardMaterial color="#2a2624" transparent opacity={0.35} depthWrite={false} />
      </instancedMesh>
    </group>
  );
}

const W = 3.6,
  D = 1.96;
function Ridge({
  rate,
  gain,
  t,
  stripes,
}: {
  rate: number;
  gain: number;
  t: number;
  stripes: boolean;
}) {
  const { land, heat, vents } = useMemo(() => {
    const height = (x: number, z: number) => crest(x, z, rate, gain);
    const land = sampleLand(
      W,
      D,
      -1.45,
      height,
      (x, z, y, c) => {
        const a = Math.abs(x - axisAt(z));
        c.set("#404c54")
          .lerp(new THREE.Color("#9c8772"), ramp(a / 3))
          .multiplyScalar(0.64 + 0.78 * n(x * 26, z * 18));
      },
      (x, z, y, c, h) => {
        const d = h - y,
          a = x - axisAt(z),
          g = n(x * 16, z + y * 12);
        const conduit = gauss(
          a / (0.054 + 0.49 * gauss((d - 0.47) / 0.102) + 0.27 * ramp((d - 0.62) / 1.32)),
        );
        c.set(d < 0.11 ? "#433b36" : d < 0.38 ? "#56443c" : d < 0.87 ? "#63524c" : "#62251e");
        if (d > 0.87) c.lerp(new THREE.Color("#d54e1d"), ramp((d - 0.87) / 1.12));
        c.multiplyScalar(0.72 + 0.53 * g + (d < 0.38 ? 0.2 * Math.cos(85 * x) : 0));
        c.lerp(new THREE.Color("#ff6c0d"), conduit).lerp(new THREE.Color("#ffde66"), conduit ** 5);
      },
      undefined,
      216,
    );
    const heat = [-1, 1].map((side) =>
      range(100).map((u): XYZ => {
        const z = side * (0.024 + u * (D - 0.044)),
          x = axisAt(z) + 0.017 * Math.sin(z * 21);
        return [x, height(x, z) + 0.016, z];
      }),
    );
    const vents = [-1.24, -0.74, 0.61].map((z): XYZ => [
      axisAt(z) + 0.092,
      height(axisAt(z) + 0.092, z),
      z,
    ]);
    return { land, heat, vents };
  }, [rate, gain]);
  // Project the measured age onto the fragment, so even narrow magnetic bands move smoothly.
  const clock = useRef({ value: 0 }),
    show = useRef({ value: 1 });
  useLayoutEffect(() => {
    clock.current.value = 4 + t;
    show.current.value = Number(stripes);
  }, [t, stripes]);
  const material = useMemo(() => {
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide });
    m.customProgramCacheKey = () => "ridge-" + rate;
    m.onBeforeCompile = (s) => {
      s.uniforms.epoch = clock.current;
      s.uniforms.bands = show.current;
      s.vertexShader =
        "varying vec2 floorXZ;\n" +
        s.vertexShader.replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\nfloorXZ=position.xz;",
        );
      s.fragmentShader =
        "varying vec2 floorXZ; uniform float epoch,bands;\n" +
        s.fragmentShader.replace(
          "#include <color_fragment>",
          `#include <color_fragment>
 float km=abs(floorXZ.x-(floorXZ.y<0.?-.38:.38))*20.;
 float formed=epoch-km/${(rate / 2).toFixed(3)};
 float flips=${EXPERIMENT_REVERSALS.map((v) => "step(" + v.toFixed(3) + ",formed)").join("+")};
 vec3 ink=mix(vec3(.025,.41,.42),vec3(.89,.57,.23),mod(flips,2.));
 diffuseColor.rgb=mix(diffuseColor.rgb,ink,bands*.75);`,
        );
    };
    return m;
  }, [rate]);
  useEffect(() => () => material.dispose(), [material]);
  useEffect(() => () => land.geometry.dispose(), [land]);
  const z = 0.92;
  return (
    <>
      <mesh geometry={land.geometry} material={material} />
      {land.skirts.map((g, i) => (
        <Skin geometry={g} key={i} />
      ))}
      {heat.map((path, i) => (
        <Line key={i} points={path} color="#ff6325" lineWidth={3} />
      ))}
      <Line
        points={range(52).map((u): XYZ => {
          const x = -0.38 + 0.76 * u;
          return [x, crest(x, 0, rate, gain) + 0.06, 0];
        })}
        color="#362924"
        lineWidth={3}
      />
      <BlackSmokers vents={vents} />
      <Drift
        path={[
          [0.38, -1.4, D + 0.024],
          [0.39, -0.55, D + 0.024],
          [0.38, crest(0.38, D, rate, gain) - 0.12, D + 0.024],
        ]}
        pace={5}
        color="#fff192"
        radius={0.027}
        count={6}
      />
      {[-1, 1].map((side) => {
        const x = marker(side, z, rate, t),
          y = crest(x, z, rate, gain);
        return (
          <group key={side}>
            <Arrow
              from={[side * 0.64, 0.98, -0.51]}
              to={[side * (1.44 + rate * 0.018), 0.98, -0.51]}
              color="#e56608"
              width={3}
            />
            <Line
              points={[
                [x, y, z],
                [x, y + 0.29, z],
              ]}
              color="#604414"
              lineWidth={3}
            />
            <mesh position={[x, y + 0.29, z]}>
              <sphereGeometry args={[0.095, 22, 14]} />
              <meshStandardMaterial color="#ffc420" emissive="#e79d03" emissiveIntensity={0.48} />
            </mesh>
          </group>
        );
      })}
    </>
  );
}
export default function SeafloorSpreading() {
  const tr = useT(),
    { t, params, trueScale } = useLabState("t", "params", "trueScale");
  useLabTick(1 / 40);
  const rate = params.rate ?? 25,
    half = rate / 2,
    markerKm = flankDistance(rate, t);
  const [bands, setBands] = useState(true);
  return (
    <>
      <ScienceStudio
        slug="seafloor-spreading"
        camera={[1.76, 5.65, 7.16]}
        scale={tr(
          "Relief ×12 · ocean water removed · magnetic colors symbolic · crustal layers schematic",
        )}
        trueScale={tr("1 scene unit = 20 km · relief at true scale · crustal layers schematic")}
      >
        <Ridge rate={rate} gain={trueScale ? 1 : 12} t={t} stripes={bands} />
      </ScienceStudio>
      <ScienceReadout>
        <div className="mb-2 flex flex-wrap items-center justify-center gap-3">
          {tr("{OFFSET} Ma", {
            OFFSET: (((samplePoint(1, 1, W, D)[0] + axisAt(D)) * 20) / half).toFixed(1),
          })}
          <StudyButton aria-pressed={bands} onClick={() => setBands(!bands)}>
            {tr("Magnetic stripes")}
          </StudyButton>
          {tr(rate < 40 ? "Ridge axis · rift valley" : "Ridge axis · axial rise")}
          {tr("{OFFSET} Ma", {
            OFFSET: (((samplePoint(1, 1, W, D)[0] - axisAt(D)) * 20) / half).toFixed(1),
          })}
        </div>
        {tr("Each gold marker has traveled {distance} km from the ridge.", {
          distance: markerKm.toFixed(1),
        })}{" "}
        {tr(
          "Full spreading rate {rate} mm/year · each flank {half} mm/year. Teal and sand-colored stripes record opposite magnetic polarities, mirrored on each flank.",
          { rate, half: half.toFixed(1) },
        )}{" "}
        <br />
        {tr(
          "Play follows a sample of magnetic reversals over a million years. Look for matching stripes. Above 40 mm/year this model smooths out the ridge. In nature the change is gradual, and broad rises are common above 80 mm/year.",
        )}
      </ScienceReadout>
    </>
  );
}
