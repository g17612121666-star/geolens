import { StudyButton } from "../shared/study-button";
import { useMemo } from "react";
import * as THREE from "three";
import { GrassPatch, GeomorphicTerrain } from "../shared/geomorphic-terrain";
import { useSectionUniforms } from "../shared/section-utils";
import { ShallowWater } from "../shared/shallow-water";
import { landscapeNoise as noise, landscapeRandom as random } from "../shared/landscape-noise";
import { Line } from "@react-three/drei";
import { useLabState } from "@/lib/store/lab-controls";
import { useLabTick } from "@/labs/tick";
import { ScienceStudio, ScienceReadout } from "../shared/science-kit";
import { Tag } from "../shared/kit";
import { useT } from "@/lib/i18n";
/** Ice-wedge polygons: a flat-topped hexagonal lattice, gently warped so cells are irregular. */
const R = 1.1,
  INNER = (R * Math.sqrt(3)) / 2;
function edgeDistance(x: number, z: number) {
  const wx = x + 0.2 * Math.sin(z * 1.7 + 1) + 0.07 * Math.sin(z * 4.1 + x * 0.7),
    wz = z + 0.2 * Math.sin(x * 1.5) + 0.07 * Math.sin(x * 3.7 - z * 0.9);
  const q = ((2 / 3) * wx) / R,
    r = (-wx / 3 + (Math.sqrt(3) / 3) * wz) / R,
    s = -q - r;
  let rq = Math.round(q),
    rr = Math.round(r);
  const rs = Math.round(s),
    dq = Math.abs(rq - q),
    dr = Math.abs(rr - r),
    ds = Math.abs(rs - s);
  if (dq > dr && dq > ds) rq = -rr - rs;
  else if (dr > ds) rr = -rq - rs;
  const cx = 1.5 * R * rq,
    cz = Math.sqrt(3) * R * (rr + rq / 2),
    dx = Math.abs(wx - cx),
    dz = Math.abs(wz - cz);
  return INNER - Math.max(dz, (dz + Math.sqrt(3) * dx) / 2);
}
/** The same lattice in GLSL, so wedges in the cut faces sit exactly below the surface troughs. */
const EDGE_GLSL = `
float edgeDistance(vec2 xz){
  float wx=xz.x+.2*sin(xz.y*1.7+1.)+.07*sin(xz.y*4.1+xz.x*.7);
  float wz=xz.y+.2*sin(xz.x*1.5)+.07*sin(xz.x*3.7-xz.y*.9);
  float q=(2./3.*wx)/${R.toFixed(2)},r=(-wx/3.+.57735*wz)/${R.toFixed(2)},s=-q-r;
  float rq=floor(q+.5),rr=floor(r+.5),rs=floor(s+.5);
  float dq=abs(rq-q),dr=abs(rr-r),ds=abs(rs-s);
  if(dq>dr&&dq>ds)rq=-rr-rs;else if(dr>ds)rr=-rq-rs;
  float cx=1.5*${R.toFixed(2)}*rq,cz=1.73205*${R.toFixed(2)}*(rr+rq/2.);
  float dx=abs(wx-cx),dz=abs(wz-cz);
  return ${INNER.toFixed(4)}-max(dz,(dz+1.73205*dx)/2.);
}`;

