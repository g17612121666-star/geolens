import { useMemo } from "react";
import { Line } from "@react-three/drei";
import { Color } from "three";
import { useLabState } from "@/lib/store/lab-controls";
import { useLabTick } from "../tick";
import { ScienceStudio, ScienceReadout, Arrow } from "../shared/science-kit";
import { Tag } from "../shared/kit";
import { useT } from "@/lib/i18n";
import { HabitatMesh, Drift, Skin } from "../shared/relief";
import { bank } from "../shared/cut-bank";
import { ramp, gauss } from "../shared/shores";
import { landscapeNoise as n, landscapeRandom as random } from "../shared/landscape-noise";
import { range, patch, type XYZ } from "../shared/relief-geometry";
import { chain, sourceX } from "./chain";

function Track({
  continental,
  z,
  t,
  stacked,
}: {
  continental: boolean;
  z: number;
  t: number;
  stacked: boolean;
}) {
  const step = Math.round(t * 72) / 72;
  const { land, sea, vents, lava } = useMemo(() => {
    const { bed, centres, dying, newborn, offset } = chain(step, continental);
    const land = bank(
      3.6,
      3.67,
      -1.75,
      bed,
      (x, z, y, c) => {
        const grain = n((x - offset) * 9, z * 9);
        if (continental) {
          c.set("#86944d").lerp(new Color("#aa865c"), ramp((y - 0.3) / 0.21));
          if (y < 0.134) c.set("#328691");
        } else {
          c.set("#165575").lerp(new Color("#3cbbbd"), ramp((y + 0.34) / 0.34));
          if (y > 0)
            c.set("#f4dc9f")
              .lerp(new Color("#417446"), ramp(y / 0.12))
              .lerp(new Color("#483c37"), ramp((y - 0.26) / 0.38));
        }
        c.multiplyScalar(0.83 + grain * 0.35);
      },
      (x, z, d, c, y) => {
        const w = 0.17 + 0.56 * gauss((y + 0.79) / 0.22) + 0.22 * gauss((y + 1.73) / 0.38);
        const heat = gauss((x - sourceX + 0.036 * Math.sin(11 * y)) / w);
        c.set(y > -0.72 ? "#4c4546" : "#65292a").lerp(
          new Color("#ac4423"),
          ramp((-y - 0.72) / 1.08),
        );
        c.lerp(new Color("#ff6517"), heat).lerp(new Color("#ffdf69"), heat ** 4);
      },
    );
    for (let i = 0; i < 2200; i++) {
      const a = 7 * random(i + 6) - 3.5,
        x = a + offset,
        z = 1 - 3.5 * random(i + 3307);
      if (Math.abs(x) > 3.46 * Math.sqrt(1 - 0.94 * ((1 - z) / 3.67) ** 2)) continue;
      const y = bed(x, z);
      if (y > 0.11 && y < 0.48 && (!continental || Math.abs(z + 0.45) > 0.53)) {
        land.trees.push([x, y - 0.01, z]);
        land.sizes.push(0.024 + 0.032 * random(i + 7201));
      }
    }
    const sea = continental
      ? null
      : patch(210, 130, (u, v, c) => {
          const x = 3.6 * (u * 2 - 1) * Math.sqrt(1 - 0.94 * (1 - v) ** 2),
            z = 1 - 3.67 * (1 - v);
          const d = -bed(x, z),
            a = n(4 * x, 67 * z),
            b = n(x * 12, z * 26);
          c.set("#10426c")
            .lerp(new Color("#1cadb3"), ramp(1 - d / 0.32))
            .lerp(new Color("#ecffff"), ramp(1 - d / 0.055) * (0.35 + 0.63 * b));
          c.multiplyScalar(0.72 + 0.52 * a + 0.26 * b);
          return [x, 0.012 * a + 0.008 * b, z];
        });
    if (!continental) {
      // Close the water at the sample face and all around the curved coastline.
      land.skirts.push(
        patch(720, 6, (u, v, c) => {
          const k = u * 4,
            a = k < 1 ? k : k < 2 ? 1 : k < 3 ? 3 - k : 0,
            b = k < 1 ? 1 : k < 2 ? 2 - k : k < 3 ? 0 : k - 3;
          const x = 3.6 * (2 * a - 1) * Math.sqrt(1 - 0.94 * (1 - b) ** 2),
            z = 1 - 3.67 * (1 - b);
          c.set("#0b324c").lerp(new Color("#1e869b"), v * v);
          return [x, Math.min(0, bed(x, z)) * (1 - v) + 0.015 * v, z];
        }),
      );
    }
    const vents = [
      { x: centres[0].x, glow: dying },
      { x: sourceX, glow: newborn },
    ].map(({ x, glow }) => ({ x, glow, y: bed(x, -0.26) }));
    const lava = range(60).map((u): XYZ => {
      const x = centres[0].x + 0.45 * u + 0.05 * Math.sin(u * 12),
        z = -0.26 + 0.68 * u;
      return [x, bed(x, z) + 0.024, z];
    });
    return { land, sea, vents, lava };
  }, [continental, step]);
  return (
    <group
      position={[0, stacked ? (z > 0 ? -0.53 : 0.54) : 0, z]}
      scale={[1, stacked ? 0.72 : 1, stacked ? 0.59 : 1]}
    >
      <HabitatMesh land={land} />
      {sea && <Skin geometry={sea} water />}
      <Arrow from={[-1.3, 1.04, -1.39]} to={[1.75, 1.04, -1.39]} color="#e19125" width={3} />
      <Drift
        path={[
          [sourceX, -1.72, 1.018],
          [sourceX - 0.024, -1.1, 1.018],
          [sourceX, -0.65, 1.018],
          [sourceX, continental ? 0.22 : -0.32, 1.018],
        ]}
        count={5}
        pace={4}
        color="#ffdf58"
        radius={0.049}
      />
      {vents.map(
        ({ x, glow, y }, i) =>
          glow > 0.01 && (
            <group key={i} position={[x, y + 0.028, -0.26]} scale={Math.sqrt(glow)}>
              <mesh scale={[0.145, 0.056, 0.145]}>
                <sphereGeometry args={[1, 24, 16]} />
                <meshBasicMaterial color="#ff5107" />
              </mesh>
              <mesh position-y={0.049}>
                <sphereGeometry args={[0.061, 16, 12]} />
                <meshBasicMaterial color="#ffde61" />
              </mesh>
              <pointLight color="#ff4b05" intensity={glow * 1.35} distance={0.76} />
            </group>
          ),
      )}
      {!continental && vents[0].glow > 0.02 && (
        <>
          <Line points={lava} color="#ff5d06" transparent opacity={vents[0].glow} lineWidth={3} />
          <Drift path={lava} count={22} pace={6} radius={0.033 * vents[0].glow} color="#ffad30" />
        </>
      )}
    </group>
  );
}
export default function Hotspots() {
  const tr = useT();
  const { params, t } = useLabState("params", "t");
  useLabTick(1 / 30);
  const hawaii = params.hawaii > 0.5,
    yellowstone = params.yellowstone > 0.5,
    both = hawaii && yellowstone;
  return (
    <>
      <ScienceStudio
        slug="hotspots"
        camera={[1.65, 4.6, 7.54]}
        scale={tr(
          "Each chain has its own hotspot. The directions match the real chains. Sizes are approximate",
        )}
        trueScale={tr(
          "The drawing exaggerates the thickness of the plate and the width of the plume. Use it to compare directions",
        )}
      >
        {hawaii && <Track continental={false} z={both ? -1.25 : 0} t={t} stacked={both} />}
        {yellowstone && <Track continental z={both ? 1.25 : 0} t={t} stacked={both} />}
        {!hawaii && !yellowstone && (
          <Tag
            pos={[0, 0, 0]}
            text={tr("Choose a hotspot")}
            note={tr(
              "Enable Hawaiʻi or Yellowstone in the controls to compare an oceanic and a continental setting.",
            )}
            occlude={false}
          />
        )}
      </ScienceStudio>
      <ScienceReadout>
        {hawaii
          ? tr(
              "In Hawaiʻi the islands get older toward the northwest. Rocks on Kauaʻi are about 5 to 5.5 million years old.",
            ) + " "
          : ""}
        {yellowstone
          ? tr(
              "Yellowstone's volcanic track goes back about 17 million years, with older sites toward the southwest.",
            ) + " "
          : ""}
        {!hawaii && !yellowstone
          ? tr("Select Hawaiʻi, Yellowstone or both to compare their volcanic tracks.")
          : tr("Press Play to follow plate motion above each hotspot.")}{" "}
        <br />
        {tr(
          "Here the plume is held still and the plate moves over it at no set speed. The arrow shows plate motion: right is northwest for Hawaiʻi and southwest for Yellowstone.",
        )}
      </ScienceReadout>
    </>
  );
}
