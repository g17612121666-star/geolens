import { StudyButton } from "../shared/study-button";
import { useMemo } from "react";
import { useLabState } from "@/lib/store/lab-controls";
import { useLabTick } from "@/labs/tick";
import {
  HIGH_CENTER_HPA,
  LOW_CENTER_HPA,
  frontLines,
  isobarRadius,
} from "@/lib/pressure-system-science";
import { ScienceStudio, ScienceReadout } from "../shared/science-kit";
import { useT, useLang } from "@/lib/i18n";

const LOW_LEVELS = [984, 992, 1000, 1008, 1016],
  HIGH_LEVELS = [1032, 1028, 1024];
import { useState, useEffect } from "react";
import * as T from "three";
import {
  surfacePressure,
  streamline,
  cloudPattern,
  contourSegments,
} from "@/lib/pressure-system-science";
import { Billows, Current, type Puff } from "../shared/weather-flow";
import { Drift } from "../shared/relief";
import { landscapeRandom as r } from "../shared/landscape-noise";
import type { XYZ } from "../shared/relief-geometry";
type System = { high: boolean; south: boolean };
function chart(high: boolean, south: boolean) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1360;
  const c = canvas.getContext("2d")!;
  c.translate(680, 680);
  c.scale(200, 200);
  const field = (x: number, z: number) => surfacePressure(x, z, high, south);
  const a = new T.Color(high ? "#914222" : "#142456"),
    b = new T.Color(high ? "#db9a42" : "#087d8c"),
    color = new T.Color();
  for (let i = -170; i < 170; i++)
    for (let j = -170; j < 170; j++) {
      const x = i / 50,
        z = j / 50,
        q = high ? (1036 - field(x, z)) / 17 : (field(x, z) - 976) / 45;
      c.fillStyle = color
        .copy(a)
        .lerp(b, T.MathUtils.clamp(0.45 * q + (0.55 * Math.floor(q * 14)) / 14, 0, 1))
        .getStyle();
      c.fillRect(x, z, 0.021, 0.021);
    }
  c.strokeStyle = "#ffffff21";
  c.lineWidth = 0.007;
  for (let i = -3; i <= 3; i++) {
    c.beginPath();
    c.moveTo(i, -3.4);
    c.lineTo(i, 3.4);
    c.moveTo(-3.4, i);
    c.lineTo(3.4, i);
    c.stroke();
  }
  c.lineWidth = 0.013;
  c.strokeStyle = "#ffffffa8";
  c.textAlign = "center";
  c.textBaseline = "middle";
  for (const level of high ? HIGH_LEVELS : LOW_LEVELS) {
    c.beginPath();
    const segments = contourSegments(field, level);
    for (let i = 0; i < segments.length; i += 4) {
      const [x, z, u, v] = segments.slice(i, i + 4);
      c.moveTo(x, z);
      c.lineTo(u, v);
    }
    c.stroke();
    const angle = south ? 2.7 : -2.7,
      rad = isobarRadius(level, angle, high, south);
    if (rad) {
      const x = rad * Math.cos(angle),
        z = -rad * Math.sin(angle);
      c.fillStyle = "#122b44";
      c.fillRect(x - 0.21, z - 0.094, 0.42, 0.19);
      c.fillStyle = "#ffffff";
      c.font = ".14px sans-serif";
      c.fillText(String(level), x, z);
    }
  }
  if (!high) {
    const { cold, warm, warmSector } = frontLines(south);
    for (const line of [cold, warm]) {
      c.fillStyle = c.strokeStyle = line === cold ? "#58baff" : "#ff664f";
      c.lineWidth = 0.052;
      c.beginPath();
      let length = 0,
        next = 0.48;
      for (let i = 1; i < line.length; i++) {
        const [x, z] = line[i - 1],
          [u, v] = line[i],
          dx = u - x,
          dz = v - z,
          len = Math.hypot(dx, dz);
        c.moveTo(x, z);
        c.lineTo(u, v);
        c.stroke();
        c.beginPath();
        while (next < length + len) {
          const f = (next - length) / len;
          c.save();
          c.translate(x + dx * f, z + dz * f);
          c.rotate(Math.atan2(dz, dx));
          const toward = dx * (warmSector[1] - z) - dz * (warmSector[0] - x) > 0;
          if (toward !== (line === cold)) c.scale(1, -1);
          if (line === cold) {
            c.moveTo(-0.11, 0);
            c.lineTo(0, 0.17);
            c.lineTo(0.11, 0);
          } else c.arc(0, 0, 0.12, 0, Math.PI);
          c.fill();
          c.beginPath();
          c.restore();
          next += 0.41;
        }
        length += len;
      }
    }
  }
  c.fillStyle = "#ffffff";
  c.font = "bold .4px sans-serif";
  c.fillText(high ? "H" : "L", 0, 0);
  c.font = ".15px sans-serif";
  c.fillText((high ? HIGH_CENTER_HPA : LOW_CENTER_HPA) + " hPa", 0, 0.29);
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}
function Synoptic({ high, south, clouds, scale }: { clouds: boolean; scale: number } & System) {
  const map = useMemo(() => chart(high, south), [high, south]);
  useEffect(() => () => map.dispose(), [map]);
  const { puffs, paths } = useMemo(() => {
    const puffs: Puff[] = [];
    for (let i = 0; i < 1100; i++) {
      const x = (r(i) - 0.5) * 6.4,
        z = (r(i + 2048) - 0.5) * 6.4 * (south ? -1 : 1);
      const { cover, top, rain } = cloudPattern(x, z, high, south);
      if (r(i + 3411) > cover ** 2 * (high ? 0.28 : 0.85) || Math.hypot(x, z) < 0.62) continue;
      const h = 0.034 + top * 0.17;
      for (let j = 0; j < 4; j++) {
        const b = r(i + j * 1056),
          a = j * 2.4;
        puffs.push([
          x + 0.133 * Math.cos(a),
          0.137 + h + b * top * 0.22,
          z + 0.13 * Math.sin(a),
          0.084 + 0.084 * b,
          h * 0.81,
          0.124,
          0.35 + 0.45 * b - 0.25 * rain,
        ]);
      }
      puffs.push([
        x,
        0.154 + h + 0.22 * top * r(i + 45),
        z,
        0.095 + 0.13 * top,
        h,
        0.125 + 0.1 * top,
        0.73 - 0.58 * rain,
      ]);
    }
    const paths = [0, 1, 2, 3].map((i) => {
      const a = (i * Math.PI) / 2,
        rad = high ? 0.53 : 3.11;
      const path: XYZ[] = [];
      for (const [x, z] of streamline([rad * Math.cos(a), rad * Math.sin(a)], high, south)) {
        if (!high && Math.hypot(x, z) < 0.48) break;
        path.push([x, 0.058, z]);
      }
      return path;
    });
    return { puffs, paths };
  }, [high, south]);
  return (
    <group>
      <mesh position-y={-0.064}>
        <boxGeometry args={[6.81, 0.12, 6.81]} />
        <meshStandardMaterial color="#22384a" />
      </mesh>
      <mesh rotation-x={-Math.PI / 2}>
        <planeGeometry args={[6.8, 6.8]} />
        <meshBasicMaterial map={map} toneMapped={false} />
      </mesh>
      {paths.map((points, i) => (
        <Current
          key={i}
          points={points}
          count={5}
          size={0.089}
          pace={high ? 0.67 : 1.43}
          color={high ? "#143859" : "#ffdf54"}
        />
      ))}
      <Drift path={paths[0]} count={1} pace={1} radius={0.092} />
      <group scale-y={scale}>
        {clouds && <Billows puffs={puffs} />}
        {[-1, 1].map((d) => (
          <Current
            key={d}
            points={(high ? [1, 0.68, 0.32, 0.07] : [0.07, 0.32, 0.68, 1]).map((y) => [
              d * (0.29 + 0.19 * y * y),
              y,
              0,
            ])}
            color={high ? "#61edff" : "#ff9d29"}
            count={2}
            size={0.074}
          />
        ))}
      </group>
    </group>
  );
}
export default function PressureCentres() {
  const tr = useT();
  const { params, setParam, setT } = useLabState("params", "setParam", "setT");
  useLabTick(1 / 30);
  const high = params.anti > 0.5,
    south = params.sh > 0.5;
  const [clouds, setClouds] = useState(true),
    es = useLang() === "es";
  const { trueScale } = useLabState("trueScale");
  return (
    <>
      <ScienceStudio
        slug="cyclone-anticyclone"
        lights={false}
        camera={[0, 9, 4]}
        scale={tr(
          "Idealized pressure system about 2,000 km across · heights exaggerated about 25× · fronts and clouds schematic",
        )}
        trueScale={tr(
          "At true scale the map is 2,000 km across, but the weather fills only its lowest 12 km: the clouds would be a film thinner than the map's edge",
        )}
      >
        <hemisphereLight args={["#f4faff", "#7e9aba", 1.35]} />
        <directionalLight position={[-4, 7, -3]} intensity={2.07} />
        <Synoptic high={high} south={south} clouds={clouds} scale={trueScale ? 0.04 : 1} />
      </ScienceStudio>
      <ScienceReadout>
        <div className="mb-1 flex flex-wrap items-center justify-center gap-2">
          <StudyButton aria-pressed={clouds} onClick={() => setClouds(!clouds)}>
            {es ? "Nubes" : "Clouds"}
          </StudyButton>
          {[tr("Northern low"), tr("Southern low"), tr("Northern high"), tr("Southern high")].map(
            (n, i) => (
              <StudyButton
                key={n}
                aria-pressed={high === i >= 2 && south === (i % 2 === 1)}
                onClick={() => {
                  setParam("anti", i >= 2 ? 1 : 0);
                  setParam("sh", i % 2);
                  setT(0.25);
                }}
              >
                {n}
              </StudyButton>
            ),
          )}
          {tr("Follow the white parcel from the same starting point in each hemisphere.")}
        </div>
        {tr("{hemisphere} · {system}. Spin is read from above.", {
          hemisphere: south ? tr("Southern hemisphere") : tr("Northern hemisphere"),
          system: high
            ? tr("high pressure, surface divergence and sinking air")
            : tr("low pressure, surface convergence and rising air"),
        })}{" "}
        <br />
        {high
          ? tr(
              "The isobars are far apart, so winds are light. Sinking air usually stops deep cloud forming, but fog or low cloud may persist. Follow the parcels spiraling out from the center.",
            )
          : tr(
              "The isobars are packed close together, so winds are strong. Blue triangles mark the cold front and red half circles the warm front; both point the way the front moves. Follow the parcels spiraling in toward the rising center.",
            )}
      </ScienceReadout>
    </>
  );
}
