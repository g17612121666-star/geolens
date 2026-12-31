import { useMemo, useRef } from "react";
import * as T from "three";
import { StarMesh } from "@/components/globe/star";
import { useLabFrame, useLabTick } from "../tick";
import { useLabState } from "@/lib/store/lab-controls";
import { useLang } from "@/lib/i18n";
import { ScienceStudio, ScienceReadout } from "../shared/science-kit";
import { StudyButton } from "../shared/study-button";
import { BluePlanet } from "../shared/blue-planet";
import { radiationBudget } from "@/lib/energy-wind-science";
import { streams } from "./budget";
type Beam = ReturnType<typeof streams>[number];
function Ray({ beam, muted, choose }: { beam: Beam; muted: boolean; choose: () => void }) {
  const path = useMemo(
    () => new T.CatmullRomCurve3(beam.via.map(([x, y]) => new T.Vector3(x, y, 0.45))),
    [beam],
  );
  const r = beam.value * 0.00044;
  const phase = useMemo(() => ({ value: 0 }), []);
  useLabFrame((t) => {
    phase.value = t * 9;
  });
  const shader = useMemo(
    () => ({ phase, color: { value: new T.Color(beam.color) }, dim: { value: muted ? 0.29 : 1 } }),
    [phase, muted, beam.color],
  );
  const dir = new T.Quaternion().setFromUnitVectors(
    new T.Vector3(0, 1, 0),
    path.getTangentAt(0.85),
  );
  if (beam.value <= 0) return null;
  return (
    <group
      onClick={(e) => {
        if (e.delta < 5) {
          e.stopPropagation();
          choose();
        }
      }}
    >
      <mesh>
        <tubeGeometry args={[path, 36, r, 16, false]} />
        <shaderMaterial
          uniforms={shader}
          vertexShader={`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`}
          fragmentShader={`varying vec2 v;uniform float phase,dim;uniform vec3 color;void main(){
 float l=fract(3.*v.x-phase);float shine=pow(max(0.,cos(v.y*6.283)),3.);
 vec3 c=mix(color*(.56+.55*shine),vec3(1.),.67*smoothstep(.68,.99,l));
 gl_FragColor=vec4(c*dim,1.);
 #include <colorspace_fragment>
 }`}
        />
      </mesh>
      <mesh position={path.getPointAt(0.8)} quaternion={dir}>
        <coneGeometry args={[Math.max(0.095, r * 1.65), Math.min(0.28, 0.18 + r), 24]} />
        <meshBasicMaterial color={beam.color} transparent opacity={muted ? 0.38 : 1} />
      </mesh>
    </group>
  );
}
function IceCover({ a }: { a: number }) {
  const uniforms = useMemo(() => ({ level: { value: 1.1 - (0.99 * (a - 0.1)) / 0.8 } }), [a]);
  return (
    <mesh>
      <sphereGeometry args={[1.207, 96, 48]} />
      <shaderMaterial
        uniforms={uniforms}
        transparent
        depthWrite={false}
        vertexShader={`varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`}
        fragmentShader={`varying vec3 v;uniform float level;void main(){
 float edge=abs(v.y)+.034*sin(24.*v.x+4.*cos(12.*v.z))+.02*sin(43.*v.z+28.*v.x);
 float a=smoothstep(level-.06,level+.05,edge);
 gl_FragColor=vec4(vec3(.77,.91,1.)*(.7+.3*max(0.,dot(normalize(v),vec3(-.72,.6,.34)))),a*.91);
 #include <colorspace_fragment>
 }`}
      />
    </mesh>
  );
}
function Infrared() {
  const mesh = useRef<T.Mesh>(null);
  useLabFrame((t) => {
    mesh.current!.rotation.z = t * Math.PI * 2;
  });
  return (
    <>
      <mesh>
        <ringGeometry args={[1.91, 2.065, 144]} />
        <meshBasicMaterial color="#67bded" transparent opacity={0.19} side={T.DoubleSide} />
      </mesh>
      <mesh ref={mesh}>
        <torusGeometry args={[2, 0.014, 10, 160]} />
        <meshBasicMaterial color="#5ecbea" transparent opacity={0.68} />
      </mesh>
      {Array.from({ length: 12 }, (_, i) => {
        const a = ((i + 0.25) * Math.PI) / 6;
        return (
          <group key={i} position={[2 * Math.cos(a), 2 * Math.sin(a), 0.04]} rotation-z={a + 1.24}>
            {[-1, 0, 1].map((x) => (
              <mesh key={x} position-x={x * 0.075}>
                <sphereGeometry args={[x ? 0.042 : 0.047, 12, 8]} />
                <meshStandardMaterial color={x ? "#f47557" : "#96afbe"} />
              </mesh>
            ))}
          </group>
        );
      })}
    </>
  );
}
export default function EnergyBudget() {
  const { params, setParam } = useLabState("params", "setParam");
  const es = useLang() === "es",
    a = params.albedo ?? 0.3,
    on = (params.greenhouse ?? 1) > 0.5,
    b = radiationBudget(a, on ? 0.78 : 0);
  const rays = useMemo(() => streams(a, on), [a, on]);
  const focus = params.beam ?? -1,
    selected = rays[focus]?.value ? focus : -1;
  const labels = es
    ? [
        "Entrada",
        "Reflejada",
        "Absorbida",
        "Emisión del suelo",
        "Escape directo",
        "Emisión al espacio",
        "Retorno",
      ]
    : [
        "Incoming",
        "Reflected",
        "Absorbed",
        "Surface emission",
        "Direct escape",
        "Air to space",
        "Back radiation",
      ];
  useLabTick(1 / 16);
  return (
    <>
      <ScienceStudio
        slug="energy-budget"
        space
        camera={[0, 0.14, 10]}
        scale={
          es
            ? "Promedio global · anchura proporcional a W/m² · tamaños y distancias ilustrativos"
            : "Global means · beam width proportional to W/m² · sizes and distances schematic"
        }
      >
        <ambientLight intensity={0.42} />
        <directionalLight position={[-4, 3, 3]} intensity={2.05} />
        <group position={[-3.26, 1.39, 0.45]}>
          <StarMesh radius={0.49} color="#ffbd50" />
        </group>
        <group rotation={[0.12, -1.34, -0.26]}>
          <BluePlanet r={1.2} cloud={0.13 + 0.85 * a} />
          <IceCover a={a} />
        </group>
        {on && <Infrared />}
        {rays.map((beam, i) => (
          <Ray
            key={i}
            beam={beam}
            muted={selected !== -1 && selected !== i}
            choose={() => setParam("beam", selected === i ? -1 : i)}
          />
        ))}
      </ScienceStudio>
      <ScienceReadout>
        <div className="flex flex-wrap items-center gap-1 justify-center">
          <strong>{(b.surfaceK - 273.15).toFixed(1)} °C</strong>
          {[0.1, 0.3, 0.6, 0.9].map((v) => (
            <StudyButton
              key={v}
              aria-pressed={Math.abs(a - v) < 0.001}
              onClick={() => setParam("albedo", v)}
            >
              {v * 100}%
            </StudyButton>
          ))}
          <StudyButton
            aria-pressed={on}
            onClick={() => {
              setParam("greenhouse", +!on);
              setParam("beam", -1);
            }}
          >
            {es ? "Capa infrarroja" : "IR layer"}
          </StudyButton>
        </div>
        <div className="flex flex-wrap gap-1 my-1 justify-center">
          {labels.map((label, i) => (
            <StudyButton
              key={label}
              aria-pressed={selected === i}
              disabled={!rays[i].value}
              onClick={() => setParam("beam", selected === i ? -1 : i)}
            >
              <span aria-hidden="true" style={{ color: rays[i].color }}>● </span>
              {label} {rays[i].value.toFixed(1)}
            </StudyButton>
          ))}
        </div>
        {es ? "Balance en el espacio" : "Space balance"} · {b.incoming.toFixed(2)} −{" "}
        {b.reflected.toFixed(2)} − {b.outgoing.toFixed(2)} ≈ 0 W/m²
        <br />
        {es
          ? "El albedo controla la fracción reflejada. La capa transmite luz solar y absorbe el 78 % del infrarrojo cuando está activa. Emite la misma cantidad hacia arriba y hacia abajo. La temperatura indica equilibrio. El hielo ilustra reflectividad, no una extensión prevista."
          : "Albedo sets the reflected share. The layer transmits sunlight and, when enabled, absorbs 78% of surface infrared. It emits equally up and down. Temperature is an equilibrium value. Ice illustrates reflectivity, not predicted extent."}
      </ScienceReadout>
    </>
  );
}
