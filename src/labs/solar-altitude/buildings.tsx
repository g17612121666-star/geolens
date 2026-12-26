import { useState } from "react";
import { useT } from "@/lib/i18n";
import { StudyButton } from "../shared/study-button";
import { shadeAtWall } from "./spacing";

export function Buildings({ altitude }: { altitude: number }) {
  const tr = useT();
  const [open, setOpen] = useState(false);
  const [height, setHeight] = useState(24);
  const [gap, setGap] = useState(30);
  const result = shadeAtWall(altitude, height, gap);
  const top = 84 - height * 2,
    wall = 44 + gap * 2,
    edge = 44 + 2 * Math.min(gap, result?.length ?? 0),
    tip = 84 - 2 * (result?.shade ?? 0);
  return (
    <>
      <StudyButton aria-expanded={open} onClick={() => setOpen(!open)}>
        {tr("Building shadows")}
      </StudyButton>{" "}
      {open && (
        <div className="my-2 flex flex-wrap items-center gap-x-4 gap-y-1">
          <svg className="w-64 max-w-full" viewBox="0 0 256 99" aria-hidden="true">
            <rect width="256" height="99" rx="6" fill={result ? "#183540" : "#111d32"} />
            {result && (
              <>
                <path d={"M44 " + top + " L" + edge + " " + tip + " V84 H44Z"} fill="#0a1826" />
                <path
                  d={"M44 " + top + " L" + edge + " " + tip}
                  stroke="#ffcb79"
                  strokeWidth="1.6"
                />
                <path d={"M44 84 H" + edge} stroke="#75cce8" strokeWidth="3" />
              </>
            )}
            {[14, wall].map((x, i) => (
              <g key={x}>
                <rect
                  x={x}
                  y={top}
                  width="30"
                  height={84 - top}
                  fill={result ? "#adbfbc" : "#425264"}
                />
                <rect x={x - 1} y={top - 2} width="32" height="2" fill="#d0c7ad" />
                {Array.from({ length: Math.floor(height / 3) }, (_, j) => (
                  <path
                    key={j}
                    d={"M" + (x + 4) + " " + (80 - j * 6) + "h5m4 0h5m4 0h5"}
                    stroke={result ? "#294452" : "#d7ad65"}
                    strokeWidth="3"
                  />
                ))}
                {i === 1 && result && (
                  <rect x={x} y={tip} width="30" height={84 - tip} fill="#061736" opacity=".7" />
                )}
              </g>
            ))}
            <path d="M4 84H252" stroke="#8cac95" />
            <text x={(wall + 44) / 2} y="95" fontSize="10" textAnchor="middle" fill="#d3ede8">
              {gap} m
            </text>
          </svg>
          <div className="flex-1 basis-52 text-xs">
            <label className="flex items-center justify-between gap-1">
              {tr("Height {h} m", { h: height })}
              <input
                aria-label={tr("Building height")}
                type="range"
                className="w-28 accent-glacier"
                min="6"
                max="39"
                step="3"
                value={height}
                onChange={(e) => setHeight(e.target.valueAsNumber)}
              />
            </label>
            <label className="flex items-center justify-between gap-1">
              {tr("Gap {g} m", { g: gap })}
              <input
                aria-label={tr("Building gap")}
                type="range"
                className="w-28 accent-glacier"
                min="6"
                max="85"
                value={gap}
                onChange={(e) => setGap(e.target.valueAsNumber)}
              />
            </label>
            <p className="text-glacier mt-1">
              {!result
                ? tr("No direct sunlight.")
                : result.shade > 0.005
                  ? tr("Shade reaches {s} m up the second wall.", { s: result.shade.toFixed(2) })
                  : tr("Sunlight reaches the foot of the second wall.")}
            </p>
            {result && <p>{tr("Shadow on open ground {d} m", { d: result.length.toFixed(1) })}</p>}
            <p className="text-mist">
              {tr(
                "This slice follows the shadow as the Sun moves. Both buildings stand on level ground.",
              )}
            </p>
          </div>
        </div>
      )}
    </>
  );
}
