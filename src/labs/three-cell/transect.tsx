import { latLonToXYZ } from "@/lib/geo";
import { msg, useT } from "@/lib/i18n";
import { GuideLine } from "../shared/guide-line";
import { Tag } from "../shared/kit";
import { StudyButton } from "../shared/study-button";
import { useState } from "react";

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
// Map symbols show the same rainfall totals as the bars below the globe.
const rainfallBars = stops.map((s) =>
  Array.from({ length: 13 }, (_, j) => latLonToXYZ(45 + (j * s.rain) / 2200, s.lon, 1.533)),
);
const route = Array.from({ length: 105 }, (_, i) => latLonToXYZ(45, -124 + i * 0.5, 1.52));
export function Route({ index }: { index: number }) {
  const tr = useT(),
    stop = stops[index];
  return (
    <>
      <GuideLine points={route} color="#ffe19a" lineWidth={3} />
      {rainfallBars.map((points, i) => (
        <GuideLine
          key={i}
          points={points}
          color={i === index ? "#63ffe0" : "#9ddfff"}
          lineWidth={i === index ? 5 : 3}
        />
      ))}
      {stops.map((s, i) => (
        <mesh key={s.lon} position={latLonToXYZ(45, s.lon, 1.53)}>
          <sphereGeometry args={[index === i ? 0.033 : 0.016, 20, 12]} />
          <meshBasicMaterial color={index === i ? "#55ffdd" : "#ffffff"} />
        </mesh>
      ))}
      <Tag
        pos={latLonToXYZ(62, stop.lon, 1.56)}
        text={tr(stop.name) + " (" + stop.rain + " mm)"}
        note={tr("Longer bars mean more rain. All four sites lie at 45° N.")}
        occlude={false}
      />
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
