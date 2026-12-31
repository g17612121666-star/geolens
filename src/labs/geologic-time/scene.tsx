import { useMemo, useEffect, useRef } from "react";
import * as T from "three";
import { useFrame } from "@react-three/fiber";
import { BluePlanet } from "../shared/blue-planet";
import { StudyButton } from "../shared/study-button";
import { ScienceStudio, ScienceReadout } from "../shared/science-kit";
import { useLabState } from "@/lib/store/lab-controls";
import { TIME_WINDOWS, GEOLOGIC_UNITS, timeUnit } from "@/lib/geologic-time-science";
import { msg, useLang, useT } from "@/lib/i18n";
import { point, pick, turns } from "./dial";
const EVENTS = [
  {
    age: 3500,
    name: msg("Early life"),
    note: msg(
      "Microbial fossils and stromatolites show life existed by at least about 3.5 billion years ago.",
    ),
  },
  {
    age: 2400,
    name: msg("Great Oxidation"),
    note: msg(
      "Oxygen from photosynthesizing microbes began to accumulate in the atmosphere about 2.4 billion years ago.",
    ),
  },
  {
    age: 539,
    name: msg("Cambrian explosion"),
    note: msg(
      "Most major animal groups appear in the fossil record within a few tens of millions of years after about 539 Ma.",
    ),
  },
  {
    age: 251.902,
    name: msg("End-Permian extinction"),
    note: msg(
      "Many marine groups disappeared at the end of the Permian. How long was it until the next extinction marked here?",
    ),
  },
  {
    age: 250,
    name: msg("Pangaea"),
    note: msg(
      "The supercontinent Pangaea was fully assembled around 250 Ma and began breaking apart in the Mesozoic.",
    ),
  },
  {
    age: 66,
    name: msg("K–Pg extinction"),
    note: msg(
      "An asteroid impact 66 million years ago ended the age of non-avian dinosaurs and opened the Cenozoic.",
    ),
  },
  {
    age: 0.3,
    name: msg("Homo sapiens"),
    note: "",
  },
];
function track(from: number, to: number) {
  const positions: number[] = [],
    indices: number[] = [],
    n = Math.ceil((to - from) * 1040);
  for (let i = 0; i <= n; i++) {
    const f = from + ((to - from) * i) / n;
    for (const [off, h] of [
      [-0.211, 0.05],
      [-0.211, 0.149],
      [-0.19, 0.17],
      [0.19, 0.17],
      [0.211, 0.149],
      [0.211, 0.05],
    ]) {
      const [x, , z] = point(f, off);
      positions.push(x, h, z);
    }
    if (i)
      for (let j = 0; j < 5; j++) {
        const a = (i - 1) * 6 + j;
        indices.push(a, a + 6, a + 1, a + 1, a + 6, a + 7);
      }
  }
  const g = new T.BufferGeometry();
  g.setIndex(indices);
  g.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  g.computeVertexNormals();
  return g;
}
function Track({ span, select }: { span: number; select: (f: number) => void }) {
  const paths = useMemo(
    () =>
      GEOLOGIC_UNITS.filter((u) => u.young < span).map((u) => ({
        u,
        g: track(Math.max(0, 1 - u.old / span), 1 - u.young / span),
      })),
    [span],
  );
  useEffect(() => () => paths.forEach(({ g }) => g.dispose()), [paths]);
  const ticks = useMemo(() => {
    const m = new T.InstancedMesh(
      new T.BoxGeometry(1, 1, 1),
      new T.MeshBasicMaterial({ color: "#243436" }),
      121,
    );
    const d = new T.Object3D();
    for (let i = 0; i <= 120; i++) {
      const [x, , z] = point(i / 120, i % 10 === 0 ? 0 : 0.135);
      d.position.set(x, 0.172, z);
      d.rotation.y = -Math.atan2(z, x);
      d.scale.set(i % 10 === 0 ? 0.38 : 0.102, 0.008, i % 10 === 0 ? 0.021 : 0.011);
      d.updateMatrix();
      m.setMatrixAt(i, d.matrix);
    }
    return m;
  }, []);
  useEffect(
    () => () => {
      ticks.geometry.dispose();
      (ticks.material as T.Material).dispose();
      ticks.dispose();
    },
    [ticks],
  );
  return (
    <>
      {paths.map(({ g, u }) => (
        <mesh
          key={u.name}
          geometry={g}
          onClick={(e) => {
            if (e.delta > 4) return;
            e.stopPropagation();
            select(pick(e.point.x, e.point.z));
          }}
        >
          <meshStandardMaterial
            color={u.color}
            metalness={0.12}
            roughness={0.39}
            side={T.DoubleSide}
          />
        </mesh>
      ))}
      <primitive object={ticks} />
      {EVENTS.filter((e) => e.age <= span).map((event) => (
        <mesh
          key={event.name}
          position={point(1 - event.age / span, -0.102)}
          onClick={(e) => {
            e.stopPropagation();
            select(1 - event.age / span);
          }}
        >
          <sphereGeometry args={[0.057, 16, 10]} />
          <meshStandardMaterial color="#fff3d0" emissive="#694212" />
        </mesh>
      ))}
    </>
  );
}
function Needle({ value, pinned = false }: { value: number; pinned?: boolean }) {
  const ref = useRef<T.Group>(null),
    fraction = useRef(value);
  useFrame(({ invalidate }, dt) => {
    const delta = value - fraction.current;
    if (
      Math.abs(delta) > 0.00005 &&
      !pinned &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      fraction.current += delta * (1 - Math.exp(-7 * Math.min(dt, 0.05)));
      invalidate();
    } else fraction.current = value;
    const [x, , z] = point(fraction.current);
    ref.current!.position.set(x, 0.21, z);
    ref.current!.rotation.y = -Math.atan2(z, x);
  });
  const c = pinned ? "#45e0f0" : "#ffbe45";
  return (
    <group ref={ref} position={point(value)}>
      <mesh>
        <boxGeometry args={[0.44, 0.048, 0.062]} />
        <meshBasicMaterial color={c} />
      </mesh>
      <mesh position-y={0.06}>
        <sphereGeometry args={[0.112, 24, 16]} />
        <meshStandardMaterial
          color={c}
          metalness={0.32}
          emissive={pinned ? "#095b72" : "#985a0a"}
          roughness={0.22}
        />
      </mesh>
      <mesh rotation-x={Math.PI / 2} position-y={0.03}>
        <torusGeometry args={[0.147, 0.016, 8, 40]} />
        <meshBasicMaterial color="#fffcdb" />
      </mesh>
    </group>
  );
}
export default function TimeDial() {
  const { params, setParam } = useLabState("params", "setParam"),
    es = useLang() === "es",
    tr = useT();
  const span = TIME_WINDOWS[Math.round(params.window ?? 0)],
    v = params.position ?? 0.55,
    age = +(span * (1 - v)).toFixed(8),
    unit = timeUnit(age),
    pin = params.anchorAge ?? -1;
  const current = EVENTS.find((e) => Math.abs(age - e.age) < 1e-6);
  function visit(a: number) {
    const i = a <= 2.58 ? 2 : a <= 538.8 ? 1 : 0;
    setParam("window", i);
    setParam("position", 1 - a / TIME_WINDOWS[i]);
  }
  const fmt = (n: number) => n.toLocaleString(es ? "es-ES" : "en-US", { maximumFractionDigits: 5 });
  return (
    <>
      <ScienceStudio
        slug="geologic-time"
        lights={false}
        horizon
        camera={[0, 7.6, 4.6]}
        scale={
          es
            ? "Del centro al borde · cada división mayor representa " + fmt(span / 12) + " Ma"
            : "Center to rim · each major interval spans " + fmt(span / 12) + " Ma"
        }
      >
        <ambientLight intensity={1.45} />
        <directionalLight position={[-3, 6, 4]} intensity={1.4} />
        <mesh>
          <cylinderGeometry args={[2.88, 2.82, 0.113, 144]} />
          <meshStandardMaterial color="#182e36" roughness={0.48} />
        </mesh>
        {[0.76, 2.84].map((r) => (
          <mesh key={r} rotation-x={Math.PI / 2} position-y={0.075}>
            <torusGeometry args={[r, 0.027, 12, 144]} />
            <meshStandardMaterial color="#f3c77d" metalness={0.53} roughness={0.3} />
          </mesh>
        ))}
        <group position-y={0.45} rotation={[-0.88, -1.34, 0.24]}>
          <BluePlanet r={0.697} />
        </group>
        <Track span={span} select={(f) => setParam("position", f)} />
        <Needle value={v} />
        {pin >= 0 && pin <= span && pin !== age && <Needle value={1 - pin / span} pinned />}
      </ScienceStudio>
      <ScienceReadout>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <strong>
            {fmt(age)} Ma · {age <= 2.58 ? tr("Quaternary · within the Cenozoic") : tr(unit.name)}
          </strong>
          <StudyButton
            aria-pressed={pin >= 0}
            onClick={() => setParam("anchorAge", pin >= 0 ? -1 : age)}
          >
            {pin >= 0 ? (es ? "Quitar marca" : "Clear pin") : es ? "Fijar edad" : "Pin age"}
          </StudyButton>
          {pin >= 0 && (
            <span>
              {fmt(pin)} Ma · Δ {fmt(Math.abs(age - pin))} {es ? "millones de años" : "Myr"}
            </span>
          )}
        </div>
        <div className="flex flex-wrap gap-1 justify-center my-1">
          {EVENTS.map((e) => (
            <StudyButton key={e.name} aria-pressed={e === current} onClick={() => visit(e.age)}>
              {tr(e.name)}
            </StudyButton>
          ))}
          <StudyButton aria-pressed={age === 0} onClick={() => setParam("position", 1)}>
            {tr("Present")}
          </StudyButton>
        </div>
        {current
          ? current.note
            ? tr(current.note)
            : es
              ? "Nuestra especie apareció hace unos 300 000 años."
              : "Our species appeared about 300,000 years ago."
          : es
            ? "Toca la espiral o una perla. Fija una edad y elige otra para comparar."
            : "Tap the spiral or a pearl. Pin one age and choose another to compare."}
        <br />
        {es
          ? "Duración de cada vuelta desde el centro"
          : "Duration of each turn from the center"} ·{" "}
        {turns
          .slice(1)
          .map((b, i) => fmt(span * (b - turns[i])))
          .join(" / ")}{" "}
        Ma.{" "}
        {es
          ? "El globo muestra la Tierra actual como referencia. La misma longitud representa el mismo tiempo."
          : "The globe shows present-day Earth for reference. Equal track lengths represent equal durations."}
        <div className="flex gap-2 flex-wrap">
          {GEOLOGIC_UNITS.filter((u) => u.young < span).map((u) => (
            <button
              key={u.name}
              style={{ borderBottom: "3px solid " + u.color }}
              onClick={() =>
                setParam("position", 1 - (Math.min(span, u.old) + u.young) / (2 * span))
              }
            >
              {tr(u.name)}
            </button>
          ))}
        </div>
      </ScienceReadout>
    </>
  );
}
