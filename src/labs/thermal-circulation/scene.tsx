import { useMemo } from "react";
import { Color } from "three";
import { useLabState } from "@/lib/store/lab-controls";
import { useLabTick } from "../tick";
import { ScienceStudio, ScienceReadout } from "../shared/science-kit";
import { StudyButton } from "../shared/study-button";
import { shoreMesh, inside, ramp } from "../shared/shores";
import { HabitatMesh } from "../shared/relief";
import { TidalSurface } from "../shared/tidal-surface";
import { Buildings } from "../shared/hazard-parts";
import { settlement } from "../shared/hazard-utils";
import { range, type XYZ } from "../shared/relief-geometry";
import { Current, Billows, type Puff } from "../shared/weather-flow";
import { landscapeRandom as r } from "../shared/landscape-noise";
import { breeze, harbor, shoreline } from "./breeze";
import { useT } from "@/lib/i18n";
function Harbor({ coast, urban, dusk }: { coast: boolean; urban: boolean; dusk: number }) {
  const { land, ground, town, skyline } = useMemo(() => {
    const ground = (x: number, z: number) => harbor(x, z, coast, urban);
    const blocks = (x: number, z: number) => Math.abs(x) < 1.41 && Math.abs(z) < 1.38;
    const land = shoreMesh(
      ground,
      (x, z, y, c) => {
        c.set("#f1d187")
          .lerp(new Color("#86a54d"), ramp((y - 0.04) / 0.091))
          .lerp(new Color("#82694a"), ramp((y - 0.38) / 0.47));
        if (urban && blocks(x, z))
          c.set(Math.abs(Math.sin(x * 9) * Math.cos(z * 9)) < 0.18 ? "#3b4a56" : "#b2886d");
        c.lerp(new Color("#1a334a"), dusk * 0.34);
      },
      (x, z) => (ground(x, z) > 0.146 && !blocks(x, z) ? 0.69 : 0),
    );
    const town = settlement(
      coast ? 1 : 0,
      0.1,
      63,
      1.92,
      0.13,
      6,
      (x, z) =>
        inside(x, z) &&
        (!coast || x > shoreline(z) + 0.32) &&
        ground(x, z) < 0.176 &&
        (!urban || !blocks(x, z)),
    );
    const skyline = urban
      ? range(81).map((_, i) => {
          const x = ((i % 9) - 4) * 0.3,
            z = (Math.floor(i / 9) - 4) * 0.298;
          return { x, z, h: 0.093 + (0.16 + 0.54 * r(i + 47)) * Math.exp(-1.3 * (x * x + z * z)) };
        })
      : [];
    return { land, ground, town, skyline };
  }, [coast, urban, dusk]);
  return (
    <>
      <HabitatMesh land={land} />
      {coast && <TidalSurface bed={ground} />}
      <Buildings items={town} ground={ground} />
      {skyline.map(({ x, z, h }, i) => (
        <group key={i} position={[x, ground(x, z) + h / 2, z]}>
          <mesh>
            <boxGeometry args={[0.181, h, 0.195]} />
            <meshStandardMaterial color={["#acbfc8", "#546a80", "#e1d9c7"][i % 3]} />
          </mesh>
          <mesh position-y={h * 0.23}>
            <boxGeometry args={[0.186, 0.033, 0.201]} />
            <meshBasicMaterial color={dusk > 0.45 ? "#ffcf6a" : "#477087"} />
          </mesh>
        </group>
      ))}
      {dusk > 0.2 &&
        town.map(({ x, z }, i) => (
          <mesh key={i} position={[x + 0.062, ground(x, z) + 0.06, z + 0.054]}>
            <sphereGeometry args={[0.019, 6, 6]} />
            <meshBasicMaterial color="#ffe399" />
          </mesh>
        ))}
    </>
  );
}
export default function ThermalCirculation() {
  const tr = useT(),
    { params, t, trueScale, setT } = useLabState("params", "t", "trueScale", "setT");
  useLabTick(1 / 50);
  const hour = t * 24,
    urban = params.urban > 0.5,
    coast = (params.landsea ?? 1) > 0.5 && !urban,
    c = breeze(hour, urban, coast),
    direction = c.sign,
    weak = Math.abs(c.contrast) < 1.5,
    f = trueScale ? 0.25 : 1;
  const cells = useMemo(
    () =>
      !direction
        ? []
        : (urban ? [-1, 1] : [1]).map((side) => {
            const from = urban ? 2.32 * side : -2.31 * direction,
              to = urban ? 0.08 * side : 1.79 * direction;
            const low = urban ? 0.98 : 0.52,
              top = 2.19;
            return range(4).map((k, i) =>
              range(46).map((u): XYZ => {
                const a = ((i + u) * Math.PI) / 2 - Math.PI * 0.75;
                const curve = (v: number) => Math.sign(v) * Math.abs(v) ** 0.61;
                return [
                  (from + to) / 2 + ((to - from) / 2) * curve(Math.cos(a)),
                  (low + top) / 2 + ((top - low) / 2) * curve(Math.sin(a)),
                  0.46 + 0.3 * Math.sin(a * 2),
                ];
              }),
            );
          }),
    [urban, direction],
  );
  const clouds = useMemo(
    () =>
      range(32).map((_, i): Puff => [
        (urban ? 0 : direction * 1.74) + 0.98 * (r(80 + i) - 0.5),
        1.54 + 0.29 * r(i + 11),
        -0.62 + 0.55 * r(i + 48),
        0.27,
        0.17 + 0.14 * r(i + 181),
        0.32,
        0.48 + 0.48 * r(i + 110),
      ]),
    [urban, direction],
  );
  return (
    <>
      <ScienceStudio
        slug="thermal-circulation"
        lights={false}
        camera={[1.2, 4.4, 7.6]}
        scale={tr(
          "Heights are multiplied by four. The model sets the temperatures. Trees, buildings and clouds are enlarged",
        )}
        trueScale={tr(
          "The scene spans 20 km across and 2 km vertically. Trees and buildings are enlarged",
        )}
      >
        <hemisphereLight args={["#b7dbff", "#ebad85", 1.24 + c.day * 0.59]} />
        <directionalLight
          position={[4 * Math.sin(2 * Math.PI * t), 5, -1]}
          intensity={1.08 + 1.22 * c.day}
          color={c.day > 0.5 ? "#ffe8c6" : "#84b3ff"}
        />
        <group scale-y={f}>
          <Harbor urban={urban} coast={coast} dusk={Math.round((1 - c.day) * 10) / 10} />
          {cells.map((cell, j) =>
            cell.map((path, i) => (
              <Current
                key={j * 4 + i}
                points={path}
                color={["#4ddaff", "#fa6430", "#ffad44", "#258edc"][i]}
                count={weak ? 1 : 2}
                pace={weak ? 4 : 9}
                size={0.095}
              />
            )),
          )}
          {!weak && <Billows puffs={clouds} />}
        </group>
        <mesh
          position={[
            2.69 * Math.cos(2 * Math.PI * (t - 0.25)),
            1.16 + 1.48 * Math.abs(Math.sin(2 * Math.PI * (t - 0.25))),
            -1.63,
          ]}
        >
          <sphereGeometry args={[0.237, 36, 24]} />
          <meshBasicMaterial color={c.day > 0.5 ? "#ffbd29" : "#afbfdc"} />
        </mesh>
      </ScienceStudio>
      <ScienceReadout>
        <div className="mb-2 flex flex-wrap items-center justify-center gap-2">
          <strong style={{ color: c.left > c.right ? "#feb161" : "#7ecffe" }}>
            {c.left.toFixed(1)} °C
          </strong>
          {[3, 9, 15, 21].map((h) => (
            <StudyButton
              key={h}
              aria-pressed={Math.abs(hour - h) < 0.01}
              onClick={() => setT(h / 24)}
            >
              {String(h).padStart(2, "0")}:00
            </StudyButton>
          ))}
          <strong style={{ color: c.left < c.right ? "#feb161" : "#7ecffe" }}>
            {c.right.toFixed(1)} °C
          </strong>
        </div>
        {tr("Local hour {hour}. Temperature difference (right minus left) {contrast} °C.", {
          hour: hour.toFixed(1),
          contrast: c.contrast.toFixed(1),
        })}{" "}
        {urban
          ? tr(
              "Urban heat island: surface air flows from the cooler countryside toward the warmer city, where it rises. (Urban heat replaces the coast while it is on.)",
            )
          : !coast
            ? tr("Both settings are off: equal temperature gives no thermal circulation.")
            : direction === 0
              ? tr(
                  "Sea and land are equally warm: no thermal circulation while the breeze changes direction.",
                )
              : direction > 0
                ? weak
                  ? tr("Weak sea breeze: land warmer than sea, surface flow onshore.")
                  : tr("Sea breeze: land warmer than sea, surface flow onshore.")
                : weak
                  ? tr("Weak land breeze: land cooler than sea, surface flow offshore.")
                  : tr("Land breeze: land cooler than sea, surface flow offshore.")}{" "}
        <br />
        {tr(
          "Press Play to follow the Sun through the day. On a real coast, strong winds can keep the breeze from reversing at night.",
        )}
      </ScienceReadout>
    </>
  );
}
