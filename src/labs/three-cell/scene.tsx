import { useStudyChoice } from "../shared/use-study-choice";
import { InstancedMesh, Object3D, Quaternion, Vector3 } from "three";
import { Route, Transect } from "./transect";
import { StudyButton } from "../shared/study-button";
import { useRef, useLayoutEffect } from "react";
import { GuideLine as Line } from "@/labs/shared/guide-line";
import { EarthMesh, Graticule } from "@/components/globe/earth";
import { latLonToXYZ } from "@/lib/geo";
import { circulationCell } from "@/lib/circulation-science";
import { useLabState } from "@/lib/store/lab-controls";
import { useLabTick } from "@/labs/tick";
import { ScienceStudio, ScienceReadout } from "../shared/science-kit";
import { Tag } from "../shared/kit";
import { msg, useT } from "@/lib/i18n";
function CondensationBelt({ latitude, radius }: { latitude: number; radius: number }) {
  const ref = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    if (!ref.current) return;
    const dummy = new Object3D();
    for (let i = 0; i < 420; i++) {
      const lat = latitude + 2.5 * Math.sin(i * 19.37),
        lon = (i * 2.399 * 180) / Math.PI;
      dummy.position.set(
        ...latLonToXYZ(lat, lon, radius + 0.014 + Math.sin(i * 7.17) ** 2 * 0.012),
      );
      dummy.scale.set(0.026, 0.014, 0.023);
      dummy.rotation.set(i * 0.8, i * 0.31, 0);
      dummy.updateMatrix();
      ref.current.setMatrixAt(i, dummy.matrix);
    }
    ref.current.instanceMatrix.needsUpdate = true;
    ref.current.computeBoundingSphere();
  }, [latitude, radius]);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, 420]}>
      <sphereGeometry args={[1, 10, 6]} />
      <meshBasicMaterial color="#d4e5e6" transparent opacity={0.43} depthWrite={false} />
    </instancedMesh>
  );
}
/** A cone on a cell path pointing along the flow, large enough to read the direction. */
function FlowCone({
  at,
  next,
  color,
}: {
  at: [number, number, number];
  next: [number, number, number];
  color: string;
}) {
  const a = new Vector3(...at),
    d = new Vector3(...next).sub(a).normalize(),
    q = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), d);
  return (
    <mesh position={a} quaternion={q}>
      <coneGeometry args={[0.045, 0.12, 16]} />
      <meshBasicMaterial color={color} />
    </mesh>
  );
}
/** Unlit surface-wind arrow so its color matches the legend on the night side too. */
function WindArrow({
  from,
  to,
  color,
}: {
  from: [number, number, number];
  to: [number, number, number];
  color: string;
}) {
  const a = new Vector3(...from),
    v = new Vector3(...to).sub(a),
    length = v.length(),
    q = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), v.normalize()),
    head = 0.13;
  return (
    <group position={a} quaternion={q}>
      <mesh position={[0, (length - head) / 2, 0]}>
        <cylinderGeometry args={[0.011, 0.011, length - head, 8]} />
        <meshBasicMaterial color={color} />
      </mesh>
      <mesh position={[0, length - head / 2, 0]}>
        <coneGeometry args={[0.04, head, 16]} />
        <meshBasicMaterial color={color} />
      </mesh>
    </group>
  );
}
/** Surface wind belts of the idealized three-cell model, labeled on the side facing the viewer. */
const WIND_BELTS = [
  {
    lat: 15,
    lon: 25,
    text: msg("Trade winds"),
    short: msg("Trades"),
    tone: "sandstone",
    note: msg(
      "Air returning toward the equator in the Hadley cell is turned west by Earth's rotation, giving the steady northeast trade winds (southeast trades south of the equator).",
    ),
  },
  {
    lat: 45,
    lon: 25,
    text: msg("Westerlies"),
    short: msg("Westerlies"),
    tone: "glacier",
    note: msg(
      "Surface air in the midlatitudes flows poleward and is turned east by Earth's rotation. These westerlies steer most US weather systems from west to east.",
    ),
  },
  {
    lat: 68,
    lon: 40,
    text: msg("Polar easterlies"),
    short: msg("Easterlies"),
    tone: "sandstone",
    note: msg(
      "Cold air spreading away from the polar high is turned west by Earth's rotation. These winds are weaker and less steady than the trades.",
    ),
  },
] as const;

