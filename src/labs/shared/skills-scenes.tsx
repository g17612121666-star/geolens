import { StudyButton } from "../shared/study-button";
import { useState } from "react";
import { useMemo, useEffect } from "react";
import { useTexture } from "@react-three/drei";
import { GuideLine as Line } from "@/labs/shared/guide-line";
import * as THREE from "three";
import { useLabState } from "@/lib/store/lab-controls";
import { ScienceStudio, ScienceReadout } from "./science-kit";
import { Tag } from "./kit";
import { projectedPosition, geographicCircle } from "../map-projections/projection";
import { terrainBlockGeometry } from "./science-geometry";
import { msg, useT } from "@/lib/i18n";

/** Fictional relief for the coordinate exercise (u east, v south, both 0–1). */
function surveyHeight(u: number, v: number) {
  return (
    1.1 * Math.exp(-((u - 0.68) ** 2 * 9 + (v - 0.35) ** 2 * 13)) +
    0.6 * Math.exp(-((u - 0.28) ** 2 * 18 + (v - 0.72) ** 2 * 9))
  );
}
const RELIEF = 0.5;
/** World height of the relief map at a grid position (x east, z south, ±2). */
function mapHeight(x: number, z: number) {
  return surveyHeight((x + 2) / 4, (z + 2) / 4) * RELIEF;
}

/** Fictional map sheet in Ordnance Survey style, not a field photograph. */
function SurveyPaper({ attach }: { attach?: string }) {
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 1024;
    const c = canvas.getContext("2d")!;
    c.fillStyle = "#e4dfc4";
    c.fillRect(0, 0, 1024, 1024);
    // Woodland
    c.fillStyle = "#a9cc85";
    for (const [x, y, rx, ry, a] of [
      [180, 300, 120, 70, 0.4],
      [820, 760, 140, 90, -0.3],
      [520, 880, 90, 50, 0.1],
      [880, 180, 70, 110, 0.6],
    ]) {
      c.beginPath();
      c.ellipse(x, y, rx, ry, a, 0, Math.PI * 2);
      c.fill();
    }
    c.strokeStyle = "#9c5a26";
    for (let level = 0.12, k = 0; level < 1.1; level += 0.1, k++) {
      c.lineWidth = k % 5 === 4 ? 4 : 2.2;
      c.beginPath();
      const n = 100;
      for (let y = 0; y < n; y++)
        for (let x = 0; x < n; x++) {
          const corners = [
              [x / n, y / n],
              [(x + 1) / n, y / n],
              [(x + 1) / n, (y + 1) / n],
              [x / n, (y + 1) / n],
            ],
            cross: number[][] = [];
          for (let k2 = 0; k2 < 4; k2++) {
            const a = corners[k2],
              b = corners[(k2 + 1) % 4],
              ha = surveyHeight(a[0], a[1]),
              hb = surveyHeight(b[0], b[1]);
            if (ha < level !== hb < level) {
              const f = (level - ha) / (hb - ha);
              cross.push([(a[0] + (b[0] - a[0]) * f) * 1024, (a[1] + (b[1] - a[1]) * f) * 1024]);
            }
          }
          for (let k2 = 1; k2 < cross.length; k2 += 2) {
            c.moveTo(cross[k2 - 1][0], cross[k2 - 1][1]);
            c.lineTo(cross[k2][0], cross[k2][1]);
          }
        }
      c.stroke();
    }
    c.beginPath();
    for (let i = 0; i <= 200; i++) {
      const x = i / 200,
        y = 0.6 + 0.09 * Math.sin(x * 8) + 0.045 * Math.sin(x * 18);
      i ? c.lineTo(x * 1024, y * 1024) : c.moveTo(x * 1024, y * 1024);
    }
    c.strokeStyle = "#2f7fae";
    c.lineWidth = 9;
    c.stroke();
    c.strokeStyle = "#8fc3df";
    c.lineWidth = 5;
    c.stroke();
    // A-road with casing
    c.beginPath();
    c.moveTo(0, 180);
    c.bezierCurveTo(400, 150, 580, 420, 1024, 380);
    c.strokeStyle = "#7b5a2e";
    c.lineWidth = 10;
    c.stroke();
    c.strokeStyle = "#f2b13c";
    c.lineWidth = 6;
    c.stroke();
    // Settlements
    c.fillStyle = "#4a4440";
    for (const [x, y] of [
      [300, 175],
      [318, 190],
      [290, 196],
      [640, 330],
      [655, 345],
      [470, 640],
      [455, 655],
      [488, 652],
    ])
      c.fillRect(x, y, 11, 9);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    return texture;
  }, []);
  useEffect(() => () => texture.dispose(), [texture]);
  return <meshStandardMaterial attach={attach} map={texture} roughness={0.95} />;
}

