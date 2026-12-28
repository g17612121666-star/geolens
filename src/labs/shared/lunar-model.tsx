import { StudyButton } from "../shared/study-button";
import { StudyButton } from "@/labs/shared/study-button";
import { useEffect, useLayoutEffect, useMemo, useState } from "react";
import { Billboard, useTexture } from "@react-three/drei";
import { GuideLine as Line } from "@/labs/shared/guide-line";
import * as THREE from "three";
import { useLabState } from "@/lib/store/lab-controls";
import { EarthMesh, Atmosphere } from "@/components/globe/earth";
import { StarMesh } from "@/components/globe/star";
import {
  LUNAR,
  lunarPosition,
  illuminatedFraction,
  lunarEclipse,
  umbralPass,
  phaseName as phaseNameOf,
  shadowRadii,
  equilibriumTide,
  solarEclipse,
} from "@/lib/lunar-science";
import { useLabTick } from "@/labs/tick";
import { Tag } from "./kit";
import { ScienceStudio, ScienceReadout, Arrow } from "./science-kit";
import { liveUniforms } from "@/lib/shader-uniforms";
import { useT } from "@/lib/i18n";

export function LunarSurface({
  position = [0, 0, 0],
  radius,
  angle = 0,
  dim = false,
  shadow,
  photometry = false,
}: {
  position?: [number, number, number];
  radius: number;
  angle?: number;
  dim?: boolean;
  /**
   * Lunar photometry (Lommel–Seeliger): the real Moon stays bright right up to the terminator
   * instead of darkening like a matte ball, so thin crescents look as wide as they really are.
   */
  photometry?: boolean;
  /** Earth's shadow along the x axis (Sun toward +x): umbra and penumbra radii at x0 and x1. */
  shadow?: { x0: number; x1: number; u0: number; u1: number; p0: number; p1: number };
}) {
  const [map, height] = useTexture([
    "/textures/planets/moon-lroc-4k.webp",
    "/textures/planets/moon-lola-height.webp",
  ]);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 16;
  height.colorSpace = THREE.NoColorSpace;
  height.anisotropy = 16;
  const shadowUniforms = useMemo(
    () => ({
      uShadow: { value: new THREE.Vector3() },
      uU: { value: new THREE.Vector2() },
      uP: { value: new THREE.Vector2() },
    }),
    [],
  );
  if (shadow) {
    shadowUniforms.uShadow.value.set(shadow.x0, shadow.x1, 0);
    shadowUniforms.uU.value.set(shadow.u0, shadow.u1);
    shadowUniforms.uP.value.set(shadow.p0, shadow.p1);
  }
  const hasShadow = Boolean(shadow);
  const eclipse = useMemo(
    () =>
      hasShadow
        ? (sh: THREE.WebGLProgramParametersWithUniforms) => {
            Object.assign(sh.uniforms, shadowUniforms);
            sh.vertexShader =
              "varying vec3 moonWorld;\n" +
              sh.vertexShader.replace(
                "#include <begin_vertex>",
                "#include <begin_vertex>\nmoonWorld=(modelMatrix*vec4(transformed,1.)).xyz;",
              );
            sh.fragmentShader =
              "varying vec3 moonWorld; uniform vec3 uShadow; uniform vec2 uU,uP;\n" +
              sh.fragmentShader
                .replace(
                  "#include <lights_fragment_end>",
                  `#include <lights_fragment_end>
  float k=clamp((moonWorld.x-uShadow.x)/(uShadow.y-uShadow.x),0.,1.);
  float umbra=mix(uU.x,uU.y,k),pen=mix(uP.x,uP.y,k),r=length(moonWorld.yz);
  float visible=sqrt(smoothstep(umbra,pen,r));
  reflectedLight.directDiffuse*=visible;
  reflectedLight.directSpecular*=visible;`,
                )
                .replace(
                  "#include <emissivemap_fragment>",
                  `#include <emissivemap_fragment>
  {float k2=clamp((moonWorld.x-uShadow.x)/(uShadow.y-uShadow.x),0.,1.);
   float inUmbra=1.-smoothstep(mix(uU.x,uU.y,k2)*.85,mix(uU.x,uU.y,k2),length(moonWorld.yz));
   totalEmissiveRadiance+=vec3(.42,.12,.04)*inUmbra*diffuseColor.rgb*1.6;}`,
                );
          }
        : photometry
          ? (sh: THREE.WebGLProgramParametersWithUniforms) => {
              sh.fragmentShader = sh.fragmentShader.replace(
                "#include <lights_fragment_end>",
                `#include <lights_fragment_end>
  #if NUM_DIR_LIGHTS > 0
  {
    float mu0 = max(dot(normal, directionalLights[0].direction), 0.0);
    float mu = max(dot(normal, normalize(vViewPosition)), 1e-3);
    reflectedLight.directDiffuse *= 2.0 / (mu0 + mu + 1e-3);
  }
  #endif`,
              );
            }
          : undefined,
    [hasShadow, shadowUniforms, photometry],
  );
  // NASA LOLA height encodes -12..+12 km about the 1737.4 km reference sphere.
  // LROC albedo never substitutes for height; relief has no vertical exaggeration.
  return (
    <mesh position={position} rotation={[0, angle + Math.PI, 0]}>
      <sphereGeometry args={[radius, radius > 0.2 ? 192 : 80, radius > 0.2 ? 128 : 56]} />
      <meshStandardMaterial
        map={map}
        displacementMap={height}
        displacementScale={(radius * 24) / 1737.4}
        displacementBias={(-radius * 12) / 1737.4}
        bumpMap={height}
        bumpScale={(radius * 24) / 1737.4}
        color={dim && !shadow ? "#945b41" : "#ffffff"}
        roughness={0.96}
        onBeforeCompile={eclipse}
        customProgramCacheKey={() =>
          shadow ? "moon-eclipse" : photometry ? "moon-photometry" : "moon"
        }
      />
    </mesh>
  );
}
function TidalEnvelope({ radius, moon }: { radius: number; moon: [number, number, number] }) {
  const geometry = useMemo(() => new THREE.SphereGeometry(radius * 1.13, 64, 48), [radius]);
  const rest = useMemo(() => Float32Array.from(geometry.attributes.position.array), [geometry]);
  const [moonX, moonY, moonZ] = moon;
  useLayoutEffect(() => {
    const p = geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const n: [number, number, number] = [rest[3 * i], rest[3 * i + 1], rest[3 * i + 2]],
        k = 1 + 0.065 * equilibriumTide(n, moon);
      p.setXYZ(i, n[0] * k, n[1] * k, n[2] * k);
    }
    p.needsUpdate = true;
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- moon is a fresh array from the caller each render; keyed on its listed coordinates
  }, [geometry, rest, moonX, moonY, moonZ]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <mesh geometry={geometry}>
      <meshPhysicalMaterial
        color="#70c5e2"
        transparent
        opacity={0.23}
        roughness={0.18}
        side={THREE.DoubleSide}
        depthWrite={false}
      />
    </mesh>
  );
}
/** The close-ups follow this share of a month either side of full or new Moon (±4.25 h). */
const SHADOW_WINDOW = 0.012;
const HOUR = 1 / (29.53059 * 24);
/** A circle of radius r in the plane x = x0, as line points. */
const ring = (x0: number, r: number, n = 96) =>
  Array.from({ length: n + 1 }, (_, i): [number, number, number] => {
    const a = (i / n) * 2 * Math.PI;
    return [x0, r * Math.sin(a), r * Math.cos(a)];
  });

