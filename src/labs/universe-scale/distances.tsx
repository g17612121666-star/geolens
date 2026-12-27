import { StudyButton } from "@/labs/shared/study-button";
import * as THREE from "three";
import { GuideLine as Line } from "@/labs/shared/guide-line";
import { StarMesh } from "@/components/globe/star";
import { EarthMesh } from "@/components/globe/earth";
import { useLabState } from "@/lib/store/lab-controls";
import { useLabTick } from "@/labs/tick";
import { distanceModel } from "@/lib/distance-science";
import { LunarSurface } from "../shared/lunar-model";
import { ScienceStudio, ScienceReadout } from "../shared/science-kit";
import { Tag } from "../shared/kit";
import { useT } from "@/lib/i18n";
// Earth faces the Sun (to its left) in the Sun–Earth view; elsewhere it shares the key light.
const SUN_LEFT = new THREE.Vector3(-1, 0.15, 0.45);
const KEY_LIGHT = new THREE.Vector3(-0.45, 0.3, 1);
function Body({ name, radius, stop }: { name: string; radius: number; stop: number }) {
  if (name === "Earth")
    return <EarthMesh radius={radius} sunDirection={stop === 1 ? SUN_LEFT : KEY_LIGHT} />;
  if (name === "Sun" || name === "Proxima Centauri")
    return <StarMesh radius={radius} color={name === "Sun" ? "#fff0d7" : "#efbd9c"} />;
  return <LunarSurface radius={radius} />;
}
export default function UniverseScale() {
  const tr = useT();
  const { params, t, trueScale, setT } = useLabState("params", "t", "trueScale", "setT");
  useLabTick(1 / 24);
  const stop = Math.round(params.zoom ?? 0),
    s = distanceModel(stop, t),
    r1 = trueScale ? s.originRadius : stop === 0 ? 0.48 : 0.55,
    // Teaching scale keeps the true radius ratio except Sun–Earth (109:1 would hide Earth).
    r2 = trueScale
      ? s.targetRadius
      : stop === 1
        ? 0.18
        : (r1 * s.targetRadiusKm) / s.originRadiusKm,
    years = (s.lightSeconds / (365.25 * 86400)).toFixed(2),
    lightTime =
      stop === 2
        ? tr("{n} years", { n: years })
        : stop === 1
          ? tr("{s} seconds (about {m} minutes)", {
              s: s.lightSeconds.toFixed(0),
              m: (s.lightSeconds / 60).toFixed(1),
            })
          : tr("{s} seconds", { s: s.lightSeconds.toFixed(2) }),
    lightShort =
      stop === 2
        ? tr("{n} years", { n: years })
        : stop === 1
          ? tr("{m} minutes", { m: (s.lightSeconds / 60).toFixed(1) })
          : `${s.lightSeconds.toFixed(2)} s`,
    scaleVars = { name: tr(s.name), value: s.value.toLocaleString("en-US"), unit: tr(s.unit) },
    enlarge = (x: number) =>
      x.toLocaleString("en-US", { maximumSignificantDigits: x < 100 ? 3 : 2 });
  return (
    <>
      <ScienceStudio
        slug="universe-scale"
        camera={[0, 1.4, 8]}
        lights={false}
        space
        scale={
          stop === 1
            ? tr(
                "{name} · center separation {value} {unit} · bodies enlarged · Sun and Earth not in proportion: the Sun's radius is about 109 times Earth's",
                scaleVars,
              )
            : tr(
                "{name} · center separation {value} {unit} · bodies enlarged · both bodies enlarged by the same factor",
                scaleVars,
              )
        }
        trueScale={tr(
          "{name} · body radii and center distance use one scale · locator rings enlarged",
          { name: tr(s.name) },
        )}
      >
        <ambientLight intensity={0.06} />
        <directionalLight position={[-5, 3, 4]} intensity={2.8} />
        <group position={[-3, 0, 0]}>
          <Body name={s.origin} radius={r1} stop={stop} />
        </group>
        <group position={[3, 0, 0]}>
          <Body name={s.target} radius={r2} stop={stop} />
        </group>
        {[-3, 3].map((x, i) => (
          <group key={x} position={[x, 0, 0]}>
            <mesh>
              <sphereGeometry args={[0.065, 24, 16]} />
              <meshBasicMaterial wireframe color="#d3c4a1" transparent opacity={0.55} />
            </mesh>
            <Tag
              pos={[0, 0.9, 0]}
              text={tr(i ? s.target : s.origin)}
              note={tr(
                "Physical radius {round} km{stop}. The small wire locator is a visibility symbol; press T for physical radii at the distance scale.",
                {
                  round: Math.round(i ? s.targetRadiusKm : s.originRadiusKm).toLocaleString(
                    "en-US",
                  ),
                  stop: stop === 2 && i ? " " + tr("(approximate)") : "",
                },
              )}
              occlude={false}
            />
          </group>
        ))}
        <Line
          points={[
            [-3, -0.5, 0],
            [3, -0.5, 0],
          ]}
          color="#718787"
        />
        {Array.from({ length: 5 }, (_, i) => (
          <Line
            key={i}
            points={[
              [-3 + i * 1.5, -0.56, 0],
              [-3 + i * 1.5, -0.44, 0],
            ]}
            color={t >= i / 4 ? "#ffc971" : "#718787"}
            lineWidth={2}
          />
        ))}
        <Line
          points={[
            [-3, 0, 0],
            [-3 + 6 * t, 0, 0],
          ]}
          color="#e3c27d"
          lineWidth={1.5}
        />
        <Line
          points={[
            [-3 + 6 * t, 0, 0],
            [-3 + 6 * t, -0.5, 0],
          ]}
          dashed
          dashSize={0.035}
          gapSize={0.032}
          color="#edca86"
        />
        <mesh position={[-3 + 6 * t, -0.5, 0]}>
          <sphereGeometry args={[0.044, 16, 12]} />
          <meshBasicMaterial color="#ffe2a1" />
        </mesh>
        {/* Light pulse: a bright core with a soft additive glow and a fading wake. */}
        <mesh position={[-3 + 6 * t, 0, 0]}>
          <sphereGeometry args={[0.04, 24, 16]} />
          <meshBasicMaterial color="#fff6dc" toneMapped={false} />
        </mesh>
        <sprite position={[-3 + 6 * t, 0, 0]} scale={[0.42, 0.42, 1]}>
          <spriteMaterial
            map={glowMap()}
            color="#ffd27a"
            transparent
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            toneMapped={false}
          />
        </sprite>
        {Array.from({ length: 10 }, (_, i) => {
          const x = -3 + 6 * t - (i + 1) * 0.06;
          return x >= -3 ? (
            <sprite key={i} position={[x, 0, 0]} scale={[0.2 - i * 0.016, 0.2 - i * 0.016, 1]}>
              <spriteMaterial
                map={glowMap()}
                color="#e9bf71"
                transparent
                opacity={0.5 - i * 0.045}
                depthWrite={false}
                blending={THREE.AdditiveBlending}
                toneMapped={false}
              />
            </sprite>
          ) : null;
        })}
        <Tag
          pos={[0, -0.82, 0]}
          priority={1}
          text={
            s.unit === "km"
              ? tr("{s} km", { s: s.value.toLocaleString("en-US") })
              : s.unit === "AU"
                ? tr("1 AU · {s} million km", { s: (s.distanceKm / 1e6).toFixed(1) })
                : tr("{s} light-years · {round} trillion km", {
                    s: s.value,
                    round: Math.round(s.distanceKm / 1e12),
                  })
          }
          note={tr(
            "The whole scale bar: the distance between the two centers. Each tick marks one sixth of it.",
          )}
          occlude={false}
        />
        {/* Above the light ray it measures; on a narrow screen it may give way to the scale bar
            label, and the readout repeats it. */}
        <Tag
          pos={[0, 0.42, 0]}
          text={tr("Light takes {lightShort}", { lightShort: lightShort })}
          note={tr(
            "The moving dot is a light signal traveling at constant speed. At 1× speed, playback squeezes the whole journey into 24 seconds; the readout shows the matching real travel time.",
          )}
          occlude={false}
        />
      </ScienceStudio>
      <ScienceReadout>
        <div className="mb-1 flex flex-wrap items-center justify-center gap-2">
          {[0, 0.25, 0.5, 0.75, 1].map((f) => (
            <StudyButton key={f} aria-pressed={Math.abs(t - f) < 0.00001} onClick={() => setT(f)}>
              {f * 100}%
            </StudyButton>
          ))}
          <strong>
            {tr("Time left {value}", {
              value:
                stop === 2
                  ? tr("{n} years", {
                      n: (((1 - t) * s.lightSeconds) / (365.25 * 86400)).toFixed(2),
                    })
                  : ((1 - t) * s.lightSeconds).toFixed(2) + " s",
            })}
          </strong>
        </div>
        {tr("Light travel time {time} · signal progress {p}% · elapsed {elapsed}.", {
          time: lightTime,
          p: (t * 100).toFixed(0),
          elapsed:
            stop === 2
              ? tr("{n} years", {
                  n: ((s.lightSeconds * t) / (365.25 * 86400)).toFixed(2),
                })
              : `${(s.lightSeconds * t).toFixed(2)} s`,
        })}{" "}
        {trueScale
          ? tr("Physical sizes are shown; tiny bodies may be smaller than a pixel.")
          : tr("Displayed radius enlargement: {origin} ×{a}; {target} ×{b}.", {
              origin: tr(s.origin),
              a: enlarge(r1 / s.originRadius),
              target: tr(s.target),
              b: enlarge(r2 / s.targetRadius),
            })}{" "}
        <br />
        {stop === 0
          ? tr("384400 km is a mean center distance, not a fixed lunar orbit.")
          : stop === 1
            ? tr("1 AU is exactly 149597870.7 km; Earth–Sun distance varies during the year.")
            : tr(
                "4.24 light-years is a rounded distance to Proxima. The line is a distance comparison, not a sky direction or a map of other stars.",
              )}{" "}
        {tr("At 1× speed, Play compresses each light journey into 24 seconds.")}
      </ScienceReadout>
    </>
  );
}

let glow: THREE.CanvasTexture | null = null;
function glowMap() {
  if (glow || typeof document === "undefined") return glow;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const ctx = c.getContext("2d")!,
    g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.3, "rgba(255,230,170,0.5)");
  g.addColorStop(1, "rgba(255,200,120,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  glow = new THREE.CanvasTexture(c);
  glow.colorSpace = THREE.SRGBColorSpace;
  return glow;
}
