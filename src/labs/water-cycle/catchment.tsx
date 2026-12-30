import { RainCloud } from "../shared/rain-cloud";
import { Swell } from "../shared/swell";
import { useMemo, useState, useRef } from "react";
import { Color, type Group } from "three";
import { Line } from "@react-three/drei";
import { useLabState } from "@/lib/store/lab-controls";
import { useLabTick, useLabFrame } from "../tick";
import { ScienceStudio, ScienceReadout } from "../shared/science-kit";
import { StudyButton } from "../shared/study-button";
import { useLang, useT, msg } from "@/lib/i18n";
import { patch, range, type XYZ } from "../shared/relief-geometry";
import { Drift, Skin } from "../shared/relief";
import { Woodland } from "../shared/woodland";
import { Buildings } from "../shared/hazard-parts";
import { settlement } from "../shared/hazard-utils";
import { FlowWaterMaterial } from "../shared/flow-water";
import { landscapeRandom as r, landscapeNoise as n } from "../shared/landscape-noise";
import { ramp } from "../shared/shores";
import { Current } from "../shared/weather-flow";
import { RainStreaks } from "../atmosphere-layers/weather-volumes";
import { divideZ, edge, ground, center, thalweg, head, lakeRadius, storage } from "./divide";

function catchment() {
  const mesh = patch(295, 184, (u, v, c) => {
    const x = u * 6.6 - 3.3,
      z = (2 * v - 1) * edge,
      y = ground(x, z),
      f = n(8 * x, 7 * z);
    c.set("#e1bc7a").lerp(new Color("#7da049"), ramp((y - 0.027) / 0.092));
    c.lerp(new Color("#254b32"), ramp(y * 0.86 + f * 0.39));
    c.lerp(new Color("#897568"), ramp((y - 0.79) / 0.57)).lerp(
      new Color("#eef9ff"),
      ramp((y + f * 0.23 - 1.43) / 0.21),
    );
    if (lakeRadius(x, z) < 1.05) c.set("#a67e53");
    if (Math.abs(z - center(x)) < 0.13) c.set("#b39d71");
    const slope = (ground(x + 0.023, z) - y) / 0.023;
    const ridge = (ground(x, z - 0.024) - y) / 0.024;
    const light = Math.max(0.64, Math.min(1.15, 0.91 + 0.14 * slope - 0.096 * ridge));
    c.multiplyScalar(light * (0.74 + 0.34 * n(33 * x, z * 35) + 0.12 * f));
    return [x, y, z];
  });
  const trees: XYZ[] = [],
    sizes: number[] = [];
  for (let i = 1; i < 4800; i++) {
    const x = r(i) * 4.59 - 3.17,
      z = (r(i + 5403) - 0.5) * 3.7,
      h = ground(x, z);
    if (
      h < 0.14 ||
      h > 1.06 ||
      Math.abs(z - center(x)) < 0.21 ||
      lakeRadius(x, z) < 1.19 ||
      n(x * 3, z * 3) < 0.48 ||
      Math.hypot(x - 0.45, z - 0.86) < 0.61
    )
      continue;
    trees.push([x, h - 0.012, z]);
    sizes.push(0.026 + 0.052 * r(i + 9530));
  }
  const town = settlement(
    0.42,
    0.95,
    33,
    0.54,
    0.105,
    62,
    (x, z) => ground(x, z) > 0.085 && z > center(x) + 0.26,
  );
  const sea = patch(134, 105, (u, v, c) => {
    const z = (2 * v - 1) * edge,
      x = 0.73 + u * 2.57,
      y = ground(x, z),
      f = n(x * 23, z * 39);
    c.set("#083758")
      .lerp(new Color("#1fa3ad"), ramp(1 + y * 2.7))
      .lerp(new Color("#d9ffff"), ramp(1 + y * 29) * f);
    c.multiplyScalar(0.86 + 0.26 * f);
    return [x, 0.008 * f, z];
  });
  return { mesh, trees, sizes, town, sea };
}
const aquifer = (rain: number) =>
  [0, 1, 2, 3].map((i) =>
    patch(i < 2 ? 215 : 104, 68, (u, v, c) => {
      const x = i < 2 ? u * 6.6 - 3.3 : i === 2 ? -3.3 : 3.3,
        z = i < 2 ? (i === 0 ? edge : -edge) : (2 * u - 1) * edge;
      const top = ground(x, z),
        y = -0.79 + v * (0.79 + Math.max(0, top)),
        f = n(x * 9 + z * 5, y * 12);
      if (y > top) c.set("#116c87");
      else if (y < -0.54 + 0.05 * Math.sin(x * 3 + z)) c.set("#464448");
      else if (y < head(x, rain))
        c.set("#174363").lerp(new Color("#56bdd0"), ramp((y + 0.5) * 1.54));
      else c.set(top - y < 0.079 ? "#594329" : "#b48559");
      c.multiplyScalar(0.68 + 0.34 * f + 0.19 * n(67 * x, 59 * y + z));
      return [x, y, z];
    }),
  );