/** Frozen ground in section: active layer, permafrost with ice lenses, and wedges of foliated ice. */
const frozenGround = (
  wedge: string,
) => `uniform float uThaw,uFreeze,uWedge,uActive,uDepth,uWinter,uCrack;
${EDGE_GLSL}
vec3 sectionColour(vec3 p,vec3 w){
  // Depth below the ground surface directly above, so layers follow the microrelief.
  float d=sectionDepth,g=grain(vec2(w.x+w.z,w.y));
  float e=${wedge};
  float hw=uWedge*clamp(1.-(d-uActive)/uDepth,0.,1.);
  // Beds are dragged upward beside each wedge as it grows.
  float lift=.35*uWedge*exp(-max(e,0.)/.25);
  float lam=fract((d-lift)*2.6+(sNoise(vec2((w.x+w.z)*.6,d*1.8))-.5)*.7);
  // Winter contraction crack: through the active layer and down the middle of the wedge.
  if(uWinter>.5&&d<1.9*uActive/.7&&abs(e)<uCrack)return vec3(.08,.1,.12);
  if(d>uActive-.02&&e<hw){
    float vein=fract(e*90./max(uWedge,.05));
    vec3 ice=mix(vec3(.80,.89,.92),vec3(.62,.78,.86),smoothstep(.3,.7,vein));
    return mix(ice,vec3(.55,.52,.48),smoothstep(.85,1.,vein)*.4);
  }
  vec3 c;
  if(d<.05)c=mix(vec3(.27,.23,.17),vec3(.33,.28,.20),g);
  else if(d<uActive){
    c=mix(vec3(.55,.46,.34),vec3(.50,.42,.31),g);
    // Thawed ground is darker and wetter than seasonally frozen ground. In autumn the
    // layer refreezes from the surface downward, leaving a thawed band beneath.
    c*=d<uThaw&&d>uFreeze?.78:1.;
  }else{
    // Silty permafrost in a few soft layers; the beds bend up beside the wedge.
    c=mix(vec3(.53,.49,.43),vec3(.45,.42,.37),smoothstep(.3,.7,lam)*.75)*mix(.94,1.05,g);
    // An ice-rich, peaty layer just below the deepest thaw (the transient layer).
    c=mix(c,vec3(.34,.3,.26),smoothstep(.0,.06,d-uActive)*(1.-smoothstep(.12,.3,d-uActive))*.7);
    // Lenses of ground ice, most plentiful in the ice-rich ground just below the active layer.
    float rich=1.+1.6*exp(-max(0.,d-uActive)/(.45*uDepth/3.05));
    float lens=smoothstep(.9,.96,sNoise(vec2((w.x+w.z)*2.6,(d-lift)*16.))*.5+sNoise(vec2((w.x+w.z)*5.,(d-lift)*30.))*.5+.08*rich);
    c=mix(c,vec3(.82,.88,.9),lens*.7);
  }
  c*=mix(.75,1.,smoothstep(0.,.012,abs(d-uActive)));
  return c;
}
vec3 sectionGlow(vec3 p,vec3 w){return vec3(0.);}`;
const SECTION_GLSL = frozenGround("abs(w.x-.12*sin(w.z*1.1+.6))");
const NETWORK_GLSL = frozenGround("edgeDistance(w.xz)");

const TUNDRA = new THREE.Color("#6f7a4b"),
  RIM = new THREE.Color("#867f55"),
  TROUGH = new THREE.Color("#55693f"),
  SNOW = new THREE.Color("#eef2f3"),
  MOSS = new THREE.Color("#7d8a4a"),
  PEAT = new THREE.Color("#5b4d3a");

/** Low-centered polygons: troughs over the wedges, raised rims beside them and wet centers. */
function polygonHeight(x: number, z: number, growth: number) {
  const e = edgeDistance(x, z),
    g = 0.3 + 0.7 * growth;
  return (
    -0.05 * g * Math.exp(-((e / 0.07) ** 2)) +
    0.045 * g * Math.exp(-(((e - 0.2) / 0.08) ** 2)) -
    0.042 * g * THREE.MathUtils.smoothstep(e, 0.3, 0.6) +
    0.006 * (noise(x * 6, z * 6) - 0.5)
  );
}

/**
 * Cross-section microrelief of low-centered polygons at 1:1 scale (meters): a trough above
 * the wedge, raised rims either side, and wet, low polygon centers toward the ends.
 */
function sectionSurface(x: number, z: number, growth: number) {
  const g = 0.3 + 0.7 * growth,
    sway = 0.12 * Math.sin(z * 1.1 + 0.6),
    u = x - sway;
  return (
    -0.2 * g * Math.exp(-((u / 0.5) ** 2)) +
    0.15 * g * (Math.exp(-(((u - 1) / 0.45) ** 2)) + Math.exp(-(((u + 1) / 0.45) ** 2))) -
    0.09 * g * THREE.MathUtils.smoothstep(Math.abs(u), 1.7, 3.4) +
    0.02 * (noise(x * 2.6, z * 2.6) - 0.5) +
    0.008 * (noise(x * 9, z * 9) - 0.5)
  );
}

