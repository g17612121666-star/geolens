import { StudyButton } from "../shared/study-button";
import { useEffect, useMemo } from "react";
import { Line } from "@react-three/drei";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { useLabState } from "@/lib/store/lab-controls";
import { useLabTick } from "@/labs/tick";
import { wellHead } from "@/lib/hydrology-science";
import { ScienceStudio, ScienceReadout, Arrow } from "../shared/science-kit";
import { terrainGeometry } from "../shared/science-geometry";
import { Tag, InspectHotspot } from "../shared/kit";
import { WaterRibbon } from "../shared/geomorphic-terrain";
import { PlantStand, TerrainMaterial } from "../shared/natural-world";
import { terrainBlockGeometry } from "../shared/science-geometry";
import { SectionMaterial } from "../shared/section-material";
import { useSectionUniforms } from "../shared/section-utils";
import { Buildings } from "../shared/hazard-parts";
import { farmland, fbm, settlement } from "../shared/hazard-utils";
import { useT } from "@/lib/i18n";
const DEEP = new THREE.Color("#3a5f9e");
/** Horizontal scale: the block shows 250 × 200 m around the well, where the cone of depression
 * is; heads are drawn at 1 scene unit = 10 m, so the vertical is exaggerated ×5. */
const M_PER_UNIT = 50;

