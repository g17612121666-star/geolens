import { StudyButton } from "@/labs/shared/study-button";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { GuideLine as Line } from "@/labs/shared/guide-line";
import { PLANETS, planetPosition, planetRadiusAtOrbitScale } from "@/lib/planet-science";
import { AU_KM } from "@/lib/distance-science";
import { useLabState } from "@/lib/store/lab-controls";
import { useLabTick } from "@/labs/tick";
import { useIsCompact } from "@/hooks/use-media";
import { ScienceStudio, ScienceReadout } from "../shared/science-kit";
import { Tag } from "../shared/kit";
import { PlanetBody } from "./planet-bodies";
import { StarMesh } from "@/components/globe/star";
import { useT } from "@/lib/i18n";
function Orbit({ index, scale }: { index: number; scale: number }) {
  const path = useMemo(
    () =>
      Array.from(
        { length: 321 },
        (_, i) =>
          planetPosition(index, (PLANETS[index].period * i) / 320).map((v) => v * scale) as [
            number,
            number,
            number,
          ],
      ),
    [index, scale],
  );
  return (
    <Line points={path} color={PLANETS[index].color} transparent opacity={0.68} lineWidth={1.4} />
  );
}
export default function SolarSystem() {
  const tr = useT();
  const { params, t, trueScale, setParam, setT } = useLabState(
    "params",
    "t",
    "trueScale",
    "setParam",
    "setT",
  );
  useLabTick(1 / 60);
  const mode = Math.round(params.view ?? 0),
    all = params.outer > 0.5,
    span = params.span ?? 2,
    years = t * span,
    selected = Math.round(params.planet ?? 2),
    p = PLANETS[selected],
    indices = (all ? PLANETS : PLANETS.slice(0, 4)).map((_, i) => i),
    scale = all ? 0.16 : 2.5,
    mobile = useIsCompact(),
    selectedPosition = planetPosition(selected, years);
  const arc = useMemo(
    () =>
      Array.from(
        { length: 49 },
        (_, j) =>
          planetPosition(selected, years - ((1 - j / 48) * p.period) / 8).map((v) => v * scale) as [
            number,
            number,
            number,
          ],
      ),
    [years, selected, scale, p.period],
  );
  const length =
    arc
      .slice(1)
      .reduce(
        (sum, b, i) => sum + Math.hypot(b[0] - arc[i][0], b[1] - arc[i][1], b[2] - arc[i][2]),
        0,
      ) / scale;
  // Keep the selected planet in the scene: picking an outer planet turns on All eight orbits,
  // and turning All eight orbits off while an outer planet is selected returns to Earth.
  const previous = useRef({ all, selected });
  useEffect(() => {
    const was = previous.current;
    previous.current = { all, selected };
    if (all || selected <= 3) return;
    if (was.all && was.selected === selected) setParam("planet", 2);
    else setParam("outer", 1);
  }, [all, selected, setParam]);
  // In the whole-system view the inner orbits fit inside a small cluster, so the selected
  // planet's label is raised on a leader line instead of covering the Sun and inner planets.
  const lift = all ? 0.75 : 0;
  const radiusUnit = all ? 69911 : 6371.0084;
  const extents = indices.map((i) => (PLANETS[i].radius / radiusUnit) * (i === 5 ? 2.45 : 1));
  const offsets: number[] = [];
  let cursor = 0;
  indices.forEach((_, i) => {
    offsets.push(cursor + extents[i]);
    cursor += extents[i] * 2 + 0.6;
  });
  const sizes = indices.map((i, k) => ({
    i,
    r: PLANETS[i].radius / radiusUnit,
    x: mobile ? ((k % 2) - 0.5) * (all ? 5.5 : 3) : offsets[k] - (cursor - 0.6) / 2,
    y: mobile ? (Math.ceil(indices.length / 2) - 1) * 1.75 - Math.floor(k / 2) * 3.5 : 0,
  }));
  return (
    <>
      <ScienceStudio
        key={mode}
        slug="solar-system"
        camera={mode === 0 ? [1, 7, 7] : [0, 1.4, 9]}
        lights={mode !== 0}
        space
        scale={
          mode === 0
            ? trueScale
              ? tr("Orbits use one AU scale · Sun and planets at the same scale")
              : tr(
                  "Orbits use one AU scale · planets enlarged far more than the Sun, so the Sun looks too small beside them",
                )
            : mode === 1
              ? tr("Mean-radius comparison · one size scale · spacing is a display arrangement")
              : tr(
                  "Selected body close-up · radius shown below · comparison Earth shares its size scale",
                )
        }
        trueScale={
          mode === 0
            ? tr("Radii and orbital distances share one scale · labels are visibility symbols")
            : tr("Mean radii remain at one relative scale · positions are not orbital distances")
        }
      >
        {mode === 0 ? (
          <>
            <ambientLight intensity={0.16} />
            <pointLight position={[0, 0, 0]} intensity={3.2} decay={0} />
            <StarMesh radius={trueScale ? (695700 / AU_KM) * scale : all ? 0.04 : 0.3} />
            {all && <AsteroidBelt scale={scale} />}
            <Line points={arc} color="#fac775" lineWidth={3} />
            <Line
              points={[arc[0], [0, 0, 0], arc[48]]}
              color="#fac775"
              transparent
              opacity={0.55}
              lineWidth={1.2}
            />
            {indices.map((i) => {
              const pos = planetPosition(i, years).map((v) => v * scale) as [
                  number,
                  number,
                  number,
                ],
                // Teaching scale: sizes keep their order (∝ √radius) but are enlarged so
                // each body reads as a disc rather than a dot against its orbit.
                r = trueScale
                  ? planetRadiusAtOrbitScale(i, scale)
                  : all
                    ? Math.max(0.05, 0.22 * Math.sqrt(PLANETS[i].radius / 69911))
                    : 0.3 * Math.sqrt(PLANETS[i].radius / 6371.0084);
              return (
                <group key={i}>
                  <Orbit index={i} scale={scale} />
                  <group position={pos}>
                    <PlanetBody
                      years={years}
                      index={i}
                      radius={r}
                      sun={new THREE.Vector3(...pos).negate()}
                    />
                    {i === selected && lift > 0 && (
                      <Line
                        points={[
                          [0, r, 0],
                          [0, r + lift, 0],
                        ]}
                        color={PLANETS[i].color}
                        transparent
                        opacity={0.7}
                        lineWidth={1}
                      />
                    )}
                    {i === selected && (
                      <Tag
                        pos={[0, r + 0.18 + lift, 0]}
                        text={tr(PLANETS[i].name)}
                        note={tr(
                          "Mean radius {radius} km; orbital period {period} Earth years. Positions come from a fixed model, not today's sky.",
                          {
                            radius: PLANETS[i].radius.toLocaleString("en-US"),
                            period: PLANETS[i].period.toFixed(3),
                          },
                        )}
                        occlude={false}
                      />
                    )}
                  </group>
                </group>
              );
            })}
          </>
        ) : mode === 1 ? (
          <>
            {sizes.map((v, k) => (
              <group key={v.i} position={[v.x, v.y, 0]}>
                <PlanetBody years={years} index={v.i} radius={v.r} />
                <Tag
                  // Stagger the closely packed inner-planet labels in the eight-planet row.
                  pos={[0, v.r + 0.35 + (all && !mobile && k < 4 && k % 2 ? 0.6 : 0), 0]}
                  text={tr(PLANETS[v.i].name)}
                  note={tr(
                    "Mean radius {radius} km; {radius2} Earth radii. The spacing here does not show distance.",
                    {
                      radius: PLANETS[v.i].radius.toLocaleString("en-US"),
                      radius2: (PLANETS[v.i].radius / 6371.0084).toFixed(2),
                    },
                  )}
                  occlude={false}
                />
              </group>
            ))}
          </>
        ) : (
          <>
            <group position={[-(3 + (1.2 * 6371.0084) / p.radius) / 2, 0, 0]}>
              <PlanetBody years={years} index={selected} radius={1.2} />
              <Tag
                pos={[0, 1.7, 0]}
                text={tr(p.name)}
                note={tr(
                  "Mean radius {p} km. Mercury uses an enhanced-color MESSENGER map. Mars and Saturn use NASA model geometry and mapped materials; Jupiter uses a NASA global map. Venus, Uranus and Neptune have modeled cloud colors, not observed maps.",
                  { p: p.radius.toLocaleString("en-US") },
                )}
                occlude={false}
              />
            </group>
            <group position={[(3 + (1.2 * 6371.0084) / p.radius) / 2, 0, 0]}>
              <PlanetBody years={years} index={2} radius={(1.2 * 6371.0084) / p.radius} />
              <Tag
                pos={[0, (1.2 * 6371.0084) / p.radius + 0.35, 0]}
                text={tr("Earth comparison")}
                note={tr(
                  "Both bodies use the same radius multiplier. Positions and lighting are arranged for comparison, not an orbital alignment.",
                )}
                occlude={false}
              />
            </group>
          </>
        )}
      </ScienceStudio>
      <ScienceReadout>
        <div className="pointer-events-auto mb-1 flex flex-wrap justify-center gap-1">
          {PLANETS.map((planet, i) => (
            <button
              key={planet.name}
              type="button"
              aria-pressed={i === selected}
              onClick={() => {
                setParam("planet", i);
                if (i > 3) setParam("outer", 1);
              }}
              className={`min-h-11 rounded-lg border px-2 text-xs ${i === selected ? "border-glacier text-chalk" : "border-white/10 text-mist"}`}
            >
              {tr(planet.name)}
            </button>
          ))}
        </div>
        {mode === 0 && (
          <div className="flex flex-wrap gap-2 items-center justify-center">
            <StudyButton aria-pressed={t === 0} onClick={() => setT(0)}>
              {tr("Perihelion")}
            </StudyButton>
            {span >= p.period / 2 && (
              <StudyButton
                aria-pressed={Math.abs(years - p.period / 2) < 1e-6}
                onClick={() => setT(p.period / 2 / span)}
              >
                {tr("Aphelion")}
              </StudyButton>
            )}
            {tr("Gold arc over the previous eighth of an orbit: {d} AU.", { d: length.toFixed(3) })}
          </div>
        )}
        {tr("{planet}: mean radius {radius} km · a = {a} AU · period {period} years.", {
          planet: tr(p.name),
          radius: p.radius.toLocaleString("en-US"),
          a: p.a.toFixed(3),
          period: p.period.toFixed(3),
        })}{" "}
        {mode === 0
          ? tr("Model year {year}; distance {d} AU.", {
              year: years.toFixed(3),
              d: Math.hypot(...selectedPosition).toFixed(3),
            })
          : tr(
              "Model year {year}; the selected planet rotates on the same time scale as the orbital view.",
              { year: years.toFixed(3) },
            )}{" "}
        <br />
        {mode === 0
          ? tr(
              "All planets begin at perihelion in this model. Choose physical scale (T) to show true radii at the orbital scale, or turn off All eight orbits to examine the inner system.",
            )
          : tr(
              "Planet textures use enhanced-color Mercury imagery, a NASA/GSFC Jupiter map, and NASA/JPL-Caltech maps for Mars and Saturn. Cloud colors for Venus and the ice giants are modeled. Saturn’s rings consist of particles.",
            )}
      </ScienceReadout>
    </>
  );
}

/** Main-belt asteroids between Mars and Jupiter (about 2.1–3.3 AU), drawn as scattered rocks.
 * Positions are random within the belt; sizes are enlarged far beyond true scale. */
function AsteroidBelt({ scale }: { scale: number }) {
  const geometry = useMemo(() => {
    const g = new THREE.BufferGeometry(),
      n = 900,
      p = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const a = i * 2.399 + Math.sin(i * 7.3),
        r = (2.1 + 1.2 * ((i * 0.618034) % 1)) * scale,
        y = 0.08 * scale * Math.sin(i * 12.9);
      p.set([r * Math.cos(a), y, r * Math.sin(a)], i * 3);
    }
    g.setAttribute("position", new THREE.BufferAttribute(p, 3));
    return g;
  }, [scale]);
  return (
    <points geometry={geometry}>
      <pointsMaterial color="#a89a86" size={0.018} sizeAttenuation transparent opacity={0.8} />
    </points>
  );
}
