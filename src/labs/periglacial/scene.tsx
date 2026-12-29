import { StudyButton } from "../shared/study-button";
import { useMemo } from "react";
import * as THREE from "three";
import { GrassPatch } from "../shared/geomorphic-terrain";
import { landscapeNoise as noise, landscapeRandom as random } from "../shared/landscape-noise";
import { Line } from "@react-three/drei";
import { useLabState } from "@/lib/store/lab-controls";
import { useLabTick } from "@/labs/tick";
import { ScienceStudio, ScienceReadout } from "../shared/science-kit";
import { useT } from "@/lib/i18n";
import { season, fissure, wedgeWidth, tundraEdge } from "./tundra";
import { bank } from "../shared/cut-bank";
import { HabitatMesh, Skin } from "../shared/relief";
import { patch, range, type XYZ } from "../shared/relief-geometry";
import { shoreMesh, ramp, gauss } from "../shared/shores";
function Tundra({ growth, winter }: { growth: number; winter: boolean }) {
  const land = useMemo(() => {
    const edge = (x: number, z: number) =>
      ramp((tundraEdge(x, z) - 0.016 - 0.045 * growth) / 0.072);
    return shoreMesh(
      (x, z) => 0.023 + 0.115 * edge(x, z) + 0.038 * noise(x * 11, z * 11),
      (x, z, y, c) => {
        c.set(winter ? "#3e627a" : "#195369").lerp(
          new THREE.Color(winter ? "#eef9ff" : "#c4a95e"),
          ramp((y - 0.046) / 0.071),
        );
        if (y > 0.124 && !winter) c.lerp(new THREE.Color("#63743b"), noise(x * 3, z * 5));
      },
      undefined,
      250,
    );
  }, [growth, winter]);
  return <HabitatMesh land={land} />;
}
const surface = (x: number, z: number) =>
  2.45 -
  0.23 * gauss((x - fissure(z)) / 0.66) +
  0.13 * noise(x * 1.56, z * 2) +
  0.074 * noise(x * 6, z * 5);
