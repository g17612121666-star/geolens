import { StudyButton } from "../shared/study-button";
import { useState } from "react";
import { Line } from "@react-three/drei";
import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { useLabState } from "@/lib/store/lab-controls";
import { ReconstructionGlobe } from "../shared/geo-globe";
import { ScienceStudio, ScienceReadout } from "../shared/science-kit";
import { Graticule } from "@/components/globe/earth";
import { latLonToXYZ } from "@/lib/geo";
import { Tag } from "../shared/kit";
import FOSSILS from "./fossil-sites.json";
import CONTINENTS from "./continent-labels.json";
import { useT } from "@/lib/i18n";

const TAXON_COLOUR: Record<string, string> = {
  mesosaurus: "#5fe3d0",
  glossopteris: "#a6dc6a",
  lystrosaurus: "#f3b25a",
  cynognathus: "#f3868c",
};

const BASE = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI, 0));
const AFRICA = CONTINENTS.continents.find((c) => c.name === "Africa")!;

function siteIndex(age: number) {
  return Math.max(0, FOSSILS.ages.indexOf(Math.max(0, Math.min(250, Math.round(age / 10) * 10))));
}

/**
 * Turns the globe so Africa, at the heart of Pangaea, faces the viewer at every age: South
 * America, India and Antarctica stay in view as they part from it, and so do the fossil sites.
 */
function FacingGlobe({ age, children }: { age: number; children: React.ReactNode }) {
  const group = useRef<THREE.Group>(null);
  const { camera, invalidate } = useThree();
  const target = useMemo(() => new THREE.Quaternion(), []);
  // The first view opens already facing the fit; later age changes turn the globe smoothly.
  const placed = useRef(false);
  useEffect(() => {
    const [lat, lon] = AFRICA.positions[siteIndex(age)];
    // Spin about the polar axis, then tilt toward the viewer, so north never rolls sideways.
    const local = new THREE.Vector3(...latLonToXYZ(lat, lon, 1)).normalize().applyQuaternion(BASE);
    const view = camera.position.clone().normalize();
    const yaw = new THREE.Quaternion().setFromAxisAngle(
      new THREE.Vector3(0, 1, 0),
      Math.atan2(view.x, view.z) - Math.atan2(local.x, local.z),
    );
    const turned = local.clone().applyQuaternion(yaw);
    const pitch = new THREE.Quaternion().setFromUnitVectors(turned, view);
    target.copy(pitch.multiply(yaw).multiply(BASE));
    if (!placed.current && group.current) {
      group.current.quaternion.copy(target);
      placed.current = true;
    }
    invalidate();
  }, [age, camera, target, invalidate]);
  useFrame((_, dt) => {
    const g = group.current;
    if (!g || g.quaternion.angleTo(target) < 0.001) return;
    g.quaternion.rotateTowards(
      target,
      Math.max(0.02, g.quaternion.angleTo(target) * Math.min(1, dt * 4)),
    );
    invalidate();
  });
  return (
    <group ref={group} quaternion={BASE}>
      {children}
    </group>
  );
}

/** Representative fossil localities, rotated with the same plate model as the coastlines. */
function FossilSites({ age }: { age: number }) {
  const index = siteIndex(age);
  return (
    <group>
      {FOSSILS.taxa.flatMap((taxon) =>
        taxon.sites.map((site) => {
          const [lat, lon] = site.positions[index];
          const color = TAXON_COLOUR[taxon.key];
          return (
            <group key={`${taxon.key}-${site.label}`} position={latLonToXYZ(lat, lon, 1.262)}>
              <mesh>
                <sphereGeometry args={[0.026, 20, 14]} />
                <meshBasicMaterial color={color} toneMapped={false} />
              </mesh>
              <mesh>
                <sphereGeometry args={[0.045, 20, 14]} />
                <meshBasicMaterial
                  color={color}
                  transparent
                  opacity={0.28}
                  depthWrite={false}
                  toneMapped={false}
                />
              </mesh>
            </group>
          );
        }),
      )}
    </group>
  );
}
/** Continent names at each snapshot, rotated with the same plate model as the coastlines. */
function ContinentLabels({ age }: { age: number }) {
  const tr = useT();
  const index = siteIndex(age),
    when = index ? tr("{n} million years ago", { n: FOSSILS.ages[index] }) : tr("today");
  return (
    <>
      {CONTINENTS.continents.map((c) => {
        const [lat, lon] = c.positions[index];
        return (
          <Tag
            key={c.name}
            pos={latLonToXYZ(lat, lon, 1.3)}
            text={tr(c.name)}
            short={tr(c.short)}
            note={tr(
              "{continent} {when}. The label rides on the same plate as the reconstructed coastline, so it marks the same rocks at every step.",
              { continent: tr(c.name), when },
            )}
          />
        );
      })}
    </>
  );
}

