import type { Panel, Tr } from "./live-diagram";
import type { LabParams } from "../../lib/store/lab-controls";
import { orbitPosition } from "../../labs/shared/science-geometry";
import { illuminatedFraction, lunarPosition } from "../../lib/lunar-science";
import { daylight } from "../../lib/solar";
import { noonIrradiance, dailyMeanIrradiance } from "../../lib/insolation-science";
import { clock, degree, seasonAngle, localSky, newYorkHour } from "../../lib/sky-lab";
import { skyPosition } from "../../labs/solar-altitude/sky";
import { World, Year, Month, Sky, Beam } from "./sky-art";

type Sample = { key?: string; value: number; defaults?: LabParams };
const atNY = (h: number) => ((h - newYorkHour(0) + 24) % 24) / 24;
export const skyPairs: Record<string, [Sample, Sample]> = {
  rotation: [{ value: atNY(12) }, { value: atNY(0) }],
  seasons: [
    { value: 0.25, defaults: { tilt: 23.44, ecc: 0 } },
    { value: 0.75, defaults: { tilt: 23.44, ecc: 0 } },
  ],
  "moon-phases": [{ value: 0.25 }, { value: 0.5 }],
  "solar-altitude": [
    { key: "hour", value: 8, defaults: { latitude: 40.7 } },
    { key: "hour", value: 12, defaults: { latitude: 40.7 } },
  ],
  "sun-earth": [
    { key: "latitude", value: 0, defaults: { declination: 0 } },
    { key: "latitude", value: 60, defaults: { declination: 0 } },
  ],
};
const refs = [
  "https://science.nasa.gov/moon/moon-phases/",
  "https://spaceplace.nasa.gov/seasons/en/",
  "https://science.nasa.gov/earth/facts/",
  "https://science.nasa.gov/earth/earth-observatory/climate-and-earths-energy-budget/",
  "https://gml.noaa.gov/grad/solcalc/calcdetails.html",
];
export const skyPanels: Record<string, (p: LabParams, t: number, L: Tr) => Panel> = {
  rotation(p, t, L) {
    const h = newYorkHour(t),
      day = h >= 6 && h < 18;
    return {
      title: L("Is New York in daylight?", "¿Hay luz en Nueva York?", "纽约是白天吗？"),
      art: <World hour={h} L={L} />,
      reading: clock(h) + "  " + L("New York", "Nueva York", "纽约"),
      condition:
        Math.abs(h - 6) < 0.1
          ? L("Sunrise", "Amanecer", "日出")
          : Math.abs(h - 18) < 0.1
            ? L("Sunset", "Atardecer", "日落")
            : day
              ? L("Daylight", "Día", "白昼")
              : L("Night", "Noche", "夜晚"),
      metric: [
        L("Solar altitude in New York", "Altura solar en Nueva York", "纽约太阳高度"),
        Math.asin(skyPosition(40.7, 0, h, 1)[1]) / degree,
        "°",
        1,
      ],
      reason: L(
        "Watch the green dot as the edge of daylight passes it. Greenwich sees sunrise nearly five hours before New York.",
        "Sigue el punto verde al pasar el límite del día. En Greenwich amanece casi cinco horas antes que en Nueva York.",
        "看晨昏线扫过绿色标记。格林尼治比纽约早近五小时迎来日出。",
      ),
      choices: [
        [L("Sunrise", "Amanecer", "日出"), {}, atNY(6)],
        [L("Noon", "Mediodía", "正午"), {}, atNY(12)],
        [L("Sunset", "Atardecer", "日落"), {}, atNY(18)],
      ],
      range: [L("Rotation", "Rotación", "自转"), t, 0, 1, 1 / 1440],
      source: ["NASA", refs[2]],
    };
  },
  seasons(p, t, L) {
    const [x, , z] = orbitPosition(t, p.ecc ?? 0),
      d = seasonAngle(x, z, p.tilt ?? 23.44),
      ny = daylight(40.7, d).hours,
      sy = daylight(-33.87, d).hours;
    return {
      title: L("Which city gets the longer day?", "¿Dónde dura más el día?", "哪座城市白昼更长？"),
      art: <Year ny={ny} sy={sy} d={d / degree} L={L} />,
      reading: L("New York", "Nueva York", "纽约") + " " + ny.toFixed(1) + " h",
      condition: L("Sydney", "Sídney", "悉尼") + " " + sy.toFixed(1) + " h",
      metric: [L("New York daylight", "Luz en Nueva York", "纽约昼长"), ny, "h", 1],
      reason:
        Math.abs(d) < 0.001
          ? L(
              "Both bars span twelve hours. Where does the Sun shine straight down at noon?",
              "Las dos barras duran doce horas. ¿Dónde cae el sol en vertical al mediodía?",
              "两地白昼都是十二小时。此时太阳直射哪里？",
            )
          : L(
              "Each bar starts at sunrise and ends at sunset. As one day grows longer, the other gets shorter.",
              "Cada barra va del amanecer al atardecer. Cuando el día se alarga en una ciudad, se acorta en la otra.",
              "色条从日出延伸到日落。一座城市的白天变长，另一座就变短。",
            ),
      choices: [
        [L("March", "Marzo", "三月"), { ecc: 0 }, 0],
        [L("June", "Junio", "六月"), { ecc: 0 }, 0.25],
        [L("December", "Diciembre", "十二月"), { ecc: 0 }, 0.75],
      ],
      range: [L("Year", "Año", "一年"), t, 0, 1, 0.001],
      source: ["NASA", refs[1]],
    };
  },
  "moon-phases"(p, t, L) {
    const f = illuminatedFraction(lunarPosition(t, p.node ?? 60, p.align > 0.5, p.distance));
    return {
      title: L(
        "How much of the Moon looks bright?",
        "¿Cuánta Luna vemos iluminada?",
        "能看见多少亮面？",
      ),
      art: <Month south={p.southUp === 1} f={f} t={t} L={L} />,
      reading: (100 * f).toFixed(1) + "% " + L("lit", "iluminado", "亮面"),
      condition:
        L("Day", "Día", "天") +
        " " +
        (t * 29.53059).toFixed(1) +
        "　" +
        (p.southUp === 1
          ? L("South up", "Sur arriba", "南朝上")
          : L("North up", "Norte arriba", "北朝上")),
      metric: [L("Lit fraction", "Parte iluminada", "亮面比例"), 100 * f, "%", 1],
      reason: L(
        "Compare the two quarter moons. The same amount looks bright, but the light falls on opposite sides of the disk. This view leaves out eclipse shadows.",
        "Compara los dos cuartos. Se ilumina la misma fracción del disco, pero cambia de lado. Aquí se omiten las sombras de los eclipses.",
        "对比上弦和下弦。亮面一样大，方向却相反。这里不计月食的遮挡。",
      ),
      choices: [
        [L("First quarter", "Creciente", "上弦"), {}, 0.25],
        [L("Full", "Llena", "满月"), {}, 0.5],
        [L("Last quarter", "Menguante", "下弦"), {}, 0.75],
      ],
      range: [L("Month", "Mes", "月份"), t, 0, 1, 0.001],
      source: ["NASA", refs[0]],
    };
  },
  "solar-altitude"(p, t, L) {
    const lat = p.latitude ?? 40.7,
      h = p.hour ?? 12,
      { altitude, declination, date } = localSky(t, lat, h);
    return {
      title: L("When is the shadow shortest?", "¿Cuándo es más corta la sombra?", "影子何时最短？"),
      art: <Sky overlay={p.seasonPaths === 1} lat={lat} d={declination} h={h} L={L} />,
      reading: clock(h) + " " + altitude.toFixed(1) + "°",
      condition:
        date.toISOString().slice(5, 10) +
        "　" +
        lat +
        "°　" +
        daylight(lat, declination).hours.toFixed(1) +
        " h " +
        L("of daylight", "de luz", "白昼"),
      metric: [L("Sun altitude", "Altura solar", "太阳高度"), altitude, "°", 1],
      reason:
        daylight(lat, declination).polar === "night"
          ? L(
              "Even at noon the Sun stays below the horizon. Try the opposite solstice.",
              "Ni al mediodía sale el Sol. Prueba el solsticio opuesto.",
              "即使正午太阳也在地平线以下。换到另一个至日看看。",
            )
          : daylight(lat, declination).polar === "day"
            ? L(
                "Try midnight. The Sun is still above the horizon.",
                "Prueba la medianoche. El Sol sigue sobre el horizonte.",
                "调到午夜，太阳仍然在地平线以上。",
              )
            : altitude > 0
              ? L(
                  "The curve shows the Sun’s height above the horizon. As the Sun climbs, watch the shadow pull back toward the pin.",
                  "La curva muestra la altura del Sol. Al subir el Sol, fíjate en cómo se acorta la sombra de la varilla.",
                  "曲线表示太阳高度。太阳升高时，观察影子怎样向杆底收缩。",
                )
              : L(
                  "The Sun is below the horizon. Try noon on the same date.",
                  "El Sol está bajo el horizonte. Prueba el mediodía de la misma fecha.",
                  "太阳还在地平线以下。看看当天正午的情形。",
                ),
      choices: [8, 12, 16].map((hour) => [clock(hour), { hour }]),
      range: [L("Hour", "Hora", "时刻"), h, 0, 24, 0.25, "hour"],
      source: ["NOAA", refs[4]],
    };
  },
  "sun-earth"(p, t, L) {
    const lat = p.latitude ?? 40.7,
      d = p.declination ?? 0,
      flux = noonIrradiance(lat, d),
      a = Math.abs(lat - d);
    return {
      title: L(
        "How much ground does one beam cover?",
        "¿Qué superficie cubre el haz?",
        "一束光照亮多大面积？",
      ),
      art: <Beam angle={a} L={L} />,
      reading: flux.toFixed(0) + " W/m² " + L("at noon", "al mediodía", "正午"),
      condition:
        lat +
        "°   " +
        L("Daily mean", "Media diaria", "日均") +
        " " +
        dailyMeanIrradiance(lat, d).toFixed(0) +
        " W/m²",
      metric: [L("Noon sunlight", "Radiación al mediodía", "正午辐射"), flux, "W/m²", 0],
      reason: L(
        "The same light spreads over more ground at a slant. The numbers compare areas on flat ground. The drawing clips very wide patches.",
        "La luz oblicua cubre más terreno. Las cifras comparan áreas en suelo plano. El dibujo recorta las manchas muy anchas.",
        "斜射时同一束光覆盖更大的地面。数字表示平地上的面积倍数，图中裁去了过宽的部分。",
      ),
      choices: [
        [L("Equator", "Ecuador", "赤道"), { latitude: 0 }],
        ["45° N", { latitude: 45 }],
        ["60° N", { latitude: 60 }],
      ],
      range: [L("Latitude", "Latitud", "纬度"), lat, -90, 90, 0.5, "latitude"],
      source: ["NASA", refs[3]],
    };
  },
};