/** Pressure belts where the model cells meet the surface; the high sits over the Sahara. */
const PRESSURE_BELTS = [
  {
    lat: 30,
    lon: 0,
    text: msg("High · 30°"),
    title: msg("Subtropical high"),
    short: msg("H"),
    tone: "glacier",
    note: msg(
      "Subtropical high: air sinking where the Hadley and Ferrel cells meet warms and dries as it descends. Many of the world's hot deserts lie near 30°, such as the Sonoran and the Sahara.",
    ),
  },
  {
    lat: 60,
    lon: -35,
    text: msg("Low · 60°"),
    title: msg("Subpolar low"),
    short: msg("L"),
    tone: "magma",
    note: msg(
      "Subpolar low: air rising where cold polar air meets milder midlatitude air brings clouds, storms and frequent rain near 60°.",
    ),
  },
] as const;

export default function ThreeCell() {
  const tr = useT();
  const { params, t, trueScale } = useLabState("params", "t", "trueScale");
  useLabTick(1 / 55);
  const [index, choose] = useStudyChoice("transect", 4);
  const three = (params.three ?? 1) > 0.5,
    itcz = 10 * Math.sin((t - 0.218) * Math.PI * 2),
    radius = 1.5,
    height = trueScale ? (radius * 12000) / 6371000 : 0.34;
  const bands = three
    ? [
        { name: msg("Hadley"), a: itcz, b: 30, direct: true, color: "#dbb986" },
        { name: msg("Ferrel"), a: 30, b: 60, direct: false, color: "#94c6c5" },
        { name: msg("Polar"), a: 60, b: 89, direct: true, color: "#d7e4e3" },
      ]
    : [{ name: msg("One cell"), a: itcz, b: 89, direct: true, color: "#dbb986" }];
  return (
    <>
      <ScienceStudio
        slug="three-cell"
        camera={[0, 1, 5.5]}
        lights={false}
        scale={tr("Cell depth enlarged · average circulation, not individual weather systems")}
        trueScale={tr("Cell depth 12 km, Earth radius 6371 km · wind arrows enlarged")}
      >
        <group rotation={index >= 0 ? [0.59, Math.PI + 1.73, 0] : [0, Math.PI, 0]}>
          <EarthMesh radius={radius} lighting="viewer" />
          <Graticule radius={radius * 1.003} />
          {index >= 0 ? (
            <Route index={index} />
          ) : (
            <>
              {!trueScale && <CondensationBelt latitude={itcz} radius={radius} />}
              <Line
                points={Array.from({ length: 181 }, (_, i) =>
                  latLonToXYZ(itcz, -180 + i * 2, radius * 1.009),
                )}
                color="#dfab77"
                lineWidth={3}
              />
              {[-1, 1].flatMap((hemisphere) =>
                bands.map((band, k) => {
                  const selected = three && hemisphere === 1 && params.focusCell === k;
                  const color = selected ? "#ffcc63" : band.color;
                  const inner = k === 0 ? itcz : band.a * hemisphere,
                    outer = band.b * hemisphere,
                    lon = -80;
                  const point = (u: number) => {
                    const c = circulationCell(inner, outer, u, band.direct);
                    return latLonToXYZ(c.latitude, lon, radius * 1.004 + height * c.heightFraction);
                  };
                  return (
                    <group key={`${hemisphere}-${band.name}`}>
                      <Line
                        points={Array.from({ length: 129 }, (_, i) => point(i / 128))}
                        color={color}
                        lineWidth={selected ? 4 : 2}
                      />
                      {[0, 0.25, 0.5, 0.75].map((u) => (
                        <FlowCone key={u} at={point(u)} next={point(u + 0.01)} color={color} />
                      ))}
                      {[0, 0.33, 0.66].map((n) => (
                        <mesh key={n} position={point((t * 10 + n) % 1)}>
                          <sphereGeometry args={[0.025, 12, 8]} />
                          <meshBasicMaterial color={color} />
                        </mesh>
                      ))}
                    </group>
                  );
                }),
              )}
              {three &&
                [5, 45].flatMap((lon0) =>
                  [-75, -45, -15, 15, 45, 75].map((lat) => {
                    const eastward = Math.abs(lat) > 30 && Math.abs(lat) < 60,
                      poleward = eastward ? Math.sign(lat) : -Math.sign(lat),
                      from = latLonToXYZ(lat, lon0, radius * 1.03),
                      to = latLonToXYZ(
                        lat + poleward * 7,
                        lon0 + (eastward ? 18 : -18),
                        radius * 1.03,
                      );
                    return (
                      <WindArrow
                        key={`${lon0}-${lat}`}
                        from={from}
                        to={to}
                        color={eastward ? "#94c6c5" : "#dbb986"}
                      />
                    );
                  }),
                )}
              {three &&
                WIND_BELTS.map((w) => (
                  <Tag
                    key={w.text}
                    pos={latLonToXYZ(w.lat, w.lon, radius * 1.07)}
                    text={tr(w.text)}
                    short={tr(w.short)}
                    tone={w.tone}
                    note={tr(w.note)}
                    priority={1}
                  />
                ))}
              {three &&
                PRESSURE_BELTS.map((p) => (
                  <Tag
                    key={p.text}
                    pos={latLonToXYZ(p.lat, p.lon, radius * 1.03)}
                    text={tr(p.text)}
                    title={tr(p.title)}
                    short={tr(p.short)}
                    tone={p.tone}
                    note={tr(p.note)}
                    priority={1}
                  />
                ))}
              {bands.map((b, i) => {
                const inner = i === 0 ? itcz : b.a,
                  mid = (inner + b.b) / 2;
                return (
                  <Tag
                    key={b.name}
                    pos={latLonToXYZ(mid, -80, radius * 1.004 + height * 0.5)}
                    text={tr(b.name)}
                    priority={2}
                    note={
                      b.name === "Ferrel"
                        ? tr(
                            "The Ferrel cell is an average, ‘indirect’ circulation kept going mainly by heat and momentum carried by midlatitude weather systems. Real air follows those systems, not a neat permanent loop.",
                          )
                        : tr(
                            "{cell}: air rises at the lower-latitude end, flows poleward aloft, sinks farther poleward and returns toward the equator near the surface. Real boundaries vary.",
                            { cell: tr(b.name) },
                          )
                    }
                    occlude={false}
                  />
                );
              })}
            </>
          )}{" "}
        </group>
        {index < 0 && (
          <Tag
            pos={[2.1, Math.sin((itcz * Math.PI) / 180) * radius + 0.1, 0]}
            text={tr("ITCZ {lat}°{hemisphere}", {
              lat: Math.abs(itcz).toFixed(1),
              hemisphere: itcz < 0 ? tr("S") : tr("N"),
            })}
            priority={2}
            note={tr(
              "The model moves the ITCZ 10° either side of the equator each year. The real ITCZ varies with longitude, land, ocean and season; it does not simply follow the overhead Sun.",
            )}
            occlude={false}
          />
        )}
      </ScienceStudio>
      <ScienceReadout>
        <StudyButton aria-pressed={index >= 0} onClick={() => choose(index < 0 ? 0 : -1)}>
          {index < 0 ? tr("Cross North America at 45° N") : tr("Return to wind belts")}
        </StudyButton>{" "}
        {index >= 0 ? (
          <Transect index={index} choose={choose} />
        ) : (
          <>
            {three
              ? tr(
                  "Hadley and Polar cells are driven by rising warm air and sinking cold air; the Ferrel cell is sustained by heat and momentum transferred by weather systems.",
                )
              : tr(
                  "Without rotation, this model shows one large circulation cell in each hemisphere, with rising tropical air and sinking polar air.",
                )}{" "}
          </>
        )}
        <br />
        {index >= 0
          ? tr(
              "The route follows 45° N. Each bar represents a model landscape, with land use left out.",
            )
          : three
            ? tr(
                "Gold: trade winds and polar easterlies · blue: midlatitude westerlies. Sinking air near 30° builds the subtropical highs, where many deserts lie, from the Sonoran to the Sahara; rising air at the ITCZ and near 60° brings frequent rain.",
              ) + " "
            : ""}
        {index < 0 &&
          tr(
            "The enlarged cloud belt marks the model ITCZ; it is not observed cloud. It is hidden at Physical scale.",
          )}
      </ScienceReadout>
    </>
  );
}
