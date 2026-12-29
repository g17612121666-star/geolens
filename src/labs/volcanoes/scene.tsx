import { useMemo } from "react";
import { Color } from "three";
import { STYLE, recipes, eruptionMode } from "@/lib/eruption-model";
import { useLabControls, useLabState } from "@/lib/store/lab-controls";
import { useLabTick } from "../tick";
import { useT, useLang } from "@/lib/i18n";
import { StudyButton } from "../shared/study-button";
import { ScienceStudio, ScienceReadout } from "../shared/science-kit";
import { patch, type XYZ } from "../shared/relief-geometry";
import { Skin } from "../shared/relief";
import { Billows, type Puff } from "../shared/weather-flow";
import { landscapeRandom as rand, landscapeNoise as noise } from "../shared/landscape-noise";
import { ramp } from "../shared/shores";
import { island, channel, outlets } from "./island";
import { meanSlope } from "./geometry";
import RealVolcanoes from "./real-volcanoes";

type Terrain = ReturnType<typeof island>;
const point = (a: number, r: number, y: number): XYZ => [r * Math.sin(a), y, r * Math.cos(a)];
function Caldera({ land, gap, fissure }: { land: Terrain; gap: number; fissure: boolean }) {
  const { top, sections, sea, wall } = useMemo(() => {
    const { ground, e } = land;
    const angle = (u: number) => gap + u * 2 * (Math.PI - gap);
    const top = patch(352, 165, (u, v, c) => {
      const a = angle(u),
        r = v * 3.19,
        [x, , z] = point(a, r, 0),
        y = ground(x, z),
        f = noise(4 * x, 4 * z);
      c.set("#312c32").lerp(new Color("#a25e3d"), noise(x * 10, z * 10) * 0.58);
      const forest = ramp((r / e.radius + f * 0.34 - 0.76) * 3) * ramp((y - 0.02) * 10);
      c.lerp(new Color("#1b492d").lerp(new Color("#91a448"), noise(15 * x, 15 * z)), forest);
      c.lerp(new Color("#c9ac7b"), 0.72 * ramp((0.06 - y) / 0.06));
      c.multiplyScalar(0.57 + noise(46 * x, 46 * z) * 0.65);
      return [x, Math.max(-0.115, y), z];
    });
    const sea = patch(304, 130, (u, v, c) => {
      const a = angle(u),
        r = v * 3.2,
        [x, , z] = point(a, r, 0),
        h = ground(x, z);
      const f = noise(26 * x, 36 * z);
      c.set("#0d4261")
        .lerp(new Color("#209c9a"), ramp(1 + 4 * h))
        .lerp(new Color("#d4fafa"), ramp(1 + h * 32) * f);
      c.multiplyScalar(0.71 + 0.49 * f);
      return [x, 0.008 * f, z];
    });
    const sections = [gap, -gap].map((a) =>
      patch(214, 116, (u, v, c) => {
        const r = 3.19 * u,
          [x, , z] = point(a, r, 0),
          y = -0.86 + v * (0.86 + Math.max(0, ground(x, z)));
        const band =
          y * 33 +
          Math.sin(r * 6) +
          0.44 * noise(r * 5, y * 12) -
          Math.max(0, y) * ground(x, z) * 13;
        c.set("#34232a").lerp(
          new Color("#956047"),
          0.28 + 0.19 * Math.sin(band) + 0.15 * noise(7 * r, 8 * y),
        );
        const radius = r / (fissure ? 0.51 : 0.41),
          dist = Math.hypot(radius, (y + 0.47) / 0.227);
        const width = fissure ? 0.058 + 0.62 * Math.abs(Math.sin(a)) ** 16 : 0.052;
        const magma = Math.min(dist, y > -0.48 ? r / width : 99);
        c.lerp(new Color("#fb3307"), ramp((1.25 - magma) * 4)).lerp(
          new Color("#ffcd48"),
          ramp((1 - magma) * 1.38) * (0.62 + 0.38 * noise(8 * r, 9 * y)),
        );
        return [x, y, z];
      }),
    );
    const wall = patch(304, 8, (u, v, c) => {
      const h = gap > 0 ? 0.86 : 0.13;
      c.set("#12283b").lerp(new Color("#106481"), v * v);
      return point(angle(u), 3.2, -h + v * (h + 0.005));
    });
    return { top, sections, sea, wall };
  }, [land, gap, fissure]);
  return (
    <>
      <Skin geometry={top} />
      <Skin geometry={sea} water />
      <Skin geometry={wall} water />
      {gap > 0 && sections.map((g, i) => <Skin geometry={g} key={i} water />)}
    </>
  );
}
function Effusion({
  land,
  t,
  fissure,
  dome,
}: {
  land: Terrain;
  t: number;
  fissure: boolean;
  dome: boolean;
}) {
  const flows = useMemo(
    () =>
      outlets.map((bearing, index) =>
        patch(135, 10, (u, v, c) => {
          const progress = ramp(0.26 + t * 1.25);
          const distance = progress * u * (dome ? 0.59 : 2.18 - index * 0.28);
          const width =
            (0.063 + 0.021 * Math.sin(distance * 17) + 0.018 * Math.sin(distance * 41)) *
            Math.sqrt(1 - u ** 12);
          const offset = width * (2 * v - 1);
          const r = land.e.craterRadius * 0.8 + distance;
          const a = channel(r, bearing) + offset / r;
          const [x, , z] = fissure
            ? [(index - 1) * 0.67 + offset + 0.09 * Math.sin(distance * 4), 0, -distance]
            : point(a, r, 0);
          const y = land.ground(x, z);
          const hot = noise(18 * v, distance * 13 - t * 12);
          c.set("#441615")
            .lerp(new Color("#ff3a04"), ramp(hot * 2.7))
            .lerp(new Color("#ffd446"), ramp((hot - 0.41) * 2) * (1 - Math.abs(2 * v - 1)));
          return [x, y + 0.012 + (0.018 + 0.017 * hot) * (1 - (2 * v - 1) ** 2), z];
        }),
      ),
    [t, land, fissure, dome],
  );
  return (
    <>
      {flows.map((g, i) => (
        <Skin key={i} geometry={g} water />
      ))}
    </>
  );
}
function Ejecta({
  land,
  t,
  gas,
  fissure,
  blast,
  collapse,
}: {
  land: Terrain;
  t: number;
  gas: number;
  fissure: boolean;
  blast: boolean;
  collapse: boolean;
}) {
  const puffs = useMemo(() => {
    const p: Puff[] = [];
    for (let i = 0; i < (blast ? 265 : 85); i++) {
      const u = (rand(i + 12) + t * 2) % 1,
        a = rand(i + 933) * Math.PI * 2;
      if (!blast) {
        const ballistic = 4 * u * (1 - u),
          size = 0.012 + 0.019 * rand(i + 344);
        p.push([
          (fissure ? 1.5 * (rand(i + 21) - 0.5) : 0) + 0.35 * u * Math.cos(a),
          land.floor + (0.31 + 0.74 * gas) * ballistic * rand(i + 71),
          -0.34 * u * Math.abs(Math.sin(a)),
          size,
          size * 1.7,
          size,
          rand(i + 300),
        ]);
      } else {
        const b = ramp((u - 0.62) / 0.38),
          radius = (0.055 + 0.24 * u + b * 1.06) * Math.sqrt(rand(i + 231)),
          size = 0.081 + u * 0.21;
        p.push([
          radius * Math.cos(a) + u * u * 0.51,
          land.floor + (0.67 + 0.33 * gas) * (u * 2.46 - 0.46 * b),
          radius * Math.sin(a),
          size,
          size * 0.91,
          size,
          0.04 + u * 0.47,
        ]);
      }
    }
    if (collapse)
      for (let i = 0; i < 94; i++) {
        const u = (rand(i + 32) + t * 1.4) % 1,
          r = 0.17 + u * 1.94,
          a = outlets[i % 2] + 0.2 * (rand(i + 663) - 0.5),
          [x, , z] = point(a, r, 0);
        p.push([
          x,
          land.ground(x, z) + 0.103,
          z,
          0.085 + u * 0.14,
          0.12,
          0.15,
          0.14 + 0.23 * rand(i),
        ]);
      }
    return p;
  }, [land, t, gas, fissure, blast, collapse]);
  return blast ? <Billows puffs={puffs} /> : <Billows puffs={puffs} embers />;
}
export default function Volcanoes() {
  const real = useLabControls((s) => s.params.real > 0.5);
  return real ? <RealVolcanoes /> : <Island />;
}
function Island() {
  const { params, t, slice, trueScale, setParam, setSlice } = useLabState(
    "params",
    "t",
    "slice",
    "trueScale",
    "setParam",
    "setSlice",
  );
  useLabTick(1 / 9);
  const v = params.visc ?? 0.25,
    gas = params.gas ?? 0.45,
    fissure = params.fissure > 0.5;
  const land = useMemo(() => island(v, fissure), [v, fissure]);
  const { e } = land,
    k = trueScale ? 0.4 : 1,
    gap = (slice * Math.PI) / 2;
  const { style, energetic } = eruptionMode(v, gas),
    composite = v >= 0.5,
    blast = style === STYLE.explosive,
    collapse = blast && composite && energetic > 0.58 && !fissure;
  const tr = useT(),
    es = useLang() === "es";
  const slopeReal = meanSlope(e, 0.4),
    slopeDrawn = meanSlope(e, k);
  const dome = style === STYLE.dome;
  const lake = useMemo(
    () =>
      patch(100, 20, (u, w, c) => {
        const a = gap + 2 * u * (Math.PI - gap),
          r = e.craterRadius * w * (blast ? 0.59 : 0.99);
        const f = noise(17 * r * Math.sin(a), 21 * r * Math.cos(a) + 4 * t);
        c.set(dome ? "#422724" : "#f44100").lerp(
          new Color("#ffba24"),
          dome ? ramp((f - 0.71) * 7) : f,
        );
        const y =
          land.floor +
          0.013 +
          (dome
            ? (0.11 + t * 0.3) * Math.sqrt(1 - w * w)
            : blast
              ? 0.014
              : (land.rim - land.floor) * 0.87) +
          0.015 * f;
        if (fissure) {
          const x = (u - 0.5) * 1.63,
            z = (w - 0.5) * 0.069;
          return [x, land.ground(x, z) + 0.019, z];
        }
        return point(a, r, y);
      }),
    [e, gap, t, land, dome, blast, fissure],
  );
  return (
    <>
      <ScienceStudio
        slug="volcanoes"
        camera={[3.7, 6.7, 7.6]}
        lights={false}
        scale={
          es
            ? "Relieve ×2,5. La erupción es esquemática."
            : "Relief ×2.5. Eruption height and time are illustrative."
        }
        trueScale={es ? "Relieve a escala real" : "True terrain proportions"}
      >
        <hemisphereLight args={["#e6f5ff", "#dea870", 1.51]} />
        <directionalLight position={[-4, 6, 2]} intensity={2.75} />
        <group scale-y={k}>
          <Caldera land={land} gap={gap} fissure={fissure} />
          <Skin geometry={lake} water />
          {!blast && (!dome || fissure) && (
            <Effusion land={land} t={t} fissure={fissure} dome={dome} />
          )}
          {(blast || style === STYLE.fountain) && (
            <Ejecta
              land={land}
              t={t}
              gas={gas}
              fissure={fissure}
              blast={blast}
              collapse={collapse}
            />
          )}
        </group>
      </ScienceStudio>
      <ScienceReadout>
        <div className="mb-1 flex flex-wrap items-center justify-center gap-2">
          <StudyButton aria-pressed={slice > 0} onClick={() => setSlice(slice > 0 ? 0 : 0.64)}>
            {es ? "Interior" : "Inside"}
          </StudyButton>
          {[tr("Fluid lava"), tr("Lava fountains"), tr("Dome growth"), tr("Ash plume")].map(
            (n, i) => (
              <StudyButton
                key={n}
                aria-pressed={!fissure && v === recipes[i][0] && gas === recipes[i][1]}
                onClick={() => {
                  setParam("fissure", 0);
                  setParam("visc", recipes[i][0]);
                  setParam("gas", recipes[i][1]);
                }}
              >
                {n}
              </StudyButton>
            ),
          )}
        </div>
        {tr("Viscosity {v} · Gas drive {gas} · {form}.", {
          v: v.toFixed(2),
          gas: gas.toFixed(2),
          form: fissure
            ? tr("fissure vents")
            : e.form > 0.5
              ? tr("steep composite cone")
              : tr("broad shield"),
        })}{" "}
        {!fissure &&
          (trueScale
            ? tr("Average flank slope about {real}° at real proportions.", {
                real: Math.round(slopeReal),
              })
            : tr("Average flank slope about {real}° at real proportions ({drawn}° as drawn).", {
                real: Math.round(slopeReal),
                drawn: Math.round(slopeDrawn),
              })) + " "}
        {style === STYLE.explosive
          ? collapse
            ? tr(
                "Sticky, gas-rich magma traps its bubbles until it shatters into ash: the column spreads into an umbrella cloud while parts of it collapse as pyroclastic flows (shown qualitatively).",
              )
            : composite
              ? tr(
                  "Sticky, gas-rich magma traps its bubbles until it shatters into ash, feeding an eruption column (shown qualitatively).",
                )
              : tr(
                  "With this much gas even runny basalt shatters into ash and an eruption column rises (shown qualitatively).",
                )
          : style === STYLE.dome
            ? fissure
              ? tr("Sticky, gas-poor lava squeezes out along the crack as short, thick flows.")
              : tr(
                  "Sticky magma with little gas oozes out slowly and piles up as a lava dome in the crater.",
                )
            : style === STYLE.fountain
              ? fissure
                ? tr(
                    "Gas-rich runny basalt erupts as a curtain of fire along the crack, feeding lava flows.",
                  )
                : tr("Gas-rich runny basalt throws up a lava fountain that feeds lava flows.")
              : fissure
                ? tr("Runny basalt pours out along the crack and spreads as lava flows.")
                : tr(
                    "Runny basalt with little gas fills a lava lake and pours out as long lava flows.",
                  )}{" "}
        {tr(
          "Use Cutaway to look inside the volcano. Gas, contact with water and ascent conditions also affect how explosive an eruption is; basalt can erupt explosively too.",
        )}
      </ScienceReadout>
    </>
  );
}