export default function Groundwater() {
  const tr = useT();
  const { params, trueScale, t, setParam } = useLabState("params", "trueScale", "t", "setParam");
  useLabTick(1 / 24);
  const confined = params.confined > 0.5,
    pump = (params.pump ?? 0) / 800,
    H = params.head ?? 31,
    f = trueScale ? 10 / M_PER_UNIT : 1;
  const head = (x: number, z: number) =>
    (wellHead(Math.hypot(x, z) * M_PER_UNIT, pump, H, confined) / 10) * f;
  const surface = useMemo(
    () => {
      // Shade the surface deeper where it has been drawn down, so the funnel reads in 3-D.
      const g = terrainGeometry(head, 5, 4, 160),
        p = g.attributes.position,
        c = new Float32Array(p.count * 3),
        col = new THREE.Color(),
        level = (H / 10) * f,
        deepest = Math.max(1e-6, level - head(0, 0));
      for (let i = 0; i < p.count; i++) {
        col.set("#ffffff").lerp(DEEP, Math.min(1, (level - p.getY(i)) / deepest) ** 0.6 * 0.7);
        c.set([col.r, col.g, col.b], i * 3);
      }
      g.setAttribute("color", new THREE.BufferAttribute(c, 3));
      return g;
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps -- head is redefined each render from pump, H, confined and f, which are listed
    [pump, H, confined, f],
  );
  useEffect(() => () => surface.dispose(), [surface]);
  const radius = params.probeRadius ?? 10;
  const reading = wellHead(radius, pump, H, confined);
  const atWell = wellHead(0.2, pump, H, confined),
    radii = [5, 15, 40, 80, 120];
  return (
    <>
      <ScienceStudio
        slug="groundwater"
        scale={tr(
          "250 × 200 m around the well · vertical ×5 · well, grains, pores, farm and river illustrative · steady radial flow",
        )}
        trueScale={tr("Equal horizontal and vertical scale · 1 scene unit = 50 m")}
        camera={[5, 3.5, 7]}
      >
        <group position={[0, -1.5 * f, 0]}>
          <LocalClipping />
          <AquiferBlock
            f={f}
            confined={confined}
            head={head}
            pump={pump}
            time={t * 24}
            staticLevel={(H / 10) * f}
          />
          {confined && (
            <InspectHotspot
              name={tr("Aquitard")}
              note={tr(
                "A low-permeability clay layer caps the 12 m thick aquifer. The gold surface above it shows the level water would rise to in a well, not another layer of water.",
              )}
            >
              <mesh position={[2.52, 1.32 * f, 0]}>
                <boxGeometry args={[0.02, 0.24 * f, 4]} />
                <meshBasicMaterial transparent opacity={0} />
              </mesh>
            </InspectHotspot>
          )}
          <mesh geometry={surface}>
            <meshPhysicalMaterial
              color={confined ? "#dfc17d" : "#4eb2d0"}
              vertexColors
              transparent
              opacity={confined ? 0.42 : 0.36}
              clippingPlanes={CUT}
              clipIntersection
              roughness={0.25}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
          {radii.map((r) => (
            <Line
              key={r}
              points={Array.from({ length: 97 }, (_, i): [number, number, number] => {
                const a = (i / 96) * Math.PI * 2;
                return [
                  (r / M_PER_UNIT) * Math.cos(a),
                  (wellHead(r, pump, H, confined) / 10) * f + 0.005,
                  (r / M_PER_UNIT) * Math.sin(a),
                ];
              })}
              color={confined ? "#dfc17d" : "#77d0dd"}
              lineWidth={1}
            />
          ))}
          <Line
            points={[
              [radius / M_PER_UNIT, (reading / 10) * f, 0.023],
              [radius / M_PER_UNIT, (H / 10 + 0.12) * f, 0.023],
            ]}
            color="#ffce7d"
            lineWidth={2.5}
          />
          <mesh position={[radius / M_PER_UNIT, (reading / 10) * f, 0.023]}>
            <sphereGeometry args={[0.046, 20, 12]} />
            <meshBasicMaterial color="#ffcf80" />
          </mesh>
          {/* Head profile drawn on both cut faces so the cone of depression reads in section. */}
          {[0, 1].map((face) => (
            <Line
              key={`profile-${face}`}
              points={Array.from({ length: 120 }, (_, i): [number, number, number] => {
                const s = 0.001 + (face ? 2 : 2.5) * (i / 119) ** 2,
                  y = (wellHead(s * M_PER_UNIT, pump, H, confined) / 10) * f;
                return face ? [0.006, y, s] : [s, y, 0.006];
              })}
              color={confined ? "#f0cf7a" : "#9be3f2"}
              lineWidth={2.5}
            />
          ))}
          {/* The water level before pumping, on both cut faces, and the drawdown at the well:
              the cone of depression is the gap between this level and the pumped profile. */}
          {pump > 0 && (
            <>
              {[0, 1].map((face) => (
                <Line
                  key={`static-${face}`}
                  points={[
                    face ? [0.008, (H / 10) * f, 0.06] : [0.06, (H / 10) * f, 0.008],
                    face ? [0.008, (H / 10) * f, 2] : [2.5, (H / 10) * f, 0.008],
                  ]}
                  color="#f4efe6"
                  lineWidth={1.4}
                  dashed
                  dashSize={0.06}
                  gapSize={0.05}
                />
              ))}
              {H - atWell > 0.3 && (
                <>
                  <Arrow
                    from={[0.014, (H / 10) * f + 0.02, 0.17]}
                    to={[0.014, (atWell / 10) * f, 0.17]}
                    color="#ffcf7a"
                    width={1.4}
                  />
                  <Tag
                    priority={2}
                    pos={[0.02, (atWell / 10) * f - 0.42, 0.42]}
                    text={tr("Drawdown {H} m", { H: (H - atWell).toFixed(1) })}
                    short={tr("Drawdown")}
                    note={tr(
                      "How far the water level at the well has dropped below its level before pumping (dashed line). The drop is greatest at the well and shrinks with distance: that sloping surface is the cone of depression.",
                    )}
                    occlude={false}
                  />
                </>
              )}
            </>
          )}
          {[0.15, 0.25, 0.35, 0.45, 0.55, 0.65, 0.75, 0.85, 1.0].map((y) => (
            <mesh key={y} position={[0, y * f, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.049, 0.006, 5, 20]} />
              <meshStandardMaterial color="#667c80" metalness={0.55} roughness={0.4} />
            </mesh>
          ))}
          <mesh position={[0, 2 * f, 0]}>
            {/* Leave the same front quadrant open as in the cutaway terrain. */}
            <cylinderGeometry
              args={[0.045, 0.045, 4 * f, 36, 1, true, Math.PI / 2, Math.PI * 1.5]}
            />
            <meshStandardMaterial
              color="#c2c7c5"
              metalness={0.8}
              roughness={0.26}
              side={THREE.DoubleSide}
            />
          </mesh>
          <mesh position={[0, (atWell / 20) * f, 0]}>
            <cylinderGeometry args={[0.034, 0.034, (atWell / 10) * f, 16]} />
            <meshBasicMaterial color="#3baed4" />
          </mesh>
          <mesh position={[0, (atWell / 10) * f, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.05, 0.009, 8, 32]} />
            <meshBasicMaterial color="#9bf5ff" />
          </mesh>
          {pump > 0 && (
            <>
              <mesh position={[0, 4.1 * f, 0]}>
                <sphereGeometry args={[0.025 + (0.5 + 0.5 * Math.sin(t * 50)) * 0.02, 12, 12]} />
                <meshBasicMaterial color="#9fdae8" />
              </mesh>
            </>
          )}
          {/* Zones named on the front face of the section. */}
          {(confined
            ? [
                {
                  y: 1.32,
                  text: tr("Clay aquitard"),
                  short: tr("Clay"),
                  note: tr(
                    "Clay has tiny, poorly connected pores, so water passes through it very slowly. It seals the aquifer below, keeping its water under pressure.",
                  ),
                },
                {
                  y: 0.35,
                  text: tr("Confined aquifer"),
                  short: tr("Aquifer"),
                  note: tr(
                    "Sand and gravel saturated with water and capped by clay. Its pores stay full; pumping lowers the pressure (the potentiometric surface), not the water inside.",
                  ),
                },
              ]
            : [
                {
                  y: (H / 10 + 4) / 2,
                  text: tr("Unsaturated zone"),
                  short: tr("Unsaturated"),
                  note: tr(
                    "Above the water table the pores hold air as well as some water clinging to the grains. Rain soaks down through this zone to reach the water table.",
                  ),
                },
                {
                  y: H / 20,
                  text: tr("Saturated zone"),
                  short: tr("Saturated"),
                  note: tr(
                    "Below the water table every connected pore is full of water. This water is groundwater; it moves slowly through the pores, not as an underground lake or river.",
                  ),
                },
              ]
          ).map((z) => (
            <Tag
              key={z.text}
              pos={[-1.35, z.y * f, 2.03]}
              text={z.text}
              short={z.short}
              note={z.note}
              occlude={false}
              priority={1}
            />
          ))}
          <Tag
            priority={2}
            pos={[2.62, (H / 10) * f + 0.12, -1.1]}
            text={confined ? tr("Potentiometric surface") : tr("Water table")}
            note={
              confined
                ? tr(
                    "The potentiometric surface is the level water rises to in a well. The confined aquifer stays fully saturated beneath the clay layer.",
                  )
                : tr(
                    "The water table separates saturated pores below from the unsaturated zone above. The colored surface is a level, not an underground lake.",
                  )
            }
            occlude={false}
          />
          {pump > 0 && (
            <Tag
              pos={[0.8, (wellHead(1.13 * M_PER_UNIT, pump, H, confined) / 10) * f + 0.3, 0.8]}
              text={tr("Cone of depression")}
              short={tr("Cone")}
              note={
                confined
                  ? tr(
                      "Pumping lowers the potentiometric surface most near the well, so water in the aquifer flows toward it. The aquifer itself stays full beneath the clay.",
                    )
                  : tr(
                      "Pumping lowers the water table most near the well, so the head slopes toward it and water in the pores flows in from all sides. The drop is drawn 5 times deeper than true scale, like every height here; the dashed line is the water table before pumping.",
                    )
              }
              occlude={false}
              priority={3}
            />
          )}
          {/* Water converges on the well from all sides: through the saturated zone below the
              water table, or, when confined, through the aquifer beneath the clay. */}
          {pump > 0 &&
            // In the open corner of the cutaway, where the water table can be seen.
            [0.1, 0.25, 0.4].map((turns, i) => {
              const a = turns * Math.PI,
                at = (r: number) =>
                  [
                    r * Math.cos(a),
                    confined
                      ? 0.6 * f
                      : (wellHead(r * M_PER_UNIT, pump, H, confined) / 10) * f - 0.22,
                    r * Math.sin(a),
                  ] as [number, number, number];
              return <Arrow key={i} from={at(1.85)} to={at(0.95)} color="#bfe7f2" width={1.2} />;
            })}
          <Tag
            pos={[0.9, 4.3 * f, 0]}
            text={tr("Pumping well")}
            note={tr(
              "An idealized well pumping at the set rate through the full aquifer thickness. The fixed-head outer boundary resupplies the water, so the model does not show long-term depletion.",
            )}
            occlude={false}
          />
        </group>
      </ScienceStudio>
      <ScienceReadout>
        <div className="mb-1 flex flex-wrap items-center justify-center gap-2">
          <StudyButton
            aria-pressed={pump === 0.5}
            onClick={() => setParam("pump", pump === 0.5 ? 0 : 400)}
          >
            {tr("Pump 400 m³ a day")}
          </StudyButton>
          {["1 m", "10 m", "50 m", "100 m"].map((n, i) => (
            <StudyButton
              key={n}
              aria-pressed={radius === [1, 10, 50, 100][i]}
              onClick={() => {
                setParam("probeRadius", [1, 10, 50, 100][i]);
              }}
            >
              {n}
            </StudyButton>
          ))}
          {pump === 0
            ? tr("Start the pump, then compare the water level near the well and farther away.")
            : tr("At {r} m from the well the head has fallen by {d} m.", {
                r: radius,
                d: (H - reading).toFixed(2),
              })}
        </div>
        <span className="formula">
          {tr(
            "Q = {q} m³/day · boundary head {head} m · well head {well} m · drawdown {drawdown} m.",
            {
              q: (pump * 800).toFixed(0),
              head: H.toFixed(1),
              well: atWell.toFixed(2),
              drawdown: (H - atWell).toFixed(2),
            },
          )}
        </span>{" "}
        <br />
        {confined
          ? tr(
              "Confined: the 12 m aquifer stays saturated; gold is the potentiometric surface (level water would rise to in a well).",
            )
          : tr("Unconfined: blue marks the top of saturated pores.")}{" "}
        {tr(
          "K = 10 m/day, fixed head at 500 m, well radius 0.2 m. Steady Thiem / Dupuit approximation.",
        )}{" "}
        {pump > 0
          ? tr("Play to watch water in the pores move toward the well, fastest close to it.")
          : tr("Raise Pump above zero to see water flow toward the well.")}
      </ScienceReadout>
    </>
  );
}

/** Removes the front-right quarter (x > 0 and z > 0) to open the block at the well. */
const CUT = [
  new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0),
  new THREE.Plane(new THREE.Vector3(0, 0, -1), 0),
];
function LocalClipping() {
  const gl = useThree((st) => st.gl);
  useEffect(() => {
    const previous = gl.localClippingEnabled;
    gl.localClippingEnabled = true;
    return () => {
      gl.localClippingEnabled = previous;
    };
  }, [gl]);
  return null;
}