function Wedge({ growth, t }: { growth: number; t: number }) {
  const { thaw, freeze, winter } = season(Math.round(t * 80) / 80);
  const { land, ice, grass } = useMemo(() => {
    const land = bank(
      5,
      5.4,
      -2.55,
      surface,
      (x, z, y, c) => {
        const d = Math.abs(x - fissure(z));
        c.set(winter ? "#e2f1ff" : "#ad9142").lerp(
          new THREE.Color(winter ? "#b0cbd9" : "#5b733e"),
          noise(x * 3, z * 4),
        );
        if (d < 0.16 + 0.32 * growth) c.set(winter ? "#a7d2e1" : "#417984");
        if (winter && d < 0.067) c.set("#223749");
      },
      (x, z, d, c) => {
        const lens = Math.sin(17 * d + 1.62 * noise(x * 2 + d, z) + 0.68 * x);
        c.set(d < 0.16 ? "#644326" : d < 0.7 ? "#987353" : "#526375");
        if (d >= 0.7)
          c.lerp(
            new THREE.Color("#bcdfea"),
            0.82 * ramp((lens - 0.53) / 0.5) * noise(x * 3, d * 2),
          );
        else if (d < freeze || d > thaw) c.lerp(new THREE.Color("#93bacf"), 0.78);
        if (winter && Math.abs(x) < 0.04 && d < 2.7) c.set("#162d40");
      },
    );
    const ice = patch(30, 92, (u, v, c) => {
      const d = 0.7 + v * 3.94,
        x = (u - 0.5) * wedgeWidth(growth, d);
      c.set("#3384ab").lerp(
        new THREE.Color("#daffff"),
        0.22 + 0.56 * noise(26 * u, v * 4) + 0.2 * Math.cos(u * 6.28),
      );
      if (winter && Math.abs(u - 0.5) < 0.046 && d < 2.7) c.set("#18394d");
      return [x, surface(x, 1) - d, 1.02 + 0.04 * Math.sin(u * Math.PI)];
    });
    const grass: XYZ[] = [];
    if (!winter)
      for (let i = 0; i < 2300; i++) {
        const z = 1 - random(i + 43) * 5.32,
          x = (random(i + 3841) * 2 - 1) * 4.96 * Math.sqrt(1 - 0.94 * ((1 - z) / 5.4) ** 2);
        if (Math.abs(x - fissure(z)) > 0.33) grass.push([x, surface(x, z), z]);
      }
    return { grass, land, ice };
  }, [winter, thaw, freeze, growth]);
  return (
    <>
      <HabitatMesh land={land} />
      <Skin geometry={ice} />
      {!winter && <GrassPatch positions={grass} height={0.16} color="#a8893c" />}
      {[thaw, ...(freeze > 0 ? [freeze] : [])].map((d, i) => (
        <Line
          key={i}
          points={range(140).map((u): XYZ => {
            const x = -5 + 10 * u;
            return [x, surface(x, 1) - d, 1.08];
          })}
          color={i ? "#9bffff" : "#ffdf7f"}
          dashed
          dashSize={0.13}
          gapSize={0.059}
          lineWidth={2}
        />
      ))}
    </>
  );
}
export default function Periglacial() {
  const tr = useT();
  const { params, t, setT } = useLabState("params", "t", "setT");
  const phases = [0.1, 0.4, 0.475, 0.85];
  useLabTick(1 / 50);
  const growth = params.cycles ?? 0.45,
    view = Math.round(params.view ?? 0),
    { thaw, freeze, winter } = season(t);
  return (
    <>
      <ScienceStudio
        key={view}
        slug="periglacial"
        camera={view === 0 ? [-2.7, 5.4, 12.9] : [1.1, 8.8, 3.9]}
        scale={
          view === 0
            ? tr("10 m wide, 5 m deep · 0.7 m active layer · common scale")
            : tr(
                "Ice-wedge polygon network · idealized pattern, not a field survey · relief exaggerated",
              )
        }
        trueScale={
          view === 0
            ? tr("1 scene unit = 1 m · no vertical exaggeration · winter crack drawn wider")
            : tr("Polygon spacing is illustrative · cracks enlarged for clarity")
        }
      >
        {view === 0 ? <Wedge growth={growth} t={t} /> : <Tundra growth={growth} winter={winter} />}
      </ScienceStudio>
      <ScienceReadout>
        {view === 0 && (
          <div className="mb-1 flex flex-wrap items-center justify-center gap-2">
            {[tr("Early thaw"), tr("Deepest thaw"), tr("Freeze-back"), tr("Frozen ground")].map(
              (n, i) => (
                <StudyButton
                  key={n}
                  aria-pressed={Math.abs(t - phases[i]) < 1e-6}
                  onClick={() => {
                    setT(phases[i]);
                  }}
                >
                  {n}
                </StudyButton>
              ),
            )}
            <strong>{tr("Thawed layer {m} m", { m: (thaw - freeze).toFixed(2) })}</strong>
          </div>
        )}
        {winter
          ? tr(
              "Winter: the active layer is frozen; intense cold makes the ground contract and crack.",
            )
          : freeze > 0
            ? tr(
                "Autumn freeze-back: the active layer refreezes from the surface down ({freeze} m frozen).",
                { freeze: freeze.toFixed(2) },
              )
            : tr(
                "Thaw season: the active layer has thawed to {thaw} m of its 0.70 m maximum; the permafrost below stays frozen.",
                { thaw: thaw.toFixed(2) },
              )}{" "}
        {tr("Long-term wedge development {growth}%.", { growth: (growth * 100).toFixed(0) })} <br />
        {tr(
          "Play runs through one year. Wedge development compares how much a wedge has grown, not how fast. Ice-wedge polygons differ from frost-sorted stone circles; neither needs a glacier on site.",
        )}
      </ScienceReadout>
    </>
  );
}
