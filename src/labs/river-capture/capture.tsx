import { StudyButton } from "../shared/study-button";
import { useMemo, useState } from "react";
import * as THREE from "three";
import { Line } from "@react-three/drei";
import { useLabState } from "@/lib/store/lab-controls";
import { useLabTick } from "@/labs/tick";
import { ScienceStudio, ScienceReadout, Arrow } from "../shared/science-kit";
import { GeomorphicTerrain, WaterRibbon, DebrisField } from "../shared/geomorphic-terrain";
import { PlantStand } from "../shared/natural-world";
import { Tag } from "../shared/kit";
import { fbm } from "../shared/hazard-utils";
import { landscapeNoise as noise, landscapeRandom as random } from "../shared/landscape-noise";
import { useT } from "@/lib/i18n";

/** Floor of the neighboring (donor) valley, which flows east along z ≈ -0.9. */
const donor = (x: number) => 0.8 - 0.08 * x;
const donorZ = (x: number) => -0.9 + 0.07 * Math.sin(x * 2.1);
/** Floor of the lower captor valley, which flows south (toward +z). */
const captor = (z: number) => 0.775 - (0.64 * (z + 0.9)) / 2.9;
const captorX = (z: number) => 0.1 * Math.sin(z * 2.4 + 0.6) - 0.1 * Math.sin(0.6 - 0.9 * 2.4);

const upland = (x: number, z: number) => 1.26 + 0.12 * (fbm(x * 0.7 + 4, z * 0.7) - 0.5) - 0.06 * z;
/** A valley cross-profile: a flat floor that rises into concave sides with small side gullies. */
function valley(floor: number, top: number, d: number, along: number, width: number) {
  const rise = THREE.MathUtils.smoothstep(d, 0.07, width) ** 0.85,
    gully =
      0.05 * Math.max(0, Math.sin(along * 7.5)) * Math.exp(-(((d - width * 0.55) / 0.25) ** 2));
  return floor + (top - floor) * rise - gully;
}

export default function RiverCapture() {
  const tr = useT();
  const { params, t, trueScale } = useLabState("params", "t", "trueScale");
  useLabTick(1 / 40);
  const stage = Math.round(params.stage ?? 0);
  const [paired, setPaired] = useState(false);
  return (
    <>
      <ScienceStudio
        horizon
        slug="river-capture"
        camera={[2.7, 6.4, 5.8]}
        scale={tr("Invented 6 × 4 km catchments · relief ×2 · three selected stages")}
        trueScale={tr(
          "1 scene unit = 1 km · common distances · water and vegetation symbols enlarged",
        )}
      >
        {paired ? (
          <group rotation={[0.48, 0.435, 0, "YXZ"]} position={[0, -0.34, 0]}>
            {[0, 2].map((state, i) => (
              <group key={state} position={[i ? 1.65 : -1.65, 0, 0]} scale={0.49}>
                <Catchment stage={state} t={t} trueScale={trueScale} paired />
                <Tag
                  pos={[0, trueScale ? 1.5 : 2.8, -2.55]}
                  text={state === 0 ? tr("Before capture") : tr("After capture")}
                  occlude={false}
                />
              </group>
            ))}
          </group>
        ) : (
          <Catchment stage={stage} t={t} trueScale={trueScale} paired={false} />
        )}
      </ScienceStudio>
      <ScienceReadout>
        <StudyButton aria-pressed={paired} onClick={() => setPaired(!paired)}>
          {paired ? tr("Return to selected stage") : tr("Compare both valleys")}
        </StudyButton>{" "}
        {paired
          ? tr(
              "Follow the white dots from the same headwaters. Which outlet loses that water when the divide breaks?",
            )
          : [
              tr("Before capture: two separate drainage routes."),
              tr("Headward erosion: the captor approaches the divide."),
              tr(
                "After capture: headwater flow turns into the lower outlet; the former downstream reach loses that supply.",
              ),
            ][stage]}{" "}
        <br />
        {tr(
          "The gold arrow shows headward erosion extending the valley upstream, while its water still flows downstream. The stages are not dated. Play follows the current water route.",
        )}
      </ScienceReadout>
    </>
  );
}

