import { useMemo } from "react";
import { useT } from "@/lib/i18n";
import { StudyButton } from "../shared/study-button";
import { Tag } from "../shared/kit";
import { GeomorphicTerrain, GrassPatch } from "../shared/geomorphic-terrain";
import { PlantStand } from "../shared/natural-world";
import { Buildings } from "../shared/hazard-parts";
import { settlement } from "../shared/hazard-utils";
import { GuideLine } from "../shared/guide-line";
import { bend } from "./bend";

const homes = settlement(2.3, -0.85, 10, 0.39, 0.11, 7);
function color(x: number, y: number, z: number) {
  if (y < 0.056) return y < 0 ? "#426e70" : "#dcb880";
  if (Math.abs(x) < 0.58 && Math.abs(z + 0.58) < 0.38)
    return Math.floor((x + 0.59) * 6) % 2 ? "#bab467" : "#debf77";
  return y > 0.14 ? "#90a45e" : "#69935f";
}
export function BendModel({
  stage,
  site,
  q,
  t,
}: {
  stage: number;
  site: number;
  q: number;
  t: number;
}) {
  const tr = useT();
  const { height, stream, loop } = useMemo(() => bend(stage, q), [stage, q]);
  // Trace the former channel only once the main current has left it.
  const oldCourse = useMemo(() => loop.getSpacedPoints(96).map((p) => p.setY(0.014)), [loop]);
  // Shallow margins of the isolated loop support reeds. Re-sample the
  // waterline when discharge changes so plants never cross the channel.
  const reeds = useMemo(() => {
    if (stage !== 2) return [];
    const points: [number, number, number][] = [];
    for (let i = 0; i < 1350; i++) {
      const x = 2.68 * ((i * 0.618034) % 1) - 1.34,
        z = 2.34 * ((i * 0.41421356) % 1) - 1.59;
      const y = height(x, z);
      if (y > 0 && y < 0.045 && (z > 0.26 || Math.sin(9 * x + 6 * z) > 0.1))
        points.push([x, y - 0.006, z]);
    }
    return points;
  }, [stage, height]);
  const trees = useMemo(
    () =>
      Array.from({ length: 470 }, (_, i) => {
        const x = 5.8 * ((i * 0.618034) % 1) - 2.9,
          z = 3.8 * ((i * 0.35791) % 1) - 1.9;
        return [x, height(x, z), z] as [number, number, number];
      }).filter(([x, y, z]) => y > 0.06 && y < 0.14 && (x < -1.4 || z > 1.31 || x > 1.56)),
    [height],
  );
  return (
    <group rotation={[0, 0.6, 0]} scale={1.14}>
      <GeomorphicTerrain
        height={height}
        color={color}
        resolution={200}
        base={-0.11}
        cliff={0}
        section={{ rock: "sand", beds: 1, soil: 0, regolith: 0 }}
      />
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[6, 4]} />
        <meshStandardMaterial color="#3189a0" roughness={0.28} />
      </mesh>
      {stage === 2 && (
        <GuideLine
          points={oldCourse}
          color="#ffe6a0"
          dashed
          dashSize={0.095}
          gapSize={0.064}
          lineWidth={2.2}
        />
      )}
      {reeds.length > 0 && <GrassPatch positions={reeds} height={0.085} color="#8a9744" />}
      <PlantStand positions={trees} kind="broadleaf" scale={0.14} />
      <Buildings items={homes} ground={height} />
      {[0, 0.13, 0.26].map((z) => (
        <mesh key={z} position={[-1.34, 0.085, -0.67 + z]}>
          <boxGeometry args={[0.48, 0.042, 0.055]} />
          <meshStandardMaterial color="#996042" />
        </mesh>
      ))}
      {Array.from({ length: 24 }, (_, i) => (
        <mesh key={i} position={stream.getPointAt((t + i / 24) % 1)}>
          <sphereGeometry args={[0.024, 8, 6]} />
          <meshBasicMaterial color="#b4f8fd" />
        </mesh>
      ))}
      {[
        [-1.42, -0.53],
        [0, -0.6],
        [2.32, -0.86],
      ].map(([x, z], i) => (
        <group key={i} position={[x, height(x, z) + 0.03, z]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.29, 0.32, 48]} />
            <meshBasicMaterial color={site === i ? "#ffdf87" : "#e9f4e8"} />
          </mesh>
          {site === i && (
            <Tag
              pos={[0, 0.45, 0]}
              text={[tr("Harbor"), tr("Farm"), tr("Village")][i]}
              note={tr("Watch the pale beads to follow the current.")}
              occlude={false}
            />
          )}
        </group>
      ))}
    </group>
  );
}
export function BendStudy({
  stage,
  site,
  setStage,
  setSite,
}: {
  stage: number;
  site: number;
  setStage: (i: number) => void;
  setSite: (i: number) => void;
}) {
  const tr = useT();
  return (
    <>
      <div className="flex flex-wrap gap-1 mb-2">
        {[tr("Wide bend"), tr("Narrow neck"), tr("Cutoff")].map((a, i) => (
          <StudyButton key={a} aria-pressed={stage === i} onClick={() => setStage(i)}>
            {a}
          </StudyButton>
        ))}
        <div className="flex gap-1 pl-2 border-l border-white/20">
          {[tr("Harbor"), tr("Farm"), tr("Village")].map((a, i) => (
            <StudyButton key={a} aria-pressed={site === i} onClick={() => setSite(i)}>
              {a}
            </StudyButton>
          ))}
        </div>
      </div>
      {stage === 2
        ? tr(
            "Follow the dashed line around the old bend. Sediment blocks both ends, so the current takes the shorter route.",
          )
        : stage === 1
          ? tr(
              "A flood could cut through the narrow strip of land. Which site would lose river access?",
            )
          : tr("Press Play to trace the current. Where would a boat find deeper water?")}{" "}
      {
        (stage === 2
          ? [
              tr("The docks now face an oxbow lake. Boats can no longer reach the main channel."),
              tr(
                "The fields still sit on low ground. A flood can reconnect the lake to the river.",
              ),
              tr("The village stays on the terrace, but the trip to the docks now ends at a lake."),
            ]
          : [
              tr(
                "The outer bank often has deeper water, but erosion eats into the bank beside the docks.",
              ),
              tr(
                "Sand collects on the inside bend. The flat fields are easy to work but can flood.",
              ),
              tr("The terrace puts homes above the fields and farther from the eroding bank."),
            ])[site]
      }
    </>
  );
}