/** Map sheet raised into a relief block: same contours, now visible as landforms. */
function ReliefSheet() {
  const geometry = useMemo(() => terrainBlockGeometry(mapHeight, 4, 4, 180, -0.06), []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <mesh geometry={geometry} receiveShadow castShadow>
      <SurveyPaper attach="material-0" />
      <meshStandardMaterial attach="material-1" color="#686f61" roughness={0.96} />
    </mesh>
  );
}

function drape(a: [number, number], b: [number, number], lift = 0.012, n = 48) {
  return Array.from({ length: n + 1 }, (_, i): [number, number, number] => {
    const x = a[0] + ((b[0] - a[0]) * i) / n,
      z = a[1] + ((b[1] - a[1]) * i) / n;
    return [x, mapHeight(x, z) + lift, z];
  });
}

export function GridReferenceScene() {
  const tr = useT();
  const [origin, setOrigin] = useState<[number, number] | null>(null);
  const { params, setParam } = useLabState("params", "setParam"),
    e = Math.round(params.easting ?? 246),
    n = Math.round(params.northing ?? 513),
    // US National Grid (UTM) by default, as printed on USGS US Topo maps; the toggle shows Britain's.
    bng = (params.bng ?? 0) > 0.5,
    gridColor = bng ? "#3d6fa1" : "#2b3440",
    x = -2 + (e / 1000) * 4,
    z = 2 - (n / 1000) * 4,
    y = mapHeight(x, z);
  return (
    <>
      <ScienceStudio
        slug="grid-references"
        scale={tr(
          "Fictional 100 km square of the {grid} · eastings first, then northings · relief exaggerated",
          { grid: bng ? tr("British National Grid") : tr("US National Grid (UTM)") },
        )}
        trueScale={tr("Same grid scale east–west and north–south · relief is still exaggerated")}
        camera={[0, 5.5, 3.8]}
        horizon
      >
        <ReliefSheet />
        {Array.from({ length: 11 }, (_, i) => (
          <group key={i}>
            <Line
              points={drape([-2 + i * 0.4, -2], [-2 + i * 0.4, 2])}
              color={gridColor}
              transparent
              opacity={0.55}
            />
            <Line
              points={drape([-2, -2 + i * 0.4], [2, -2 + i * 0.4])}
              color={gridColor}
              transparent
              opacity={0.55}
            />
            {/* Every line is labeled; the last one is 00 of the next 100 km square. */}
            <Tag
              pos={[-2 + i * 0.4, 0.03, 2.22]}
              text={String((i * 10) % 100).padStart(2, "0")}
              occlude={false}
              variant="axis"
            />
            {i > 0 && (
              <Tag
                pos={[-2.25, 0.03, 2 - i * 0.4]}
                text={String((i * 10) % 100).padStart(2, "0")}
                occlude={false}
                variant="axis"
              />
            )}
          </group>
        ))}
        {/* Faint 1 km lines inside the 10 km square holding the pin, and its 1 km (four-figure) square. */}
        {Array.from({ length: 9 }, (_, k) => {
          const x0 = -2 + Math.floor(e / 100) * 0.4,
            z0 = 2 - Math.floor(n / 100) * 0.4,
            o = (k + 1) * 0.04;
          return (
            <group key={`km-${k}`}>
              <Line
                points={drape([x0 + o, z0], [x0 + o, z0 - 0.4])}
                color={gridColor}
                transparent
                opacity={0.3}
                lineWidth={0.6}
              />
              <Line
                points={drape([x0, z0 - o], [x0 + 0.4, z0 - o])}
                color={gridColor}
                transparent
                opacity={0.3}
                lineWidth={0.6}
              />
            </group>
          );
        })}
        {(() => {
          const x1 = -2 + Math.floor(e / 10) * 0.04,
            z1 = 2 - Math.floor(n / 10) * 0.04;
          return (
            <Line
              points={[
                ...drape([x1, z1], [x1 + 0.04, z1], 0.02),
                ...drape([x1 + 0.04, z1], [x1 + 0.04, z1 - 0.04], 0.02),
                ...drape([x1 + 0.04, z1 - 0.04], [x1, z1 - 0.04], 0.02),
                ...drape([x1, z1 - 0.04], [x1, z1], 0.02),
              ]}
              color="#e8613a"
              lineWidth={1.6}
            />
          );
        })()}
        <Line
          points={[...drape([-2, 2], [x, 2], 0.03), ...drape([x, 2], [x, z], 0.03)]}
          color="#e8613a"
          lineWidth={3}
        />
        {origin && (
          <>
            <mesh
              position={[
                -2 + origin[0] * 0.004,
                mapHeight(-2 + origin[0] * 0.004, 2 - origin[1] * 0.004) + 0.07,
                2 - origin[1] * 0.004,
              ]}
            >
              <sphereGeometry args={[0.052, 18, 12]} />
              <meshBasicMaterial color="#186784" />
            </mesh>
            {(origin[0] !== e || origin[1] !== n) && (
              <Line
                points={drape([-2 + origin[0] * 0.004, 2 - origin[1] * 0.004], [x, z], 0.065, 120)}
                color="#186784"
                lineWidth={3}
                dashed
                dashSize={0.065}
                gapSize={0.028}
              />
            )}
          </>
        )}
        {/* A map pin at the south-west corner of the selected 100 m square. */}
        <group position={[x, y, z]}>
          <mesh position={[0, 0.16, 0]} castShadow>
            <cylinderGeometry args={[0.008, 0.008, 0.32, 8]} />
            <meshStandardMaterial color="#d9d4ca" metalness={0.6} roughness={0.3} />
          </mesh>
          <mesh position={[0, 0.33, 0]} castShadow>
            <sphereGeometry args={[0.05, 24, 16]} />
            <meshStandardMaterial color="#e8613a" roughness={0.35} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]}>
            <ringGeometry args={[0.03, 0.05, 24]} />
            <meshBasicMaterial color="#e8613a" />
          </mesh>
        </group>
        {/* North arrow and 10 km scale bar beside the sheet */}
        <group position={[2.45, 0.02, -1.6]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <coneGeometry args={[0.12, 0.42, 3]} />
            <meshStandardMaterial color="#d9d4ca" />
          </mesh>
          <Tag pos={[0, 0.05, -0.42]} text="N" occlude={false} priority={1} />
        </group>
        <Line
          points={[
            [0.8, 0.02, 2.5],
            [1.2, 0.02, 2.5],
          ]}
          color="#2d2a26"
          lineWidth={4}
        />
        <Line
          points={[
            [1.2, 0.02, 2.5],
            [1.6, 0.02, 2.5],
          ]}
          color="#9b958b"
          lineWidth={4}
        />
        {/* Two 10 km segments (dark, then gray), so each segment matches one grid square. */}
        <Tag pos={[0.8, 0.02, 2.75]} text="0" occlude={false} variant="axis" />
        <Tag pos={[1.6, 0.02, 2.75]} text={tr("20 km")} occlude={false} variant="axis" />
        <Tag
          pos={[x, y + 0.75, z]}
          text={`${String(e).padStart(3, "0")} ${String(n).padStart(3, "0")}`}
          priority={2}
          note={tr(
            "Six figures identify a 100 m grid square. The marker shows its southwest corner; it is not a surveyed point accurate to one meter.",
          )}
          occlude={false}
        />
      </ScienceStudio>
      <ScienceReadout>
        <div className="mb-1 flex flex-wrap items-center justify-center gap-2">
          <StudyButton aria-pressed={!!origin} onClick={() => setOrigin(origin ? null : [e, n])}>
            {origin ? tr("Clear start") : tr("Mark start")}
          </StudyButton>
          {origin && (
            <>
              <StudyButton onClick={() => setParam("easting", e + (e > 899 ? -100 : 100))}>
                {tr("Step 10 km across")}
              </StudyButton>
              <StudyButton onClick={() => setParam("northing", n + (n > 899 ? -100 : 100))}>
                {tr("Step 10 km north or south")}
              </StudyButton>
              <strong>
                {tr("Straight line {d} km", {
                  d: (0.1 * Math.hypot(e - origin[0], n - origin[1])).toFixed(2),
                })}
              </strong>
            </>
          )}
        </div>
        {tr(
          "Along first: {east} km east. Then up: {north} km north. Each slider step is 100 m; grid lines are 10 km apart. Brown contours, woodland, river, road and villages are fictional landmarks; the relief is exaggerated so the contours read as hills.",
          { east: (e * 0.1).toFixed(1), north: (n * 0.1).toFixed(1) },
        )}{" "}
        {bng
          ? tr("A British National Grid reference also needs its 100 km letter pair, such as SH.")
          : tr(
              "A full US National Grid reference also needs its UTM zone and 100 km square letters, such as 18T WL.",
            )}
      </ScienceReadout>
    </>
  );
}