/** Layers in section (heights in meters ÷ 10, times the vertical factor f): bedrock below 0,
 * sand and gravel aquifer, a clay aquitard (confined case), dry sand above the water table and
 * a soil cap. The water table comes from the lab's head model through a radial profile. */
const AQUIFER_GLSL = `uniform sampler2D uProfile; uniform float uF,uConfined,uTop,uLift,uTime,uPump,uStatic;
// Water moving toward the pumping well: dashes along horizontal lanes. Speed rises as 1/r
// near the well, so dash phase advances evenly in r squared.
float flowDash(float r,float y,float f){
  float lane=abs(fract(y/max(f,.05)*2.6+.3)-.5);
  float d=fract(r*r*1.2+uTime*.3);
  return uPump*(1.-smoothstep(.035,.06,lane))*smoothstep(.6,.66,d)*(1.-smoothstep(.88,.94,d))*smoothstep(.02,.12,r);
}
vec3 sectionColour(vec3 p0,vec3 w){
  vec3 p=vec3(w.x,w.y-uLift,w.z);
  float y=p.y,r=length(p.xz),g=grain(p.xy*1.5+p.zy*1.5),f=uF;
  float wt=texture2D(uProfile,vec2(clamp(r/3.4,0.,1.),.5)).r;
  // Pore spaces between grains, jittered so they do not form a grid.
  // Round grains at scattered centers (nearest of the neighboring cells); the gaps between
  // them are the pores, roughly a third of the volume as in sand.
  vec2 q=(p.xy+p.zy)*vec2(11.,11./max(f,.05)),cell=floor(q),fq=fract(q);
  float near=9.,grainHash=0.;
  for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
    vec2 n=vec2(float(i),float(j)),c=cell+n;
    float d=length(fq-n-.15-.7*vec2(sHash(c),sHash(c+3.1)));
    if(d<near){near=d;grainHash=sHash(c+7.);}
  }
  float pore=smoothstep(.4,.5,near),tone=mix(.86,1.08,grainHash);
  // Sand is pale where dry and darker where wet. Pores hold air above the water table and water
  // below it, so the saturated zone reads as wet sand with water in its pores, not a lake.
  vec3 dry=mix(vec3(.86,.76,.56),vec3(.74,.63,.44),g)*tone;
  vec3 airPores=mix(dry,vec3(.5,.43,.33),pore*.38);
  vec3 wetSand=mix(vec3(.62,.52,.39),vec3(.5,.42,.32),g)*tone;
  vec3 wet=mix(wetSand,vec3(.3,.58,.78),.14+pore*.5);
  vec3 c;
  if(y<0.){c=mix(vec3(.42,.40,.40),vec3(.32,.31,.32),g);c*=mix(.7,1.,smoothstep(0.,.01,abs(fract(p.x*1.7+y*3.)-.5)*2.));}
  else if(y>uTop-.08*f-.02)c=mix(vec3(.40,.30,.21),vec3(.32,.24,.17),g);
  else if(uConfined>.5){
    if(y<1.2*f){c=wet;c=mix(c,vec3(.8,.94,.98),flowDash(r,y,f)*.85);}
    else if(y<1.44*f)c=mix(vec3(.50,.45,.42),vec3(.42,.38,.36),step(.5,fract(y/f*40.)));
    else c=mix(airPores,vec3(.66,.58,.45),g*.4);
  }else{
    float fringe=smoothstep(wt+.06*f+.02,wt,y);
    c=y<wt?wet*mix(.84,1.,smoothstep(0.,wt,y)):mix(airPores,wet,fringe*.55);
    // Sand that pumping has drained, between the level before pumping and the water table now:
    // the cone of depression, shown in a pale amber so it stands apart from both zones.
    if(y>=wt&&y<uStatic)c=mix(mix(dry,wetSand,.3),vec3(.98,.8,.45),.55)*mix(.92,1.04,g);
    float gravel=smoothstep(.6,.8,sFbm(vec2(p.x*2.,y/f*1.2)))*step(y,.5*f);
    c=mix(c,mix(vec3(.58,.56,.52),vec3(.42,.40,.38),step(.5,sHash(floor(q*.4)))),gravel*.7);
    if(y<wt)c=mix(c,vec3(.8,.94,.98),flowDash(r,y,f)*.85);
  }
  return c;
}
vec3 sectionGlow(vec3 p,vec3 w){return vec3(0.);}`;

