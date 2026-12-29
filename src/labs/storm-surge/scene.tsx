import { StudyButton } from "../shared/study-button";
import { useEffect, useLayoutEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { GuideLine as Line } from "@/labs/shared/guide-line";
import { useLabState } from "@/lib/store/lab-controls";
import { shelfSetup } from "@/lib/ocean-wave-science";
import { ScienceStudio, ScienceReadout, Arrow } from "../shared/science-kit";
import { Tag } from "../shared/kit";
import { RockMaterial } from "../shared/rock-material";
import { TerrainMaterial, PlantStand } from "../shared/natural-world";
import { sectionSides } from "../shared/section-sides";
import { ShelfWater, WaterSection } from "../shared/shelf-water";
import { terrainBlockGeometry } from "../shared/science-geometry";
import { Buildings } from "../shared/hazard-parts";
import { farmland, fbm, settlement } from "../shared/hazard-utils";
import {
  COAST,
  FLOOD_ROWS,
  FLOOD_STEPS,
  HALF,
  LAND,
  NX,
  NZ,
  X0,
  connectedFlood,
  floorMetres,
} from "./coast";
import { CloudVolume } from "../atmosphere-layers/weather-volumes";
import { useT } from "@/lib/i18n";

export default function StormSurge() {
  const tr = useT();
  const { params, trueScale, setParam } = useLabState("params", "trueScale", "setParam"),
    wind = params.wind ?? 30,
    depth = params.depth ?? 20,
    pressure = params.pressure ?? 3000,
    f = trueScale ? 1 : 1000,
    s = f / 20000;
  const [details, showDetails] = useState(false);
  const levels = [5, 20, 50, 100];
  const reference = useMemo(() => shelfSetup(wind, 20, pressure), [wind, pressure]);
  const result = useMemo(() => shelfSetup(wind, depth, pressure), [wind, depth, pressure]);
  const eta = (x: number) => {
    const i = THREE.MathUtils.clamp(
      ((x - X0) / (COAST - X0)) * (result.points.length - 1),
      0,
      result.points.length - 1,
    );
    return result.points[Math.round(i)].eta;
  };
  const ground = useMemo(() => (x: number, z: number) => floorMetres(x, z, depth) * s, [depth, s]);
  const base = -depth * s - 0.12;
  const floor = useMemo(() => {
    const g = terrainBlockGeometry(
      (x, z) => ground(x + (X0 + LAND) / 2, z),
      LAND - X0,
      HALF * 2,
      200,
      base,
    );
    g.translate((X0 + LAND) / 2, 0, 0);
    const p = g.attributes.position,
      c = new Float32Array(p.count * 3),
      col = new THREE.Color(),
      tone = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        z = p.getZ(i),
        m = floorMetres(x, z, depth),
        n = fbm(x * 5, z * 5);
      if (m < 0.5)
        col
          .set("#b59f78")
          .lerp(tone.set("#d8c49b"), THREE.MathUtils.smoothstep(m, -depth * 0.6, 0.5));
      else if (m < 2.2) col.set("#e2d3ab");
      else if (x < COAST + 0.2) col.set("#9aa565").lerp(tone.set("#cdbf8e"), n * 0.6);
      else col.copy(farmland(x * 1.5, z * 1.5, 0.45));
      col.multiplyScalar(0.9 + 0.2 * n);
      c.set([col.r, col.g, col.b], i * 3);
    }
    g.setAttribute("color", new THREE.BufferAttribute(c, 3));
    return g;
  }, [ground, base, depth]);
  useEffect(() => () => floor.dispose(), [floor]);

  const surface = useMemo(() => {
    const g = new THREE.PlaneGeometry(COAST - 0.08 - X0, HALF * 2, NX, NZ);
    g.rotateX(-Math.PI / 2);
    g.translate((X0 + COAST - 0.08) / 2, 0, 0);
    (g.attributes.position as THREE.BufferAttribute).setUsage(THREE.DynamicDrawUsage);
    return g;
  }, []);
  useEffect(() => () => surface.dispose(), [surface]);
  /** A strip down the front face between two heights at each x, updated in place. */
  const strip = () => {
    const g = new THREE.BufferGeometry();
    g.setAttribute(
      "position",
      new THREE.BufferAttribute(new Float32Array((NX + 1) * 2 * 3), 3).setUsage(
        THREE.DynamicDrawUsage,
      ),
    );
    const idx: number[] = [];
    for (let i = 0; i < NX; i++)
      idx.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3);
    g.setIndex(idx);
    return g;
  };
  // Water on the front face: the still sea below mean sea level, then the water raised by the
  // low pressure, then the water piled up by the wind on top of it.
  const layers = useMemo(() => ({ still: strip(), pressure: strip(), wind: strip() }), []);
  useEffect(() => () => Object.values(layers).forEach((g) => g.dispose()), [layers]);
  /** The pressure part of the rise at x: the pressure drop grows steadily toward the coast. */
  const pressurePart = (x: number) =>
    result.inverseBarometer * THREE.MathUtils.clamp((x - X0) / (COAST - X0), 0, 1);
  const sides = useMemo(() => sectionSides(NX, NZ), []);
  useEffect(() => () => sides.geometry.dispose(), [sides]);
  useLayoutEffect(() => {
    const p = surface.attributes.position as THREE.BufferAttribute,
      chop = trueScale ? 0 : (wind / 45) * 0.019;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        z = p.getZ(i);
      // Wind waves are an optical cue only; the modeled setup is the smooth slope beneath them.
      const waves =
        chop *
        (0.6 * Math.sin(x * 26 + Math.sin(z * 7 + x) * 2) + 0.4 * Math.sin(x * 55 + z * 12)) *
        Math.max(0, 1 - (z / HALF) ** 8) *
        THREE.MathUtils.smoothstep(COAST - x, 0.08, 0.3);
      p.setY(i, eta(x) * s + waves);
    }
    const set = (
      g: THREE.BufferGeometry,
      low: (x: number) => number,
      high: (x: number) => number,
    ) => {
      const q = g.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i <= NX; i++) {
        const x = X0 + (i / NX) * (COAST - 0.08 - X0),
          floorY = ground(x, HALF),
          top = Math.max(floorY, high(x)),
          bottom = Math.min(top, Math.max(floorY, low(x)));
        q.setXYZ(i * 2, x, bottom, HALF + 0.001);
        q.setXYZ(i * 2 + 1, x, top, HALF + 0.001);
      }
      q.needsUpdate = true;
      g.computeBoundingSphere();
    };
    set(
      layers.still,
      (x) => ground(x, HALF),
      () => 0,
    );
    set(
      layers.pressure,
      () => 0,
      (x) => pressurePart(x) * s,
    );
    set(
      layers.wind,
      (x) => pressurePart(x) * s,
      (x) => eta(x) * s,
    );
    p.needsUpdate = true;
    sides.update(p, (i, j) => j * (NX + 1) + i, ground);
    surface.computeVertexNormals();
    surface.computeBoundingSphere();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- eta and pressurePart are redefined each render and read only result, which is listed
  }, [result, s, wind, trueScale, surface, layers, ground, sides]);

  // Low land the water at the coast can reach: a sheet at the coastal water level from the shore
  // to each row's flood limit, with its waterline, and the flood water on the front face.
  const level = result.coastalSetup;
  const flood = useMemo(() => {
    const { limits, wet, width, xAt } = connectedFlood(level, depth),
      y = level * s,
      positions: number[] = [],
      index: number[] = [];
    limits.forEach(({ z }, j) => {
      for (let i = 0; i <= FLOOD_STEPS; i++) {
        positions.push(xAt(i), y, z);
        if (!j || !i) continue;
        const d = j * width + i,
          a = d - width - 1;
        // Extend to the next dry vertex. The terrain depth test clips the
        // water at the intersection, leaving dry islands above the surface.
        if (wet[a] || wet[a + 1] || wet[d - 1] || wet[d])
          index.push(a, d - 1, a + 1, a + 1, d - 1, d);
      }
    });
    const sheet = new THREE.BufferGeometry();
    sheet.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    sheet.setIndex(index);
    sheet.computeVertexNormals();
    const front = FLOOD_ROWS * width,
      face: number[] = [],
      faceIndex: number[] = [];
    for (let i = 0; i <= FLOOD_STEPS; i++) {
      const x = xAt(i);
      face.push(x, Math.min(y, ground(x, HALF)), HALF + 0.001, x, y, HALF + 0.001);
      if (i > 0 && (wet[front + i] || wet[front + i - 1]))
        faceIndex.push(i * 2 - 2, i * 2, i * 2 - 1, i * 2 - 1, i * 2, i * 2 + 1);
    }
    const column = new THREE.BufferGeometry();
    column.setAttribute("position", new THREE.Float32BufferAttribute(face, 3));
    column.setIndex(faceIndex);
    // Land beyond the dunes counts as flooded once the water has topped them.
    const overtopped = limits.some(({ z, x }) => x > COAST + 0.3 && Math.abs(z) < HALF - 0.1);
    return {
      sheet,
      column,
      overtopped,
      line: limits.map(({ z, x }) => [x, y + 0.004, z] as [number, number, number]),
    };
  }, [level, depth, s, ground]);
  useEffect(
    () => () => {
      flood.sheet.dispose();
      flood.column.dispose();
    },
    [flood],
  );

  const town = useMemo(
    () =>
      settlement(
        3.08,
        0,
        34,
        0.75,
        0.085,
        4,
        (x, z) => x > COAST + 0.3 && x < LAND - 0.06 && Math.abs(z) < HALF - 0.06,
      ),
    [],
  );
  const palms = useMemo(() => {
    const out: [number, number, number][] = [];
    for (let i = 0; i < 16; i++) {
      const z = -HALF + 0.08 + (i / 15) * (HALF * 2 - 0.16),
        x = COAST + 0.2 + 0.05 * Math.sin(i * 2.7);
      out.push([x, ground(x, z) - 0.005, z]);
    }
    return out;
  }, [ground]);
  const gauge: [number, number] = [COAST - 0.085, 0.82];
  const gaugeBase = ground(gauge[0], gauge[1]),
    gaugeTop = Math.max(8 * s, 0.25),
    bands = Math.ceil((gaugeTop - gaugeBase) / Math.max(s, 0.01));
  const setupY = result.coastalSetup * s;
  return (
    <>
      <ScienceStudio
        slug="storm-surge"
        camera={[3.5, 4.2, 6.2]}
        scale={tr(
          "1 scene unit = 20 km · heights ×1000 · 100 km flat shelf · steady setup · flooding inland is a bathtub estimate · wind waves and town illustrative",
        )}
        trueScale={tr("1 scene unit = 20 km · real sea-level rise is small beside shelf width")}
      >
        <mesh geometry={floor} castShadow receiveShadow>
          <TerrainMaterial attach="material-0" kind="sand" color="#d4d4d4" vertexColors />
          <RockMaterial attach="material-1" color="#a99474" strata />
        </mesh>
        <mesh geometry={surface} receiveShadow>
          <ShelfWater wind={wind} />
        </mesh>
        <mesh geometry={sides.geometry}>
          <WaterSection depth={s * depth} />
        </mesh>
        <mesh geometry={layers.still}>
          <WaterSection depth={s * depth} opacity={0.94} />
        </mesh>
        <mesh geometry={layers.pressure}>
          <meshBasicMaterial
            color="#5fa6cf"
            transparent
            opacity={0.85}
            depthWrite={false}
            side={THREE.DoubleSide}
          />
        </mesh>
        <mesh geometry={layers.wind}>
          <meshBasicMaterial
            color="#bfe9f2"
            transparent
            opacity={0.92}
            depthWrite={false}
            side={THREE.DoubleSide}
          />
        </mesh>
        <mesh geometry={flood.sheet} receiveShadow>
          <meshBasicMaterial
            color="#219793"
            transparent
            opacity={0.76}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
        <mesh geometry={flood.column}>
          <meshBasicMaterial
            color="#bfe9f2"
            transparent
            opacity={0.9}
            depthWrite={false}
            side={THREE.DoubleSide}
          />
        </mesh>
        {/* Surf at the waterline, wherever the water stops on the beach, dunes or plain. */}
        {depth !== 20 && wind > 0 && (
          <Line
            points={reference.points.map(
              (p, i) =>
                [
                  X0 + ((COAST - X0) * i) / (reference.points.length - 1),
                  p.eta * s,
                  HALF + 0.025,
                ] as [number, number, number],
            )}
            color="#ffc778"
            dashed
            dashSize={0.064}
            gapSize={0.04}
            lineWidth={2}
          />
        )}
        <Line points={flood.line} color="#f4f8f7" lineWidth={2.4} transparent opacity={0.9} />
        <Line
          points={Array.from({ length: NX + 1 }, (_, i) => {
            const x = X0 + (i / NX) * (COAST - X0);
            return [x, eta(x) * s + 0.003, HALF + 0.003] as [number, number, number];
          })}
          color="#a8e2ee"
          lineWidth={2}
        />
        <Line
          points={[
            [X0, 0.002, HALF + 0.004],
            [COAST, 0.002, HALF + 0.004],
          ]}
          color="#f3efe2"
          lineWidth={1.2}
          dashed
          dashSize={0.07}
          gapSize={0.04}
        />
        <group position={[gauge[0], 0, gauge[1]]}>
          {Array.from({ length: Math.max(1, bands) }, (_, k) => {
            const y0 = gaugeBase + k * Math.max(s, 0.01),
              h = Math.min(Math.max(s, 0.01), gaugeTop - y0);
            return h > 0 ? (
              <mesh key={k} position={[0, y0 + h / 2, 0]}>
                <cylinderGeometry args={[0.014, 0.014, h, 10]} />
                <meshStandardMaterial color={k % 2 ? "#f2efe6" : "#c8412f"} roughness={0.6} />
              </mesh>
            ) : null;
          })}
          <mesh position={[0, setupY, 0]}>
            <torusGeometry args={[0.03, 0.006, 8, 24]} />
            <meshBasicMaterial color="#ffd36b" />
          </mesh>
        </group>
        <PlantStand kind="palm" positions={palms} scale={0.12} seed={2} />
        <Buildings items={town} ground={ground} />
        {wind > 0 &&
          [-1.5, 0, 1.5].map((x) => (
            <Arrow
              key={x}
              from={[x - 0.35, 0.48, 0.54]}
              to={[x + 0.35, 0.48, 0.54]}
              color="#cc7730"
              width={2.1}
            />
          ))}
        {wind >= 15 &&
          [
            [-1.8, 0.89, -0.52],
            [-1.3, 1.19, -0.3],
            [-0.28, 0.84, -0.48],
            [0.16, 1.08, -0.45],
            [1.42, 0.72, -0.63],
          ].map((p, i) => (
            <CloudVolume
              key={i}
              position={p as [number, number, number]}
              scale={[0.86, 0.47 + 0.1 * Math.sin(i * 4), 0.63]}
              tint="#969fb0"
              density={22}
              seed={i * 5 + 2}
              opacity={0.35 + (wind / 45) * 0.35}
            />
          ))}
        {details && (
          <Tag
            pos={[-1.8, 1.0, 0]}
            text={tr("Onshore wind {wind} m/s", { wind: wind })}
            short={tr("Wind {wind} m/s", { wind: wind })}
            priority={1}
            note={tr(
              "Wind stress = air density × drag coefficient × wind speed², using 1.225 kg/m³ and a fixed drag coefficient of 0.0015. Whitecaps and clouds grow with the wind but are only illustrative.",
            )}
            occlude={false}
          />
        )}
        <Tag
          pos={[gauge[0] - 0.45, Math.max(setupY, gaugeTop) + 0.2, gauge[1]]}
          text={tr("Setup {result} m", { result: result.coastalSetup.toFixed(2) })}
          priority={2}
          tone="sandstone"
          note={`${
            trueScale
              ? tr(
                  "At Physical scale the tide-gauge post is enlarged so it stays visible, and its bands are not to scale.",
                )
              : tr("Read the tide-gauge post: each red or white band is 1 m.")
          } ${tr(
            "The gold ring marks the modeled water level at the coast. The offshore end is held at mean sea level (dashed line), the coast is closed, and the pressure drop is assumed to grow steadily from zero offshore to its full value at the coast.",
          )}`}
          occlude={false}
        />
        {details && (
          <>
            <Tag
              pos={[0, -depth * s - 0.3, HALF]}
              text={tr("Shelf depth {depth} m", { depth: depth })}
              short={tr("Shelf {depth} m", { depth: depth })}
              priority={1}
              note={tr(
                "The shelf is flat. A shallow shelf lets the wind pile water up more. Real coastal bathymetry, storm track, duration, tide, Coriolis and wave breaking are excluded.",
              )}
              occlude={false}
            />
            <Tag
              pos={[3.3, 0.85, -0.7]}
              text={
                flood.overtopped ? tr("Coast flooded · dunes overtopped") : tr("Low-lying coast")
              }
              short={flood.overtopped ? tr("Flooded") : tr("Coast")}
              tone={flood.overtopped ? "glacier" : undefined}
              note={[
                tr("The town and dunes show what is exposed."),
                flood.overtopped &&
                  tr(
                    "The water at the coast is higher than the dune crest in places, so it pours over and floods the lower land behind.",
                  ),
                tr(
                  "Land lower than the water at the coast and open to the sea is shown flooded: a 'bathtub' estimate that assumes the surge lasts long enough to fill it. Real flooding also depends on how long the surge lasts, drainage and defenses; the model itself calculates the water level only up to the coastline.",
                ),
              ]
                .filter(Boolean)
                .join(" ")}
              occlude={false}
            />
            {level > 0.6 && (
              <Tag
                pos={[COAST - 1.2, eta(COAST - 1.2) * s + 0.22, HALF + 0.02]}
                text={tr("Water piled up by the storm")}
                short={tr("Piled-up water")}
                priority={2}
                note={tr(
                  "On the cut face, the pale band is water piled up by the wind and the blue band beneath it is the rise caused by the low air pressure. Both grow toward the coast; the dashed line is mean sea level.",
                )}
                occlude={false}
              />
            )}
          </>
        )}
      </ScienceStudio>
      <ScienceReadout>
        <div className="mb-1 flex flex-wrap items-center justify-center gap-2">
          {[0, 45].map((w) => (
            <StudyButton
              key={w}
              aria-pressed={wind === w && pressure === (w ? 8000 : 0) && depth === 5}
              onClick={() => {
                setParam("depth", 5);
                setParam("wind", w);
                setParam("pressure", w ? 8000 : 0);
              }}
            >
              {w ? tr("Storm · 5 m") : tr("Calm · 5 m")}
            </StudyButton>
          ))}
          <StudyButton aria-pressed={details} onClick={() => showDetails(!details)}>
            {tr("Section notes")}
          </StudyButton>
          {levels
            .map((d) => d + " m")
            .map((n, i) => (
              <StudyButton
                key={n}
                aria-pressed={depth === levels[i]}
                onClick={() => {
                  setParam("depth", levels[i]);
                }}
              >
                {n}
              </StudyButton>
            ))}
          <strong>
            {flood.overtopped
              ? tr("Coast flooded · dunes overtopped")
              : tr("Dunes hold back the sea")}
          </strong>
          {tr("At 20 m shelf depth the rise is {m} m.", { m: reference.coastalSetup.toFixed(2) })}
        </div>
        {tr(
          "Combined steady setup at the coast {setup} m · wind stress {stress} Pa · pressure drop {drop} Pa ({hpa} hPa), pressure-only rise {rise} m.",
          {
            setup: result.coastalSetup.toFixed(2),
            stress: result.stress.toFixed(2),
            drop: pressure,
            hpa: (pressure / 100).toFixed(0),
            rise: result.inverseBarometer.toFixed(2),
          },
        )}{" "}
        <br />
        <span style={{ color: "#5fa6cf" }} aria-hidden="true">
          {"■"}
        </span>{" "}
        {tr("Rise from low pressure")}
        {" · "}
        <span style={{ color: "#9fd8e6" }} aria-hidden="true">
          {"■"}
        </span>{" "}
        {tr("Water piled up by the wind")}
        {". "}
        {tr(
          "Read the combined setup on the striped tide-gauge post at the coast. Flooding shown inland is a bathtub estimate; tides, waves and flood duration are left out, so this is not a flood forecast.",
        )}
      </ScienceReadout>
    </>
  );
}
