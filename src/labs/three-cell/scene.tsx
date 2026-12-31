import { useMemo, useRef } from "react";
import * as T from "three";
import { useLabFrame, useLabTick } from "../tick";
import { useLabState } from "@/lib/store/lab-controls";
import { useStudyChoice } from "../shared/use-study-choice";
import { useLang, useT } from "@/lib/i18n";
import { ScienceStudio, ScienceReadout } from "../shared/science-kit";
import { StudyButton } from "../shared/study-button";
import { BluePlanet } from "../shared/blue-planet";
import { circulationCell } from "../../lib/circulation-science";
import { belt, convergence, surface } from "./flow";
import { Route, Transect } from "./transect";
const deg = Math.PI / 180,
  R = 1.52;
function pos(lat: number, lon: number, r: number) {
  const d = r * Math.cos(lat * deg);
  return new T.Vector3(d * Math.sin(lon * deg), r * Math.sin(lat * deg), d * Math.cos(lon * deg));
}
const up = new T.Vector3(0, 1, 0);
const colors = ["#ffa844", "#58edff", "#c4adff"].map((c) => new T.Color(c));
function Winds({ three, focus, real }: { three: boolean; focus: number; real: boolean }) {
  const rods = useRef<T.InstancedMesh>(null),
    tips = useRef<T.InstancedMesh>(null),
    mist = useRef<T.InstancedMesh>(null);
  const d = useMemo(() => new T.Object3D(), []);
  useLabFrame((t) => {
    let n = 0,
      m = 0;
    function stroke(a: T.Vector3, b: T.Vector3, r: number, c: T.Color, arrow = false) {
      const mesh = arrow ? tips.current! : rods.current!,
        i = arrow ? m++ : n++;
      d.position.lerpVectors(a, b, 0.5);
      d.scale.set(r, a.distanceTo(b) + (arrow ? 0 : r * 0.65), r);
      d.quaternion.setFromUnitVectors(up, b.sub(a).normalize());
      d.updateMatrix();
      mesh.setMatrixAt(i, d.matrix);
      mesh.setColorAt(i, c);
    }
    for (const s of [-1, 1])
      for (let k = 0; k < (three ? 3 : 1); k++) {
        const band = belt(k, s, t, three),
          highlight = three && focus === k;
        const c = colors[k].clone().multiplyScalar(three && focus >= 0 && !highlight ? 0.22 : 1);
        const size = highlight ? 1.4 : 1;
        for (const lon of [-90, 90]) {
          const loop = (p: number) => {
            const v = circulationCell(band.inner, band.outer, p, band.direct);
            return pos(
              v.latitude,
              lon,
              R + (real ? ((R * 12) / 6371) * v.heightFraction : 0.052 + 0.45 * v.heightFraction),
            );
          };
          const samples = three ? 56 : 112;
          for (let j = 0; j < samples; j++)
            stroke(loop(j / samples), loop((j + 1) / samples), (real ? 0.004 : 0.014) * size, c);
          if (!real)
            for (let j = 0; j < (three ? 2 : 4); j++) {
              const p = t * 6 + j / (three ? 2 : 4) + 0.118;
              stroke(loop(p - 0.022), loop(p + 0.022), 0.057 * size, c, true);
            }
        }
        // Short curved streaks, staggered to show the direction at rest.
        const count = k === 2 ? 10 : 18;
        for (let j = 0; j < count; j++) {
          const p = (t * 9 + j * 0.38196 + k * 0.13) % 1;
          const at = (u: number) => {
            const v = surface(band, u, (j * 360) / count);
            return pos(v.lat, v.lon, R + 0.029);
          };
          const w = Math.min(1, 9 * p, 9 * (1 - p)) * size;
          const tip = 0.3 + p * 0.69,
            step = three ? 0.034 : 0.013;
          for (let l = 0; l < 6; l++)
            stroke(at(tip - step * (l + 3)), at(tip - step * (l + 2)), (0.014 - 0.0018 * l) * w, c);
          stroke(at(tip - step * 3), at(tip), 0.053 * w, c, true);
        }
      }
    for (const mesh of [rods.current!, tips.current!]) {
      mesh.count = mesh === rods.current ? n : m;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
    if (!real) {
      const mesh = mist.current!;
      for (let i = 0; i < 288; i++) {
        const lon = i * 1.25,
          lat = convergence(t) + 1.55 * Math.sin(i * 0.23) + 1.4 * Math.sin(i * 4.1);
        d.position.copy(pos(lat, lon, R + 0.028));
        d.rotation.set(0, lon * deg, 0);
        d.scale.set(0.056, 0.008 + 0.032 * Math.sin(i * 1.84) ** 2, 0.033);
        d.updateMatrix();
        mesh.setMatrixAt(i, d.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    }
  });
  return (
    <>
      <instancedMesh ref={rods} args={[undefined, undefined, 1300]} frustumCulled={false}>
        <cylinderGeometry args={[1, 1, 1, 7]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
      <instancedMesh ref={tips} args={[undefined, undefined, 130]} frustumCulled={false}>
        <coneGeometry args={[1, 1, 12]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
      {!real && (
        <instancedMesh ref={mist} args={[undefined, undefined, 288]} frustumCulled={false}>
          <sphereGeometry args={[1, 10, 7]} />
          <meshStandardMaterial color="white" emissive="#8697ae" transparent opacity={0.66} />
        </instancedMesh>
      )}
    </>
  );
}
function Latitude() {
  const { t } = useLabState("t");
  const lat = convergence(t);
  return (
    <strong>
      {useT()("ITCZ {lat}°{hemisphere}", {
        lat: Math.abs(lat).toFixed(1),
        hemisphere: lat < 0 ? "S" : "N",
      })}
    </strong>
  );
}
export default function ThreeCell() {
  useLabTick(1 / 55);
  const tr = useT(),
    es = useLang() === "es";
  const { params, trueScale, setParam } = useLabState("params", "trueScale", "setParam");
  const [index, choose] = useStudyChoice("transect", 4),
    [focus, select] = useStudyChoice("focusCell", 3);
  const three = (params.three ?? 1) > 0.5;
  return (
    <>
      <ScienceStudio
        slug="three-cell"
        fitKey={index >= 0 ? "land" : "wind"}
        space
        lights={false}
        camera={[0, 0, 7]}
        scale={
          index >= 0
            ? es
              ? "Perfil esquemático · precipitación anual en mm"
              : "Schematic profile · annual rain in mm"
            : tr("The cells show average circulation. Their depth is exaggerated.")
        }
        trueScale={
          index >= 0 ? undefined : tr("The cells are 12 km deep. Wind arrows are enlarged.")
        }
      >
        <ambientLight intensity={1.15} />
        <directionalLight intensity={2.1} position={[-3, 4, 4]} />
        {index >= 0 ? (
          <group rotation-x={0.55}>
            <Route index={index} choose={choose} />
          </group>
        ) : (
          <>
            <group rotation-y={-1.3}>
              <BluePlanet r={R} cloud={0.21} />
            </group>
            <Winds three={three} focus={focus} real={trueScale} />
          </>
        )}
      </ScienceStudio>
      <ScienceReadout>
        <div className="flex flex-wrap justify-center items-center gap-1">
          {index < 0 && (
            <>
              <Latitude />
              <StudyButton
                aria-pressed={!three}
                onClick={() => {
                  setParam("three", +!three);
                  select(-1);
                }}
              >
                {tr("One cell")}
              </StudyButton>
              {three &&
                [tr("Hadley"), tr("Ferrel"), tr("Polar")].map((name, i) => (
                  <StudyButton
                    key={i}
                    aria-pressed={focus === i}
                    onClick={() => select(focus === i ? -1 : i)}
                  >
                    <span aria-hidden="true" style={{ color: "#" + colors[i].getHexString() }}>● </span>
                    {name}
                  </StudyButton>
                ))}
            </>
          )}
          <StudyButton aria-pressed={index >= 0} onClick={() => choose(index < 0 ? 0 : -1)}>
            {index < 0 ? tr("Cross North America at 45° N") : tr("Return to wind belts")}
          </StudyButton>
        </div>
        {index >= 0 ? (
          <Transect key={index} index={index} choose={choose} />
        ) : !three ? (
          tr(
            "Without rotation, this model shows one large circulation cell in each hemisphere, with rising tropical air and sinking polar air.",
          )
        ) : (
          (es
            ? [
                "Los alisios convergen en la franja nubosa. El aire asciende allí y desciende cerca de 30°.",
                "En superficie, los vientos del oeste soplan hacia los polos. Las borrascas mantienen esta circulación indirecta.",
                "El aire frío desciende en los polos y avanza hacia 60° como viento del este.",
                "Compara los vientos de superficie con los circuitos laterales. Reproduce un año para seguir la zona de convergencia.",
              ]
            : [
                "Trade winds converge at the rain belt. Air rises there and sinks near 30°.",
                "Near the surface, westerlies blow poleward. Weather systems sustain this indirect circulation.",
                "Cold air sinks at the poles and flows toward 60° as polar easterlies.",
                "Compare the surface arrows with the loops at the rim. Play a year to follow the moving convergence zone.",
              ])[focus < 0 ? 3 : focus]
        )}
      </ScienceReadout>
    </>
  );
}
