import { useStudyChoice } from "../shared/use-study-choice";
import { StudyButton } from "../shared/study-button";
import { useState, useMemo, useEffect } from "react";
import * as THREE from "three";
import { Line } from "@react-three/drei";
import { useLabControls, useLabState } from "@/lib/store/lab-controls";
import { useLabTick } from "@/labs/tick";
import {
  BED,
  faultBed,
  faultSlip,
  foldBase,
  foldLevel,
  relief,
  shortening as foldShortening,
} from "./geometry";
import { ScienceStudio, ScienceReadout, Arrow } from "../shared/science-kit";
import { Tag } from "../shared/kit";
import { PlantStand } from "../shared/natural-world";
import { SectionMaterial } from "../shared/section-material";
import { useSectionUniforms, withSurfaceY } from "../shared/section-utils";
import { terrainBlockGeometry } from "../shared/science-geometry";
import { msg, useT } from "@/lib/i18n";

const LITHOLOGY = [
  msg("Conglomerate"),
  msg("Cross-bedded sandstone"),
  msg("Shale"),
  msg("Jointed limestone"),
  msg("Red siltstone"),
];
/** One-word names for the same beds, for tags on narrow screens. */
const LITHOLOGY_SHORT = [
  msg("Conglomerate"),
  msg("Sandstone"),
  msg("Shale"),
  msg("Limestone"),
  msg("Siltstone"),
];

/** Five lithologies, oldest at the base. Laminae follow the restored bedding, so they fold. */
const BED_GLSL = `uniform float uBed,uAmp,uShort,uSign,uFold;
float level(vec3 p){
  if(uFold>.5){float u=p.x/uShort;return (p.y-uSign*uAmp*exp(-u*u/1.9))*uShort+1.1;}
  return p.y+1.1;
}
vec3 sectionColour(vec3 p,vec3 w){
  float L=level(p),b=L-uBed*.35;
  vec2 q=vec2(p.x+p.z*.7,L);
  float g=grain(q);
  int bed=int(uBed+.5);
  vec3 c;
  if(bed==0){
    vec2 cell=floor(q*22.),f=fract(q*22.)-.5;
    vec2 jit=vec2(sHash(cell+3.),sHash(cell+7.))-.5;
    float peb=smoothstep(.42,.3,length(f+.25*jit))*step(.3,sHash(cell));
    c=mix(vec3(.56,.47,.38),mix(vec3(.80,.77,.70),vec3(.42,.38,.37),sHash(cell+1.)),peb)*(.9+.2*g);
  }else if(bed==1){
    float set_=floor(b*8.),lam=fract((b+.06*fract(q.x*1.3+set_*.37))*70.);
    c=mix(vec3(.88,.76,.52),vec3(.74,.60,.38),smoothstep(.35,.65,lam))*(.9+.2*g);
    c*=mix(.82,1.,smoothstep(0.,.02,fract(b*8.)));
  }else if(bed==2){
    c=mix(vec3(.40,.44,.41),vec3(.30,.33,.31),step(.5,fract(b*140.)))*(.92+.16*g);
  }else if(bed==3){
    c=mix(vec3(.80,.80,.76),vec3(.68,.69,.67),g);
    c*=mix(.72,1.,smoothstep(0.,.012,abs(fract(b*14.)-.5)*2.));
    c*=mix(.7,1.,smoothstep(0.,.025,abs(fract(q.x*3.+.4*floor(b*14.))-.5)));
    float fossil=step(.985,sHash(floor(q*90.)));c=mix(c,vec3(.93,.92,.86),fossil);
  }else{
    c=mix(vec3(.68,.38,.29),vec3(.56,.30,.23),step(.5,fract(b*36.)))*(.9+.2*g);
    if(b>.325)c=mix(vec3(.40,.50,.24),vec3(.30,.40,.18),sNoise(q*30.));
    else if(b>.3)c=mix(vec3(.45,.33,.23),vec3(.36,.26,.18),g);
  }
  return c*mix(.6,1.,smoothstep(0.,.006,min(b,.35-b)));
}
vec3 sectionGlow(vec3 p,vec3 w){return vec3(0.);}`;

