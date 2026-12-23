import { newYorkHour } from "@/lib/sky-lab";
import * as THREE from "three";
import { GuideLine as Line } from "@/labs/shared/guide-line";
import { EarthMesh, AxisLine, Graticule, Atmosphere } from "@/components/globe/earth";
import { StarMesh } from "@/components/globe/star";
import { useLabState } from "@/lib/store/lab-controls";
import { useLabTick } from "@/labs/tick";
import { ScienceStudio, ScienceReadout } from "../shared/science-kit";
import { Tag } from "../shared/kit";
import { latLonToXYZ } from "@/lib/geo";
import { msg, useT } from "@/lib/i18n";

/**
 * Sun to the left of the default camera, at right angles to the view, so the camera sees half
 * day and half night. Positive rotation about +Y turns Earth eastward; the near face therefore
 * moves left to right, carrying places from the lit half across the sunset terminator.
 */
const SUN = new THREE.Vector3(-1, 0, 0);
const CITY = { name: msg("New York"), lat: 40.7, lon: -74 };

/** Terminator: the great circle at right angles to the Sun direction (equinox geometry). */
const TERMINATOR = Array.from({ length: 161 }, (_, i): [number, number, number] => {
  const a = (i / 160) * Math.PI * 2;
  return [0, Math.cos(a) * 1.257, Math.sin(a) * 1.257];
});

const ZONES = Array.from({ length: 24 }, (_, i) =>
  Array.from({ length: 65 }, (_, j) => latLonToXYZ(-90 + (j / 64) * 180, i * 15, 1.255)),
);

// One solar hour between adjacent beads. The trail rotates with New York.
const trail = Array.from({ length: 49 }, (_, i) =>
  latLonToXYZ(CITY.lat, CITY.lon - 60 + i * 1.25, 1.27),
);
const sweep = Array.from({ length: 61 }, (_, i): [number, number, number] => {
  const a = ((i - 30) * Math.PI) / 180;
  return [1.38 * Math.sin(a), -0.21, 1.38 * Math.cos(a)];
});
export default function RotationScene() {
  const tr = useT();
  const { t, params } = useLabState("t", "params");
  useLabTick(1 / 28);
  // At t = 0 the 90°E meridian faces the Sun, so Greenwich is at 06:00 local solar time.
  const solar = newYorkHour(t),
    minutes = Math.round(solar * 60) % 1440,
    clock = `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`,
    // Equinox: the Sun is above the horizon from 06:00 to 18:00 local solar time everywhere.
    phase =
      Math.abs(solar - 6) < 0.1
        ? tr("sunrise")
        : Math.abs(solar - 18) < 0.1
          ? tr("sunset")
          : solar > 6 && solar < 18
            ? tr("day")
            : tr("night");
  return (
    <>
      <ScienceStudio
        slug="rotation"
        lights={false}
        space
        camera={[0, 1, 4.8]}
        scale={tr(
          "Earth turns east by 15° each solar hour. The Sun stays fixed. The dots are enlarged. The light boundary passes through both poles at the equinox",
        )}
        trueScale={tr(
          "At the equinox the light boundary crosses both poles. The meridians are 15° apart. Actual time zones follow local borders too",
        )}
      >
        {/* Sun direction marker: same direction as the shader's light, well outside Earth. */}
        <group position={SUN.clone().multiplyScalar(2.45).toArray()}>
          <StarMesh radius={0.17} />
          <Tag
            pos={[0, 0.38, 0]}
            text={tr("Sunlight")}
            note={tr(
              "The Sun is drawn much closer and smaller than reality. Its light arrives as almost parallel rays, lighting one half of Earth at a time.",
            )}
            occlude={false}
          />
        </group>
        <Atmosphere radius={1.3} />
        {[-0.43, 0, 0.43].map((y) => (
          <Line
            key={y}
            points={[
              [-2.14, y, 0],
              [-Math.sqrt(1.25 ** 2 - y * y), y, 0],
            ]}
            color="#ffca78"
            transparent
            opacity={0.58}
            lineWidth={1.15}
          />
        ))}
        <Line points={sweep} color="#78e6d9" lineWidth={1.6} />
        <mesh position={sweep[60]} rotation={[0, Math.PI / 6, -Math.PI / 2]}>
          <coneGeometry args={[0.038, 0.11, 16]} />
          <meshBasicMaterial color="#78e6d9" />
        </mesh>
        <group rotation={[0, t * Math.PI * 2, 0]}>
          <EarthMesh radius={1.25} sunDirection={SUN} />
          <Line points={trail} color="#65e6d2" lineWidth={2} />
          {[0, 12, 24, 36].map((i) => (
            <mesh key={i} position={trail[i]}>
              <sphereGeometry args={[0.017, 12, 10]} />
              <meshBasicMaterial color="#dafbf4" />
            </mesh>
          ))}
          <mesh position={latLonToXYZ(51.48, 0, 1.266)}>
            <sphereGeometry args={[0.032, 16, 12]} />
            <meshBasicMaterial color="#fff5d0" />
          </mesh>
          <AxisLine radius={1.48} tiltDeg={0} />
          <mesh position={latLonToXYZ(CITY.lat, CITY.lon, 1.265)}>
            <sphereGeometry args={[0.035, 16, 12]} />
            <meshBasicMaterial color="#3EE0C6" />
          </mesh>
          <Tag
            pos={latLonToXYZ(CITY.lat, CITY.lon, 1.4)}
            text={tr(CITY.name)}
            tone="glacier"
            note={tr(
              "Follow this marked city as Earth turns. It crosses the terminator into darkness at sunset and back into daylight at sunrise.",
            )}
          />
          {params.zones > 0.5 ? (
            ZONES.map((points, i) => (
              <Line
                key={i}
                points={points}
                color={i === 0 ? "#f1c994" : "#91a9ac"}
                lineWidth={i === 0 ? 2 : 1}
              />
            ))
          ) : (
            <Graticule radius={1.255} />
          )}
        </group>
        <Line points={TERMINATOR} color="#d9c397" lineWidth={1.25} />
        <Tag
          pos={[0, -0.62, 1.15]}
          text={tr("Terminator (sunset)")}
          short={tr("Terminator")}
          title={tr("Terminator")}
          note={tr(
            "Follow the green dot across this edge. On the near side it leaves daylight at sunset. On the far side it comes back into daylight at sunrise.",
          )}
          occlude={false}
        />
      </ScienceStudio>
      <ScienceReadout>
        {tr(
          "After {hours} hours Earth has turned {deg}°. In {city} the local solar time is {clock} ({phase}). Each small bead marks one hour of rotation.",
          {
            hours: (t * 24).toFixed(2),
            deg: (t * 360).toFixed(1),
            city: tr(CITY.name),
            clock,
            phase,
          },
        )}{" "}
        {params.zones > 0.5
          ? tr("Civil time zones may depart from these ideal meridians.")
          : tr("Day and night come from geometry, not time-zone boundaries.")}
      </ScienceReadout>
    </>
  );
}
