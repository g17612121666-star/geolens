import { useMemo, useEffect } from "react";
import { Line, useTexture } from "@react-three/drei";
import * as T from "three";
import { useLabState } from "@/lib/store/lab-controls";
import { ScienceReadout, ScienceStudio } from "../shared/science-kit";
import { StudyButton } from "../shared/study-button";
import { BluePlanet } from "../shared/blue-planet";
import { useLang, useT } from "@/lib/i18n";
import { landscapeRandom as rand } from "../shared/landscape-noise";
import { edges, R, layer, plot, radius, temp } from "./profile";
const half = 0.357;
type Point = [number, number, number];
function arc(a: number, r: number, z = 0): Point {
  return [r * Math.sin(a), r * Math.cos(a) - R, z];
}
const colors = ["#98e9f7", "#2782c3", "#293e8b", "#151744", "#040c22"];
function ScaleMark({ km, r }: { km: number; r: number }) {
  const tex = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 80;
    const c = canvas.getContext("2d")!;
    c.textAlign = "center";
    c.font = "bold 52px sans-serif";
    c.lineWidth = 8;
    c.strokeStyle = "#152948";
    c.fillStyle = "#fff";
    c.strokeText(km + " km", 128, 59);
    c.fillText(km + " km", 128, 59);
    return new T.CanvasTexture(canvas);
  }, [km]);
  useEffect(() => () => tex.dispose(), [tex]);
  return (
    <mesh position={arc(0.293, r - 0.148, 0.014)} rotation-z={-0.293}>
      <planeGeometry args={[0.885, 0.277]} />
      <meshBasicMaterial transparent map={tex} depthWrite={false} />
    </mesh>
  );
}
function Shell({ i, split, pick }: { i: number; split: number; pick: (km: number) => void }) {
  const lo = edges[i],
    hi = edges[i + 1],
    inner = radius(lo, i, split),
    outer = radius(hi, i, split);
  const g = useMemo(() => {
    const g = new T.PlaneGeometry(1, 1, 100, 36),
      uv = g.attributes.uv,
      p = g.attributes.position,
      colorsOut = [];
    for (let j = 0; j < p.count; j++) {
      const a = (uv.getX(j) * 2 - 1) * half,
        v = uv.getY(j);
      p.setXYZ(j, ...arc(a, inner + (outer - inner) * v, -0.21 * (a / half) ** 2));
      const c = new T.Color(colors[i]).lerp(new T.Color(colors[i + 1]), v);
      if (i === 1) c.lerp(new T.Color("#fd9c62"), 0.38 * Math.exp(-(((v - 0.34) * 8) ** 2)));
      if (i === 3 && a < -0.13) {
        const light =
          (0.5 + 0.5 * Math.sin(206 * a + 2 * Math.sin(a * 53) + v * 1.25)) *
          (0.54 + 0.46 * Math.cos(117 * a + 2 * v));
        c.lerp(
          new T.Color("#48f0b2"),
          light * Math.sin(v * Math.PI) ** 2 * Math.sin(14 * (a + 0.13)) ** 2,
        );
      }
      colorsOut.push(...c.toArray());
    }
    g.setAttribute("color", new T.Float32BufferAttribute(colorsOut, 3));
    return g;
  }, [i, inner, outer]);
  useEffect(() => () => g.dispose(), [g]);
  return (
    <>
      <ScaleMark km={hi} r={outer} />
      <mesh
        geometry={g}
        onClick={(e) => {
          if (e.delta > 4) return;
          e.stopPropagation();
          pick(Math.round(lo + (hi - lo) * (e.uv?.y ?? 0)));
        }}
      >
        <meshBasicMaterial vertexColors side={T.DoubleSide} toneMapped={false} />
      </mesh>
      <Line
        points={Array.from({ length: 81 }, (_, j) =>
          arc(half * (j / 40 - 1), inner, 0.006 - 0.21 * (j / 40 - 1) ** 2),
        )}
        color="#99e9fd"
        lineWidth={1}
        transparent
        opacity={0.68}
      />
    </>
  );
}
function Horizon() {
  const [tex, cloud] = useTexture(["/textures/earth-day-small.webp", "/textures/clouds.png"]);
  const map = useMemo(() => {
    const m = tex.clone();
    m.colorSpace = T.SRGBColorSpace;
    m.needsUpdate = true;
    return m;
  }, [tex]);
  const geometry = useMemo(() => {
    const g = new T.PlaneGeometry(1, 1, 128, 52);
    const p = g.attributes.position,
      uv = g.attributes.uv;
    // Spherical patch: the atlas north pole is tilted away from the viewing direction.
    for (let i = 0; i < p.count; i++) {
      const a = (uv.getX(i) * 2 - 1) * half,
        b = (1 - uv.getY(i)) * 0.56;
      const x = Math.cos(b) * Math.sin(a),
        y = Math.cos(b) * Math.cos(a),
        z = Math.sin(b);
      p.setXYZ(i, x * R, y * R, z * R);
      const lat = Math.asin(0.8660254 * y - 0.5 * z),
        lon = Math.atan2(x, 0.5 * y + 0.8660254 * z);
      uv.setXY(i, 0.535 + lon / (2 * Math.PI), 0.5 + lat / Math.PI);
    }
    return g;
  }, []);
  useEffect(
    () => () => {
      geometry.dispose();
      map.dispose();
    },
    [geometry, map],
  );
  return (
    <group position-y={-R}>
      <mesh geometry={geometry}>
        <meshBasicMaterial map={map} toneMapped={false} />
      </mesh>
      <mesh geometry={geometry} scale={1.00045}>
        <meshBasicMaterial map={cloud} transparent opacity={0.84} depthWrite={false} />
      </mesh>
    </group>
  );
}
function SkyDetails({ split }: { split: number }) {
  const stars = useMemo(() => {
    const g = new T.BufferGeometry(),
      p = [];
    for (let i = 0; i < 102; i++) {
      const a = rand(i * 2 + 3) * 0.68 - 0.34;
      p.push(...arc(a, radius(88 + 31 * rand(2 * i), 3, split), 0.014 - 0.21 * (a / half) ** 2));
    }
    return g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
  }, [split]);
  useEffect(() => () => stars.dispose(), [stars]);
  const hit = arc(0.167, radius(71, 2, split), 0.01);
  return (
    <>
      <points geometry={stars}>
        <pointsMaterial size={0.016} color="#d4e4ff" />
      </points>
      {[0.017, 0, -0.017].map((d, i) => (
        <Line
          key={i}
          points={[hit, arc(0.225 + d * 0.21, radius(83, 2, split), 0.01)]}
          color={i === 1 ? "#fff5b4" : "#ffb244"}
          lineWidth={i === 1 ? 2 : 1}
          transparent
          opacity={i === 1 ? 0.95 : 0.35}
        />
      ))}
      <mesh position={hit}>
        <sphereGeometry args={[0.039, 12, 8]} />
        <meshBasicMaterial color="#fff1bb" />
      </mesh>
    </>
  );
}
function Physical({ split, h }: { split: number; h: number }) {
  return (
    <group rotation-z={-0.26}>
      <BluePlanet />
      {[12, 50, 85, 500].map((km, i) => (
        <mesh key={km} position-y={i * 0.16 * split} rotation-z={-0.45}>
          <sphereGeometry args={[1 + km / 6371, 112, 52, 0, Math.PI * 2, 0, 1.36]} />
          <meshBasicMaterial
            transparent
            depthWrite={false}
            opacity={0.13}
            color={colors[i]}
            side={T.DoubleSide}
          />
        </mesh>
      ))}
      <mesh position-y={1 + h / 6371 + layer(h) * 0.16 * split}>
        <sphereGeometry args={[0.023, 16, 14]} />
        <meshBasicMaterial color="#ffae23" />
      </mesh>
    </group>
  );
}
export default function Layers() {
  const { params, explode, trueScale, setParam, setTrueScale } = useLabState(
    "params",
    "explode",
    "trueScale",
    "setParam",
    "setTrueScale",
  );
  const lapse = params.lapse ?? 6.5,
    h = params.heightKm ?? 12,
    tr = useT(),
    es = useLang() === "es";
  const pick = (km: number) => setParam("heightKm", km);
  const name = [tr("Troposphere"), tr("Stratosphere"), tr("Mesosphere"), tr("Thermosphere")][
    layer(h)
  ];
  return (
    <>
      <ScienceStudio
        slug="atmosphere-layers"
        fitKey={trueScale ? "whole" : "arc"}
        camera={[0, 0.3, 9]}
        scale={
          es
            ? "Perfil de 0 a 120 km · altura ampliada ×24.1"
            : "0–120 km profile · height enlarged ×24.1"
        }
        trueScale={
          es
            ? "Escala terrestre hasta 500 km · marcador ampliado"
            : "Earth scale to 500 km · marker enlarged"
        }
      >
        {trueScale ? (
          <Physical h={h} split={explode} />
        ) : (
          <>
            <Horizon />
            <SkyDetails split={explode} />
            {[0, 1, 2, 3].map((i) => {
              const line = Array.from({ length: edges[i + 1] - edges[i] + 1 }, (_, j) =>
                plot(edges[i] + j, i, lapse, explode),
              );
              return (
                <group key={i}>
                  <Shell i={i} split={explode} pick={pick} />
                  <Line points={line} color="#322336" lineWidth={6} depthWrite={false} />
                  <Line points={line} color="#ffdb59" lineWidth={3.6} renderOrder={2} />
                </group>
              );
            })}
            <group position={plot(h, layer(h), lapse, explode)}>
              <mesh>
                <sphereGeometry args={[0.087, 24, 16]} />
                <meshBasicMaterial color="#ffad29" />
              </mesh>
              <mesh>
                <torusGeometry args={[0.107, 0.019, 10, 32]} />
                <meshBasicMaterial color="#fff" />
              </mesh>
            </group>
          </>
        )}
      </ScienceStudio>
      <ScienceReadout>
        <div className="flex items-center flex-wrap justify-center gap-1 mb-1">
          <strong>
            {name} · {h} km · {+temp(h, lapse).toFixed(1)} °C
          </strong>
          <StudyButton aria-pressed={trueScale} onClick={() => setTrueScale(!trueScale)}>
            {es ? "Escala terrestre" : "Earth scale"}
          </StudyButton>
        </div>
        <div className="flex items-center flex-wrap justify-center gap-1">
          {[0, 12, 20, 50, 85, 120].map((x) => (
            <StudyButton key={x} aria-pressed={x === h} onClick={() => pick(x)}>
              {x} km
            </StudyButton>
          ))}
          <input
            type="range"
            aria-label={es ? "Altitud" : "Altitude"}
            min={0}
            max={120}
            value={h}
            onChange={(e) => pick(e.currentTarget.valueAsNumber)}
          />
        </div>
        {es
          ? "La curva amarilla se desplaza a la derecha al aumentar la temperatura. La superficie se mantiene a 15 °C."
          : "The yellow curve moves right as air warms. The surface stays at 15 °C."}
        <br />
        {tr(
          "The profile starts at 15 °C at the surface. Separating the layers helps you identify them, but real air has no gaps between layers.",
        )}{" "}
        {es
          ? "El resplandor verde indica auroras y la estela luminosa un meteoro. Los límites varían."
          : "The green glow represents auroras and the bright streak a meteor. Boundaries vary."}
      </ScienceReadout>
    </>
  );
}
