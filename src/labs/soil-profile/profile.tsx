import { StudyButton } from "../shared/study-button";
import { useState, useMemo } from "react";
import { Html, Line } from "@react-three/drei";
import { SOIL_PROFILES } from "@/lib/soil-profile-science";
import { useLabState } from "@/lib/store/lab-controls";
import { ScienceStudio, ScienceReadout } from "../shared/science-kit";
import { GrassPatch, DebrisField } from "../shared/geomorphic-terrain";
import { landscapeRandom as random, landscapeNoise as noise } from "../shared/landscape-noise";
import { useT } from "@/lib/i18n";
import { sampleLand, samplePoint } from "../shared/field-sample";
import { PlantStand } from "../shared/natural-world";
import { Skin } from "../shared/relief";
import { range, type XYZ } from "../shared/relief-geometry";
import { coreDepth, horizonAt } from "./core";
import { ramp } from "../shared/shores";
function Roots({ prairie }: { prairie: boolean }) {
  const segments = useMemo(() => {
    const vertices: number[] = [];
    function branch(x: number, y: number, dx: number, dy: number, seed: number, depth: number) {
      const count = 9;
      for (let j = 0; j < count; j++) {
        const next = x + (dx + 0.13 * (random(seed + 31 * j) - 0.5)) / count;
        vertices.push(x, y, 0.889, next, y - dy / count, 0.889);
        x = next;
        y -= dy / count;
        if (depth > 0 && (j === 3 || j === 6))
          branch(
            x,
            y,
            (j === 3 ? 1 : -1) * (0.04 + 0.085 * random(seed + j)),
            dy * 0.46,
            seed * 3 + j,
            depth - 1,
          );
      }
    }
    for (let i = 0; i < (prairie ? 68 : 22); i++) {
      const x = (random(765 + i) - 0.5) * 2.33;
      branch(
        x,
        0.959,
        0.19 * (random(i + 600) - 0.5),
        (prairie ? 0.84 : 0.53) * (0.27 + 0.67 * random(645 + i)),
        555 + i,
        2,
      );
    }
    return new Float32Array(vertices);
  }, [prairie]);
  return (
    <lineSegments>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[segments, 3]} />
      </bufferGeometry>
      <lineBasicMaterial color="#e7bd76" opacity={0.71} transparent />
    </lineSegments>
  );
}
function Pedon({ index }: { index: number }) {
  const { land, grass, stones } = useMemo(() => {
    const surface = (x: number, z: number) =>
      0.96 + 0.064 * (noise(x * 4, z * 4) - 0.5) * ramp((0.86 - z) / 0.44);
    const land = sampleLand(
      1.5,
      0.88,
      -1.04,
      surface,
      (x, z, y, c) => {
        c.set(["#635025", "#889041", "#415435"][index]).multiplyScalar(
          0.75 + 0.48 * noise(x * 19, z * 17),
        );
      },
      (x, z, y, c, h) => {
        const d = coreDepth(x, z, h - y),
          layer = horizonAt(index, d);
        const grain = noise(x * 64 + z * 61, y * 74);
        const clod = noise(x * 13 + z * 9 + d * 1.4, y * 16);
        c.set(layer.color).multiplyScalar(0.78 + 0.49 * grain + 0.48 * clod);
        if (layer.code === "C" && clod > 0.73) c.set(index === 2 ? "#d19050" : "#ccae87");
        if (layer.code === "Bo" && grain > 0.79) c.set("#c25526");
      },
      undefined,
      218,
    );
    const grass = range(2400).map((_, i): XYZ => {
      const [x, z] = samplePoint(
        0.02 + 0.96 * random(i + 3),
        0.02 + 0.96 * random(i + 2990),
        1.5,
        0.88,
      );
      return [x, surface(x, z) - 0.004, z];
    });
    const stones = range(index === 2 ? 26 : 106).map((_, i): XYZ => {
      const x = (random(i + 404) - 0.5) * 2.51,
        top = SOIL_PROFILES[index].horizons.at(-2)!.bottom;
      return [x, 0.96 - top - 0.04 - random(i + 352) * (1.9 - top), 0.862];
    });
    if (index !== 1)
      for (let i = 0; i < 23; i++) {
        const x = 2.38 * (random(i + 804) - 0.5),
          z = -0.67 + 0.81 * random(i + 418);
        land.trees.push([x, surface(x, z) - 0.019, z]);
        land.sizes.push((index === 2 ? 0.17 : 0.1) + 0.14 * random(i + 671));
      }
    return { land, grass, stones };
  }, [index]);
  return (
    <>
      <Skin geometry={land.geometry} />
      {land.skirts.map((g, i) => (
        <Skin key={i} geometry={g} />
      ))}
      {index !== 1 && <PlantStand positions={land.trees} scales={land.sizes} kind="broadleaf" />}
      <GrassPatch
        positions={grass}
        height={index === 1 ? 0.24 : 0.088}
        color={["#8c9035", "#c1a34f", "#427238"][index]}
      />
      <DebrisField
        points={stones}
        size={index === 2 ? 0.033 : 0.057}
        color={index === 2 ? "#bc7d42" : "#b09576"}
      />
      <Roots prairie={index === 1} />
    </>
  );
}
export default function SoilProfile() {
  const tr = useT(),
    { params } = useLabState("params"),
    index = Math.round(params.profile ?? 0),
    profile = SOIL_PROFILES[index];
  const [depth, setDepth] = useState(0.2);
  const sample = horizonAt(index, depth);
  return (
    <>
      <ScienceStudio
        slug="soil-profile"
        horizon
        camera={[1.48, 1.68, 5.45]}
        scale={tr(
          "Example 2 m profile, drawn to scale · not every soil has every O–A–E–B–C horizon",
        )}
        trueScale={tr("1 scene unit = 1 m · grains and roots enlarged for visibility")}
      >
        <Pedon index={index} />
        <group position={[-1.35, 0.96, 0.906]}>
          <mesh position-y={-1}>
            <boxGeometry args={[0.103, 2, 0.042]} />
            <meshStandardMaterial color="#fbe3a7" />
          </mesh>
          {range(41).map((u, i) => (
            <mesh key={i} position={[0.022, -2 * u, 0.023]}>
              <boxGeometry args={[i % 5 ? 0.046 : 0.093, 0.008, 0.012]} />
              <meshBasicMaterial color="#54331a" />
            </mesh>
          ))}
          {[0, 0.5, 1, 1.5, 2].map((d) => (
            <Html key={d} position={[-0.11, -d, 0]}>
              <span
                className="block whitespace-nowrap rounded bg-black/70 px-1 text-xs text-white"
                style={{ transform: "translate(-100%,-50%)" }}
              >
                {d} m
              </span>
            </Html>
          ))}
        </group>
        <Line
          points={[
            [-1.3, 0.96 - depth, 0.941],
            [0, 0.96 - depth, 0.941],
          ]}
          color="#ffdc63"
          lineWidth={2}
        />
        <mesh position={[0, 0.96 - depth, 0.945]}>
          <sphereGeometry args={[0.041, 20, 14]} />
          <meshBasicMaterial color="#ffd339" />
        </mesh>
      </ScienceStudio>
      <ScienceReadout>
        <div className="mb-2 flex items-center gap-2 flex-wrap">
          {profile.horizons.map((h, i) => {
            const top = i ? profile.horizons[i - 1].bottom : 0;
            return (
              <StudyButton
                key={h.code}
                aria-pressed={sample === h}
                onClick={() => setDepth((top + h.bottom) / 2)}
              >
                {tr("{h} · {top}–{h2} cm", {
                  h: h.code,
                  top: (top * 100).toFixed(0),
                  h2: (h.bottom * 100).toFixed(0),
                })}
              </StudyButton>
            );
          })}
        </div>
        <div className="mb-2 flex gap-2 items-center">
          <input
            type="range"
            min={0}
            max={2}
            step={0.005}
            value={depth}
            aria-label={tr(profile.name)}
            onChange={(e) => setDepth(Number(e.target.value))}
            className="accent-amber-400 flex-1"
          />
          <b>{Number((depth * 100).toFixed(1))} cm</b>
        </div>
        <div className="mb-1 flex flex-wrap items-center justify-center gap-2">
          {["5 cm", "20 cm", "50 cm", "90 cm", "150 cm"].map((n, i) => (
            <StudyButton
              key={n}
              aria-pressed={depth === [0.05, 0.2, 0.5, 0.9, 1.5][i]}
              onClick={() => {
                setDepth([0.05, 0.2, 0.5, 0.9, 1.5][i]);
              }}
            >
              {n}
            </StudyButton>
          ))}
          <strong>{sample.code}</strong> {tr(sample.description)}
        </div>
        {tr(profile.name)}. {tr(profile.context)} <br />
        {tr(
          "Depths are teaching examples, not field measurements. These examples have no E (leached) or R (bedrock) horizon, though other soils do. Select a horizon label to read what it means.",
        )}
      </ScienceReadout>
    </>
  );
}
