import type { Tr } from "./live-diagram";
import { clock, degree, solsticeAngles } from "../../lib/sky-lab";
import { skyPosition } from "../../labs/solar-altitude/sky";
import { useId } from "react";
const gold = "#ffd287",
  mint = "#72efdc",
  milk = "#eef7ff";
const ticks = (n: number) => Array.from({ length: n }, (_, i) => i);
function tag(x: number, y: number, text: string, c = milk, size = 12) {
  return (
    <text
      x={x}
      y={y}
      textAnchor="middle"
      fontSize={size}
      fill={c}
      fontWeight="600"
      stroke="#0d1a2a"
      strokeWidth="2.5"
      paintOrder="stroke"
    >
      {text}
    </text>
  );
}
function Stage({ children }: { children: React.ReactNode }) {
  const id = useId();
  return (
    <>
      <defs>
        <linearGradient id={id} x2="0" y2="1">
          <stop stopColor="#0c1425" />
          <stop offset="1" stopColor="#163848" />
        </linearGradient>
      </defs>
      <rect width="360" height="212" fill={`url(#${id})`} />
      {ticks(88).map((i) => (
        <circle
          key={i}
          cx={(i * 137.17) % 360}
          cy={(i * i * 4.33) % 212}
          r={i % 6 === 0 ? 0.95 : 0.53}
          fill="#daf4ff"
          opacity={0.2 + (i % 5) * 0.1}
        />
      ))}
      {children}
    </>
  );
}
function Sun({ x, y, r = 11 }: { x: number; y: number; r?: number }) {
  const id = useId();
  return (
    <g transform={`translate(${x} ${y})`}>
      <defs>
        <radialGradient id={id}>
          <stop stopColor="#fffcdc" />
          <stop offset=".32" stopColor="#ffd074" />
          <stop offset=".34" stopColor="#fda345" stopOpacity=".48" />
          <stop offset="1" stopColor="#ffa345" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle r={r * 3} fill={`url(#${id})`} />
    </g>
  );
}
export function World({ hour, L }: { hour: number; L: Tr }) {
  const id = useId(),
    x = 106,
    y = 27 + (90 - 40.7) * 0.86,
    start = 106 + (12 - hour) * 15 - 90;
  return (
    <Stage>
      <defs>
        <clipPath id={id}>
          <rect x="0" y="27" width="360" height="155" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${id})`}>
        <image
          href="/textures/earth-day-small.webp"
          y={27}
          width={360}
          height={155}
          preserveAspectRatio="none"
        />
        {[-360, 0, 360].map((v) => (
          <g key={v} transform={`translate(${start + v} 0)`}>
            <rect width="180" y="27" height="155" fill="#ffce78" opacity=".13" />
            <rect x="180" y="27" width="180" height="155" fill="#020b20" opacity=".84" />
            <path d="M0 27v155 M180 27v155" stroke={gold} strokeDasharray="4 3" />
            <Sun x={90} y={106} r={10} />
          </g>
        ))}
        {ticks(23).map((i) => (
          <path key={i} d={`M${15 + i * 15} 27v155`} stroke="#fff" opacity=".14" />
        ))}
        <path d="M0 104.5H360" stroke="white" opacity=".48" strokeDasharray="4 3" />
        <image
          href="/textures/earth-night-small.webp"
          width={360}
          y="27"
          height="155"
          preserveAspectRatio="none"
          opacity=".56"
          style={{ mixBlendMode: "screen" }}
        />
      </g>
      {tag(80, 18, L("New York", "Nueva York", "纽约") + "  " + clock(hour), mint)}
      {tag(271, 18, "Greenwich  " + clock(hour + 74 / 15))}
      <path d={`M80 24L106 ${y}M271 24L180 60`} stroke={milk} strokeWidth=".9" />
      {[
        [x, y],
        [180, 60],
      ].map(([a, b]) => (
        <g key={a}>
          <circle cx={a} cy={b} r={7} fill="none" stroke="white" />
          <circle cx={a} cy={b} r={3.5} fill={a === 106 ? mint : milk} stroke="#142233" />
        </g>
      ))}
      {tag(
        180,
        201,
        L(
          "Each strip spans one solar hour",
          "Cada franja equivale a una hora solar",
          "每格相差一小时太阳时",
        ),
        gold,
      )}
    </Stage>
  );
}
function Disc({ f, first }: { f: number; first: boolean }) {
  const id = useId(),
    r = 67,
    edge = Math.abs(1 - 2 * f) * r;
  return (
    <g transform="translate(263 100)">
      <defs>
        <clipPath id={id}>
          <circle r={r} />
        </clipPath>
        <radialGradient id={id + "rim"}>
          <stop offset=".45" stopColor="#0c1523" stopOpacity="0" />
          <stop offset="1" stopColor="#090f19" stopOpacity=".46" />
        </radialGradient>
      </defs>
      <g clipPath={`url(#${id})`}>
        <rect x="-67" y="-67" width="134" height="134" fill="#d9d4c6" />
        <image
          href="/textures/moon.jpg"
          x="-134"
          y="-67"
          width="268"
          height="134"
          preserveAspectRatio="none"
        />
        <circle r={r} fill={`url(#${id}rim)`} />
        <path
          transform={first ? "" : "scale(-1 1)"}
          d={`M0 -67A67 67 0 0 0 0 67A${edge} 67 0 0 ${f > 0.5 ? 1 : 0} 0 -67`}
          fill="#081326"
          opacity=".89"
        />
      </g>
      <circle r={r} fill="none" stroke="#abbec7" opacity=".45" />
    </g>
  );
}
export function Month({ t, f, L, south }: { south: boolean; t: number; f: number; L: Tr }) {
  const x = 88 + 61 * Math.cos(t * 2 * Math.PI),
    y = 101 - 61 * Math.sin(t * 2 * Math.PI);
  return (
    <Stage>
      {ticks(5).map((i) => (
        <path
          key={i}
          d={`M172 ${61 + i * 20}h-20l4 -3m-4 3l4 3`}
          fill="none"
          stroke={gold}
          opacity=".75"
        />
      ))}
      {tag(88, 19, L("From above", "Desde arriba", "俯视轨道"))}
      {tag(263, 19, L("From Earth", "Desde la Tierra", "地面观测"))}
      <circle cx={88} cy={101} r={61} stroke="#b0bfcf" fill="none" opacity=".6" />
      <line x1="88" y1="101" x2={x} y2={y} stroke={mint} strokeDasharray="3 3" />
      <g transform="translate(88 101)">
        <circle r="18" fill="#1d5372" />
        <path d="M0 -18a18 18 0 0 1 0 36Z" fill="#5ca7d6" />
        <path fill="#a6c092" d="M3 -16L11 -12 14 -4 7 0 6 7 2 3 0 -6Z M8 10l5 -5 2 4 -4 3Z" />
        <circle r="18" fill="none" stroke="#bce8ff" />
      </g>
      {ticks(8).map((i) => (
        <g
          key={i}
          transform={`translate(88 101) rotate(${-45 * i}) translate(61 0) rotate(${45 * i})`}
        >
          <circle r="6" fill="#243344" stroke="#597486" />
          <path d="M0 -6a6 6 0 0 1 0 12Z" fill="#9dacb2" />
        </g>
      ))}
      <g transform={`translate(${x} ${y})`}>
        <circle r="12" fill="#243242" stroke={mint} strokeWidth="2" />
        <path d="M0 -11a11 11 0 0 1 0 22Z" fill="#fff0cb" />
      </g>
      <g transform={south ? "rotate(180 263 100)" : undefined}>
        <Disc f={f} first={t < 0.5} />
      </g>
      <path
        d={`M119 101 A31 31 0 0 ${t > 0.5 ? 1 : 0} ${88 + ((x - 88) * 31) / 61} ${101 + ((y - 101) * 31) / 61}`}
        stroke={gold}
        fill="none"
        strokeWidth="1.5"
      />
      {tag(
        88,
        138,
        Math.round((Math.acos(Math.max(-1, Math.min(1, 1 - 2 * f))) * 180) / Math.PI) + "°",
        gold,
      )}
      {tag(88, 193, L("Sunlight from right", "Luz desde la derecha", "日光从右侧照来"), gold)}
      {tag(
        263,
        193,
        south ? L("South up", "Sur arriba", "南朝上") : L("North up", "Norte arriba", "北朝上"),
        mint,
      )}
    </Stage>
  );
}
export function Year({ ny, sy, d, L }: { ny: number; sy: number; d: number; L: Tr }) {
  return (
    <Stage>
      <Sun x={29} y={55} r={15} />
      {ticks(5).map((i) => (
        <path
          key={i}
          d={`M53 ${31 + i * 12}h81l-5 -3m5 3l-5 3`}
          stroke={gold}
          opacity=".68"
          fill="none"
        />
      ))}
      <g transform="translate(182 57)">
        <circle r="43" fill="#1a3552" stroke="#85bbe1" />
        <path d="M0 -43a43 43 0 0 0 0 86Z" fill="#408aab" />
        <g transform={`rotate(${-d})`}>
          {[-60, -30, 0, 30, 60].map((a) => (
            <path
              key={a}
              d={`M${-43 * Math.cos(a * degree)} ${-43 * Math.sin(a * degree)}h${86 * Math.cos(a * degree)}`}
              stroke={a === 0 ? milk : "#9bd6dd"}
              opacity=".64"
            />
          ))}
          <path d="M0 -54V54" stroke="#fff" strokeWidth="1.5" />
          <circle cy="-52" r="3.3" fill={mint} />
        </g>
      </g>
      {tag(291, 45, L("Direct sun", "Sol vertical", "直射纬度"))}
      {tag(
        291,
        69,
        Math.abs(d).toFixed(1) + "°" + (Math.abs(d) < 0.05 ? "" : d > 0 ? " N" : " S"),
        gold,
        17,
      )}
      {[
        [L("New York", "Nueva York", "纽约"), ny],
        [L("Sydney", "Sídney", "悉尼"), sy],
      ].map(([name, v], i) => {
        const y = 122 + 36 * i,
          h = Number(v);
        return (
          <g key={i}>
            {tag(48, y + 4, String(name))}
            <rect x="98" y={y - 7} width="192" height="14" rx="7" fill="#081629" />
            <rect
              x={194 - h * 4}
              y={y - 7}
              width={h * 8}
              height="14"
              rx="7"
              fill={i ? gold : mint}
            />
            {tag(325, y + 4, h.toFixed(1) + " h")}
          </g>
        );
      })}
      {ticks(5).map((i) => (
        <g key={i}>
          <path d={`M${98 + i * 48} 174v6`} stroke={milk} />
          {tag(98 + i * 48, 197, String(i * 6))}
        </g>
      ))}
    </Stage>
  );
}
export function Sky({
  lat,
  d,
  h,
  L,
  overlay,
}: {
  overlay: boolean;
  lat: number;
  d: number;
  h: number;
  L: Tr;
}) {
  const id = useId();
  const y = (hour: number, angle = d) =>
    143 - (110 * Math.asin(skyPosition(lat, angle, hour, 1)[1])) / (Math.PI / 2);
  const path = (angle: number) =>
    ticks(145)
      .map((i) => [12 + (i * 336) / 144, y(i / 6, angle)].join(","))
      .join(" ");
  const x = 12 + h * 14;
  return (
    <Stage>
      <defs>
        <linearGradient id={id} x2="0" y2="1">
          <stop stopColor={y(h) > 143 ? "#071427" : "#245280"} />
          <stop offset=".7" stopColor={y(h) > 143 ? "#19314b" : "#5aa8bb"} />
          <stop offset="1" stopColor={y(h) > 143 ? "#725e75" : "#f6be82"} />
        </linearGradient>
        <clipPath id={id + "h"}>
          <rect width="360" height="143" />
        </clipPath>
      </defs>
      <rect width="360" height="144" fill={`url(#${id})`} />
      <path
        d="M0 124L47 104 75 119 102 110 149 136 221 142 280 112 303 120 340 100 360 112V144H0"
        fill="#486473"
      />
      <path d="M0 120Q55 143 193 142T360 117V144H0" fill="#183b45" />
      {ticks(39).map((i) => (
        <path
          key={i}
          d={`M${i * 10 - 10} 143l4 -${((8 + 6 * Math.sin(i * 3)) * Math.abs(i - 19)) / 19} 4 10Z`}
          fill="#11303c"
        />
      ))}
      {[30, 60, 90].map((a) => (
        <g key={a}>
          <path
            d={`M30 ${143 - (a * 110) / 90}H350`}
            stroke="white"
            opacity=".28"
            strokeDasharray="2 5"
          />
          {tag(15, 147 - (a * 110) / 90, a + "°", milk, 10)}
        </g>
      ))}
      <polyline
        points={path(d)}
        stroke={gold}
        strokeWidth="2.5"
        fill="none"
        clipPath={`url(#${id}h)`}
      />
      {overlay &&
        solsticeAngles.map((angle, i) => (
          <polyline
            key={i}
            points={path(angle)}
            stroke={i ? "#96bfff" : "#62efba"}
            strokeWidth="2"
            strokeDasharray="5 4"
            fill="none"
            clipPath={`url(#${id}h)`}
          />
        ))}
      <path d={`M${x} 12V176`} stroke="white" strokeDasharray="3 4" opacity=".7" />
      <path d="M0 143H360" stroke={gold} />
      {y(h) <= 143 ? (
        <Sun x={x} y={y(h)} r={9} />
      ) : (
        tag(180, 80, L("Below the horizon", "Bajo el horizonte", "太阳在地平线下"))
      )}
      {ticks(7).map((i) => (
        <g key={i}>
          <path d={`M${12 + 56 * i} 144v7`} stroke="white" />
          {tag(12 + 56 * i, 167, String(i * 4))}
        </g>
      ))}
      {tag(180, 195, L("Local solar time", "Hora solar local", "当地太阳时"), mint)}
    </Stage>
  );
}
export function Beam({ angle, L }: { angle: number; L: Tr }) {
  const a = Math.min(angle, 90) * degree;
  return (
    <Stage>
      {[0, a].map((b, i) => {
        const x = i ? 267 : 88,
          dy = Math.cos(b),
          width = Math.min(73, 22 / Math.max(0.01, dy));
        return (
          <g key={i}>
            {tag(
              x,
              22,
              i
                ? L("Selected latitude", "Latitud elegida", "所选纬度")
                : L("Overhead", "Sol vertical", "头顶直射"),
            )}
            <path d={`M${x - 75} 147h150l-14 22h-150Z`} fill="#26777b" stroke="#62a5ab" />
            {ticks(10).map((j) => (
              <path key={j} d={`M${x - 75 + j * 15} 147l-14 22`} stroke="#152d42" opacity=".65" />
            ))}
            <path d={`M${x} 42V147`} stroke="#cce1f3" strokeDasharray="3 4" />
            {dy > 1e-6 ? (
              <>
                <g transform={`translate(${x} 147) rotate(${-b / degree})`}>
                  <path
                    d={`M-22 -99H22V${Math.min(74, 22 * Math.tan(b))}L-22 ${-Math.min(74, 22 * Math.tan(b))}Z`}
                    fill="#ffc55e"
                    opacity=".27"
                  />
                  {ticks(5).map((j) => {
                    const u = j * 11 - 22;
                    return (
                      <path
                        key={j}
                        d={`M${u} -99V${Math.min(74, Math.max(-98, u * Math.tan(b)))}`}
                        stroke={gold}
                        opacity=".87"
                      />
                    );
                  })}
                </g>
                <path
                  d={`M${x - width} 147h${2 * width}l-14 22h${-2 * width}Z`}
                  fill={gold}
                  opacity=".82"
                />
                {tag(x, 194, (1 / dy).toFixed(2) + "×", gold, 16)}
              </>
            ) : (
              tag(x, 194, L("No direct sun", "Sin sol directo", "无直射光"))
            )}
          </g>
        );
      })}
    </Stage>
  );
}