function ProjectionSurface({ morph, kind }: { morph: number; kind: number }) {
  const map = useTexture("/textures/earth-day.webp");
  map.colorSpace = THREE.SRGBColorSpace;
  const g = useMemo(() => {
    const p: number[] = [],
      uv: number[] = [],
      idx: number[] = [],
      nx = 144,
      ny = 72;
    for (let j = 0; j <= ny; j++)
      for (let i = 0; i <= nx; i++) {
        const lon = -180 + (i / nx) * 360,
          lat = -85 + (j / ny) * 170;
        p.push(...projectedPosition(lat, lon, morph, kind));
        uv.push(i / nx, (lat + 90) / 180);
        if (i < nx && j < ny) {
          const a = j * (nx + 1) + i;
          idx.push(a, a + 1, a + nx + 1, a + 1, a + nx + 2, a + nx + 1);
        }
      }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return geo;
  }, [morph, kind]);
  useEffect(() => () => g.dispose(), [g]);
  const morphUniform = useMemo(() => ({ value: morph }), []); // eslint-disable-line react-hooks/exhaustive-deps
  morphUniform.value = morph;
  return (
    <mesh geometry={g}>
      <meshBasicMaterial
        map={map}
        side={THREE.DoubleSide}
        onBeforeCompile={(shader) => {
          // Bind the morph so the globe shading fades out as the map flattens.
          shader.uniforms.uMorph = morphUniform;
          atlasColors(shader);
        }}
        customProgramCacheKey={() => "projection-atlas-v3"}
      />
    </mesh>
  );
}
/** The day texture's oceans are very dark; recolor them as a clear atlas-blue sea. */
function atlasColors(s: THREE.WebGLProgramParametersWithUniforms) {
  // While still a globe, shade it softly from the upper left so it reads as a sphere;
  // the shading fades out as the surface unfolds into a flat map.
  s.vertexShader =
    "uniform float uMorph; varying float vShade;\n" +
    s.vertexShader.replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>
float lambert=max(0.,dot(normalize(position),normalize(vec3(-.45,.5,.75))));
vShade=mix(.5+.6*lambert,1.,smoothstep(.0,.6,uMorph));`,
    );
  s.fragmentShader = "varying float vShade;\n" + s.fragmentShader;
  s.fragmentShader = s.fragmentShader.replace(
    "#include <map_fragment>",
    `#include <map_fragment>
vec3 day=diffuseColor.rgb;
// Ocean pixels are near-black navy (about sRGB 2, 5, 20): blue-dominant and very dark.
float ocean=smoothstep(.002,.005,day.b-max(day.r,day.g))*(1.-smoothstep(.03,.08,max(day.r,day.g)));
vec3 sea=vec3(.06,.2,.38);
diffuseColor.rgb=mix(day*1.3,sea,ocean)*vShade;`,
  );
}
/** Map sheet behind the flattened projection, with a neat line around the mapped area. */
function MapSheet({ morph, kind }: { morph: number; kind: number }) {
  const w = projectedPosition(0, 180, 1, kind)[0],
    h = projectedPosition(85, 0, 1, kind)[1],
    opacity = THREE.MathUtils.smoothstep(morph, 0.95, 1);
  if (opacity <= 0) return null;
  const frame: [number, number, number][] = [
    [-w - 0.04, -h - 0.04, 0.002],
    [w + 0.04, -h - 0.04, 0.002],
    [w + 0.04, h + 0.04, 0.002],
    [-w - 0.04, h + 0.04, 0.002],
    [-w - 0.04, -h - 0.04, 0.002],
  ];
  return (
    <>
      <mesh position={[0, 0, -0.01]}>
        <planeGeometry args={[2 * w + 0.36, 2 * h + 0.36]} />
        <meshStandardMaterial color="#f4efe2" roughness={0.9} transparent opacity={opacity} />
      </mesh>
      <Line points={frame} color="#3d3a33" lineWidth={1.4} transparent opacity={opacity} />
    </>
  );
}
/** Area on the flat map per unit area on the globe at a latitude, relative to the equator. */
function areaScale(lat: number, kind: number) {
  const local = (phi: number) => {
    const d = 0.01,
      east = projectedPosition(phi, d, 1, kind)[0] - projectedPosition(phi, -d, 1, kind)[0],
      north = projectedPosition(phi + d, 0, 1, kind)[1] - projectedPosition(phi - d, 0, 1, kind)[1];
    return (east * north) / Math.cos((phi * Math.PI) / 180);
  };
  return local(lat) / local(0);
}
/** Greenland and Africa, labeled near their centers. Areas: CIA World Factbook. */
const LANDMASSES = [
  {
    name: msg("Greenland"),
    lat: 73,
    lon: -41,
    note: msg(
      "About 2.2 million km², roughly one-fourteenth of Africa. Near 70° N, Mercator stretches lengths almost three times and areas more than eight times, so Greenland looks almost as large as Africa.",
    ),
  },
  {
    name: msg("Africa"),
    lat: 4,
    lon: 19,
    note: msg(
      "About 30.4 million km². It straddles the equator, where Mercator distorts least, so its size on that map stays close to the truth.",
    ),
  },
];

export function ProjectionScene() {
  const tr = useT();
  const { params, setParam } = useLabState("params", "setParam"),
    morph = params.morph ?? 0,
    kind = Math.round(params.projection ?? 0),
    names = [tr("Mercator"), tr("Lambert cylindrical equal-area"), tr("Winkel I compromise")];
  return (
    <>
      <ScienceStudio
        slug="map-projections"
        scale={tr(
          "Globe → flat map · shown to 85° N and S · every flat map distorts distance, shape or area",
        )}
        trueScale={tr("No flat world map preserves all distances, shapes and areas")}
        // Level with the map center, so the flat map is not foreshortened into a trapezoid.
        camera={[0, 0, 6]}
      >
        <ProjectionSurface morph={morph} kind={kind} />
        <MapSheet morph={morph} kind={kind} />
        {/* The mapped surface stops at ±85°; close the poles while it is still a globe. */}
        {morph < 0.02 &&
          [1, -1].map((pole) => (
            <mesh
              key={pole}
              position={[0, pole * 1.4 * Math.sin((85 * Math.PI) / 180), 0]}
              rotation={[(-pole * Math.PI) / 2, 0, 0]}
            >
              <circleGeometry args={[1.4 * Math.cos((85 * Math.PI) / 180) * 1.02, 48]} />
              <meshBasicMaterial color={pole > 0 ? "#dfe7ea" : "#eef2f3"} side={THREE.DoubleSide} />
            </mesh>
          ))}
        {[-60, -30, 0, 30, 60].map((lat) => (
          <Line
            key={`lat-${lat}`}
            points={Array.from({ length: 181 }, (_, i) => {
              const p = projectedPosition(lat, -180 + i * 2, morph, kind);
              return [
                p[0] * (1.003 - morph * 0.003),
                p[1] * (1.003 - morph * 0.003),
                p[2] * 1.003 + 0.004 * morph,
              ] as [number, number, number];
            })}
            color="#d8d6bc"
            transparent
            opacity={0.55}
            lineWidth={0.8}
          />
        ))}
        {[-120, -60, 0, 60, 120].map((lon) => (
          <Line
            key={`lon-${lon}`}
            points={Array.from({ length: 86 }, (_, i) => {
              const p = projectedPosition(-85 + i * 2, lon, morph, kind);
              return [p[0] * 1.003, p[1] * 1.003, p[2] * 1.003 + 0.004 * morph] as [
                number,
                number,
                number,
              ];
            })}
            color="#d8d6bc"
            transparent
            opacity={0.55}
            lineWidth={0.8}
          />
        ))}
        {/* The two landmasses the lab compares, labeled where they sit on the surface. */}
        {LANDMASSES.map((m) => {
          const v = projectedPosition(m.lat, m.lon, morph, kind);
          return (
            <Tag
              key={m.name}
              pos={[v[0] * 1.02, v[1] * 1.02, v[2] * 1.02 + 0.03 * morph]}
              text={tr(m.name)}
              note={tr(m.note)}
              occlude={false}
              priority={1}
            />
          );
        })}
        {[0, 60].map((lat) => (
          <Line
            key={lat}
            points={Array.from({ length: 33 }, (_, i) => {
              const v = projectedPosition(lat - 4 + i / 4, 0, morph, kind);
              return [v[0], v[1] * 1.009, v[2] * 1.009 + 0.01 * morph] as [number, number, number];
            })}
            color="#c2f6ef"
            lineWidth={2}
          />
        ))}
        {[-60, 0, 60].flatMap((lat) =>
          [-120, 0, 120].map((lon) => (
            <Line
              key={`${lat}-${lon}`}
              points={geographicCircle(lat, lon).map(([p, l]) => {
                const v = projectedPosition(p, l, morph, kind);
                return [v[0] * 1.005, v[1] * 1.005, v[2] * 1.005 + 0.008 * morph] as [
                  number,
                  number,
                  number,
                ];
              })}
              color="#f1c784"
              lineWidth={2}
            />
          )),
        )}
      </ScienceStudio>
      <ScienceReadout>
        <div className="mb-1 flex flex-wrap items-center justify-center gap-2">
          {[tr("Round Earth"), ...names].map((n, i) => (
            <StudyButton
              key={n}
              aria-pressed={i === 0 ? morph === 0 : morph === 1 && kind === i - 1}
              onClick={() => {
                if (i > 0) setParam("projection", i - 1);
                setParam("morph", i === 0 ? 0 : 1);
              }}
            >
              {n}
            </StudyButton>
          ))}
        </div>
        {tr("{projection} · {percent}% flattened.", {
          projection: names[kind],
          percent: Math.round(morph * 100),
        })}{" "}
        {kind === 0
          ? tr("Mercator keeps local shapes and angles; areas grow strongly toward the poles.")
          : kind === 1
            ? tr("When fully flat, this map keeps true relative areas; shapes are distorted.")
            : tr(
                "This compromise spreads distortion between area and shape; it keeps neither exactly.",
              )}{" "}
        {tr(
          "The gold circles are the same size on the globe; compare their shape and area on the flat map.",
        )}{" "}
        {tr(
          "On the finished map, the local area scale at 60° is {factor} times the value at the equator.",
          {
            factor: areaScale(60, kind).toFixed(2),
          },
        )}{" "}
        {tr("In-between stages are a visual transition, not a projection.")}
      </ScienceReadout>
    </>
  );
}
