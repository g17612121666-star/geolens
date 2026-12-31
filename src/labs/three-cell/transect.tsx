import { landscapeNoise as noise, landscapeRandom as random } from "../shared/landscape-noise";
import * as T from "three";
import { msg, useT } from "@/lib/i18n";
import { StudyButton } from "../shared/study-button";
import { useEffect, useState } from "react";

const stops = [
  {
    lon: -123.9,
    name: msg("Pacific coast"),
    jan: 6,
    jul: 16,
    rain: 2200,
    cover: 0,
    why: msg("Westerly winds bring moist Pacific air ashore. The ocean also softens winter cold."),
  },
  {
    lon: -120.8,
    name: msg("East of the Cascades"),
    jan: 0,
    jul: 21,
    rain: 260,
    cover: 1,
    why: msg("Air loses moisture on the western slope. As it descends here, it warms and dries."),
  },
  {
    lon: -101,
    name: msg("Great Plains"),
    jan: -7,
    jul: 24,
    rain: 470,
    cover: 2,
    why: msg("Far from the Pacific, winter gets colder. Summer rain supports prairie grasses."),
  },
  {
    lon: -74,
    name: msg("Eastern lowlands"),
    jan: -9,
    jul: 21,
    rain: 1000,
    cover: 0,
    why: msg(
      "Moisture from the Atlantic and the Gulf of Mexico helps forests return despite the cold winter.",
    ),
  },
];
// Idealised 45°N west–east relief. Positions spaced to separate adjacent stations.
const locations = [-2.3, -1.38, 0.39, 2.14];
function height(x: number, z: number) {
  const ridge = (p: number, w: number) =>
    Math.exp(-(((x - p + 0.16 * (noise(x * 2 + 7, z * 2) - 0.5)) / w) ** 2));
  const rough =
    0.48 + 0.55 * noise(x * 6, z * 5) + 0.32 * noise(x * 16, z * 13) + 0.16 * noise(x * 32, z * 32);
  const hill =
    (0.71 * ridge(-1.92, 0.183) +
      0.32 * ridge(-1, 0.3) +
      0.68 * ridge(-0.58, 0.32) +
      0.21 * ridge(1.75, 0.24) +
      0.14 * ridge(-2.28, 0.13)) *
    rough;
  const coast = Math.tanh((x + 2.5 + 0.09 * (noise(2, z * 6) - 0.5)) * 16);
  return (
    0.065 +
    0.055 * coast +
    hill +
    0.055 * (noise(6 * x, z * 3) - 0.5) +
    0.04 * noise(x * 14, z * 14)
  );
}
function landscape() {
  const g = new T.PlaneGeometry(6, 2.36, 240, 72).rotateX(-Math.PI / 2),
    p = g.attributes.position,
    c = [];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i),
      y = height(x, z);
    p.setY(i, y);
    c.push(
      ...new T.Color(
        y > 0.76
          ? "#e4eef3"
          : y > 0.51
            ? "#8d8278"
            : x < -2.44
              ? "#dab579"
              : x < -1.82
                ? "#286553"
                : x < -0.7
                  ? "#c79959"
                  : x < 0.95 + 0.8 * noise(x * 3, z * 3)
                    ? "#b4ac5c"
                    : "#48764a",
      )
        .multiplyScalar(0.62 + 0.24 * random(i) + 0.4 * noise(x * 4, z * 5))
        .toArray(),
    );
  }
  g.setAttribute("color", new T.Float32BufferAttribute(c, 3));
  g.computeVertexNormals();
  return g;
}
export function Route({ index, choose }: { index: number; choose: (i: number) => void }) {
  const [g] = useState(landscape);
  useEffect(() => () => g.dispose(), [g]);
  return (
    <>
      <mesh geometry={g}>
        <meshStandardMaterial side={T.DoubleSide} vertexColors flatShading />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position-x={-2.65} position-y={0.076}>
        <planeGeometry args={[0.7, 2.36]} />
        <meshStandardMaterial color="#267fb1" roughness={0.28} />
      </mesh>
      {locations.map((x, i) => {
        const rain = stops[i].rain / 1150;
        return (
          <group
            key={i}
            position={[x, height(x, 0.51), 0.51]}
            onClick={(e) => {
              if (e.delta <= 4) {
                e.stopPropagation();
                choose(i);
              }
            }}
          >
            <mesh position-y={rain / 2}>
              <cylinderGeometry args={[0.082, 0.082, rain, 20]} />
              <meshStandardMaterial color={index === i ? "#ffa43a" : "#48d3ff"} />
            </mesh>
            <mesh position-y={rain}>
              <sphereGeometry args={[0.11, 20, 14]} />
              <meshBasicMaterial color={index === i ? "#ffe093" : "#c9faff"} />
            </mesh>
          </group>
        );
      })}
    </>
  );
}
export function Transect({ index, choose }: { index: number; choose: (n: number) => void }) {
  const tr = useT(),
    s = stops[index];
  const [guess, setGuess] = useState(-1);
  return (
    <>
      <div className="flex flex-wrap gap-1 my-1">
        {stops.map((a, i) => (
          <StudyButton
            key={a.lon}
            aria-pressed={i === index}
            onClick={() => {
              choose(i);
              setGuess(-1);
            }}
          >
            {tr(a.name)}
          </StudyButton>
        ))}
      </div>
      <div className="flex items-center gap-3 flex-wrap">
        <div className="flex items-end gap-1 h-10">
          {stops.map((a, i) => (
            <button
              key={a.lon}
              type="button"
              className="flex items-end w-7 h-full"
              onClick={() => {
                choose(i);
                setGuess(-1);
              }}
              aria-label={tr(a.name) + " " + a.rain + " mm"}
            >
              <span
                className={index === i ? "bg-glacier w-full" : "bg-sky-300/45 w-full"}
                style={{ height: a.rain / 22 + "%" }}
              />
            </button>
          ))}
        </div>
        <div>
          {tr("Model rainfall per year")} <strong>{s.rain} mm</strong>
          <br />
          {tr("January {jan} °C, July {jul} °C", { jan: s.jan, jul: s.jul })}
        </div>
      </div>
      <div className="my-1 flex flex-wrap gap-1 items-center">
        {tr("Which cover fits best?")}{" "}
        {[tr("Forest"), tr("Dry scrub"), tr("Prairie")].map((a, i) => (
          <StudyButton key={a} aria-pressed={guess === i} onClick={() => setGuess(i)}>
            {a}
          </StudyButton>
        ))}
      </div>
      {guess < 0
        ? tr("Compare the four rainfall bars from west to east. These are illustrative values.")
        : guess === s.cover
          ? tr(s.why)
          : s.cover === 0
            ? tr("Look again at the rainfall. There is enough moisture here for trees.")
            : s.cover === 1
              ? tr("Find the shortest bar. Which plants tolerate the driest summers?")
              : tr(
                  "More rain falls here than in the rain shadow, but trees struggle through dry spells.",
                )}
    </>
  );
}
