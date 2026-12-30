import { StudyButton } from "../shared/study-button";
import { type Sketch, type Point, canJoin, limit, parseSketch } from "./sketch";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { Line, useTexture } from "@react-three/drei";
import { useLabState } from "@/lib/store/lab-controls";
import { useLabFrame, useLabTick } from "../tick";
import { latLonToXYZ } from "@/lib/geo";
import { SUBTROPICAL_GYRES } from "@/lib/ocean-circulation-science";
import { ScienceStudio, ScienceReadout } from "../shared/science-kit";
import { Tag } from "../shared/kit";
import { EarthMesh } from "@/components/globe/earth";
import { useLang, useT } from "@/lib/i18n";
import { reach, circuit, type BasinData as Gyre } from "./drift";
import { patch } from "../shared/relief-geometry";

function BasinRelief({ g }: { g: Gyre }) {
  const [albedo, height] = useTexture(["/textures/earth-day.webp", "/textures/earth-bump.webp"]);
  const view = useMemo(() => {
    const [day, bump] = [albedo, height].map((m) => {
      const tex = m.clone();
      tex.wrapS = THREE.RepeatWrapping;
      tex.needsUpdate = true;
      return tex;
    });
    day.colorSpace = THREE.SRGBColorSpace;
    const { west, east, south, north, point } = reach(g);
    const mesh = new THREE.PlaneGeometry(1, 1, 272, 136),
      { position, uv } = mesh.attributes;
    for (let i = 0; i < position.count; i++) {
      const x = THREE.MathUtils.lerp(west, east, uv.getX(i)),
        y = THREE.MathUtils.lerp(south, north, uv.getY(i));
      position.setXYZ(i, ...point(y, x).toArray());
      uv.setXY(i, (x + 180) / 360, (y + 90) / 180);
    }
    mesh.computeVertexNormals();
    return { mesh, day, bump };
  }, [g, albedo, height]);
  useEffect(
    () => () => {
      view.mesh.dispose();
      view.day.dispose();
      view.bump.dispose();
    },
    [view],
  );
  return (
    <mesh geometry={view.mesh}>
      <meshStandardMaterial
        map={view.day}
        emissive="#0e3e57"
        bumpMap={view.bump}
        bumpScale={0.046}
        emissiveIntensity={0.58}
        displacementMap={view.bump}
        displacementScale={0.105}
        side={THREE.DoubleSide}
        roughness={0.84}
      />
    </mesh>
  );
}

