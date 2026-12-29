import { StudyButton } from "../shared/study-button";
import { useMemo, useEffect, useLayoutEffect } from "react";
import * as THREE from "three";
import { useLabState } from "@/lib/store/lab-controls";
import { useLabTick } from "@/labs/tick";
import { annualRiverRegime, catchmentRelief } from "@/lib/river-regime-science";
import { terrainBlockGeometry } from "../shared/science-geometry";
import { ScienceStudio, ScienceReadout } from "../shared/science-kit";
import { RockMaterial } from "../shared/rock-material";
import { TerrainMaterial, PlantStand } from "../shared/natural-world";
import { WaterRibbon, DebrisField } from "../shared/geomorphic-terrain";
import { FlowWaterMaterial } from "../shared/flow-water";
import { Tag } from "../shared/kit";
import { landscapeRandom as random } from "../shared/landscape-noise";
import { Buildings } from "../shared/hazard-parts";
import { farmland, fbm, settlement } from "../shared/hazard-utils";
import { useLang, useT } from "@/lib/i18n";
const hill = catchmentRelief;
const ss = (x: number, a: number, b: number) => THREE.MathUtils.smoothstep(x, a, b);
function Basin({
  snow,
  flow,
  x,
  dam,
  vertical,
}: {
  snow: number;
  flow: number;
  x: number;
  dam: boolean;
  vertical: number;
}) {
  const alpine = x > 0;
  // The snow-fed basin is a craggier mountain valley; the rain-fed one is lowland hills.
  const relief = useMemo(
    () => (u: number, z: number) =>
      (hill(u, z) +
        (alpine
          ? 0.35 * Math.max(0, (1.6 - u) / 3.2) * (fbm(u * 2.2 + 3, z * 2.2) - 0.35)
          : 0.03 * (fbm(u * 2, z * 2) - 0.5))) *
      vertical,
    [alpine, vertical],
  );
  const { geometry, bare, elevations } = useMemo(() => {
    const g = terrainBlockGeometry(relief, 3.2, 3.2, 140, -0.12);
    const p = g.attributes.position,
      c = new Float32Array(p.count * 3),
      col = new THREE.Color(),
      tone = new THREE.Color(),
      elevations = new Float32Array(p.count);
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i),
        z = p.getZ(i),
        h = p.getY(i) / Math.max(vertical, 1e-3),
        n = fbm(u * 3, z * 3);
      col.copy(farmland(u * 1.6, z * 1.6, 0.3));
      col.lerp(tone.set("#3f5e3a"), ss(h, 0.25, 0.4) * 0.8);
      if (alpine) {
        col.lerp(tone.set("#8a9a6a"), ss(h, 0.6, 0.72) * 0.8);
        col.lerp(tone.set("#8b857a"), ss(h, 0.78, 0.9) * (0.5 + 0.5 * n));
      }
      elevations[i] = h + 0.05 * n;
      c.set([col.r, col.g, col.b], i * 3);
    }
    g.setAttribute("color", new THREE.BufferAttribute(c, 3));
    return { geometry: g, bare: c.slice(), elevations };
  }, [vertical, relief, alpine]);
  // Update only the snow cover. Keep terrain, rock and valley shading across days.
  useLayoutEffect(() => {
    if (!alpine) return;
    const colors = geometry.attributes.color;
    const ice = new THREE.Color("#eef3f4");
    const line = 0.85 - Math.min(0.6, snow / 400);
    for (let i = 0; i < colors.count; i++) {
      const cover = ss(snow, 0, 6) * ss(elevations[i], line - 0.04, line + 0.04);
      const j = 3 * i;
      colors.setXYZ(
        i,
        bare[j] + cover * (ice.r - bare[j]),
        bare[j + 1] + cover * (ice.g - bare[j + 1]),
        bare[j + 2] + cover * (ice.b - bare[j + 2]),
      );
    }
    colors.needsUpdate = true;
  }, [geometry, bare, elevations, snow, alpine]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  const houses = useMemo(
    () => settlement(-1.05, 0.55, 9, 0.28, 0.05, alpine ? 4 : 8, (_u, z) => Math.abs(z) > 0.2),
    [alpine],
  );
  const line = Array.from({ length: 65 }, (_, i): [number, number, number] => {
    const x = -1.6 + (i / 64) * 3.2;
    return [x, relief(x, 0) + 0.015, 0];
  });
  return (
    <group position={[x, 0, 0]}>
      <mesh geometry={geometry}>
        <TerrainMaterial
          attach="material-0"
          kind="grass"
          vertexColors
          color="#ffffff"
          roughness={0.95}
        />
        <RockMaterial attach="material-1" color="#c4ad8c" strata />
      </mesh>
      <WaterRibbon
        path={line}
        width={0.018 + Math.min(0.085, Math.sqrt(flow) * 0.045)}
        color="#5994ad"
      />
      <PlantStand
        kind="conifer"
        scale={0.05}
        seed={11}
        positions={Array.from({ length: 72 }, (_, i) => {
          const a = -1.45 + random(i + 378) * 2.9,
            z = -1.45 + random(i + 721) * 2.9;
          return [a, relief(a, z), z] as [number, number, number];
        }).filter(([a, , z]) => Math.abs(z) > 0.18 && hill(a, z) < (alpine ? 0.6 : 0.78))}
      />
      <DebrisField
        points={Array.from({ length: 42 }, (_, i) => {
          const a = -1.5 + random(i + 414) * 3,
            z = (random(i + 886) < 0.5 ? -1 : 1) * (0.1 + random(i + 684) * 0.13);
          return [a, relief(a, z) + 0.005, z];
        })}
        size={0.014}
      />
      <Buildings items={houses} ground={relief} />
      {dam && (
        <mesh
          position={[0.73, relief(0.9, 0) + 0.01 + 0.06 * vertical, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <planeGeometry args={[0.48, 0.7]} />
          <FlowWaterMaterial color="#518da4" opacity={0.8} flow={[0.15, 0]} speed={0.1} />
        </mesh>
      )}
      {dam && (
        <mesh position={[1, relief(1, 0) + 0.12, 0]}>
          <boxGeometry args={[0.12, 0.25, 0.8]} />
          <meshStandardMaterial color="#adb6ae" roughness={0.9} />
        </mesh>
      )}
    </group>
  );
}
export default function RiverHydrology() {
  const tr = useT(),
    locale = useLang() === "es" ? "es-US" : "en-US";
  const { params, t, trueScale, setT } = useLabState("params", "t", "trueScale", "setT");
  useLabTick(1 / 65);
  const dam = params.dam > 0.5,
    a = useMemo(() => annualRiverRegime(false, false), []),
    b = useMemo(() => annualRiverRegime(true, dam), [dam]),
    free = useMemo(() => annualRiverRegime(true, false), []),
    day = Math.min(364, Math.floor(t * 365)),
    av = a.series[day],
    bv = b.series[day],
    f = trueScale ? 0.1 : 1,
    // Fixed axis (undammed snow-fed peak) so switching the dam on visibly lowers the peak.
    max = Math.max(...a.series.map((s) => s.flow), ...free.series.map((s) => s.flow)) * 1.1,
    date = (d: number) =>
      new Date(Date.UTC(2001, 0, d + 1)).toLocaleDateString(locale, {
        day: "numeric",
        month: "short",
        timeZone: "UTC",
      }),
    peak = (series: typeof a.series) =>
      series.reduce((p, s) => (s.flow > p.flow ? s : p), series[0]),
    pa = peak(a.series),
    pb = peak(b.series);
  const days = [
    pa.day,
    pb.day,
    peak(free.series).day,
    free.series.reduce((p, s) => (s.snow > p.snow ? s : p)).day,
  ];
  const poly = (series: typeof a.series) =>
    series
      .map(
        (s) => `${(35 + (s.day / 364) * 530).toFixed(3)},${(78 - (s.flow / max) * 67).toFixed(3)}`,
      )
      .join(" ");
  return (
    <>
      <ScienceStudio
        slug="river-hydrology"
        camera={[4, 5, 8]}
        scale={tr("Two invented 100 km² catchments · relief ×10 · channel width symbolic")}
        trueScale={tr(
          "Terrain uses 1 scene unit = 3.125 km · river width, dam and vegetation remain enlarged symbols",
        )}
      >
        {[av, bv].map((sample, i) => (
          <group key={i} position={[i ? 3.58 : -0.72, 0, 1.6]}>
            <mesh position={[0, 0.48, 0]}>
              <boxGeometry args={[0.085, 0.96, 0.085]} />
              <meshStandardMaterial color="#48555c" />
            </mesh>
            <mesh position={[0, (0.48 * sample.flow) / max, 0.055]}>
              <boxGeometry args={[0.094, Math.max(0.002, (0.96 * sample.flow) / max), 0.028]} />
              <meshBasicMaterial color={i ? "#87dfff" : "#ffcf82"} />
            </mesh>
            <mesh position={[0, (0.96 * (i ? pb : pa).flow) / max, 0.08]}>
              <boxGeometry args={[0.16, 0.015, 0.02]} />
              <meshBasicMaterial color="#f9f4dc" />
            </mesh>
          </group>
        ))}
        <Basin x={-2.15} snow={0} flow={av.flow} dam={false} vertical={f} />
        <Basin x={2.15} snow={bv.snow} flow={bv.flow} dam={dam} vertical={f} />
        <Tag
          pos={[-2.15, 0.25, 2]}
          text={tr("Rain-fed · {av} m³/s", { av: av.flow.toFixed(2) })}
          note={tr(
            "An invented maritime regime with wetter winters. 40% of the rain is lost (for example to evaporation) and a ten-day store delays the rest. Not fitted to the Thames.",
          )}
          occlude={false}
        />
        <Tag
          pos={[2.15, 0.25, 2]}
          text={tr("Snow-fed · {bv} m³/s", { bv: bv.flow.toFixed(2) })}
          note={tr(
            "An invented temperature cycle stores winter snowfall. Above 0 °C, up to 3 mm of snow-water equivalent melts per degree per day, and a seven-day store delays the runoff. The dam adds a 60-day reservoir, not a real operating rule.",
          )}
          occlude={false}
        />
      </ScienceStudio>
      <ScienceReadout>
        <div className="mb-1 flex flex-wrap items-center justify-center gap-2">
          {[tr("Rain-fed peak"), tr("Snow-fed peak"), tr("Undammed peak"), tr("Most stored snow")]
            .filter((_, i) => dam || i !== 2)
            .map((n, i) => (
              <StudyButton
                key={n}
                aria-pressed={day === days[!dam && i === 2 ? 3 : i]}
                onClick={() => {
                  const d = days[!dam && i === 2 ? 3 : i];
                  setT((d + 0.5) / 365);
                }}
              >
                {n}
              </StudyButton>
            ))}
        </div>
        <svg
          viewBox="0 0 600 106"
          className="mx-auto h-28 w-full"
          role="img"
          aria-label={tr(
            "Annual daily discharge: rain-fed in gold and snow-fed in blue (dashed: snow-fed without the dam), linked to the selected day",
          )}
        >
          <line x1="35" x2="565" y1="78" y2="78" stroke="#718a84" />
          <polyline
            points={poly(a.series)}
            fill="none"
            stroke="var(--color-sandstone)"
            strokeWidth="2"
          />
          {dam && (
            <polyline
              points={poly(free.series)}
              fill="none"
              stroke="var(--color-ice)"
              strokeWidth="1.5"
              strokeDasharray="4 4"
              opacity="0.6"
            />
          )}
          <polyline points={poly(b.series)} fill="none" stroke="var(--color-ice)" strokeWidth="2" />
          <line
            x1={35 + (day / 364) * 530}
            x2={35 + (day / 364) * 530}
            y1="10"
            y2="80"
            stroke="var(--color-chalk)"
          />
          <text x="1" y="14" fill="var(--color-mist)" fontSize="12">
            {max.toFixed(1)}
          </text>
          <text x="1" y="42" fill="var(--color-mist)" fontSize="12">
            {"m³/s"}
          </text>
          <text x="35" y="101" fill="var(--color-mist)" fontSize="12">
            {tr("Jan")}
          </text>
          <text x="295" y="101" fill="var(--color-mist)" fontSize="12">
            {tr("Jul")}
          </text>
          <text x="540" y="101" fill="var(--color-mist)" fontSize="12">
            {tr("Dec")}
          </text>
        </svg>
        {tr("{date} · snow store {snow} mm water equivalent, melt {melt} mm/day.", {
          date: date(day),
          snow: bv.snow.toFixed(0),
          melt: bv.melt.toFixed(1),
        })}{" "}
        {tr(
          "Annual peak: rain-fed (gold) {rain} m³/s on {rainDate}; snow-fed (blue) {snow} m³/s on {snowDate}.",
          {
            rain: pa.flow.toFixed(1),
            rainDate: date(pa.day),
            snow: pb.flow.toFixed(1),
            snowDate: date(pb.day),
          },
        )}{" "}
        {dam &&
          tr("Without the dam (dashed), the snow-fed peak would be {flow} m³/s on {date}.", {
            flow: peak(free.series).flow.toFixed(1),
            date: date(peak(free.series).day),
          })}
        <br />
        {tr("Day {day} of a repeating year.", { day: day + 1 })}{" "}
        {dam
          ? tr("Dam on: the reservoir stores the melt peak and releases it more slowly.")
          : tr("Dam off.")}{" "}
        {tr(
          "Both regimes are invented and repeat every year; they are not forecasts or records of real rivers.",
        )}
      </ScienceReadout>
    </>
  );
}
