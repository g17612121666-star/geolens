import { StudyButton } from "../shared/study-button";
import { useLabState } from "@/lib/store/lab-controls";
import { useLabTick } from "../tick";
import { ScienceStudio, ScienceReadout, Arrow } from "../shared/science-kit";
import { ReconstructionGlobe, PlateLines } from "../shared/geo-globe";
import { Graticule, CityMarker } from "@/components/globe/earth";
import { latLonToXYZ } from "@/lib/geo";
import * as THREE from "three";
import { useState } from "react";
import { useT, useLang } from "@/lib/i18n";
import { Outcrop } from "./outcrop";
const sites = [
  [-30, -13.5, "Mid-Atlantic Ridge", "Dorsal mesoatlántica"],
  [-20, -71.8, "Peru–Chile Trench", "Fosa de Perú-Chile"],
  [35.8, -120.4, "San Andreas Fault", "Falla de San Andrés"],
  [19.4, -155.3, "Hawaiʻi", "Hawái"],
] as const;
export default function Plates() {
  const [grid, setGrid] = useState(false),
    [motions, setMotions] = useState(true),
    [boundaries, setBoundaries] = useState(true);
  const { params, setParam, t, setT, playing, toggle } = useLabState(
    "params",
    "setParam",
    "t",
    "setT",
    "playing",
    "toggle",
  );
  useLabTick(1 / 16);
  const sea = params.hideSea !== 1;
  const age = params.ageMa ?? 0,
    kind = Math.round(params.boundary ?? 0),
    hotspot = params.hotspot > 0.5,
    section = params.section > 0.5;
  const tr = useT(),
    es = useLang() === "es",
    site = sites[hotspot ? 3 : kind];
  const paired = age < 5 && !section && !hotspot;
  const rotation = new THREE.Quaternion().setFromEuler(
    new THREE.Euler(
      THREE.MathUtils.degToRad((age >= 5 ? 0 : site[0]) - 28),
      THREE.MathUtils.degToRad(-180 - (age >= 5 ? 0 : site[1])),
      0,
      "XYZ",
    ),
  );
  return (
    <>
      <ScienceStudio
        slug="plate-boundaries"
        camera={[0.45, 4.35, 8]}
        scale={
          age >= 5 && !section
            ? tr(
                "Globe to scale · boundaries from Bird PB2002 · reconstructed coastlines from GPlates",
              )
            : tr("Schematic cross-section · arrows show relative motion")
        }
        trueScale={tr("Schematic cross-section · no measured length or speed scale")}
      >
        {!section && (
          <group position-x={paired ? -1.84 : 0} scale={paired ? 1 : 1.06} quaternion={rotation}>
            <ReconstructionGlobe age={age} />
            {grid && <Graticule radius={1.255} />}
            {age < 5 && (
              <>
                {boundaries && <PlateLines />}
                {motions && <PlateMotion />}
                <CityMarker lat={site[0]} lon={site[1]} radius={1.285} color="#ffcb45" />
              </>
            )}
          </group>
        )}
        {(section || paired) && (
          <group scale={paired ? 0.57 : 1} position={paired ? [1.37, 0.42, 0] : [0, 0, 0]}>
            <Outcrop t={t} kind={kind} water={sea} />
          </group>
        )}
      </ScienceStudio>
      <ScienceReadout>
        <div className="flex flex-wrap gap-1 mb-1">
          {!section && (
            <>
              <StudyButton aria-pressed={grid} onClick={() => setGrid(!grid)}>
                {tr("Coordinate grid")}
              </StudyButton>
              {age < 5 && (
                <>
                  <StudyButton aria-pressed={boundaries} onClick={() => setBoundaries(!boundaries)}>
                    {tr("Plate boundaries")}
                  </StudyButton>
                  <StudyButton aria-pressed={motions} onClick={() => setMotions(!motions)}>
                    {tr("Motion arrows")}
                  </StudyButton>
                </>
              )}
            </>
          )}
          {section && (
            <StudyButton onClick={() => setParam("section", 0)}>{tr("Back to globe")}</StudyButton>
          )}
          {(age < 5 || section) &&
            [tr("Ridge section"), tr("Trench section"), tr("Transform section")].map((label, i) => (
              <StudyButton
                key={label}
                aria-pressed={section && kind === i}
                onClick={() => {
                  setParam("boundary", i);
                  setParam("section", 1);
                  setParam("hotspot", 0);
                }}
              >
                {label}
              </StudyButton>
            ))}
        </div>
        {(section || paired) && (
          <div className="flex gap-2 items-center mb-1 flex-wrap">
            <StudyButton aria-pressed={playing} onClick={toggle}>
              {es ? (playing ? "Pausa" : "Animar") : playing ? "Pause motion" : "Animate"}
            </StudyButton>
            <input
              aria-label={es ? "Movimiento relativo" : "Relative motion"}
              type="range"
              min={0}
              max={1}
              step={0.005}
              value={t}
              onChange={(e) => setT(Number(e.target.value))}
            />
            {kind === 1 && (
              <StudyButton aria-pressed={sea} onClick={() => setParam("hideSea", +sea)}>
                {es ? "Agua" : "Water"}
              </StudyButton>
            )}
          </div>
        )}
        {(section || age < 5) && <strong>{(section ? sites[kind] : site)[es ? 3 : 2]} · </strong>}
        {section || paired
          ? [
              tr("The plates separate, allowing new oceanic crust to form at the ridge."),
              tr("An oceanic plate descends beneath another plate at this convergent boundary."),
              tr("The plates slide past one another along a transform boundary."),
            ][kind]
          : age >= 5
            ? tr(
                "Continental positions {age} million years ago. Move toward the present to compare how the continents have shifted.",
                { age: Math.round(age / 10) * 10 },
              )
            : tr("Hawaiʻi hotspot")}
        <br />
        {age >= 5 && !section
          ? tr(
              "The reconstruction moves today’s coastlines back in time. Past sea levels would have shifted the actual shoreline.",
            )
          : es
            ? "El punto dorado localiza el ejemplo. Las flechas del globo muestran el movimiento respecto de puntos calientes y las amarillas el movimiento relativo en el corte idealizado."
            : "The gold point locates the example. Globe arrows show motion relative to hotspots. Yellow arrows track relative motion in the idealized section."}
      </ScienceReadout>
    </>
  );
}
const MOTIONS: { lat: number; lon: number; bearing: number; name: string }[] = [
  { lat: 18, lon: -150, bearing: 300, name: "Pacific" },
  { lat: -12, lon: -95, bearing: 82, name: "Nazca" },
  { lat: -12, lon: -48, bearing: 265, name: "South American" },
  { lat: 2, lon: 18, bearing: 55, name: "African" },
  { lat: 22, lon: 78, bearing: 20, name: "Indian" },
  { lat: -25, lon: 133, bearing: 15, name: "Australian" },
  { lat: 42, lon: -98, bearing: 245, name: "North American" },
  { lat: 52, lon: 70, bearing: 80, name: "Eurasian" },
];

function PlateMotion() {
  return (
    <>
      {MOTIONS.map((m) => {
        const r = 1.262,
          p = new THREE.Vector3(...latLonToXYZ(m.lat, m.lon, r)),
          up = p.clone().normalize(),
          north = new THREE.Vector3(0, 1, 0).projectOnPlane(up).normalize(),
          east = new THREE.Vector3().crossVectors(north, up).normalize(),
          b = (m.bearing * Math.PI) / 180,
          dir = north
            .multiplyScalar(Math.cos(b))
            .add(east.multiplyScalar(Math.sin(b)))
            .normalize();
        const from = p.clone().addScaledVector(dir, -0.2).addScaledVector(up, 0.01),
          to = p.clone().addScaledVector(dir, 0.2).addScaledVector(up, 0.01);
        return (
          <Arrow
            key={m.name}
            from={from.toArray() as [number, number, number]}
            to={to.toArray() as [number, number, number]}
            color="#fff6e4"
            width={1.8}
          />
        );
      })}
    </>
  );
}