function Storm({ rain }: { rain: number }) {
  const group = useRef<Group>(null);
  useLabFrame((t) => {
    if (group.current) group.current.position.x = -1.58 + 0.36 * Math.cos(t * 2 * Math.PI);
  });
  return (
    <group ref={group} position={[-1.58, 2.23, 0.13]}>
      <group scale={[1.2 + 0.28 * rain, 0.65 + rain * 0.18, 1.28]} position={[0, -0.63, 1.088]}>
        <RainCloud rain={rain} />
      </group>
      <RainStreaks
        width={1.69}
        depth={1.09}
        count={Math.round(120 + rain * 520)}
        height={1.91}
        wind={-0.13}
        position={[0, 0, 0]}
      />
    </group>
  );
}
function Valley({ rain, draw, divide }: { rain: number; draw: number; divide: boolean }) {
  const { mesh, sea, town, trees, sizes } = useMemo(catchment, []);
  const walls = useMemo(() => aquifer(rain), [rain]);
  const river = useMemo(
    () =>
      patch(185, 10, (u, v, c) => {
        const x = -3.25 + u * 4.95,
          z = center(x) + (v * 2 - 1) * (0.052 + 0.042 * u + 0.023 * rain);
        c.set("#10759d").lerp(new Color("#bce8ee"), n(x * 16, z * 18) * 0.56);
        return [x, Math.max(0.009, thalweg(x) + 0.029 + 0.017 * rain), z];
      }),
    [rain],
  );
  const rapids = useMemo(
    () =>
      [-0.031, 0.021].map((offset) =>
        range(122).map((u): XYZ => {
          const x = -3.21 + 4.67 * u;
          return [
            x,
            Math.max(0.012, thalweg(x) + 0.038 + 0.017 * rain),
            center(x) + offset + 0.01 * Math.sin(24 * x),
          ];
        }),
      ),
    [rain],
  );
  const rim = useMemo(
    () =>
      [
        ...range(162).map((u) => {
          const x = 1.43 - u * 4.72;
          return [x, divideZ(x, -1)] as const;
        }),
        ...range(162)
          .slice(1)
          .map((u) => {
            const x = -3.29 + u * 4.72;
            return [x, divideZ(x, 1)] as const;
          }),
      ].map(([x, z]): XYZ => [x, ground(x, z) + 0.026, z]),
    [],
  );
  const { level, radius } = storage(draw);
  const pipe: XYZ[] = [
    [-0.53, level + 0.025, -1.03],
    [0.01, 0.54, -0.93],
    [0.29, 0.57, -0.21],
    [0.49, 0.58, 0.87],
  ];
  return (
    <>
      <Skin geometry={mesh} />
      <Swell geometry={sea} bay />
      <Skin geometry={river} water />
      {rapids.map((path, i) => (
        <Drift
          key={i}
          path={path}
          count={12 + i * 5}
          pace={2 + rain * 3}
          radius={0.008 + 0.007 * rain}
          color="#ddffff"
        />
      ))}
      {walls.map((g, i) => (
        <Skin key={i} geometry={g} water />
      ))}
      <Woodland trees={trees} sizes={sizes} />
      <Buildings items={town} ground={ground} />
      <mesh
        rotation-x={-Math.PI / 2}
        position={[-0.53, level + 0.003, -1.03]}
        scale={[0.64 * radius, 0.47 * radius, 1]}
      >
        <circleGeometry args={[1, 100]} />
        <FlowWaterMaterial color="#17829e" opacity={1} speed={0.23} />
      </mesh>
      {draw > 0 && (
        <>
          <Line
            points={pipe}
            color="#eab24b"
            lineWidth={2}
            dashed
            dashSize={0.067}
            gapSize={0.046}
          />
          <Drift path={pipe} count={5} radius={0.029} color="#ffe984" />
        </>
      )}
      {divide && (
        <Line points={rim} dashed dashSize={0.09} gapSize={0.05} color="#ffcb44" lineWidth={2.2} />
      )}
      <Storm rain={rain} />
    </>
  );
}
const fmt = (n: number) => Math.round(n).toLocaleString("en-US");
const paths: { name: string; color: string; note: string }[] = [
  {
    name: msg("Evaporation"),
    color: "#e9c18a",
    note: msg(
      "Liquid water becomes invisible water vapor, mainly using energy from the Sun. Clouds are droplets or ice, not vapor.",
    ),
  },
  {
    name: msg("Atmospheric transport"),
    color: "#b9d8e6",
    note: msg(
      "Wind carries water vapor and cloud droplets. The arrow shows direction only, not a measured wind.",
    ),
  },
  {
    name: msg("Precipitation"),
    color: "#7fccea",
    note: msg("Rain or snow falls from clouds. Vegetation intercepts some precipitation."),
  },
  {
    name: msg("Surface runoff"),
    color: "#86d6e9",
    note: msg(
      "Overland flow and rivers carry water downhill toward the outlet. Divides separate surface catchments.",
    ),
  },
  {
    name: msg("Infiltration"),
    color: "#72bcce",
    note: msg(
      "Water soaks into the soil. Percolation then carries it down through the unsaturated zone to the water table.",
    ),
  },
  {
    name: msg("Groundwater flow"),
    color: "#509ca9",
    note: msg(
      "Groundwater flows slowly from high to low hydraulic head through pores and fractures, not through open caverns.",
    ),
  },
  {
    name: msg("Transpiration"),
    color: "#9ac794",
    note: msg(
      "Roots take up soil water and leaves release it as water vapor through tiny pores called stomata.",
    ),
  },
  {
    name: msg("Snowmelt"),
    color: "#dbe8e9",
    note: msg(
      "Snow and ice store water. Melting changes it to liquid, which can infiltrate or run off.",
    ),
  },
];
const returns = [
  [0, 1, 2, 3],
  [0, 1, 2, 4, 5],
];
export default function WaterCycle() {
  const [underground, setUnderground] = useState(false);
  const { params, setParam } = useLabState("params", "setParam");
  const tr = useT();
  useLabTick(1 / 20);
  const abstraction = params.abstraction ?? 0,
    basin = params.basin > 0.5,
    focus = Math.round(params.transfer ?? 3),
    path = paths[focus];
  const viaGround = focus === 4 || focus === 5 || (focus < 3 && underground);
  const route = returns[viaGround ? 1 : 0];
  const step = route.indexOf(focus);
  function trace(index: number) {
    setParam("transfer", index);
    setParam("singlePath", 1);
  }
  const es = useLang() === "es";
  const { playing, toggle } = useLabState("playing", "toggle");
  const rain = params.storm ?? 0.48;
  const { left: remaining, used: withdrawn } = storage(abstraction);
  const routes = useMemo((): XYZ[][] => {
    const z = edge + 0.026;
    const toBase = -1.58;
    const rainpoint: XYZ = [toBase, 2.18, viaGround ? z : center(toBase)];
    const entry: XYZ = [toBase, ground(toBase, edge) + 0.04, z];
    const origin: XYZ = [toBase, head(toBase, rain) - 0.066, z];
    return [
      [
        [2.35, 0.024, 0.31],
        [2.55, 0.75, 0.31],
        [2.32, 1.56, 0.31],
        [1.89, 2.22, 0.31],
      ],
      [[1.89, 2.22, 0.31], [0.69, 2.45, 0.25], [-0.58, 2.43, 0.1], rainpoint],
      viaGround
        ? [rainpoint, [toBase, 1.58, z], entry]
        : [
            rainpoint,
            [-1.54, 1.67, center(toBase)],
            [-1.57, 1.01, center(toBase)],
            [toBase, thalweg(toBase) + 0.064, center(toBase)],
          ],
      range(102).map((u): XYZ => {
        const x = toBase + u * 3.57;
        return [x, Math.max(0.047, thalweg(x) + 0.083), center(x)];
      }),
      [entry, [toBase - 0.03, entry[1] * 0.66, z], [toBase + 0.036, entry[1] * 0.39, z], origin],
      range(67).map((u): XYZ => {
        const x = toBase + u * 3.56;
        return [x, head(x, rain) - 0.066 - 0.051 * Math.sin(u * Math.PI), z];
      }),
      [
        [-0.45, ground(-0.45, 0.96) + 0.14, 0.96],
        [-0.28, 1.29, 1.01],
        [-0.13, 1.95, 0.7],
        [-0.21, 2.3, 0.43],
      ],
      range(46).map((u): XYZ => {
        const x = -2.97 + 1.09 * u,
          z = -1.4 * (1 - u) + center(x) * u;
        return [x, ground(x, z) + 0.069, z];
      }),
    ];
  }, [rain, viaGround]);
  return (
    <>
      <ScienceStudio
        slug="water-cycle"
        camera={[1.08, 5.85, 8.3]}
        scale={tr("Catchment cutaway · conceptual stores and transfers, not to scale")}
        trueScale={tr(
          "No common scale for land, atmosphere and pore water · sizes are illustrative",
        )}
      >
        <Valley rain={rain} draw={abstraction} divide={basin} />
        {routes.map((points, i) =>
          params.singlePath > 0.5 && i !== focus ? null : (
            <Current
              key={i}
              points={points}
              size={i === focus ? 0.074 : 0.037}
              pace={2}
              count={i === focus ? 5 : 2}
              opacity={i === focus ? 1 : 0.46}
              color={i === focus ? "#fa8f17" : paths[i].color}
            />
          ),
        )}
      </ScienceStudio>
      <ScienceReadout>
        <div className="flex items-center flex-wrap justify-center gap-2 mb-1">
          <StudyButton onClick={toggle} aria-pressed={playing}>
            {es ? (playing ? "Pausa" : "Animar") : playing ? "Pause flows" : "Animate flows"}
          </StudyButton>
          <label>
            {es ? "Lluvia" : "Rainfall"}{" "}
            <input
              min={0}
              max={1}
              step={0.01}
              type="range"
              value={rain}
              onChange={(e) => setParam("storm", Number(e.target.value))}
            />
          </label>
        </div>
        <div className="mb-1 flex flex-wrap items-center justify-center gap-2">
          {[tr("Full reservoir"), tr("Withdraw 3,000 m³"), tr("Withdraw 6,000 m³")].map((n, i) => (
            <StudyButton
              key={n}
              aria-pressed={basin && abstraction === i * 0.5}
              onClick={() => {
                setParam("basin", 1);
                setParam("abstraction", i * 0.5);
              }}
            >
              {n}
            </StudyButton>
          ))}
        </div>
        <div className="mb-2 flex flex-wrap items-center justify-center gap-1">
          {[tr("Surface route"), tr("Underground route")].map((label, i) => (
            <StudyButton
              key={label}
              aria-pressed={params.singlePath > 0.5 && step >= 0 && Number(viaGround) === i}
              onClick={() => {
                setUnderground(i === 1);
                trace(0);
              }}
            >
              {label}
            </StudyButton>
          ))}
          {params.singlePath > 0.5 && step >= 0 && (
            <>
              <StudyButton
                disabled={step === 0}
                onClick={() => {
                  setUnderground(viaGround);
                  trace(route[step - 1]);
                }}
              >
                {tr("Previous step")}
              </StudyButton>
              <span className="font-mono">
                {step + 1}/{route.length}
              </span>
              <StudyButton
                onClick={() => {
                  setUnderground(viaGround);
                  trace(route[(step + 1) % route.length]);
                }}
              >
                {step === route.length - 1 ? tr("Restart route") : tr("Next step")}
              </StudyButton>
            </>
          )}
          {params.singlePath > 0.5 && (
            <StudyButton onClick={() => setParam("singlePath", 0)}>
              {tr("Show all paths")}
            </StudyButton>
          )}
        </div>
        <strong className="text-chalk">{tr(path.name)}.</strong> {tr(path.note)}{" "}
        <span className="formula">
          {tr("Reservoir {left} + human use {used} = 10,000 m³", {
            left: fmt(remaining),
            used: fmt(withdrawn),
          })}
        </span>{" "}
        <br />
        {es
          ? "La lluvia modifica el caudal ilustrado y el nivel freático. El balance del embalse solo incluye las extracciones. "
          : "Rainfall changes the illustrated flow and water table. The reservoir budget isolates withdrawals. "}
        {tr(
          "Closed teaching budget: abstraction moves water from the reservoir to the human-use store, so the local store shrinks while the total stays the same.",
        )}{" "}
        {basin
          ? tr("The gold dashed line follows the drainage divide; the outlet faces the ocean.")
          : ""}
      </ScienceReadout>
    </>
  );
}
