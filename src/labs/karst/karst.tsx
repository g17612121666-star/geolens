import { Line } from "@react-three/drei";
import { useMemo } from "react";
import { Color } from "three";
import { useLabState } from "@/lib/store/lab-controls";
import { useLabTick } from "../tick";
import { useT } from "@/lib/i18n";
import { StudyButton } from "../shared/study-button";
import { ScienceStudio, ScienceReadout } from "../shared/science-kit";
import { HabitatMesh, Skin, Channel, Drift } from "../shared/relief";
import { wild, patch, range, type XYZ } from "../shared/relief-geometry";
import { landscapeNoise as n, landscapeRandom as rand } from "../shared/landscape-noise";
import { inlet, karstSurface, floor, arch, sink, jointDistance } from "./towers";
const moss = new Color("#527743"),
  chalk = new Color("#c9bca8");
function Landscape({ cut, opening }: { cut: boolean; opening: number }) {
  const model = useMemo(() => {
    const ground = (x: number, z: number) => karstSurface(x, z, opening);
    const land = wild({
      cut,
      height: ground,
      width: 1.65,
      resolution: 256,
      size: 0.049,
      count: 4200,
      paint: (x, z, h, c) => {
        c.copy(chalk).lerp(moss, Math.min(1, Math.max(0, (h - 1) * 1.1) + n(6 * x, z * 5) * 0.66));
        if (jointDistance(x, z) < opening * 0.25) c.multiplyScalar(0.51);
        if (x > 2.08) c.set("#73a459");
      },
      plant: (x, z) => (Math.abs(z) > 0.24 && jointDistance(x, z) > 0.5 * opening ? 0.82 : 0),
    });
    const face = (
      start: number,
      end: number,
      low: (x: number) => number,
      high: (x: number) => number,
    ) =>
      patch(135, 26, (u, v, c) => {
        const x = start + (end - start) * u,
          y = low(x) + (high(x) - low(x)) * v;
        c.set("#8d785d").lerp(
          chalk,
          0.12 + 0.46 * n(x * 13, y * 19) + 0.17 * Math.sin(y * 44 + x * 2),
        );
        return [x, y, -0.006];
      });
    const walls = [
      face(
        -3,
        sink - opening,
        () => -0.2,
        (x) => ground(x, 0),
      ),
      face(
        sink - opening,
        2.16,
        () => -0.2,
        (x) => floor(x) - 0.026,
      ),
      face(
        sink + opening,
        2.16,
        (x) => Math.min(arch(x), ground(x, 0)),
        (x) => ground(x, 0),
      ),
      face(
        2.16,
        3,
        () => -0.2,
        (x) => ground(x, 0),
      ),
    ];
    const cave = patch(180, 42, (u, v, c) => {
      const x = sink - opening + u * (3.56 + opening),
        d = 0.43 * Math.sin(Math.PI * v);
      c.set("#342a25").lerp(chalk, n(x * 6, v * 7) * 0.28 + 0.08 * Math.cos(x * 60));
      return [x, floor(x) + v * (arch(x) - floor(x)), -d - 0.018];
    });
    // Close the upstream end of the exposed gallery and line the shaft.
    // Both surfaces meet the vaulted wall even at the widest joint setting.
    if (cut) {
      walls.push(
        patch(16, 42, (u, v, c) => {
          const x = sink - opening;
          c.set("#534333").multiplyScalar(0.6 + 0.4 * n(u * 4, v * 6));
          return [
            x,
            floor(x) + v * (arch(x) - floor(x)),
            -u * (0.43 * Math.sin(Math.PI * v) + 0.018),
          ];
        }),
      );
      walls.push(
        patch(36, 16, (u, v, c) => {
          const x = sink + opening * (2 * u - 1);
          c.set("#45392b").multiplyScalar(0.7 + 0.4 * n(u * 8, v * 3));
          return [
            x,
            floor(x) + v * (ground(x, 0) - floor(x)),
            -0.02 - 0.11 * Math.sin(Math.PI * u),
          ];
        }),
      );
    }
    const street = range(95).map(inlet);
    const river = range(105).map((u): XYZ => {
      const x = sink + u * (2.92 - sink);
      return [x, floor(x) + 0.037, cut ? -0.018 - 0.041 * Math.sin(u * Math.PI * 4) : 0];
    });
    const route: XYZ[] = [
      [sink, 0.791, 0],
      [sink, Math.min(0.75, arch(sink) - 0.055), 0],
      [sink, 0.56, 0],
      [sink, 0.4, 0],
      ...river.filter((_, i) => i % 7 === 0),
      river.at(-1)!,
    ];
    return { land, walls, cave, street, river, route };
  }, [cut, opening]);
  return (
    <>
      <HabitatMesh land={model.land} />
      <Channel path={model.street} width={0.064} count={4} />
      <mesh position={[sink, 0.786, 0]} rotation-x={-Math.PI / 2}>
        <circleGeometry args={[0.085 + opening, 28]} />
        <meshBasicMaterial color="#153c41" />
      </mesh>
      <Channel path={model.river} width={0.126} count={0} />
      <Drift path={model.route} count={1} color="#ffbf38" radius={0.066} pace={1} />
      <Drift path={model.route} count={11} radius={0.022} pace={2} />
      {cut && (
        <>
          {model.walls.map((g, i) => (
            <Skin key={i} geometry={g} />
          ))}
          <Skin geometry={model.cave} />
          <Line
            points={model.route}
            color="#ffc156"
            dashed
            dashSize={0.047}
            gapSize={0.046}
            lineWidth={1.8}
          />
          {range(24).map((u, i) => {
            const x = -1.04 + 2.87 * u,
              h = 0.045 + rand(i) * 0.18;
            return (
              <group key={i}>
                <mesh position={[x, arch(x) - h * 0.43, -0.104]} rotation-z={Math.PI}>
                  <coneGeometry args={[0.018 + h * 0.135, h, 8]} />
                  <meshStandardMaterial color="#d6b07c" />
                </mesh>
                {i % 3 === 0 && (
                  <mesh position={[x, floor(x) + h * 0.4, -0.155]}>
                    <coneGeometry args={[0.063, h * 0.75, 8]} />
                    <meshStandardMaterial color="#b09172" />
                  </mesh>
                )}
              </group>
            );
          })}
        </>
      )}
    </>
  );
}
export default function Karst() {
  const tr = useT(),
    { params, t, trueScale, setParam, setT } = useLabState(
      "params",
      "t",
      "trueScale",
      "setParam",
      "setT",
    );
  useLabTick(1 / 35);
  const cut = params.cutaway > 0.5,
    opening = params.joint ?? 0.06,
    stops = [0, 1 / 20, 0.55, 17 / 20];
  return (
    <>
      <ScienceStudio
        slug="karst"
        camera={[2.5, 3.95, 7.3]}
        fitKey={String(cut)}
        scale={tr("Limestone towers · 10 m per unit · relief ×1.3 · joints enlarged")}
        trueScale={tr(
          "1 scene unit = 10 m · common geometric scale · joints, tracers and vegetation enlarged",
        )}
      >
        <group scale={[1, trueScale ? 1 : 1.3, 1]}>
          <Landscape cut={cut} opening={opening} />
        </group>
      </ScienceStudio>
      <ScienceReadout>
        <div className="mb-1 flex flex-wrap items-center justify-center gap-2">
          {[tr("Swallow hole"), tr("Cave roof"), tr("Underground river"), tr("Spring outlet")].map(
            (n, i) => (
              <StudyButton
                key={n}
                aria-pressed={cut && Math.abs(t - stops[i]) < 0.0001}
                onClick={() => {
                  setParam("cutaway", 1);
                  setT(stops[i]);
                }}
              >
                {n}
              </StudyButton>
            ),
          )}
        </div>
        <span className="formula">{"CaCO₃ + CO₂ + H₂O → Ca²⁺ + 2HCO₃⁻."}</span>{" "}
        {tr("Water containing dissolved CO₂ can dissolve calcite and enlarge connected openings.")}{" "}
        <br />
        {cut
          ? tr(
              "Cutaway slices the block open along the cave passage; the dashed water route is schematic and tracers are enlarged.",
            )
          : tr(
              "The rock hides the passage except where it reaches the spring; switch on Cutaway to see it.",
            )}{" "}
        {tr("Calcite can precipitate from cave water where carbon dioxide escapes.")}
      </ScienceReadout>
    </>
  );
}