/**
 * Earth's shadow where the Moon crosses it, seen from Earth's side with the Sun behind the
 * viewer: the umbra and penumbra in cross-section at the Moon's distance, and the Moon's path
 * across them hour by hour. Every size and distance shares one kilometer scale.
 */
function LunarShadow({
  p,
  phase,
  node,
  aligned,
  distance,
}: {
  p: [number, number, number];
  phase: number;
  node: number;
  aligned: boolean;
  distance: number;
}) {
  const tr = useT();
  const scale = 1 / 6000,
    behind = Math.hypot(...p),
    at = shadowRadii(LUNAR.earth, LUNAR.au, behind),
    umbra = Math.max(0, at.umbra) * scale,
    penumbra = at.penumbra * scale,
    moon = LUNAR.moon * scale,
    // Positions across the shadow, measured from its axis at the Moon's distance.
    local = (q: [number, number, number]): [number, number, number] => [
      (q[0] + Math.hypot(...q)) * scale,
      q[1] * scale,
      q[2] * scale,
    ],
    lunar = local(p),
    // The cross-sections hang just beyond the Moon, so the Moon passes in front of them.
    screen = -1.25 * moon;
  const contacts = useMemo(
    () => umbralPass(node, aligned, distance, SHADOW_WINDOW),
    [node, aligned, distance],
  );
  const { track, ticks } = useMemo(() => {
    const at = (h: number) => local(lunarPosition(0.5 + h * HOUR, node, aligned, distance)),
      hours = (SHADOW_WINDOW / HOUR) * 0.5;
    return {
      track: Array.from({ length: 81 }, (_, i) => at(((i / 80) * 2 - 1) * hours)),
      ticks: Array.from({ length: 9 }, (_, i) => ({ h: i - 4, p: at(i - 4) })),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- local depends only on scale
  }, [node, aligned, distance]);
  const end = track[track.length - 1],
    beforeEnd = track[track.length - 7];
  return (
    <>
      <directionalLight position={[10, 0, 0]} intensity={3} />
      <directionalLight position={[10, 4, 6]} intensity={0.6} />
      <ambientLight intensity={0.02} />
      <mesh position={[screen, 0, 0]} rotation={[0, Math.PI / 2, 0]} renderOrder={1}>
        <circleGeometry args={[penumbra, 128]} />
        <meshBasicMaterial color="#56636e" transparent opacity={0.55} depthWrite={false} />
      </mesh>
      <mesh position={[screen + 0.004, 0, 0]} rotation={[0, Math.PI / 2, 0]} renderOrder={2}>
        <circleGeometry args={[umbra, 128]} />
        <meshBasicMaterial color="#3b1a14" transparent opacity={0.9} depthWrite={false} />
      </mesh>
      <Line points={ring(screen + 0.006, penumbra)} color="#b3c6d3" lineWidth={1.4} />
      <Line points={ring(screen + 0.008, umbra)} color="#e88a6f" lineWidth={1.6} />
      <Line
        points={[
          [screen, 0, 0],
          [1.6, 0, 0],
        ]}
        color="#81939a"
        dashed
        dashSize={0.08}
        gapSize={0.04}
      />
      {contacts?.map((time, i) =>
        time === null || i === 1 ? null : (
          <mesh
            key={i}
            position={local(
              lunarPosition(0.5 + (time - 0.5) * SHADOW_WINDOW, node, aligned, distance),
            )}
          >
            <sphereGeometry args={[0.038, 20, 16]} />
            <meshBasicMaterial color="#ffb390" />
          </mesh>
        ),
      )}
      <Line points={track} color="#e4d3ac" lineWidth={1.3} />
      {ticks.map(({ h, p: q }) => (
        <mesh key={h} position={q}>
          <sphereGeometry args={[h === 0 ? 0.04 : 0.026, 16, 12]} />
          <meshBasicMaterial color={h === 0 ? "#fff1cf" : "#d9c79f"} toneMapped={false} />
        </mesh>
      ))}
      <Arrow from={beforeEnd} to={end} color="#e4d3ac" width={1.1} />
      <LunarSurface
        position={lunar}
        radius={moon}
        angle={phase * 2 * Math.PI}
        dim={lunarEclipse(p) === "Total lunar eclipse"}
        shadow={{
          x0: -9000 * scale,
          x1: 9000 * scale,
          u0: Math.max(0, shadowRadii(LUNAR.earth, LUNAR.au, behind + 9000).umbra) * scale,
          u1: Math.max(0, shadowRadii(LUNAR.earth, LUNAR.au, behind - 9000).umbra) * scale,
          p0: shadowRadii(LUNAR.earth, LUNAR.au, behind + 9000).penumbra * scale,
          p1: shadowRadii(LUNAR.earth, LUNAR.au, behind - 9000).penumbra * scale,
        }}
      />
      <Tag
        pos={[screen, umbra * 0.66, umbra * 0.66]}
        text={tr("Umbra")}
        priority={2}
        note={tr(
          "Inside the umbra Earth blocks the whole Sun. A Moon wholly inside it is in total eclipse; it still glows red because Earth's atmosphere bends some red sunlight into the shadow.",
        )}
        occlude={false}
      />
      <Tag
        pos={[screen, -penumbra * 0.75, penumbra * 0.62]}
        text={tr("Penumbra")}
        priority={2}
        note={tr(
          "In the outer shadow Earth blocks only part of the Sun, so the Moon dims only slightly. Both circles are the shadow's cross-section at the Moon's distance.",
        )}
        occlude={false}
      />
      <Tag
        pos={[lunar[0], lunar[1] + moon + 0.22, lunar[2]]}
        text={tr("Moon")}
        priority={3}
        occlude={false}
      />
      <Tag
        pos={[end[0], end[1] - 0.22, end[2]]}
        text={tr("Moon's path · hourly dots")}
        short={tr("Moon's path")}
        priority={1}
        note={tr(
          "Where the Moon's center goes in the hours around full Moon; the bright dot marks the moment of full Moon. The Moon moves about its own width each hour. Change Node direction: the tilted orbit can carry the path above or below the shadow.",
        )}
        occlude={false}
      />
      <Tag
        pos={[1.5, -0.25, 0]}
        text={tr("Toward Earth and the Sun")}
        short={tr("Toward Earth")}
        note={tr(
          "This view looks out from Earth along its shadow, with the Sun behind the viewer: Earth, between the Sun and the Moon, casts the shadow.",
        )}
        occlude={false}
      />
    </>
  );
}

/** Lines on Earth where the Moon covers 20%, 40%, 60% and 80% of the Sun, and the shadow's edge. */
const COVERAGE_FRAGMENT = /* glsl */ `
  uniform vec3 sunPosition, moonPosition;
  uniform float sunRadius, moonRadius;
  varying vec3 vWorld;
  void main() {
    vec3 a = sunPosition - vWorld, b = moonPosition - vWorld;
    if (dot(normalize(vWorld), normalize(a)) <= 0.0) discard;
    float r = asin(clamp(sunRadius / length(a), 0.0, 1.0));
    float m = asin(clamp(moonRadius / length(b), 0.0, 1.0));
    float d = acos(clamp(dot(normalize(a), normalize(b)), -1.0, 1.0));
    float cover = 0.0;
    if (d <= abs(r - m)) cover = min(r * r, m * m) / (r * r);
    else if (d < r + m) {
      float c1 = acos(clamp((d * d + r * r - m * m) / (2.0 * d * r), -1.0, 1.0));
      float c2 = acos(clamp((d * d + m * m - r * r) / (2.0 * d * m), -1.0, 1.0));
      float lens = 0.5 * sqrt(max(0.0, (-d + r + m) * (d + r - m) * (d - r + m) * (d + r + m)));
      cover = (r * r * c1 + m * m * c2 - lens) / (3.14159265 * r * r);
    }
    // Contours every 20%, drawn a constant width on screen.
    float f = cover * 5.0, w = fwidth(f) * 1.2;
    float contour = (1.0 - smoothstep(0.0, w, abs(fract(f - 0.5) - 0.5))) * step(0.1, f) * step(f, 4.9);
    // The penumbra's outer edge, where the Moon first touches the Sun's disc.
    float edge = d - (r + m), e = fwidth(edge) * 1.5;
    float rim = 1.0 - smoothstep(0.0, e, abs(edge));
    // Central eclipse: the Moon's whole disc within the Sun's (annular) or covering it (total).
    float central = step(d, abs(r - m));
    vec3 color = mix(vec3(0.98, 0.86, 0.62), vec3(1.0, 0.55, 0.35), central);
    float alpha = max(max(contour * 0.85, rim * 0.9), central * 0.95);
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(color, alpha);
  }
`;

/** The Moon's shadow on Earth at new Moon, with lines of equal coverage of the Sun. */
function SolarShadow({ p }: { p: [number, number, number] }) {
  const tr = useT();
  const eclipse = solarEclipse(p);
  const scale = 1 / 6000,
    moon = new THREE.Vector3(...p).multiplyScalar(scale),
    sun = new THREE.Vector3(LUNAR.au * scale, 0, 0),
    direction = moon.clone().sub(sun).normalize();
  const distance = -moon.dot(direction),
    center = moon.clone().addScaledVector(direction, distance),
    earth = LUNAR.earth * scale;
  const uniforms = useMemo(
    () => ({
      sunPosition: { value: new THREE.Vector3() },
      moonPosition: { value: new THREE.Vector3() },
      sunRadius: { value: LUNAR.sun * scale },
      moonRadius: { value: LUNAR.moon * scale },
    }),
    [scale],
  );
  uniforms.sunPosition.value.copy(sun);
  uniforms.moonPosition.value.copy(moon);
  // A label beside Earth, toward the viewer: the shadow arrives from behind the camera.
  const toMoon = direction.clone().negate(),
    side = new THREE.Vector3(0, 1, 0).cross(toMoon).normalize(),
    labelAt = side
      .clone()
      .multiplyScalar(-earth * 1.25)
      .addScaledVector(toMoon, earth * 0.4);
  return (
    <>
      <EarthMesh
        radius={earth}
        sunDirection={new THREE.Vector3(1, 0, 0)}
        occluder={{
          position: moon,
          radius: LUNAR.moon * scale,
          sunPosition: sun,
          sunRadius: LUNAR.sun * scale,
        }}
      />
      <mesh>
        <sphereGeometry args={[earth * 1.004, 160, 120]} />
        <shaderMaterial
          ref={liveUniforms(uniforms)}
          uniforms={uniforms}
          transparent
          depthWrite={false}
          vertexShader={`varying vec3 vWorld; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vWorld = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`}
          fragmentShader={COVERAGE_FRAGMENT}
        />
      </mesh>
      <Line
        points={[center.clone().addScaledVector(direction, -2.2), center]}
        color="#e0bf8a"
        dashed
        dashSize={0.07}
        gapSize={0.04}
      />
      <Tag
        pos={labelAt.toArray()}
        text={tr("Moon and Sun behind you")}
        short={tr("Moon behind you")}
        note={tr(
          "This view looks at Earth from the Moon's side. The Moon is about 60 Earth radii away, behind the viewer, with the Sun far beyond it; its shadow falls on the side of Earth facing you. Sizes and distances share one scale.",
        )}
        occlude={false}
      />
      {(eclipse.kind === "total" || eclipse.kind === "annular") && (
        <Tag
          pos={center
            .clone()
            .addScaledVector(direction, -Math.sqrt(Math.max(0, earth ** 2 - center.lengthSq())))
            .toArray()}
          text={eclipse.kind === "total" ? tr("Totality here") : tr("Annular eclipse here")}
          priority={2}
          note={
            eclipse.kind === "total"
              ? tr("Inside this narrow spot the Moon covers the whole Sun.")
              : tr(
                  "The Moon is too far away to cover the whole Sun, so a ring of sunlight stays visible.",
                )
          }
          occlude={false}
        />
      )}
      <Tag
        pos={[0, earth + 0.3, 0]}
        text={tr("Moon's shadow · 20% lines")}
        short={tr("Moon's shadow")}
        priority={1}
        note={tr(
          "The ground darkens with the share of the Sun's disc the Moon covers. Lines mark 20%, 40%, 60% and 80% covered; the outer line is the edge of the partial eclipse. The Moon itself is off-screen; sizes and distances share one scale.",
        )}
        occlude={false}
      />
    </>
  );
}
/**
 * At true scale Earth and Moon are specks beside the orbit, so rings mark where they are, and
 * Earth's shadow is drawn to the same scale: a narrow cone the Moon must pass through.
 */
function TrueScaleMarkers({
  moon,
  earth,
  distance,
}: {
  moon: [number, number, number];
  earth: number;
  distance: number;
}) {
  const tr = useT();
  const length = 2.65,
    km = (units: number) => (units / 2.2) * distance,
    end = shadowRadii(LUNAR.earth, LUNAR.au, km(length)),
    perKm = earth / LUNAR.earth;
  return (
    <>
      {(["penumbra", "umbra"] as const).map((kind) => (
        <mesh key={kind} position={[-length / 2, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[Math.max(0, end[kind]) * perKm, earth, length, 32, 1, true]} />
          <meshBasicMaterial
            color={kind === "umbra" ? "#c9583f" : "#7d909c"}
            transparent
            opacity={kind === "umbra" ? 0.9 : 0.35}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      ))}
      <Billboard>
        <mesh>
          <ringGeometry args={[0.1, 0.114, 64]} />
          <meshBasicMaterial color="#8fc7ff" transparent opacity={0.75} />
        </mesh>
      </Billboard>
      <Billboard position={moon}>
        <mesh>
          <ringGeometry args={[0.065, 0.077, 48]} />
          <meshBasicMaterial color="#efe6cf" transparent opacity={0.8} />
        </mesh>
      </Billboard>
      <Tag
        pos={[0.05, -0.28, 0.12]}
        text={tr("Earth · to scale")}
        short={tr("Earth")}
        note={tr(
          "Earth and Moon are drawn at their true sizes compared with the orbit; the rings only mark where they are.",
        )}
        occlude={false}
      />
      <Tag
        pos={[-length + 0.1, 0.2, 0]}
        text={tr("Earth's shadow")}
        note={tr(
          "Earth's shadow points straight away from the Sun and, drawn to scale, is narrow. At full Moon the Moon must lie close to the ecliptic plane, near a node, to pass through it; otherwise it passes above or below.",
        )}
        occlude={false}
      />
    </>
  );
}

/** Where the tilted lunar orbit crosses the ecliptic: eclipses need a new or full Moon near here. */
function NodeGuides({ node, aligned }: { node: number; aligned: boolean }) {
  const tr = useT();
  const a = (node * Math.PI) / 180,
    ends = [1, -1].map((k) => [2.2 * k * Math.cos(a), 0, -2.2 * k * Math.sin(a)]) as [
      number,
      number,
      number,
    ][],
    low = lunarPosition((node + 270) / 360, node, aligned).map(
      (v) => (v * 2.2) / LUNAR.distance,
    ) as [number, number, number];
  return (
    <>
      <Line points={ends} color="#d7a86e" dashed dashSize={0.08} gapSize={0.06} lineWidth={1.2} />
      {ends.map((e, i) => (
        <mesh key={i} position={e}>
          <sphereGeometry args={[0.035, 16, 12]} />
          <meshBasicMaterial color="#d7a86e" />
        </mesh>
      ))}
      <Tag
        pos={[ends[0][0], 0.25, ends[0][2]]}
        text={tr("Node")}
        note={tr(
          "The line of nodes is where the Moon's orbit crosses the ecliptic plane. An eclipse needs a new or full Moon close to this line. Node direction turns it.",
        )}
        occlude={false}
      />
      <Tag
        pos={[low[0], low[1] - 0.3, low[2]]}
        text={aligned ? tr("Moon's orbit (tilt removed)") : tr("Moon's orbit · tilted 5°")}
        occlude={false}
      />
      <Tag
        pos={[-2.2 * Math.cos(0.35), 0.2, -2.2 * Math.sin(0.35)]}
        text={tr("Ecliptic plane")}
        note={tr("The dashed circle lies in the plane of Earth's orbit around the Sun.")}
        occlude={false}
      />
    </>
  );
}
function solarEclipseText(p: [number, number, number], tr: ReturnType<typeof useT>) {
  const e = solarEclipse(p),
    km = Math.round(e.width / 10) * 10;
  return e.kind === "total"
    ? tr("Total solar eclipse: the umbra is about {km} km wide where it meets Earth", { km })
    : e.kind === "annular"
      ? tr(
          "Annular solar eclipse: the Moon is too far to cover the Sun; the antumbra is about {km} km wide",
          { km },
        )
      : e.kind === "partial"
        ? tr("Partial solar eclipse: only the penumbra touches Earth")
        : tr("The Moon's shadow misses Earth");
}
/**
 * The Moon at the eight principal phases, faint, lit by the same sunlight as everything else:
 * whatever the phase, the half facing the Sun is lit. Only the share of that lit half that faces
 * Earth changes.
 */
function PhaseRing({ points, radius }: { points: [number, number, number][]; radius: number }) {
  return (
    <>
      {points.map((p, i) => (
        <mesh key={i} position={p}>
          <sphereGeometry args={[radius, 32, 24]} />
          <meshStandardMaterial
            color="#9b9a96"
            roughness={1}
            transparent
            opacity={0.55}
            depthWrite={false}
          />
        </mesh>
      ))}
    </>
  );
}

/**
 * The phase as it looks from Earth's Northern Hemisphere: lit on the right while waxing, on the
 * left while waning. `fraction` is the illuminated fraction of the disc.
 */
function PhaseIcon({ fraction, waxing }: { fraction: number; waxing: boolean }) {
  const r = 18,
    c = 20,
    rx = Math.abs(1 - 2 * fraction) * r,
    lit = waxing ? 1 : 0,
    terminator = fraction > 0.5 === waxing ? 1 : 0;
  return (
    <svg width={40} height={40} viewBox="0 0 40 40" aria-hidden="true" className="shrink-0">
      <circle cx={c} cy={c} r={r} fill="#2a2d31" stroke="#5d646b" strokeWidth={1} />
      {fraction > 0.995 ? (
        <circle cx={c} cy={c} r={r} fill="#e9e4d6" />
      ) : fraction > 0.005 ? (
        <path
          d={`M ${c} ${c - r} A ${r} ${r} 0 0 ${lit} ${c} ${c + r} A ${rx} ${r} 0 0 ${terminator} ${c} ${c - r} Z`}
          fill="#e9e4d6"
        />
      ) : null}
    </svg>
  );
}

export function LunarModel({ slug }: { slug: "moon-phases" | "eclipses" | "tides" }) {
  const [near, setNear] = useState(false);
  const tr = useT();
  const { t, params, trueScale, setT } = useLabState("t", "params", "trueScale", "setT");
  useLabTick(1 / 32);
  const node = params.node ?? 60,
    aligned = params.align > 0.5,
    distance = params.distance ?? LUNAR.distance,
    p = lunarPosition(t, node, aligned, distance),
    fraction = illuminatedFraction(p);
  const orbit = useMemo(
    () =>
      Array.from(
        { length: 193 },
        (_, i) =>
          lunarPosition(i / 192, node, aligned, distance).map((v) => (v * 2.2) / distance) as [
            number,
            number,
            number,
          ],
      ),
    [node, aligned, distance],
  );
  const position = p.map((v) => (v * 2.2) / distance) as [number, number, number];
  const physical = trueScale || slug === "eclipses",
    radius = physical ? (2.2 * LUNAR.earth) / distance : 0.43,
    // Phases need the Moon's lit half to show: draw it larger than Earth's scale (and say so).
    moonScale = slug === "moon-phases" && !physical ? 1.8 : 1,
    moonRadius = ((radius * LUNAR.moon) / LUNAR.earth) * moonScale;
  const ring = useMemo(
    () =>
      Array.from(
        { length: 8 },
        (_, i) =>
          lunarPosition(i / 8, node, aligned, distance).map((v) => (v * 2.2) / distance) as [
            number,
            number,
            number,
          ],
      ),
    [node, aligned, distance],
  );
  const focus = slug === "eclipses" && params.shadow > 0.5;
  // A narrow time window resolves the several-hour transit without distorting distances.
  const solar = params.eclipse > 0.5,
    shadowPhase = (solar ? 0 : 0.5) + (t - 0.5) * 0.012,
    shadowPoint = lunarPosition(shadowPhase, node, aligned, distance);
  // A miss caused only by timing (the eclipse happens at 0 h) is not a miss caused by the tilt.
  const hitAt = (q: [number, number, number]) =>
      solar ? solarEclipse(q).kind !== "none" : !/misses|Outside/.test(lunarEclipse(q)),
    timingMiss =
      !hitAt(shadowPoint) && hitAt(lunarPosition(solar ? 0 : 0.5, node, aligned, distance));
  const pass = useMemo(
    () => (focus && !solar ? umbralPass(node, aligned, distance, SHADOW_WINDOW) : null),
    [focus, solar, node, aligned, distance],
  );
  const phaseName = tr(phaseNameOf(t, fraction));
  const disc = slug === "moon-phases" && near,
    cosine = -p[0] / Math.hypot(...p),
    discSun: [number, number, number] = [
      Math.sign(Math.sin(t * Math.PI * 2)) * Math.sqrt(Math.max(0, 1 - cosine * cosine)) * 10,
      0,
      cosine * 10,
    ];
  return (
    <>
      <ScienceStudio
        key={disc ? "disc" : focus ? (solar ? "solar" : "lunar") : "orbit"}
        slug={slug}
        lights={false}
        space
        // The lunar close-up looks from Earth's side, so the Moon crosses the shadow sideways.
        camera={
          disc ? [0, 0, 4.5] : focus ? (solar ? [7, 1, 2] : [6.5, 1.2, 2.6]) : [1.8, 4.5, 6.6]
        }
        scale={
          disc
            ? tr(
                "The lunar surface combines LROC color images and LOLA elevation data. Heights are to scale",
              )
            : focus
              ? solar
                ? tr("New-Moon shadow close-up · kilometers share one scale")
                : tr("Full-Moon shadow close-up · kilometers share one scale")
              : physical
                ? tr("Earth–Moon radii and separation share one scale")
                : moonScale > 1
                  ? tr(
                      "Both bodies are enlarged and the gap is shortened. The Moon looks 1.8 times larger relative to Earth than it really is",
                    )
                  : tr("Earth and Moon enlarged · correct size ratio · separation shortened")
        }
        trueScale={
          disc
            ? tr("The Moon’s radius is 1,737.4 km. The terrain uses the same scale")
            : focus
              ? tr("Same scale in every direction · atmosphere omitted")
              : tr("Earth–Moon radii and separation share one scale")
        }
      >
        {disc ? (
          <>
            <group rotation={[0, 0, params.southUp === 1 ? Math.PI : 0]}>
              <directionalLight position={discSun} intensity={3} />
              <ambientLight intensity={0.015} />
              <LunarSurface radius={1.2} angle={Math.PI / 2} photometry />
            </group>
          </>
        ) : focus ? (
          solar ? (
            <SolarShadow p={shadowPoint} />
          ) : (
            <LunarShadow
              p={shadowPoint}
              phase={shadowPhase}
              node={node}
              aligned={aligned}
              distance={distance}
            />
          )
        ) : (
          <>
            <directionalLight position={[10, 0, 0]} intensity={3} />
            <ambientLight intensity={0.025} />
            <Line points={orbit} color="#8aa3aa" lineWidth={1.3} />
            {slug === "moon-phases" && (
              <Line
                points={Array.from(
                  { length: 25 },
                  (_, i) =>
                    lunarPosition(t - (24 - i) / 192, node, aligned, distance).map(
                      (c) => (c * 2.2) / distance,
                    ) as [number, number, number],
                )}
                color="#7fe3cb"
                lineWidth={3}
              />
            )}
            <EarthMesh radius={radius} sunDirection={new THREE.Vector3(1, 0, 0)} />
            {!physical && <Atmosphere radius={radius * 1.035} />}
            {slug === "moon-phases" && (
              <>
                <PhaseRing
                  points={ring.filter(
                    (v) =>
                      Math.hypot(v[0] - position[0], v[1] - position[1], v[2] - position[2]) >
                      moonRadius * 1.85,
                  )}
                  radius={moonRadius * 0.62}
                />
                {!physical && (
                  <>
                    <Billboard position={position}>
                      <mesh>
                        <ringGeometry args={[moonRadius * 1.23, moonRadius * 1.31, 96]} />
                        <meshBasicMaterial
                          color="#72f1d9"
                          transparent
                          opacity={0.9}
                          depthWrite={false}
                        />
                      </mesh>
                    </Billboard>
                    <Line
                      points={[[0, 0, 0], position]}
                      color="#69ddcb"
                      dashed
                      dashSize={0.06}
                      gapSize={0.043}
                      lineWidth={1.5}
                    />
                    <Line
                      points={Array.from(
                        { length: 25 },
                        (_, i) =>
                          lunarPosition(t - (24 - i) / 240, node, aligned, distance).map(
                            (v) => (2.2 * v) / distance,
                          ) as [number, number, number],
                      )}
                      color="#7aeed7"
                      lineWidth={2.25}
                    />
                  </>
                )}
              </>
            )}
            <LunarSurface
              position={position}
              radius={moonRadius}
              angle={t * 2 * Math.PI}
              dim={slug === "moon-phases" && lunarEclipse(p) === "Total lunar eclipse"}
            />
            <Line
              points={Array.from({ length: 129 }, (_, i): [number, number, number] => [
                2.2 * Math.cos((i / 128) * 2 * Math.PI),
                0,
                -2.2 * Math.sin((i / 128) * 2 * Math.PI),
              ])}
              color="#786c53"
              dashed
              dashSize={0.055}
              gapSize={0.055}
            />
            <Tag
              pos={[position[0], position[1] + 0.3 + moonRadius, position[2]]}
              text={phaseName}
              occlude={false}
              note={tr(
                "The phase tells you how much of the bright half faces Earth. Earth’s shadow only comes into play during a lunar eclipse.",
              )}
            />
            <group position={[3.35, 0, 0]}>
              <StarMesh radius={0.24} />
              <Tag
                pos={[0, 0.5, 0]}
                text={tr("Sunlight")}
                note={tr(
                  "Not to scale: the real Sun is about 109 times Earth's diameter and about 390 times farther away than the Moon. Its light reaches Earth and Moon as parallel rays from this side.",
                )}
                occlude={false}
              />
            </group>
            {slug === "tides" && <TidalEnvelope radius={radius} moon={p} />}
            {slug === "eclipses" && <NodeGuides node={node} aligned={aligned} />}
            {slug === "eclipses" && (
              <TrueScaleMarkers moon={position} earth={radius} distance={distance} />
            )}
          </>
        )}
      </ScienceStudio>
      <ScienceReadout>
        {slug === "moon-phases" && (
          <div className="mb-1 flex flex-wrap items-center justify-center gap-2">
            {[tr("New Moon"), tr("First quarter"), tr("Full Moon"), tr("Last quarter")].map(
              (n, i) => (
                <StudyButton
                  key={n}
                  aria-pressed={Math.abs((t % 1) - i / 4) < 1e-6}
                  onClick={() => {
                    setT(i / 4);
                  }}
                >
                  {n}
                </StudyButton>
              ),
            )}
          </div>
        )}
        {focus && !solar && (
          <div className="flex flex-wrap items-center justify-center gap-2 mb-1">
            {pass
              ? pass.map((time, i) =>
                  time === null ? null : (
                    <StudyButton
                      key={i}
                      aria-pressed={Math.abs(t - time) < 1e-7}
                      onClick={() => setT(time)}
                    >
                      {[tr("Enter umbra"), tr("Closest approach"), tr("Leave umbra")][i]}
                    </StudyButton>
                  ),
                )
              : tr("The Moon misses the dark core. Set the node to 0° to see it cross.")}
          </div>
        )}
        {slug === "moon-phases" && !disc && (
          <div className="mb-2 flex items-center justify-center gap-3">
            <PhaseIcon fraction={fraction} waxing={params.southUp === 1 ? t >= 0.5 : t < 0.5} />
            <span>
              {params.southUp === 1 ? tr("South up") : tr("North up")}{" "}
              <strong>{phaseName.toLowerCase()}</strong>
            </span>
          </div>
        )}
        {slug === "moon-phases" && (
          <div className="pointer-events-auto mb-2 flex justify-center gap-2">
            <button
              type="button"
              className="min-h-11 rounded-lg border border-white/20 px-3"
              aria-pressed={!near}
              onClick={() => setNear(false)}
            >
              {tr("Orbit geometry")}
            </button>
            <button
              type="button"
              className="min-h-11 rounded-lg border border-white/20 px-3"
              aria-pressed={near}
              onClick={() => setNear(true)}
            >
              {tr("Moon close-up")}
            </button>
          </div>
        )}
        {focus
          ? tr("{h} h from {moment}: {state}.", {
              h: ((t - 0.5) * SHADOW_WINDOW * 29.53059 * 24).toFixed(2).replace("-0.00", "0.00"),
              moment: solar ? tr("new Moon") : tr("full Moon"),
              state: solar
                ? solarEclipseText(shadowPoint, tr)
                : tr(lunarEclipse(shadowPoint)).toLowerCase(),
            }) +
            (!timingMiss
              ? ""
              : " " +
                (t < 0.5
                  ? solar
                    ? tr(
                        "At this moment the Moon is still approaching the alignment; at 0 h it casts its shadow on Earth.",
                      )
                    : tr(
                        "At this moment the Moon is still approaching the alignment; at 0 h it enters Earth's shadow.",
                      )
                  : solar
                    ? tr(
                        "At this moment the Moon is already past the alignment; at 0 h it casts its shadow on Earth.",
                      )
                    : tr(
                        "At this moment the Moon is already past the alignment; at 0 h it enters Earth's shadow.",
                      )))
          : tr(
              "Day {day} of the model month. From Earth, {lit}% of the disk looks bright ({phase}).",
              {
                day: (t * 29.53059).toFixed(1),
                lit: (fraction * 100).toFixed(1),
                phase: phaseName.replace(/^\w/, (c) => c.toLowerCase()),
              },
            )}{" "}
        {slug === "moon-phases" && !focus && /lunar eclipse/i.test(lunarEclipse(p))
          ? tr("Earth's shadow now falls on the Moon: {eclipse}.", {
              eclipse: tr(lunarEclipse(p)).toLowerCase(),
            }) + " "
          : ""}
        {slug === "eclipses" && !focus
          ? tr("{eclipse}. Turn on Shadow close-up for a closer view.", {
              eclipse: tr(lunarEclipse(p)),
            })
          : slug === "tides"
            ? tr("The surface shows the combined lunar and solar tidal effects.")
            : tr("The Moon's orbit is tilted by {deg}°.", {
                deg: aligned ? "0" : LUNAR.inclination,
              })}{" "}
        <br />
        {focus &&
          tr(
            "Play follows an 8.5-hour window around the selected lunar phase. Change Node direction to compare an eclipse with a missed alignment.",
          ) + " "}
        {slug === "tides"
          ? tr(
              "The equilibrium tidal deformation is enlarged. Coastlines, friction and inertia shape the tides at real coasts.",
            ) + " "
          : tr(
              "The orbit model illustrates phase and eclipse geometry without predicting a calendar date.",
            ) + " "}
        {tr(
          "Lunar terrain data come from NASA SVS, LROC and LOLA, with colors adapted for this view.",
        )}
      </ScienceReadout>
    </>
  );
}