function Catchment({
  stage,
  t,
  trueScale,
  paired,
}: {
  stage: number;
  t: number;
  trueScale: boolean;
  paired: boolean;
}) {
  const tr = useT();
  const head = [0.9, -0.2, -0.9][stage],
    v = trueScale ? 1 : 2;
  const height = useMemo(
    () => (x: number, z: number) => {
      const top = upland(x, z),
        // After capture a low col (the wind gap) separates the elbow from the beheaded reach.
        sill = stage === 2 ? 0.045 * Math.exp(-(((x - 0.38) / 0.17) ** 2)) : 0,
        a = valley(donor(x) + sill, top, Math.abs(z - donorZ(x)), x, 0.95);
      // The captor valley ends at its head; headward erosion moves the head north (toward -z).
      // After capture the valley is cut right through the old divide into the neighboring floor.
      const reach =
          stage === 2
            ? THREE.MathUtils.smoothstep(z, -1.15, -0.85)
            : THREE.MathUtils.smoothstep(z, head - 0.05, head + 0.55),
        b = valley(captor(z), top, Math.abs(x - captorX(z)), z, 0.85),
        c = THREE.MathUtils.lerp(top, b, reach);
      return Math.min(top, a, c) + 0.012 * (noise(x * 6, z * 6) - 0.5);
    },
    [head, stage],
  );
  const color = useMemo(
    () => (x: number, y: number, z: number) => {
      const c = new THREE.Color("#7c9a52"),
        n = noise(x * 2.4 + 3, z * 2.4),
        floorA = Math.abs(z - donorZ(x)) < 0.12,
        floorB = z > head && Math.abs(x - captorX(z)) < 0.1;
      // Moorland on the uplands, pasture on the valley sides, meadow along the floors.
      c.lerp(
        new THREE.Color("#8b8158"),
        THREE.MathUtils.smoothstep(y, 1.1, 1.24) * (0.6 + 0.4 * n),
      );
      if (n > 0.62 && y < 1.15) c.lerp(new THREE.Color("#58723f"), 0.8);
      if (floorA || floorB) c.set("#93ad62");
      return c.getStyle();
    },
    [head],
  );
  const incoming = useMemo(
    () =>
      Array.from({ length: 81 }, (_, i) => {
        const x = -3 + (3 * i) / 80;
        return [x, donor(x) + 0.03, donorZ(x)] as [number, number, number];
      }),
    [],
  );
  const old = useMemo(
    () =>
      Array.from({ length: 81 }, (_, i) => {
        const x = (3 * i) / 80;
        return [x, donor(x) + 0.03, donorZ(x)] as [number, number, number];
      }),
    [],
  );
  const captured = useMemo(
    () =>
      Array.from({ length: 81 }, (_, i) => {
        // Start where the captor valley floor is fully cut, so the channel is never buried.
        const start = stage === 2 ? -0.9 : head + 0.45,
          z = start + ((1.85 - start) * i) / 80;
        return [captorX(z), captor(z) + 0.03, z] as [number, number, number];
      }),
    [head, stage],
  );
  // At capture the donor water turns south along the captor valley: the elbow of capture.
  const route = useMemo(
    () =>
      stage === 2
        ? [
            ...incoming,
            ...Array.from({ length: 81 }, (_, i) => {
              const z = -0.9 + (2.75 * i) / 80;
              return [captorX(z), captor(z) + 0.03, z] as [number, number, number];
            }),
          ]
        : [...incoming, ...old],
    [stage, incoming, old],
  );
  const trees = useMemo(() => {
    const out: [number, number, number][] = [];
    for (let i = 0; i < 900 && out.length < 90; i++) {
      const x = -2.85 + random(i + 174) * 5.7,
        z = -1.85 + random(i + 936) * 3.7,
        h = height(x, z);
      if (
        h < 1.15 &&
        noise(x * 2.4 + 3, z * 2.4) > 0.58 &&
        Math.abs(z - donorZ(x)) > 0.18 &&
        Math.abs(x - captorX(z)) > 0.16
      )
        out.push([x, h * v - 0.01, z]);
    }
    return out;
  }, [height, v]);
  return (
    <>
      <group scale={[1, v, 1]}>
        <GeomorphicTerrain
          height={height}
          color={color}
          resolution={200}
          base={-0.12}
          cliff={0.55}
          section={{
            soil: 0,
            regolith: 0,
            custom: "return mix(vec3(.29,.27,.21),vec3(.40,.38,.30),g);",
          }}
        />
        <WaterRibbon path={incoming} width={0.075} color="#4a8daa" />
        <WaterRibbon
          path={stage === 2 ? old.filter((p) => p[0] > 0.65) : old}
          width={stage === 2 ? 0.02 : 0.07}
          color="#4a8daa"
        />
        <WaterRibbon path={captured} width={stage === 2 ? 0.075 : 0.04} color="#4a8daa" />
        {stage === 2 && (
          <DebrisField
            points={Array.from({ length: 50 }, (_, i) => {
              const x = 0.35 + ((i % 10) / 9) * 2.5,
                z = donorZ(x) + (Math.floor(i / 10) - 2) * 0.03;
              return [x, height(x, z) + 0.008, z];
            })}
            size={0.014}
            color="#c3b99a"
          />
        )}
        {stage === 2 && (
          <Line
            points={old.map((p) => [p[0], p[1] + 0.03, p[2]] as [number, number, number])}
            color="#d5b17b"
            dashed
            dashSize={0.1}
            gapSize={0.1}
          />
        )}
        {Array.from({ length: 22 }, (_, i) => {
          const p = route[Math.floor(((t + i / 22) % 1) * (route.length - 1))];
          return (
            <mesh key={i} position={[p[0], p[1] + 0.02, p[2]]} scale={[1, 1 / v, 1]}>
              <sphereGeometry args={[0.024, 8, 6]} />
              <meshBasicMaterial color="#e4ece5" />
            </mesh>
          );
        })}
        <Arrow
          from={[0.35, 1.5, Math.max(head + 0.5, 0.1)]}
          to={[0.35, 1.5, head - 0.1]}
          color="#dfb880"
          width={2.4}
        />
        {!paired && (
          <>
            {" "}
            <Tag
              pos={[-2.4, 1.25, -1.7]}
              text={stage === 2 ? tr("Captured headwaters") : tr("Neighboring river")}
              note={tr(
                "Before capture these headwaters flow east across the scene. After capture they turn into the lower captor valley. Channel widths and tracer speeds do not show discharge.",
              )}
              occlude={false}
            />
            <Tag
              pos={[2.7, 1.32, donorZ(2.7)]}
              text={stage === 2 ? tr("East outlet · misfit stream") : tr("East outlet")}
              short={tr("Outlet")}
              tone="glacier"
              note={
                stage === 2
                  ? tr(
                      "Only a small misfit stream now leaves the scene here, flowing east. The water from the captured headwaters leaves by the captor's outlet instead.",
                    )
                  : tr(
                      "The neighboring river leaves the scene here, flowing east. Everything upstream of this point drains through it.",
                    )
              }
              occlude={false}
            />
            <Tag
              pos={[captorX(1.8) + 0.55, captor(1.8) + 0.05, 1.8]}
              text={stage === 2 ? tr("South outlet · both rivers") : tr("South outlet")}
              short={tr("Outlet")}
              tone="glacier"
              note={
                stage === 2
                  ? tr(
                      "After capture, the captor stream leaves the scene here, flowing south, with the water of both catchments.",
                    )
                  : tr(
                      "The captor stream leaves the scene here, flowing south. Its catchment is separate from the neighboring river's until the divide is breached.",
                    )
              }
              occlude={false}
            />
            <Tag
              pos={[-0.45, 0.6, 1.5]}
              text={tr("Captor stream")}
              priority={1}
              note={tr(
                "Headward erosion extends this lower valley toward the divide. When the divide is breached, the lower route can divert the neighboring river. Base level, rock type and structure all affect how fast it cuts back.",
              )}
              occlude={false}
            />
            {stage === 2 && (
              <>
                <Tag
                  pos={[2, 0.85, -0.95]}
                  text={tr("Beheaded reach")}
                  note={tr(
                    "A smaller stream may now occupy the former valley, which looks too large for it (a misfit stream). An elbow of capture and a misfit stream are clues, but proving capture needs other geological evidence. The dashed line traces the former course.",
                  )}
                  occlude={false}
                />
                <Tag
                  pos={[-0.25, 0.95, -0.55]}
                  text={tr("Elbow of capture")}
                  short={tr("Elbow")}
                  priority={2}
                  note={tr(
                    "The sharp bend where the captured river now turns into the captor valley.",
                  )}
                  occlude={false}
                />
                <Tag
                  pos={[0.65, 1.2, -1.2]}
                  text={tr("Wind gap")}
                  priority={2}
                  note={tr(
                    "A low, dry col in the old valley floor between the elbow and the beheaded stream. No river flows through it now, but its shape shows that a larger river once did.",
                  )}
                  occlude={false}
                />
              </>
            )}
          </>
        )}{" "}
      </group>
      <PlantStand kind="broadleaf" scale={0.09} seed={9} positions={trees} />
    </>
  );
}