const sites = FOSSILS.taxa.find((t) => t.key === "mesosaurus")!.sites;
function pairAt(ma: number) {
  return [0, 2].map(
    (i) =>
      new THREE.Vector3(...latLonToXYZ(...(sites[i].positions[siteIndex(ma)] as [number, number]))),
  );
}

function separationKm(ma: number) {
  const [from, to] = pairAt(ma);
  return Math.round(from.angleTo(to) * 6371);
}

export default function ContinentalDrift() {
  const tr = useT();
  const [pair, setPair] = useState(false);
  const { params, setParam } = useLabState("params", "setParam"),
    age = params.ageMa ?? 200;
  const [a, b] = pairAt(age);
  const distance = a.angleTo(b) * 6371;
  const showPair = pair && params.fossils > 0.5;

  return (
    <>
      <ScienceStudio
        slug="continental-drift"
        scale={tr(
          "GPlates MULLER2019 · 10 Ma snapshots · modern coastlines moved back in time · land relief and colors illustrative",
        )}
        trueScale={tr("Globe to scale · positions shown only at reconstructed 10 Ma steps")}
        camera={[2.8, 1.2, 3.8]}
      >
        <FacingGlobe age={age}>
          <ReconstructionGlobe age={age} />
          <Graticule radius={1.255} />
          <ContinentLabels age={age} />
          {params.fossils > 0.5 && <FossilSites age={age} />}
          {showPair && (
            <>
              <Line
                points={Array.from({ length: 65 }, (_, i) =>
                  a
                    .clone()
                    .lerp(b, i / 64)
                    .setLength(1.282)
                    .toArray(),
                )}
                color="#ffda84"
                lineWidth={2.6}
              />
              {[a, b].map((p, i) => (
                <mesh key={i} position={p.clone().setLength(1.282)}>
                  <sphereGeometry args={[0.038, 18, 12]} />
                  <meshBasicMaterial color="#ffda84" />
                </mesh>
              ))}
            </>
          )}
        </FacingGlobe>
      </ScienceStudio>
      <ScienceReadout>
        <div className="mb-1 flex items-center justify-center gap-2 flex-wrap">
          <StudyButton
            aria-pressed={showPair}
            onClick={() => {
              if (!showPair) setParam("fossils", 1);
              setPair(!showPair);
            }}
          >
            {tr("Compare Mesosaurus sites")}
          </StudyButton>
          {showPair &&
            tr("Brazil to Namibia, about {km} km between sites.", { km: Math.round(distance) })}
        </div>
        <div className="pointer-events-auto mb-2 flex flex-wrap justify-center gap-1">
          {[
            { ma: 0, label: tr("Today") },
            { ma: 70, label: tr("70 Ma · Late Cretaceous") },
            { ma: 120, label: tr("120 Ma · South Atlantic opens") },
            { ma: 200, label: tr("200 Ma · break-up") },
            { ma: 250, label: tr("250 Ma · Pangaea") },
          ].map((step) => (
            <button
              key={step.ma}
              type="button"
              aria-pressed={Math.round(age / 10) * 10 === step.ma}
              onClick={() => setParam("ageMa", step.ma)}
              className={`min-h-11 rounded-lg border px-2 text-xs ${Math.round(age / 10) * 10 === step.ma ? "border-glacier text-chalk" : "border-white/10 text-mist"}`}
            >
              {step.label}
              {showPair && (
                <span className="block font-mono text-glacier">{separationKm(step.ma)} km</span>
              )}
            </button>
          ))}
        </div>
        <p>
          {Math.round(age / 10) * 10 === 0
            ? tr("Present-day continental positions.")
            : tr("Reconstructed continental positions {age} million years ago.", {
                age: Math.round(age / 10) * 10,
              })}
        </p>
        {params.fossils > 0.5 ? (
          <>
            <ul className="mt-2 flex flex-wrap justify-center gap-x-4 gap-y-1">
              {FOSSILS.taxa.map((taxon) => (
                <li key={taxon.key} className="flex items-center gap-1.5">
                  <span
                    aria-hidden
                    className="inline-block size-2.5 rounded-full"
                    style={{ background: TAXON_COLOUR[taxon.key] }}
                  />
                  <span className="text-chalk">{taxon.name}</span>
                  <span className="hidden text-mist sm:inline">{tr(taxon.kind)}</span>
                </li>
              ))}
            </ul>
            <p className="mt-2">
              {tr(
                "Dots: fossil sites, moved with their plates. At 250 Ma the Mesosaurus sites of Brazil and Namibia sit side by side.",
              )}
            </p>
          </>
        ) : (
          <p className="mt-2">
            {tr(
              "Move toward 200–250 million years ago to examine Pangaea, then turn on Fossil evidence and rotate the globe to compare where the same fossils occur.",
            )}
          </p>
        )}{" "}
        <br />
        {tr(
          "The reconstruction moves modern coastlines; ancient shorelines also changed with sea level and landscape development.",
        )}
      </ScienceReadout>
    </>
  );
}