/**
 * Folded block: every point is colored by its stratigraphic level, so the same five beds run
 * through the cut faces and crop out on the eroded top. Below the oldest bed lies older
 * basement. A thin soil follows the land surface.
 */
const FOLD_COMMON = `uniform float uAmp,uShort,uSign;
float level(vec3 p){float u=p.x/uShort;return (p.y-uSign*uAmp*exp(-u*u/1.9))*uShort+1.1;}
vec3 bedColour(float L,vec2 q){
  float g=grain(q);
  if(L<0.){
    // Granite basement: pink feldspar, pale quartz and dark mica grains.
    vec2 cell=floor(q*vec2(85.,85.));float k=sHash(cell);
    vec3 base=mix(vec3(.62,.53,.51),vec3(.73,.66,.62),g);
    return k>.86?vec3(.27,.25,.26):k>.66?vec3(.83,.81,.78):base;
  }
  float bf=clamp(floor(L/.35),0.,4.),b=L-bf*.35;
  int bed=int(bf+.5);
  vec3 c;
  if(bed==0){
    vec2 cell=floor(q*22.),f=fract(q*22.)-.5;
    vec2 jit=vec2(sHash(cell+3.),sHash(cell+7.))-.5;
    float peb=smoothstep(.42,.3,length(f+.25*jit))*step(.3,sHash(cell));
    c=mix(vec3(.56,.47,.38),mix(vec3(.80,.77,.70),vec3(.42,.38,.37),sHash(cell+1.)),peb)*(.9+.2*g);
  }else if(bed==1){
    float set_=floor(b*8.),lam=fract((b+.06*fract(q.x*1.3+set_*.37))*70.);
    c=mix(vec3(.88,.76,.52),vec3(.74,.60,.38),smoothstep(.35,.65,lam))*(.9+.2*g);
    c*=mix(.82,1.,smoothstep(0.,.02,fract(b*8.)));
  }else if(bed==2){
    c=mix(vec3(.40,.44,.41),vec3(.30,.33,.31),step(.5,fract(b*140.)))*(.92+.16*g);
  }else if(bed==3){
    c=mix(vec3(.80,.80,.76),vec3(.68,.69,.67),g);
    c*=mix(.72,1.,smoothstep(0.,.012,abs(fract(b*14.)-.5)*2.));
    c*=mix(.7,1.,smoothstep(0.,.025,abs(fract(q.x*3.+.4*floor(b*14.))-.5)));
    float fossil=step(.985,sHash(floor(q*90.)));c=mix(c,vec3(.93,.92,.86),fossil);
  }else{
    c=mix(vec3(.68,.38,.29),vec3(.56,.30,.23),step(.5,fract(b*36.)))*(.9+.2*g);
  }
  return c*mix(.6,1.,smoothstep(0.,.006,min(b,.35-b)));
}
vec3 sectionGlow(vec3 p,vec3 w){return vec3(0.);}`;
const FOLD_SIDE_GLSL = `${FOLD_COMMON}
vec3 sectionColour(vec3 p,vec3 w){
  float L=level(p);vec2 q=vec2(p.x+p.z*.7,L);
  if(sectionDepth<.016)return mix(vec3(.40,.50,.24),vec3(.30,.40,.18),sNoise(q*30.));
  if(sectionDepth<.045)return mix(vec3(.45,.33,.23),vec3(.36,.26,.18),grain(q));
  return bedColour(L,q);
}`;
// On the land surface the bedrock under the soil shows through the grass as outcrop belts.
const FOLD_TOP_GLSL = `${FOLD_COMMON}
vec3 sectionColour(vec3 p,vec3 w){
  float L=level(p-vec3(0.,.03,0.));vec2 q=vec2(p.x+p.z*.7,L);
  vec3 grass=mix(vec3(.47,.57,.30),vec3(.35,.46,.23),sNoise(p.xz*7.));
  return mix(bedColour(L,q),grass,.46);
}`;