function Passage({ g, globalView, release }: { g: Gyre; globalView: boolean; release: number }) {
  const ships = useRef<THREE.InstancedMesh>(null);
  const beacon = useRef<THREE.Group>(null);
  const { ribbon, move } = useMemo(() => {
    const { samples, clock, locate } = circuit(g),
      { point } = reach(g),
      last = samples.length - 1;
    const path = samples.map((p) =>
      globalView
        ? new THREE.Vector3(...latLonToXYZ(p.lat, p.lon, 1.692))
        : point(p.lat, p.lon, 0.064),
    );
    const plane = patch(last, 12, (u, v, c) => {
      const k = Math.round(last * u),
        p = samples[k],
        center = path[k],
        side = 2 * v - 1;
      const normal = globalView
        ? center.clone().normalize()
        : point(p.lat, p.lon, 1.064).sub(center);
      const across = path[(k + 1) % last]
        .clone()
        .sub(path[(k + last - 1) % last])
        .cross(normal)
        .normalize();
      const width = (globalView ? 0.018 : 0.052) * (2.1 - 1.32 * p.speed);
      c.set("#c1e4d5")
        .lerp(new THREE.Color(p.heat > 0 ? "#ff5216" : "#29baff"), Math.abs(p.heat) ** 0.7)
        .multiplyScalar(1 - 0.34 * side ** 2);
      return center
        .clone()
        .addScaledVector(across, width * side)
        .addScaledVector(normal, 0.008 * (1 - side ** 2))
        .toArray();
    });
    // Travel time, rather than longitude, drives the luminous streaks.
    const transit = plane.getAttribute("uv");
    for (let i = 0; i < transit.count; i++) transit.setX(i, samples[i % (last + 1)].time / clock);
    const obj = new THREE.Object3D();
    const launch = samples.reduce((a, b) =>
      (release === 1 ? b.speed > a.speed : b.heat < a.heat) ? b : a,
    );
    const pos = (t: number) => {
      const f = locate(t),
        k = Math.floor(f);
      return path[k].clone().lerp(path[k + 1], f - k);
    };
    const move = (m: THREE.InstancedMesh, t: number) => {
      for (let i = 0; i < m.count; i++) {
        const time = release ? launch.time + t * clock : (clock * i) / m.count + (t * clock) / 4;
        const a = pos(time),
          dir = pos(time + 0.012)
            .sub(a)
            .normalize();
        obj.position.copy(a);
        if (globalView) obj.position.setLength(1.711);
        else obj.position.z += 0.034;
        if (release && beacon.current) {
          beacon.current.position.copy(obj.position);
          obj.position.z += 0.065;
        }
        obj.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
        obj.scale.setScalar((globalView ? 0.44 : 1) * (release ? 1.65 : 1));
        obj.updateMatrix();
        m.setMatrixAt(i, obj.matrix);
      }
      m.instanceMatrix.needsUpdate = true;
    };
    return { ribbon: plane, move };
  }, [g, globalView, release]);
  const flow = useMemo(() => ({ progress: { value: 0 } }), []);
  useEffect(() => () => ribbon.dispose(), [ribbon]);
  useLabFrame((t) => {
    flow.progress.value = t * (release ? 1 : 0.25);
    if (ships.current) move(ships.current, t);
  });
  return (
    <>
      <mesh geometry={ribbon}>
        <shaderMaterial
          uniforms={flow}
          side={THREE.DoubleSide}
          vertexColors
          transparent
          depthWrite={false}
          vertexShader={`
 varying vec2 st;
 varying vec3 tint;
 void main(){st=uv;tint=color;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
 `}
          fragmentShader={`
 varying vec2 st;
 varying vec3 tint;
 uniform float progress;
 void main(){
  float u=st.x-progress;
  float crossStream=st.y+.018*sin(st.x*6.283185*14.+st.y*9.);
  float edge=abs(crossStream*2.-1.);
  float strand=.5+.5*cos(6.283185*(crossStream*9.+sin(st.x*6.283185*8.)*.19));
  float trace=pow(.5+.5*cos(6.283185*(u*36.+crossStream*1.5)),5.);
  vec3 lit=tint*(.84+.20*strand)+vec3(.5)*strand*trace;
  gl_FragColor=vec4(lit,1.-smoothstep(.48,1.,edge));
  #include <colorspace_fragment>
 }`}
        />
      </mesh>
      {release > 0 && (
        <group ref={beacon}>
          <mesh>
            <torusGeometry args={[0.133, 0.014, 8, 40]} />
            <meshBasicMaterial color="#feffdd" />
          </mesh>
          <mesh>
            <circleGeometry args={[0.12, 40]} />
            <meshBasicMaterial color="#092740" opacity={0.7} transparent depthWrite={false} />
          </mesh>
        </group>
      )}
      <instancedMesh
        ref={ships}
        args={[undefined, undefined, release ? 1 : 24]}
        frustumCulled={false}
      >
        <coneGeometry args={[0.033, 0.107, 8]} />
        <meshBasicMaterial color={release ? "#ffea00" : "#102844"} />
      </instancedMesh>
    </>
  );
}
function Winds({ g }: { g: Gyre }) {
  const { south, north, east, west, point } = reach(g);
  return (
    <>
      {[-1, 1].flatMap((sign) =>
        [0, 1, 2, 3].map((i) => {
          const lat = sign > 0 ? north - 5 : south + 5,
            dir = Math.sign(g.center[0]) * sign;
          const lon = west + (east - west) * (0.26 + i * 0.16);
          const at = (s: number) =>
            point(
              lat + (dir < 0 ? -Math.sign(lat) * s : 0),
              lon + dir * s * (east - west) * 0.053,
              0.12,
            );
          const p = at(1),
            d = p.clone().sub(at(0.98)).normalize();
          return (
            <group key={sign * 5 + i}>
              <Line points={[at(-1), at(0), p]} color="#efffff" lineWidth={2} />
              <mesh
                position={p}
                quaternion={new THREE.Quaternion().setFromUnitVectors(
                  new THREE.Vector3(0, 1, 0),
                  d,
                )}
              >
                <coneGeometry args={[0.043, 0.14, 12]} />
                <meshBasicMaterial color="#efffff" />
              </mesh>
            </group>
          );
        }),
      )}
    </>
  );
}
export default function OceanCurrents() {
  const { params } = useLabState("params");
  useLabTick(1 / 50);
  const index = Math.round(params.basin ?? 0),
    g = SUBTROPICAL_GYRES[index];
  return <Basin key={index} g={g} />;
}
function Basin({ g }: { g: Gyre }) {
  const tr = useT();
  const key = "geolens.gyre.v1." + g.name;
  const [lines, setLines] = useState<Sketch[]>(() => {
    try {
      return parseSketch(localStorage.getItem(key));
    } catch {
      return [];
    }
  });
  const [start, setStart] = useState<Point | null>(null);
  const [name, setName] = useState("");
  const [temperature, setTemperature] = useState<Sketch["temperature"]>();
  const [mode, setMode] = useState<"view" | "draw" | "check">("view");
  const [failed, setFailed] = useState(false);
  function update(next: Sketch[]) {
    setLines(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }
  function pick(p: Point) {
    if (lines.length >= limit) return;
    if (!start) {
      setStart(p);
      return;
    }
    if (!canJoin(start, p)) return;
    update([...lines, { start, end: p, temperature, name: name.trim() }]);
    setStart(null);
    setName("");
  }
  const drawing = mode === "draw";
  const es = useLang() === "es";
  const { params, setParam, setT, play } = useLabState("params", "setParam", "setT", "play");
  const globalView = mode !== "view" || params.globe > 0.5,
    winds = params.winds > 0.5,
    release = params.release ?? 0;
  const rotation = new THREE.Quaternion().setFromEuler(
    new THREE.Euler(
      (g.center[0] * Math.PI) / 180,
      Math.PI - (g.center[1] * Math.PI) / 180,
      0,
      "XYZ",
    ),
  );
  return (
    <>
      <ScienceStudio
        slug="ocean-currents"
        camera={[0, 0, 7]}
        fitKey={String(globalView)}
        scale={
          es
            ? "Corrientes esquemáticas · tiempo relativo · relieve exagerado"
            : "Schematic currents · relative transit time · exaggerated relief"
        }
      >
        {globalView ? (
          <group quaternion={rotation}>
            <EarthMesh radius={1.65} lighting="viewer" />
            {drawing && (
              <mesh
                onClick={(e) => {
                  e.stopPropagation();
                  if (e.delta <= 5)
                    pick(e.object.worldToLocal(e.point.clone()).normalize().toArray());
                }}
              >
                <sphereGeometry args={[1.669, 80, 60]} />
                <meshBasicMaterial transparent opacity={0} depthWrite={false} />
              </mesh>
            )}
            {start && (
              <mesh position={new THREE.Vector3(...start).multiplyScalar(1.7)}>
                <sphereGeometry args={[0.036, 16, 12]} />
                <meshBasicMaterial color="#ffec80" />
              </mesh>
            )}
            {mode !== "view" && lines.map((line, i) => <SketchLine key={i} line={line} />)}
            {!drawing &&
              SUBTROPICAL_GYRES.map((other) =>
                other === g ? (
                  <Passage key={other.name} g={g} globalView release={0} />
                ) : (
                  <Line
                    key={other.name}
                    points={other.route.map((w) => latLonToXYZ(w[0], w[1], 1.71))}
                    color="#acfcff"
                    transparent
                    opacity={0.65}
                    lineWidth={1.6}
                  />
                ),
              )}
          </group>
        ) : (
          <>
            <BasinRelief g={g} />
            <Passage g={g} globalView={false} release={release} />
            {winds && <Winds g={g} />}
          </>
        )}
      </ScienceStudio>
      <ScienceReadout>
        <div className="flex flex-wrap items-center gap-2 mb-1">
          {mode === "view" && (
            <>
              <StudyButton
                aria-pressed={globalView}
                onClick={() => setParam("globe", +!globalView)}
              >
                {es ? "Globo" : "Globe"}
              </StudyButton>
              {!globalView && (
                <>
                  <StudyButton aria-pressed={winds} onClick={() => setParam("winds", +!winds)}>
                    {es ? "Vientos" : "Winds"}
                  </StudyButton>
                  {[g.western, g.eastern].map((name, i) => (
                    <StudyButton
                      key={name}
                      aria-pressed={release === i + 1}
                      onClick={() => {
                        setParam("release", release === i + 1 ? 0 : i + 1);
                        setT(0);
                        if (release !== i + 1) play();
                      }}
                    >
                      {es ? "Soltar boya" : "Release buoy"} · {tr(name)}
                    </StudyButton>
                  ))}
                </>
              )}
            </>
          )}
          {!drawing && (
            <StudyButton onClick={() => setMode("draw")}>{tr("Draw currents")}</StudyButton>
          )}
          {drawing && (
            <>
              {([undefined, "warm", "cool"] as const).map((kind, i) => (
                <StudyButton
                  key={i}
                  aria-pressed={temperature === kind}
                  onClick={() => setTemperature(kind)}
                >
                  <span aria-hidden style={{ color: sketchColor(kind) }}>
                    ●{" "}
                  </span>
                  {[tr("Unclassified"), tr("Warm current"), tr("Cool current")][i]}
                </StudyButton>
              ))}
              <input
                aria-label={tr("Current name")}
                placeholder={tr("Current name")}
                maxLength={32}
                className="w-40 rounded-lg border border-white/20 bg-basalt px-2 py-1"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
              <StudyButton
                disabled={!start && !lines.length}
                onClick={() => (start ? setStart(null) : update(lines.slice(0, -1)))}
              >
                {tr("Undo")}
              </StudyButton>
              <StudyButton
                disabled={!lines.length}
                onClick={() => {
                  setStart(null);
                  setMode("check");
                }}
              >
                {tr("Check route")}
              </StudyButton>
            </>
          )}
          {mode !== "view" && (
            <StudyButton
              onClick={() => {
                setStart(null);
                setMode("view");
              }}
            >
              {tr("Close sketch")}
            </StudyButton>
          )}
          {failed && <span>{tr("Only saved for this session.")}</span>}
        </div>
        {drawing ? (
          lines.length >= limit ? (
            tr("Undo an arrow to draw another.")
          ) : start ? (
            tr("Pick a second point along the flow. Drag to rotate the globe.")
          ) : (
            tr(
              "Tap where the current starts. You can name each arrow. Each basin keeps its own sketch on this device.",
            )
          )
        ) : (
          <>
            {mode === "check" && (
              <strong className="text-glacier">
                {tr(
                  "Compare the direction and temperature of your arrows with the moving currents.",
                )}{" "}
              </strong>
            )}
            {tr(
              "{current}: warm western boundary current, narrow and fast, flowing poleward (orange).",
              { current: tr(g.western) },
            )}{" "}
            {tr(
              "{current}: cool eastern boundary current, broad and slow, flowing toward the equator (blue).",
              { current: tr(g.eastern) },
            )}{" "}
            {g.center[0] > 0
              ? tr(
                  "This northern gyre turns clockwise, as Earth’s rotation deflects moving water to the right.",
                )
              : tr(
                  "This southern gyre turns counterclockwise, as Earth’s rotation deflects moving water to the left.",
                )}{" "}
          </>
        )}
        {!drawing &&
          (globalView
            ? es
              ? "Los otros cuatro giros se ven en azul claro."
              : "The other four gyres appear in pale blue."
            : es
              ? "Los alisios soplan hacia el oeste y los vientos de latitudes medias hacia el este. Suelta una boya y compara distancias en el mismo intervalo."
              : "Trade winds blow west and midlatitude westerlies blow east. Release a buoy on each side and compare distances over the same time interval.")}
      </ScienceReadout>
    </>
  );
}
function sketchColor(kind: Sketch["temperature"]) {
  return kind === "warm" ? "#ff895f" : kind === "cool" ? "#65cbff" : "#ffec80";
}

function SketchLine({ line }: { line: Sketch }) {
  const points = useMemo(() => {
    const a = new THREE.Vector3(...line.start),
      b = new THREE.Vector3(...line.end);
    const axis = new THREE.Vector3().crossVectors(a, b).normalize(),
      angle = a.angleTo(b);
    return Array.from({ length: 49 }, (_, i) =>
      a
        .clone()
        .applyAxisAngle(axis, (angle * i) / 48)
        .setLength(1.72)
        .toArray(),
    );
  }, [line]);
  const tip = new THREE.Vector3(...points[48]);
  const tangent = tip
    .clone()
    .sub(new THREE.Vector3(...points[47]))
    .normalize();
  const size = Math.min(0.12, tip.distanceTo(new THREE.Vector3(...points[0])) * 0.4);
  return (
    <>
      <Line points={points} color={sketchColor(line.temperature)} lineWidth={3} />
      <mesh
        position={tip.addScaledVector(tangent, -size / 2)}
        quaternion={new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), tangent)}
      >
        <coneGeometry args={[size * 0.44, size, 18]} />
        <meshBasicMaterial color={sketchColor(line.temperature)} />
      </mesh>
      {line.name && <Tag pos={points[20]} priority={3} text={line.name} />}
    </>
  );
}
