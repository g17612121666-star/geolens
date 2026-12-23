import { ridge } from "../../labs/rain-shadow/terrain";
import { memo } from "react";

// Fixed sampling keeps rock faces and vegetation still while the lesson clock moves.
const series = (n: number) => Array.from({ length: n }, (_, i) => i);
const noise = (i: number) => Math.abs(Math.sin(133.7 * i + 1.42) * 3248) % 1;
const paint = (id: string) => "url(#geo-" + id + ")";
const gradients = {
  sky: ["#629dbd", "#b7dbe5", "#ffedca"],
  night: ["#081730", "#203c64", "#ae8990"],
  water: ["#60d6cd", "#157b99", "#093253"],
  deep: ["#296288", "#103557", "#091c37"],
  stone: ["#bd9768", "#735140", "#382d32"],
  pine: ["#a6ba6f", "#48765c", "#163f43"],
  desert: ["#ffdc8d", "#c58045", "#703f32"],
  lava: ["#442336", "#922d20", "#ff9337"],
  melt: ["#fffac5", "#ffb52e", "#e84512"],
  ice: ["#ffffff", "#b6e6ed", "#3a8eb5"],
  basalt: ["#796055", "#423946", "#231e30"],
  mist: ["#fffdf2", "#d8e4e9", "#829eb1"],
  map: ["#84b7c2", "#e5efdc", "#ffe2af"],
};
export const Palette = memo(function Palette() {
  return (
    <defs>
      {Object.entries(gradients).map(([key, tones]) => (
        <linearGradient id={"geo-" + key} key={key} x2="0%" y2="100%">
          {tones.map((c, i) => (
            <stop key={c} offset={i / 2} stopColor={c} />
          ))}
        </linearGradient>
      ))}
      <radialGradient id="geo-sun">
        <stop stopColor="#ffffd3" />
        <stop offset="1" stopColor="#ffe08b" stopOpacity="0" />
      </radialGradient>
      <pattern id="geo-grain" width="41" height="33" patternUnits="userSpaceOnUse">
        {series(66).map((i) => (
          <ellipse
            key={i}
            cx={41 * noise(i)}
            cy={33 * noise(i + 100)}
            rx={noise(i + 180) * 1.7}
            ry=".42"
            fill={i % 2 ? "#ffe6be" : "#1b1828"}
            opacity=".29"
          />
        ))}
      </pattern>
    </defs>
  );
});
function trees(start: number, end: number, y: (x: number) => number, count: number, size = 1) {
  return series(count).map((i) => {
    const x = start + (end - start) * noise(i),
      s = (0.35 + noise(i + 12) * 0.9) * size;
    return (
      <g key={i} transform={`translate(${x} ${y(x) + 1}) scale(${s})`}>
        <path
          d="M0 -14L-3 -7H-1L-4 -3H-2L-5 0H5L2 -3H4L1 -7H3Z"
          fill={["#184446", "#24554b", "#356750"][i % 3]}
        />
        <path d="M0 -14L-3 -7H-1L-4 -3H-2L-5 0L0 -2Z" fill="#b8c875" opacity=".57" />
      </g>
    );
  });
}
function waves(top: number, w: number) {
  return (
    <g>
      {series(75).map((i) => (
        <path
          key={i}
          d={`M${noise(i) * (w - 13)} ${top + noise(i + 87) * 18}l${noise(i + 3) * 13 + 1} -.5`}
          stroke="#e9ffff"
          strokeWidth={i % 4 === 0 ? 1 : 0.5}
          opacity={noise(i + 13) * 0.75}
        />
      ))}
    </g>
  );
}
function hills(base: number, night = false) {
  return (
    <g transform={`translate(0 ${base})`}>
      {series(3).map((k) => (
        <path
          key={k}
          fill={(night ? ["#4a5573", "#303b59", "#152b46"] : ["#98b9bb", "#729c9e", "#507d79"])[k]}
          d={
            "M0 50" +
            series(100)
              .map(
                (i) =>
                  "L" +
                  i * 3.7 +
                  " " +
                  (k * 13 -
                    30 +
                    7 * Math.sin(i * 0.17 + k * 4) +
                    4 * Math.sin(i * 0.43) +
                    noise(i + k) * 5),
              )
              .join("") +
            "V50Z"
          }
        />
      ))}
    </g>
  );
}
function cloud(x: number, y: number, s: number) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path
        d="M-34 0Q-38 -10 -24 -10 Q-22 -19 -14 -15 C-11 -33 12 -32 14 -16Q30 -20 29 -9 Q40 -8 36 0 Q9 6 -34 0"
        fill={paint("mist")}
      />
      <path
        d="M-25 -9Q-20 -18 -13 -12Q-9 -28 1 -26Q-6 -22 -5 -17Q-14 -17 -13 -8Q-16 -12 -25 -9"
        fill="white"
      />
      <ellipse cy="1" rx="32" ry="3" fill="#829aab" opacity=".45" />
    </g>
  );
}
export const Coast = memo(function Coast({
  night,
  sea,
  urban,
}: {
  night: boolean;
  sea: boolean;
  urban: boolean;
}) {
  return (
    <>
      <rect width="360" height="160" fill={paint(night ? "night" : "sky")} />
      {night &&
        series(55).map((i) => (
          <circle
            key={i}
            cx={360 * noise(i)}
            cy={100 * noise(i + 70)}
            r={0.25 + noise(i + 6) * 0.65}
            fill="white"
          />
        ))}
      <circle cx="32" cy="29" r="53" fill={paint("sun")} opacity={night ? 0.25 : 0.93} />
      <circle cx="32" cy="29" r="13" fill="#fffad5" />
      {night && <circle cx="37" cy="24" r="11" fill="#162c4d" />}
      {!night && (
        <>
          {cloud(300, 31, 0.73)}
          {cloud(257, 36, 0.36)}
          {cloud(87, 35, 0.35)}
        </>
      )}
      {hills(144, night)}
      <path
        d="M0 143Q48 125 150 152Q208 144 258 136T360 132V212H0Z"
        fill={night ? "#14303b" : paint("pine")}
      />
      {sea && (
        <>
          <path d="M0 139H165Q180 145 205 152L232 212H0Z" fill={paint(night ? "deep" : "water")} />
          {waves(139, 170)}
          <path
            d="M162 140Q174 147 198 152L214 163L245 212H217L196 163Q154 153 162 140"
            fill={night ? "#636b72" : "#f7d698"}
          />
          <path d="M101 144H124L119 148H106Z" fill="#56372c" />
          <path d="M113 143V120L102 142ZM115 125L122 142H115Z" fill="#fff4d7" />
        </>
      )}
      {trees(302, 359, (x) => 135 - (x - 302) * 0.045, 20, 0.95)}
      {!sea && trees(0, 105, () => 141, 20)}
      {series(urban ? 17 : 6).map((i) => {
        const x = urban ? 113 + i * 8 : 218 + i * 13,
          y = urban ? 149 : 146 - i * 1.2,
          h = urban ? 16 + noise(i) * 34 : 8 + noise(i) * 5;
        return (
          <g key={i} transform={`translate(${x} ${y - h})`}>
            <rect width="12" height={h} fill={night ? "#1c2939" : "#eddbb3"} />
            <rect x="8" width="4" height={h} fill={night ? "#0b1e2c" : "#947565"} />
            {!urban && <path d="M-2 0L5 -6L14 0Z" fill="#b24329" />}
            {series(Math.floor(h / 5)).map((j) => (
              <path
                key={j}
                d={`M2 ${3 + j * 5}h2m1 0h2`}
                strokeWidth="2"
                stroke={night ? "#ffdc82" : "#3d646e"}
              />
            ))}
          </g>
        );
      })}
      <path d="M0 162Q80 156 184 162T360 148V212H0Z" fill="#081f31" opacity=".68" />
    </>
  );
});
export function Loop({ cold, hot }: { cold: number; hot: number }) {
  const d = Math.sign(hot - cold),
    m = (hot + cold) / 2;
  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      {[
        [
          `M${m} 51H${cold + d * 28}Q${cold} 51 ${cold} 79Q${cold} 112 ${cold + d * 28} 112H${m}`,
          "#086594",
          1,
          112,
        ],
        [
          `M${m} 112H${hot - d * 28}Q${hot} 112 ${hot} 79Q${hot} 51 ${hot - d * 28} 51H${m}`,
          "#c54924",
          -1,
          51,
        ],
      ].map(([path, color, dir, y]) => (
        <g key={color} fill="none" stroke={String(color)}>
          <path d={String(path)} stroke="white" strokeWidth="7" opacity=".8" />
          <path d={String(path)} strokeWidth="4.5" />
          <path
            d={String(path)}
            stroke="#fff"
            strokeWidth="1.6"
            strokeDasharray="5 14"
            className="gl-stream"
          />
          <path
            d="M-8 -6L5 0L-8 6Z"
            transform={`translate(${m} ${y}) scale(${d * Number(dir)} 1)`}
            fill={String(color)}
          />
          <path
            d="M-6 -5L0 5L6 -5Z"
            transform={`translate(${dir === 1 ? cold : hot} 81) scale(1 ${dir})`}
            fill={String(color)}
          />
        </g>
      ))}
    </g>
  );
}
export const Range = memo(function Range({
  crest,
  edge,
  wet,
}: {
  crest: number;
  edge: number;
  wet: boolean;
}) {
  const height = (x: number) => 168 - ridge((x - 180) / 55, crest) * 0.033;
  const path = (a: number, b: number, f: (x: number) => number) =>
    "M" +
    series(91)
      .map((i) => {
        const x = a + (i * (b - a)) / 90;
        return x + " " + f(x);
      })
      .join("L");
  const top = path(0, 360, height);
  return (
    <>
      <rect width="360" height="212" fill={paint("sky")} />
      <circle cx="289" cy="68" r="52" fill={paint("sun")} />
      <circle cx="289" cy="68" r="14" fill="#fff6c2" />
      {hills(144)}
      {wet && (
        <>
          {series(36).map((i) => {
            const x = edge + noise(i) * (180 - edge);
            return (
              <path
                key={i}
                d={`M${x} ${height(x) - 36}l-10 36`}
                stroke="#1f79a0"
                strokeWidth="1.3"
                opacity=".85"
                strokeDasharray="6 5"
                className="gl-stream"
              />
            );
          })}
          <g>
            <path
              d={
                path(edge, 180, (x) => height(x) - 32 + 1.6 * Math.sin(x * 0.24)) +
                `q19 -6 4 -13q-3 -14 -17 -10 C${174 - (180 - edge) * 0.19} ${height(180) - 69} ${174 - (180 - edge) * 0.51} ${height(180) - 52} ${174 - (180 - edge) * 0.55} ${height(180) - 43} Q${edge - 7} ${height(180) - 51} ${edge - 9} ${height(edge) - 42} Q${edge - 23} ${height(edge) - 31} ${edge} ${height(edge) - 32}`
              }
              fill={paint("mist")}
            />
            {series(15).map((i) => {
              const x = edge + (180 - edge) * noise(i);
              const y = Math.max(
                22,
                height(180) -
                  38 +
                  Math.pow(1 - (x - edge) / (180 - edge), 2) * (height(edge) - height(180)) -
                  noise(i + 43) * 12,
              );
              return (
                <ellipse
                  key={i}
                  cx={x}
                  cy={y}
                  rx={8 + noise(i + 10) * 13}
                  ry={6 + noise(i + 32) * 9}
                  fill={i % 3 ? "#e1e9eb" : "#fffdf4"}
                  opacity=".72"
                />
              );
            })}
            <path
              d={path(edge, 179, (x) => height(x) - 35 + Math.sin(x * 0.34) * 1.4)}
              fill="none"
              stroke="#67889c"
              strokeWidth="6"
              opacity=".34"
              strokeLinecap="round"
            />
          </g>
        </>
      )}
      <path d={top + "V212H0Z"} fill={paint("stone")} />
      {series(7).map((i) => (
        <path
          key={i}
          d={path(0, 360, (x) => height(x) + 8 + i * 6 + Math.sin(x / 12 + i * 0.5) * 3)}
          fill="none"
          stroke={i % 2 ? "#e0b778" : "#573f36"}
          strokeWidth={2 + (i % 3)}
          opacity=".48"
        />
      ))}
      {[0, 1].map((k) => (
        <g key={k}>
          <path
            d={path(k * 180, 180 + k * 180, height) + "V178H" + k * 180 + "Z"}
            fill={paint(k && wet ? "desert" : "pine")}
          />
          {series(34).map((i) => {
            const x = 180 + (k ? 1 : -1) * (i + noise(i)) * 4.7,
              y = height(x),
              off = (k ? 1 : -1) * (22 + noise(i) * 48);
            return (
              <path
                key={i}
                d={`M${x} ${y}l${off * 0.2} ${(177 - y) * 0.32}l${off * 0.03} ${(177 - y) * 0.16}L${x + off * 0.63} ${y + (177 - y) * 0.81}L${x + off} 178L${x + off + 13} 178Q${x + off * 0.28} ${y + (177 - y) * 0.65} ${x} ${y}Z`}
                opacity=".19"
                fill={i % 3 ? "#fff0bc" : "#262c39"}
              />
            );
          })}
        </g>
      ))}
      <path d={top + "V212H0Z"} fill={paint("grain")} />
      {wet && (
        <path
          d={
            path(28, 121, (x) => height(x) + 1 + (121 - x) * 0.09 + Math.sin(x * 0.15) * 1.2) +
            "Q96 174 70 175L40 178Z"
          }
          fill="#9bdcd6"
          opacity=".8"
        />
      )}
      {trees(0, 138, height, 65, 0.89)}
      {trees(229, 360, height, wet ? 8 : 55, wet ? 0.42 : 0.85)}
      {wet && (
        <path
          d={`M0 ${height(edge)}H${edge}`}
          stroke="#075989"
          strokeDasharray="4 3"
          strokeWidth="1.6"
        />
      )}
      <path d="M0 179Q103 181 180 175T360 177V212H0Z" fill="#202429" opacity=".72" />
    </>
  );
});
export const Glacier = memo(function Glacier({ depth, drop }: { depth: number; drop: number }) {
  const bed = (x: number) =>
    100 + drop * 0.032 * Math.sqrt(Math.max(0, 1 - ((x - 180) / 134) ** 2));
  const surface = (x: number) =>
    bed(x) - depth * 0.032 * Math.pow(Math.max(0, 1 - ((x - 180) / 134) ** 2), 0.52);
  const line = (fn: (x: number) => number) =>
    "M" +
    series(181)
      .map((i) => i * 2 + " " + fn(i * 2))
      .join("L");
  return (
    <>
      <rect width="360" height="212" fill={paint("sky")} />
      {hills(101)}
      {[0, 1].map((k) => (
        <g key={k} transform={k ? "translate(360) scale(-1 1)" : ""}>
          <path d="M0 44L14 51L27 41L49 68L64 60L112 103H0Z" fill="#586f82" />
          <path
            d="M0 44L14 51L27 41L49 68L64 60L94 91L64 69L49 84L30 55L26 69L19 60L14 66L0 58"
            fill="#edf6f8"
          />
          <path d="M0 66L17 88L27 65L60 101H0Z" fill="#32545e" />
          {trees(0, 43, () => 100, 23, 0.9)}
        </g>
      ))}
      <rect y="144" width="360" height="68" fill={paint("lava")} />
      {series(12).map((i) => (
        <path
          key={i}
          d={`M-5 ${150 + i * 6}q78 -8 152 14T370 ${146 + i * 6}`}
          stroke="#ffbd74"
          strokeWidth="2"
          fill="none"
          opacity=".25"
        />
      ))}
      <path
        d={
          line(bed) +
          "L360 147" +
          series(181)
            .map((i) => "L" + (360 - i * 2) + " " + (bed(360 - i * 2) + 47))
            .join("") +
          "Z"
        }
        fill={paint("stone")}
      />
      {series(9).map((i) => (
        <path
          key={i}
          d={line((x) => bed(x) + i * 5 + 2 + 2 * Math.sin(x * 0.1 + i * 0.4))}
          fill="none"
          stroke={i % 2 ? "#422e2b" : "#f5ce87"}
          opacity=".44"
          strokeWidth={i % 2 ? 3 : 1.4}
        />
      ))}
      <path d={line(bed) + "V212H0Z"} fill={paint("grain")} />
      {depth > 0 && (
        <>
          <path
            d={
              line(surface) +
              series(181)
                .map((i) => "L" + (360 - i * 2) + " " + bed(360 - i * 2))
                .join("") +
              "Z"
            }
            fill={paint("ice")}
          />
          {series(9).map((i) => (
            <path
              key={i}
              d={line(
                (x) =>
                  surface(x) +
                  ((bed(x) - surface(x)) * (i + 0.2 + 0.18 * Math.sin(x / 17 + i * 0.42))) / 10,
              )}
              stroke="white"
              strokeWidth={i ? 1 : 3.5}
              opacity={i ? 0.58 : 1}
              fill="none"
            />
          ))}
          {series(32).map((i) => {
            const x = 50 + 260 * noise(i),
              h = (bed(x) - surface(x)) * 0.34 * noise(i + 93);
            return (
              <path
                key={i}
                d={`M${x} ${surface(x)}l${(180 - x) * 0.07} ${h}l3 ${-h * 0.65}Z`}
                fill="#227899"
                opacity=".39"
              />
            );
          })}
        </>
      )}
      <path d="M0 100H360" stroke="#1a3f51" strokeWidth="1.7" strokeDasharray="5 4" />
    </>
  );
});
export const OceanPlate = memo(function OceanPlate({
  x,
  land,
  dying,
  newborn,
}: {
  x: number;
  land: boolean;
  dying: number;
  newborn: number;
}) {
  return (
    <>
      <rect width="360" height="135" fill={paint("sky")} />
      {cloud(300, 59, 0.53)}
      {cloud(266, 61, 0.26)}
      <rect y="130" width="360" height="82" fill={paint("lava")} />
      {series(11).map((i) => (
        <path
          key={i}
          d={`M-5 ${150 + i * 6}C75 ${109 + i * 5} 110 ${181 + i * 6} 368 ${130 + i * 7}`}
          stroke="#f47937"
          strokeWidth="2.1"
          opacity=".45"
          fill="none"
        />
      ))}
      <path
        d="M32 216Q76 163 31 155Q-12 147 23 132H131Q156 145 111 152Q70 159 109 215"
        fill="#ff6520"
      />
      <path d="M54 212C88 153 27 153 24 136H126C121 151 66 142 86 212" fill={paint("melt")} />
      <path
        d="M71 212Q63 178 71 134"
        fill="none"
        stroke="#fff497"
        strokeWidth="5"
        strokeDasharray="12 5"
        className="gl-stream"
      />
      <rect y={land ? 83 : 114} width="360" height={land ? 52 : 21} fill={paint("basalt")} />
      <rect y="114" width="360" height="98" fill={paint("grain")} />
      {!land && (
        <>
          <rect width="360" y="83" height="31" fill={paint("water")} />
          {waves(83, 360)}
          <path d="M0 83H360" stroke="white" strokeWidth="1.8" />
        </>
      )}
      <g transform={`translate(${x} 0)`}>
        {series(5).map((i) =>
          land ? (
            <g key={i} transform={`translate(${i * 78} 0)`}>
              <path d="M-42 84L-24 70Q0 98 24 72L42 84Z" fill="#736452" />
              <ellipse cy="79" rx="15" ry="3" fill="#458797" />
              {trees(24, 38, () => 80, 4, 0.52)}
            </g>
          ) : (
            <g
              key={i}
              transform={`translate(${i * 78} 115) scale(1 ${Math.max(0.23, 1 - i * 0.21)})`}
            >
              <path d="M-45 0Q-15 -27 -7 -57L5 -57Q23 -16 47 0Z" fill={paint("basalt")} />
              <path
                d="M-45 0Q-15 -27 -7 -57L-1 -53L-15 -23L-11 -21L-28 -3Z"
                fill={i ? "#749055" : "#af7553"}
              />
              <path d="M-7 -57L5 -57L10 -45L-1 -52Z" fill="#35272a" />
              {series(6).map((j) => (
                <path
                  key={j}
                  d={`M${-7 - j * 5} ${-48 + j * 9}L-2 ${-53 + j * 8}L${7 + j * 5} ${-50 + j * 9}`}
                  fill="none"
                  stroke="#c9a078"
                  opacity=".53"
                />
              ))}
            </g>
          ),
        )}
      </g>
      {!land && (
        <>
          <g opacity={dying}>
            <path
              d={`M70 136L${x} 58l-8 18 1 4-9 10`}
              fill="none"
              stroke="#eb4015"
              strokeWidth="6"
            />
            <path
              d={`M70 136L${x} 58l-8 18 1 4-9 10`}
              fill="none"
              stroke="#ffdf57"
              strokeWidth="2"
            />
            <circle cx={x} cy="56" r="16" fill={paint("sun")} />
            {series(12).map((i) => (
              <circle
                key={i}
                cx={x + noise(i) * 16 - 8}
                cy={57 - noise(i + 48) * 15}
                r={0.8 + noise(i)}
                fill="#e15027"
              />
            ))}
          </g>
          <g transform={`translate(70 115) scale(1 ${newborn})`}>
            <path d="M-33 0L-11 -13L-4 -26H4L16 -9L36 0" fill={paint("basalt")} />
            <path d="M0 18V-26L-8 -15" stroke="#ff9726" strokeWidth="4" fill="none" />
          </g>
        </>
      )}
      <path d="M70 46V156" stroke="#fff" strokeWidth="2" strokeDasharray="4 3" />
    </>
  );
});
export const WindMap = memo(function WindMap({ u, v }: { u: number; v: number }) {
  const a = (Math.atan2(-v, u) * 180) / Math.PI;
  return (
    <>
      <rect width="360" height="212" fill={paint("map")} />
      <path
        d="M0 0H170L122 31L135 40L94 55L82 81L107 102L101 125L68 121L38 147L55 159L0 189Z"
        fill="#6ca8bc"
        opacity=".68"
        stroke="#317992"
        strokeWidth="2"
      />
      <path
        d="M220 212L260 182L248 175L299 157L323 169L342 152L360 158V212Z"
        fill="#5896a7"
        opacity=".66"
      />
      {series(15).map((i) => (
        <path key={i} d={`M${i * 27} 0v212`} stroke="#376067" opacity=".2" strokeDasharray="2 3" />
      ))}
      {series(8).map((i) => (
        <path key={i} d={`M0 ${i * 27}H360`} stroke="#376067" opacity=".2" strokeDasharray="2 3" />
      ))}
      {series(10).map((i) => (
        <ellipse
          key={i}
          transform={`rotate(-27 255 65)`}
          cx="255"
          cy="65"
          rx={12 + i * 9}
          ry={7 + i * 4.3}
          fill="none"
          stroke="#698868"
          opacity=".45"
        />
      ))}
      {[38, 72, 106, 140, 174].map((y) => (
        <path key={y} d={`M0 ${y}H360`} stroke="#275865" strokeWidth="1.7" />
      ))}
      {Math.hypot(u, v) > 0.1 && (
        <g transform={`translate(180 106) rotate(${a})`}>
          {series(16).map((i) => (
            <g key={i} transform={`translate(${noise(i) * 55} ${(i - 7.5) * 24})`}>
              <path
                d="M-300 0H300"
                stroke="white"
                strokeWidth="1.6"
                opacity=".95"
                strokeDasharray="27 12"
                className="gl-stream"
              />
              <path
                d="M-144 -3l8 3-8 3M-44 -3l8 3-8 3M56 -3l8 3-8 3M156 -3l8 3-8 3"
                stroke="#246487"
                strokeWidth="1.8"
                fill="none"
              />
            </g>
          ))}
        </g>
      )}
      <g transform="translate(331 26)">
        <circle r="18" fill="#fff8df" stroke="#436572" />
        <path d="M0 -16L5 1L0 0L-5 1Z" fill="#be482d" />
        <path d="M0 15L5 1H-5Z" fill="#174051" />
      </g>
    </>
  );
});