function AquiferBlock({
  f,
  confined,
  head,
  pump,
  time,
  staticLevel,
}: {
  f: number;
  confined: boolean;
  head: (x: number, z: number) => number;
  /** 0..1 share of the maximum pumping rate. */
  pump: number;
  time: number;
  /** Height of the water table before pumping (the boundary head), scene units. */
  staticLevel: number;
}) {
  const top = 4 * f;
  const ground = useMemo(
    () => (x: number, z: number) =>
      top + 0.03 * (fbm(x * 1.2 + 2, z * 1.2) - 0.5) - 0.05 * Math.exp(-(((x + 2.25) / 0.12) ** 2)),
    [top],
  );
  const geometry = useMemo(() => {
    const g = terrainBlockGeometry(ground, 5, 4, 160, -0.24 * f),
      p = g.attributes.position,
      c = new Float32Array(p.count * 3),
      col = new THREE.Color(),
      tone = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        z = p.getZ(i);
      col.copy(farmland(x * 1.3, z * 1.3, 0.4));
      if (Math.abs(x + 2.25) < 0.14) col.lerp(tone.set("#5f8a4a"), 0.7);
      c.set([col.r, col.g, col.b], i * 3);
    }
    g.setAttribute("color", new THREE.BufferAttribute(c, 3));
    return g;
  }, [ground, f]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  const profile = useMemo(() => {
    const t = new THREE.DataTexture(
      new Float32Array(256),
      256,
      1,
      THREE.RedFormat,
      THREE.FloatType,
    );
    t.magFilter = t.minFilter = THREE.NearestFilter;
    return t;
  }, []);
  useEffect(() => () => profile.dispose(), [profile]);
  const data = profile.image.data as Float32Array;
  for (let i = 0; i < 256; i++) data[i] = head((i / 255) * 3.4, 0);
  profile.needsUpdate = true;
  const uniforms = useSectionUniforms({
    uProfile: profile,
    uF: f,
    uConfined: confined ? 1 : 0,
    uTop: top,
    uLift: -1.5 * f,
    uTime: time,
    uPump: Math.min(1, pump * 2.5),
    uStatic: staticLevel,
  });
  const farm = useMemo(
    () => settlement(0.55, -0.55, 4, 0.25, 0.08, 3, (x, z) => Math.hypot(x, z) > 0.25),
    [],
  );
  const trees = useMemo(() => {
    const out: [number, number, number][] = [];
    for (let i = 0; out.length < 40 && i < 800; i++) {
      const x = -2.4 + 4.8 * ((i * 0.618034) % 1),
        z = -1.9 + 3.8 * ((i * 0.7548777) % 1);
      if (x > 0 && z > 0) continue;
      if ((Math.abs(x + 2.25) < 0.45 && Math.abs(x + 2.25) > 0.15) || fbm(x * 2, z * 2) > 0.68)
        out.push([x, ground(x, z) - 0.004, z]);
    }
    return out;
  }, [ground]);
  return (
    <group>
      <mesh geometry={geometry} castShadow receiveShadow>
        <TerrainMaterial
          attach="material-0"
          kind="grass"
          color="#d4d4d4"
          vertexColors
          clippingPlanes={CUT}
          clipIntersection
        />
        <SectionMaterial
          attach="material-1"
          glsl={AQUIFER_GLSL}
          uniforms={uniforms}
          cacheKey="groundwater-aquifer-v9"
          clippingPlanes={CUT}
          clipIntersection
        />
      </mesh>
      {/* Cut faces of the removed front-right quarter, through the well. */}
      {[
        {
          position: [0, (top - 0.24 * f) / 2, 1] as [number, number, number],
          rotation: Math.PI / 2,
        },
        { position: [1.25, (top - 0.24 * f) / 2, 0] as [number, number, number], rotation: 0 },
      ].map((face, i) => (
        <mesh key={i} position={face.position} rotation={[0, face.rotation, 0]}>
          <planeGeometry args={[i === 0 ? 2 : 2.5, top + 0.24 * f]} />
          <SectionMaterial
            glsl={AQUIFER_GLSL}
            uniforms={uniforms}
            cacheKey="groundwater-aquifer-v9"
            side={THREE.DoubleSide}
          />
        </mesh>
      ))}
      <WaterRibbon
        path={Array.from(
          { length: 30 },
          (_, i) => [-2.25, top - 0.04, -2 + (i / 29) * 4] as [number, number, number],
        )}
        width={0.12}
        color="#3f86a2"
      />
      <Buildings items={farm} ground={ground} />
      <PlantStand kind="broadleaf" positions={trees} scale={0.1} seed={23} />
      <group position={[0, top, 0]}>
        <mesh position={[0, 0.06, 0]} castShadow>
          <boxGeometry args={[0.16, 0.12, 0.16]} />
          <meshStandardMaterial color="#c9c2b2" roughness={0.8} />
        </mesh>
        <mesh position={[0, 0.15, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
          <coneGeometry args={[0.14, 0.07, 4]} />
          <meshStandardMaterial color="#6f4d3c" roughness={0.8} />
        </mesh>
      </group>
    </group>
  );
}