/** The folded block in two halves split at the axial plane, so Explode opens the fold's core. */
function FoldBlock({
  surface,
  amplitude,
  sign,
  separation,
}: {
  amplitude: number;
  sign: number;
  separation: number;
  surface: (x: number) => number;
}) {
  const halves = useMemo(() => {
    const s = foldShortening(amplitude),
      width = 2.6 * s;
    return [-1, 1].map((side) => {
      const g = terrainBlockGeometry(
        (x) => surface(x + (side * width) / 2),
        width,
        2.2,
        110,
        foldBase(amplitude),
      );
      g.translate((side * width) / 2, 0, 0);
      return withSurfaceY(g, (x) => surface(x));
    });
  }, [amplitude, surface]);
  useEffect(() => () => halves.forEach((g) => g.dispose()), [halves]);
  const uniforms = useSectionUniforms({
    uAmp: amplitude,
    uShort: foldShortening(amplitude),
    uSign: sign,
  });
  return (
    <>
      {halves.map((g, i) => (
        <mesh
          key={i}
          geometry={g}
          position={[(i ? 1 : -1) * separation, 0, 0]}
          castShadow
          receiveShadow
        >
          <SectionMaterial
            attach="material-0"
            glsl={FOLD_TOP_GLSL}
            uniforms={uniforms}
            cacheKey="folds-top-v3"
            roughness={0.95}
          />
          <SectionMaterial
            attach="material-1"
            glsl={FOLD_SIDE_GLSL}
            uniforms={uniforms}
            surface
            cacheKey="folds-side-v3"
            roughness={0.95}
          />
        </mesh>
      ))}
    </>
  );
}

function Bed({
  geometry,
  index,
  fold,
  amplitude,
  syncline,
  position,
}: {
  geometry: THREE.BufferGeometry;
  index: number;
  fold: boolean;
  amplitude: number;
  syncline: boolean;
  position: [number, number, number];
}) {
  const uniforms = useSectionUniforms({
    uBed: index,
    uAmp: amplitude,
    uShort: 1 - 0.25 * amplitude,
    uSign: syncline ? -1 : 1,
    uFold: fold ? 1 : 0,
  });
  return (
    <mesh geometry={geometry} position={position} castShadow receiveShadow>
      <SectionMaterial
        glsl={BED_GLSL}
        uniforms={uniforms}
        cacheKey="folds-beds-v1"
        roughness={0.95}
      />
    </mesh>
  );
}