export default function Periglacial() {
  const tr = useT();
  const { params, t, setT } = useLabState("params", "t", "setT");
  const phases = [0.1, 0.4, 0.475, 0.85];
  useLabTick(1 / 50);
  const growth = params.cycles ?? 0.45,
    view = Math.round(params.view ?? 0),
    width = 0.1 + 0.8 * growth,
    // Thaw deepens quickly at first, then more slowly (roughly with the square root of time),
    // reaching 0.7 m in late summer. In autumn the active layer refreezes from the surface down.
    thaw = t < 0.4 ? 0.7 * Math.sqrt(t / 0.4) : t < 0.55 ? 0.7 : 0,
    freeze = t < 0.4 || t >= 0.55 ? 0 : (0.7 * (t - 0.4)) / 0.15,
    winter = t >= 0.55;
  // Section view: meters. Network view: the same layering scaled down with the polygons.
  const sectionUniforms = useSectionUniforms({
    uThaw: thaw,
    uFreeze: freeze,
    uWedge: width / 2,
    uActive: 0.7,
    uDepth: 3.05,
    uWinter: winter ? 1 : 0,
    uCrack: 0.025,
  });
  const networkUniforms = useSectionUniforms({
    uThaw: thaw * 0.17,
    uFreeze: freeze * 0.17,
    uWedge: 0.03 + 0.1 * growth,
    uActive: 0.12,
    uDepth: 0.42,
    uWinter: winter ? 1 : 0,
    uCrack: 0.006,
  });
  const ground = useMemo(() => (x: number, z: number) => polygonHeight(x, z, growth), [growth]);
  const sectionGround = useMemo(
    () => (x: number, z: number) => sectionSurface(x, z, growth),
    [growth],
  );
  const sectionColor = useMemo(
    () => (x: number, y: number, z: number) => {
      const u = x - 0.12 * Math.sin(z * 1.1 + 0.6),
        rim = Math.exp(-(((Math.abs(u) - 1) / 0.45) ** 2)),
        trough = Math.exp(-((u / 0.5) ** 2)),
        c = TUNDRA.clone().lerp(RIM, rim * 0.75);
      c.lerp(TROUGH, trough * 0.85);
      c.multiplyScalar(0.9 + 0.2 * noise(x * 5, z * 5));
      if (winter) c.lerp(SNOW, 0.72 + 0.25 * trough);
      return c.getStyle();
    },
    [winter],
  );
  const sectionTussocks = useMemo(
    () =>
      Array.from({ length: 600 }, (_, i): [number, number, number] => {
        const x = -4.9 + random(i + 7) * 9.8,
          z = -1.75 + random(i + 97) * 3.5;
        return [x, sectionGround(x, z), z];
      }).filter(([x, y]) => y > -0.06 * (0.3 + 0.7 * growth) && Math.abs(x) > 0.25),
    [sectionGround, growth],
  );
  // The deepest summer thaw (0.7 m) follows the ground surface along the front face.
  const thawLine = useMemo(
    () =>
      Array.from({ length: 101 }, (_, i): [number, number, number] => {
        const x = -5 + i * 0.1;
        return [x, sectionGround(x, 1.8) - 0.7, 1.812];
      }),
    [sectionGround],
  );
  const color = useMemo(
    () => (x: number, y: number, z: number) => {
      const e = edgeDistance(x, z),
        c = TUNDRA.clone().lerp(RIM, Math.exp(-(((e - 0.2) / 0.08) ** 2)) * 0.8);
      c.lerp(TROUGH, Math.exp(-((e / 0.08) ** 2)));
      // Patches of moss, lichen and bare peat.
      c.lerp(MOSS, 0.45 * THREE.MathUtils.smoothstep(noise(x * 9 + 3, z * 9), 0.55, 0.8));
      c.lerp(PEAT, 0.35 * THREE.MathUtils.smoothstep(noise(x * 13, z * 13 + 5), 0.62, 0.85));
      c.multiplyScalar(0.9 + 0.2 * noise(x * 23, z * 23));
      // Snow lies thickest in the troughs and thinly elsewhere.
      if (winter) c.lerp(SNOW, 0.75 + 0.2 * Math.exp(-((e / 0.1) ** 2)));
      return c.getStyle();
    },
    [winter],
  );
  const tussocks = useMemo(
    () =>
      // Sedges and dwarf shrubs crowd the dry rims and the trough sides; the ponded centers stay
      // open water.
      Array.from({ length: 1600 }, (_, i) => {
        const x = -2.9 + random(i + 3) * 5.8,
          z = -2.9 + random(i + 51) * 5.8;
        return [x, ground(x, z), z] as [number, number, number];
      }).filter(([x, , z]) => edgeDistance(x, z) > 0.07 && edgeDistance(x, z) < 0.34),
    [ground],
  );
  return (
    <>
      <ScienceStudio
        horizon
        slug="periglacial"
        camera={view === 0 ? [3.2, 3.4, 7.4] : [3.4, 5, 6]}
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
        {view === 0 ? (
          <>
            <GeomorphicTerrain
              height={sectionGround}
              color={sectionColor}
              width={10}
              depth={3.6}
              resolution={200}
              base={-5}
              cliff={0.3}
              mottle={0.05}
              sideGlsl={SECTION_GLSL}
              sideUniforms={sectionUniforms}
            />
            <ShallowWater
              land={sectionGround}
              level={() => -0.075 * (0.3 + 0.7 * growth)}
              width={10}
              depth={3.6}
              resolution={160}
              deep={0.03}
              shallowColour={winter ? "#dfe9ec" : "#5d7868"}
              deepColour={winter ? "#c4d8de" : "#2c4a50"}
            />
            <GrassPatch
              positions={sectionTussocks}
              height={0.09}
              color={winter ? "#c9c2a8" : "#858b56"}
            />
            {!winter && thaw > freeze && (
              <>
                <Line
                  points={thawLine.map(
                    ([x, y, z]) =>
                      [x, y + 0.7 - (freeze || thaw), z + 0.01] as [number, number, number],
                  )}
                  lineWidth={2}
                  color={freeze ? "#98e5ff" : "#f5c679"}
                />
                <Line
                  points={[
                    [-3, sectionGround(-3, 1.8) - freeze, 1.84],
                    [-3, sectionGround(-3, 1.8) - thaw, 1.84],
                  ]}
                  lineWidth={4}
                  color="#ffd684"
                />
              </>
            )}
            <Line points={thawLine} color="#e8dcc0" dashed dashSize={0.1} gapSize={0.08} />
            <Tag
              pos={[-2.7, 0.65, 0]}
              text={
                freeze > 0
                  ? tr("Refreezing from surface · {freeze} m", { freeze: freeze.toFixed(2) })
                  : thaw > 0.002
                    ? tr("Seasonal thaw · {thaw} m", { thaw: thaw.toFixed(2) })
                    : tr("Active layer frozen")
              }
              note={tr(
                "Seasonal thaw deepens through the summer to a maximum of 0.7 m, marked by the dashed line. In autumn the active layer refreezes from the surface downward. Thawed ground is shown darker and wetter.",
              )}
              occlude={false}
            />
            {winter && (
              <Tag
                pos={[0.6, 0.25, 1.8]}
                text={tr("Winter crack")}
                note={tr(
                  "In intense winter cold the frozen ground contracts and cracks, usually along the same line through the wedge each year. Real cracks are only millimeters to a centimeter or two wide; the crack is drawn wider here so it can be seen. Next spring, meltwater runs into it and freezes as a new vein of ice.",
                )}
                occlude={false}
              />
            )}
            <Tag
              pos={[2.7, -2, 1.8]}
              text={tr("Permafrost")}
              note={tr(
                "Permafrost is ground that stays at or below 0 °C for at least two consecutive years; it is not necessarily solid ice. The pale streaks are lenses of ground ice, most plentiful in the ice-rich ground just below the active layer; beside the wedge the layers bend upward where the growing wedge has pushed them.",
              )}
              occlude={false}
            />
            <Tag
              pos={[-2.6, -3.8, 1.8]}
              text={tr("Ice wedge · {width} m at top", { width: width.toFixed(2) })}
              note={tr(
                "Intense winter cold makes frozen ground contract and crack. Meltwater enters the cracks and freezes as thin vertical veins, so the wedge widens year after year and pushes the neighboring layers upward. It is not caused by water simply expanding as it freezes, nor by a glacier.",
              )}
              occlude={false}
            />
          </>
        ) : (
          <>
            <GeomorphicTerrain
              height={ground}
              color={color}
              width={6}
              depth={6}
              resolution={240}
              base={-0.6}
              cliff={0.3}
              mottle={0.11}
              sideGlsl={NETWORK_GLSL}
              sideUniforms={networkUniforms}
            />
            <ShallowWater
              land={ground}
              level={() => -0.014}
              width={6}
              depth={6}
              resolution={200}
              deep={0.014}
              shallowColour={winter ? "#dfe9ec" : "#5d7868"}
              deepColour={winter ? "#c4d8de" : "#2c4a50"}
            />
            <GrassPatch positions={tussocks} height={0.05} color={winter ? "#bdb59a" : "#7f8150"} />
            <Tag
              pos={[0, 0.7, 0]}
              text={tr("Thermal-contraction polygon network")}
              note={tr(
                "Troughs lie above the ice wedges, with raised rims beside them and wet, low centers; the cut faces show a wedge beneath every trough. Natural polygons are irregular; this regular network is idealized, not a field survey.",
              )}
              occlude={false}
            />
          </>
        )}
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