/** A road across the block: continuous before deformation, so its offset shows the slip. */
function Road({
  from,
  to,
  y,
  z,
  offset,
}: {
  from: number;
  to: number;
  y: (x: number) => number;
  z: number;
  offset: [number, number, number];
}) {
  const geometry = useMemo(() => {
    const n = 40,
      pos: number[] = [],
      idx: number[] = [];
    for (let i = 0; i <= n; i++) {
      const x = from + ((to - from) * i) / n;
      pos.push(x, y(x) + 0.006, z - 0.07, x, y(x) + 0.006, z + 0.07);
      if (i < n) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }, [from, to, y, z]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <group position={offset}>
      <mesh geometry={geometry} receiveShadow>
        <meshStandardMaterial color="#4b4b4d" roughness={0.85} side={THREE.DoubleSide} />
      </mesh>
      <Line
        points={Array.from({ length: 21 }, (_, i) => {
          const x = from + ((to - from) * i) / 20;
          return [x, y(x) + 0.009, z] as [number, number, number];
        })}
        color="#f2e7c4"
        lineWidth={1.2}
        dashed
        dashSize={0.06}
        gapSize={0.05}
      />
    </group>
  );
}

export default function FoldsFaults() {
  const tr = useT();
  const { params, explode, t } = useLabState("params", "explode", "t");
  useLabTick(1 / 40);
  const [stage, setStage] = useStudyChoice("erosionStep", 3),
    [flank, setFlank] = useState(false);
  const setT = useLabControls((s) => s.setT);
  const kind = params.structure ?? 0,
    amount = t,
    fold = kind < 2,
    syncline = kind === 1,
    slip = faultSlip(kind, amount * 0.7),
    separation = explode * 0.6,
    // Stepped in 10 m increments, so the fold block is rebuilt a few times a second while the
    // lab plays rather than on every frame; geometry, colors, trees and labels share this value.
    foldAmount = fold ? Math.round(amount * 100) / 100 : 0,
    shortening = 1 - 0.25 * foldAmount;
  const beds = useMemo(
    () => (fold ? [] : Array.from({ length: 10 }, (_, i) => faultBed(i % 5, i >= 5, kind === 4))),
    [fold, kind],
  );
  useEffect(() => () => beds.forEach((g) => g.dispose()), [beds]);
  const sign = syncline ? -1 : 1;
  // The eroded land surface; Explode splits the block at the axial plane.
  const foldTop = useMemo(
    () => (x: number) => relief(x, foldAmount, sign, stage),
    [foldAmount, sign, stage],
  );
  const flat = useMemo(() => () => 0.65, []);
  const [slipX, slipY, slipZ] = slip;
  const trees = useMemo(() => {
    const out: [number, number, number][] = [];
    for (let i = 0; i < 26; i++) {
      const x = -2.4 + ((i * 0.618034) % 1) * 4.8,
        z = (i % 2 ? 1 : -1) * (0.55 + 0.4 * ((i * 0.7548777) % 1));
      if (fold)
        out.push([x * shortening + Math.sign(x) * separation, foldTop(x * shortening) - 0.004, z]);
      else if (x < -0.15) out.push([x - separation, 0.646, z]);
      else if (x > 0.25) out.push([x + separation + slipX, 0.646 + slipY, z + slipZ]);
    }
    return out;
  }, [fold, shortening, foldTop, separation, slipX, slipY, slipZ]);
  // Center of the conglomerate at the left edge of the front face, so its label stays on it.
  const oldestTag: [number, number, number] = fold
    ? [
        -2.6 * shortening - 0.35 - separation,
        -0.925 / shortening + sign * foldAmount * Math.exp(-6.76 / 1.9),
        1.15,
      ]
    : [-2.95 - separation, -0.925, 1.15];
  // The bed under the soil in the fold's core, named on the land surface once erosion reaches it.
  const coreBed = fold
    ? Math.min(4, Math.max(0, Math.floor(foldLevel(0, foldTop(0) - 0.05, foldAmount, sign) / BED)))
    : 0;
  const flankX = 2 * shortening;
  const flankBed = Math.max(
    0,
    Math.min(4, Math.floor(foldLevel(flankX, foldTop(flankX) - 0.05, foldAmount, sign) / BED)),
  );
  const routeX = flank ? flankX : 0.1 * shortening;
  const crown = -0.56,
    cover = foldTop(routeX) - crown;
  const compare = fold && stage >= 0;
  const faultX = (y: number) => (kind === 4 ? 0 : (0.65 - y) / Math.tan(Math.PI / 3));
  return (
    <>
      <ScienceStudio
        slug="folds-faults"
        camera={[3.2, 2.6, 7]}
        scale={tr("Five rock types show relative age. Trees and roads are enlarged.")}
        trueScale={tr("Each unit represents 1 km. Gaps let you inspect the beds.")}
      >
        {fold && (
          <FoldBlock surface={foldTop} amplitude={foldAmount} sign={sign} separation={separation} />
        )}
        {compare &&
          [0.1 * shortening, flankX].map((x, i) => {
            const active = flank === (i === 1);
            const ink = active ? "#ffe3a0" : "#a5dded";
            return (
              <group key={i} position={[x + separation, 0, 1.14]}>
                <Line
                  points={[
                    [0, crown, 0],
                    [0, foldTop(x), 0],
                  ]}
                  color={ink}
                  lineWidth={active ? 2.6 : 1.5}
                  dashed
                  dashSize={0.04}
                  gapSize={0.02}
                />
                <mesh position={[0, crown - 0.06, 0]}>
                  <circleGeometry args={[0.06, 32]} />
                  <meshBasicMaterial color="#14232e" />
                </mesh>
                <mesh position={[0, crown - 0.06, 0.004]} rotation={[Math.PI / 2, 0, 0]}>
                  <cylinderGeometry args={[0.076, 0.076, 0.018, 32, 1, true]} />
                  <meshStandardMaterial color="#927f65" />
                </mesh>
                <mesh position={[0, crown - 0.06, 0.013]}>
                  <ringGeometry args={[0.06, 0.076, 32]} />
                  <meshBasicMaterial color={ink} />
                </mesh>
              </group>
            );
          })}
        {beds.map((g, i) => {
          const right = i >= 5,
            index = i % 5,
            offset: [number, number, number] = right
              ? [slip[0] + separation, slip[1], slip[2]]
              : [-separation, 0, 0];
          return (
            <Bed
              key={i}
              geometry={g}
              index={index}
              fold={false}
              amplitude={amount}
              syncline={syncline}
              position={offset}
            />
          );
        })}
        <PlantStand kind="broadleaf" positions={trees} scale={0.12} seed={8} />
        {fold ? (
          [-1, 1].map((side) => (
            <Road
              key={side}
              from={side < 0 ? -2.55 * shortening : 0.004}
              to={side < 0 ? -0.004 : 2.55 * shortening}
              y={foldTop}
              z={0.15}
              offset={[side * separation, 0, 0]}
            />
          ))
        ) : (
          <>
            <Road
              from={-2.6}
              to={faultX(0.65) - 0.004}
              y={flat}
              z={0.15}
              offset={[-separation, 0, 0]}
            />
            <Road
              from={faultX(0.65) + 0.004}
              to={2.6}
              y={flat}
              z={0.15}
              offset={[slip[0] + separation, slip[1], slip[2]]}
            />
            <mesh
              position={[
                (faultX(-1.1) + faultX(0.65)) / 2 - separation + 0.004,
                (-1.1 + 0.65) / 2,
                0,
              ]}
              rotation={[0, 0, kind === 4 ? 0 : Math.PI / 6]}
            >
              <planeGeometry
                args={[0.012, kind === 4 ? 1.75 : 1.75 / Math.sin(Math.PI / 3), 1, 1]}
              />
              <meshBasicMaterial
                color="#5a2a1d"
                transparent
                opacity={0.6}
                side={THREE.DoubleSide}
              />
            </mesh>
          </>
        )}
        {fold ? (
          <>
            {separation < 0.01 && (
              <Line
                points={[
                  [0, foldBase(foldAmount), 1.13],
                  [0, foldTop(0) + 0.9, 1.13],
                ]}
                color="#acbab1"
                dashed
                dashSize={0.07}
                gapSize={0.06}
              />
            )}
            <Tag
              pos={[0, foldTop(0) + 1.15, 0]}
              text={
                kind === 0
                  ? tr("Anticline with older beds at the core")
                  : tr("Syncline with younger beds at the core")
              }
              note={tr(
                "The oldest bed here is conglomerate. Find it at the bottom, then follow it toward the dashed line marking the axial plane. In an overturned fold, use the ages of the beds to identify the core.",
              )}
              occlude={false}
            />
            {!compare && foldAmount > 0.3 && (
              <Tag
                pos={[0, foldTop(0) + 0.12, -0.55]}
                text={tr("{rock} at the surface", { rock: tr(LITHOLOGY[coreBed]) })}
                short={tr(LITHOLOGY_SHORT[coreBed])}
                priority={1}
                note={
                  kind === 0
                    ? tr(
                        "Erosion has kept pace with folding and planed off the top of the anticline, so older beds crop out in its core, with younger ones on either side: a pattern you can map from the surface.",
                      )
                    : tr(
                        "Erosion has planed the land down, but the youngest bed survives in the trough of the syncline, with older beds cropping out on either side.",
                      )
                }
                occlude={false}
              />
            )}
          </>
        ) : (
          <>
            <Arrow
              from={[0.8 + separation, 1.2, 0]}
              to={[0.8 + separation + slip[0], 1.2 + slip[1], slip[2]]}
              color="#ddac83"
              width={1.4}
            />
            {kind === 4 ? (
              <Tag
                pos={[0, 1.5, 0]}
                text={tr("Sideways slip")}
                note={tr(
                  "The road was straight before faulting. The right block moves along a vertical fault, so the road is offset sideways with no vertical step.",
                )}
                occlude={false}
              />
            ) : (
              <>
                <Tag
                  pos={[-1.7 - separation, 1.15, 0]}
                  text={tr("Footwall")}
                  note={tr(
                    "The footwall lies below the inclined fault plane. It is held fixed here so the hanging-wall displacement is easy to compare.",
                  )}
                  occlude={false}
                />
                <Tag
                  pos={[2.2 + separation + slipX, 1.15 + slipY, 0]}
                  text={kind === 2 ? tr("Hanging wall moves down") : tr("Hanging wall moves up")}
                  note={tr(
                    "The hanging wall lies above the 60° dipping fault. Motion is parallel to that plane: down for normal faulting, up for reverse faulting. Match the beds across the fault to measure the throw.",
                  )}
                  occlude={false}
                />
              </>
            )}
          </>
        )}
        <Tag
          pos={oldestTag}
          text={tr("Oldest bed, conglomerate")}
          note={tr(
            "Beds from oldest to youngest: {beds}. Beneath them lies older granite basement, which rises into the core of a tall anticline. Soil and grass cap the land surface. Patterns are illustrative textures, not mapped rock units.",
            { beds: LITHOLOGY.map((bed) => tr(bed)).join(", ") },
          )}
          occlude={false}
        />
      </ScienceStudio>
      <ScienceReadout>
        {fold && (
          <div className="flex flex-wrap gap-1 mb-2">
            <StudyButton
              aria-pressed={compare}
              onClick={() => {
                if (!compare) setT(0.9);
                setStage(compare ? -1 : 0);
              }}
            >
              {compare ? tr("Close study") : tr("Explore relief inversion")}
            </StudyButton>
            {compare && (
              <>
                {[tr("Before erosion"), tr("Level surface"), tr("Inverted relief")].map(
                  (label, i) => (
                    <StudyButton key={label} aria-pressed={stage === i} onClick={() => setStage(i)}>
                      {label}
                    </StudyButton>
                  ),
                )}
                <StudyButton aria-pressed={!flank} onClick={() => setFlank(false)}>
                  {tr("Core tunnel")}
                </StudyButton>
                <StudyButton aria-pressed={flank} onClick={() => setFlank(true)}>
                  {tr("Flank tunnel")}
                </StudyButton>
              </>
            )}
          </div>
        )}
        {compare && (
          <div>
            {foldAmount === 0
              ? tr("Move Process forward to bend the beds.")
              : stage === 0
                ? tr(
                    "The same young bed covers the entire fold. Which beds will appear as erosion levels the ground?",
                  )
                : stage === 1
                  ? tr("The ground is flat. Follow the beds below it to find the fold.")
                  : syncline
                    ? tr("The flanks wore down faster. The trough now forms a ridge.")
                    : tr("The crest wore down faster. A valley now follows the arch.")}{" "}
            {tr("Core bed {core}. Flank bed {flank}.", {
              core: tr(LITHOLOGY_SHORT[coreBed]),
              flank: tr(LITHOLOGY_SHORT[flankBed]),
            })}
            <p className="text-glacier">
              {tr(
                "Rock above the tunnel crown measures {m} m. Compare both routes at the same elevation.",
                { m: Math.round(cover * 1000) },
              )}
            </p>
          </div>
        )}
        {!compare && (
          <>
            {
              [
                tr("Upright anticline"),
                tr("Upright syncline"),
                tr("Extension on a normal fault"),
                tr("Shortening on a reverse fault"),
                tr("Strike-slip fault"),
              ][kind]
            }
            .{" "}
            {fold
              ? tr(
                  "The fold has an amplitude of {amp} m. The beds shorten by {pct}% and keep their volume. Erosion exposes the layers as they bend.",
                  { amp: (foldAmount * 1000).toFixed(0), pct: (foldAmount * 25).toFixed(0) },
                )
              : kind === 4
                ? tr("The blocks slip {slip} m. The vertical offset is {throw} m.", {
                    slip: (amount * 0.7 * 1000).toFixed(0),
                  })
                : tr("The blocks slip {slip} m. The vertical offset is {throw} m.", {
                    slip: (amount * 0.7 * 1000).toFixed(0),
                    throw: Math.abs(slip[1] * 1000).toFixed(0),
                  })}{" "}
          </>
        )}
        <br />
        {compare
          ? tr(
              "Gold marks the selected route. The blue line shows how much rock covers the other tunnel.",
            )
          : tr(
              "Press Play or drag Process to deform the section. Use Explode to look inside. The gap opens only so you can inspect the beds.",
            )}
      </ScienceReadout>
    </>
  );
}
