import { StudyButton } from "../shared/study-button";
import { useMemo, useState } from "react";
import { ScienceStudio, ScienceReadout } from "../shared/science-kit";

import { Runoff } from "../shared/runoff";
import { useLabState } from "@/lib/store/lab-controls";
import { useLabTick } from "@/labs/tick";
import { stormHydrograph, stormSection } from "@/lib/hydrology-science";
import { useT, useLang } from "@/lib/i18n";
export default function Hydrograph() {
  const tr = useT();
  const es = useLang() === "es";
  const [zoom, setZoom] = useState(false);
  const { params, t, setT } = useLabState("params", "t", "setT");
  useLabTick(1 / 40);
  const urban = params.urban ?? 0.2,
    rain = params.rain ?? 1,
    data = useMemo(() => stormHydrograph(urban, rain), [urban, rain]);
  const section = useMemo(() => stormSection(data), [data]);
  const hour = t * 24,
    index = Math.max(0, Math.round(hour / 0.05) - 1),
    row = data.rows[index],
    display = useMemo(
      () => data.rows.filter((r, i) => (i % 4 === 0 || r === data.peak || i === 479) && i < 480),
      [data],
    ),
    max = zoom ? Math.min(5, Math.ceil(data.peak.q * 5 + 0.2) / 5) : 5,
    // The 3D river and gauge use one fixed reference (just above the largest possible peak,
    // 4.92 m³/s), so a bigger flood looks bigger. Channel width grows roughly with √Q.
    flow = Math.min(1, row.q / 5),
    gauge = 0.72 * flow;
  const events = [2, data.peak.hour, 4, 12];
  const x = (h: number) => 40 + (h / 24) * 640,
    y = (q: number) => 92 - (q / max) * 76,
    path = display
      .map((r, i) => `${i ? "L" : "M"}${x(r.hour).toFixed(3)},${y(r.q).toFixed(3)}`)
      .join(" ");
  return (
    <>
      <ScienceStudio
        slug="hydrograph"
        scale={tr(
          "1 km² idealized catchment · relief, river width and vegetation enlarged · 24-hour storm view",
        )}
        trueScale={tr("Storm model uses SI volumes and time · land geometry is conceptual")}
        camera={[2.2, 5.7, 6.55]}
      >
        <Runoff
          kind="storm"
          urban={urban}
          rain={data.rainAt(hour) / 32}
          q={flow}
          spread={hour === 0 ? 0 : section[index].spread}
        />
        <group position={[0.45, 0.13, 2.04]}>
          <mesh position={[0, 0.36, 0]}>
            <boxGeometry args={[0.1, 0.72, 0.1]} />
            <meshStandardMaterial color="#a7aba1" roughness={0.85} />
          </mesh>
          <mesh position={[0, gauge / 2, 0.065]}>
            <boxGeometry args={[0.11, Math.max(0.004, gauge), 0.025]} />
            <meshStandardMaterial color="#85c7d8" roughness={0.35} />
          </mesh>
          <mesh position={[0, (0.72 * data.peak.q) / 5, 0.087]}>
            <boxGeometry args={[0.21, 0.019, 0.024]} />
            <meshBasicMaterial color="#facc80" />
          </mesh>
        </group>
      </ScienceStudio>
      <ScienceReadout>
        <div className="mb-1 flex flex-wrap items-center justify-center gap-2">
          {[tr("Heaviest rain"), tr("Peak discharge"), tr("Rain stops"), tr("Hour 12")].map(
            (n, i) => (
              <StudyButton
                key={n}
                aria-pressed={Math.abs(hour - events[i]) < 0.0001}
                onClick={() => {
                  setT(events[i] / 24);
                }}
              >
                {n}
              </StudyButton>
            ),
          )}
          <StudyButton aria-pressed={zoom} onClick={() => setZoom(!zoom)}>
            {es ? "Ampliar curva" : "Zoom curve"}
          </StudyButton>
        </div>
        <div className="pointer-events-auto">
          <svg
            viewBox="0 0 700 116"
            className="mx-auto h-28 w-full"
            role="img"
            aria-label={tr("Storm hydrograph: peak {q} cubic meters per second, lag {lag} hours", {
              q: data.peak.q.toFixed(2),
              lag: data.lag.toFixed(2),
            })}
          >
            {[0, 0.5, 1].map((f) => (
              <g key={f}>
                <line
                  x1="40"
                  x2="680"
                  y1={y(f * max)}
                  y2={y(f * max)}
                  stroke="#465256"
                  strokeDasharray="3 5"
                />
                <text
                  x="34"
                  y={y(f * max) + 4}
                  textAnchor="end"
                  fill="var(--color-mist)"
                  fontSize="11"
                >
                  {(f * max).toFixed(1)}
                </text>
              </g>
            ))}
            {display
              .filter((r) => r.rain > 0)
              .map((r) => (
                <rect
                  key={r.hour}
                  x={x(r.hour)}
                  y="5"
                  width="5"
                  height={((r.rain / 32) * 37).toFixed(3)}
                  fill="var(--color-sandstone)"
                  opacity=".6"
                />
              ))}
            {[
              [2, "var(--color-sandstone)"],
              [data.peak.hour, "var(--color-ice)"],
            ].map(([h, c]) => (
              <line
                key={String(c)}
                x1={x(Number(h))}
                x2={x(Number(h))}
                y1="44"
                y2="92"
                stroke={String(c)}
                strokeDasharray="2 3"
                opacity=".8"
              />
            ))}
            <path d={path + " L680 92 L40 92 Z"} fill="var(--color-ice)" opacity=".12" />
            <circle cx={x(hour)} cy={y(row.q)} r="4" fill="var(--color-chalk)" />
            <circle cx={x(data.peak.hour)} cy={y(data.peak.q)} r="3.5" fill="var(--color-ice)" />
            <path d={path} fill="none" stroke="var(--color-ice)" strokeWidth="2.5" />
            <line x1={x(hour)} x2={x(hour)} y1="4" y2="94" stroke="var(--color-chalk)" />
            {[0, 6, 12, 18, 24].map((h) => (
              <text
                key={h}
                x={x(h)}
                y="110"
                fill="var(--color-mist)"
                textAnchor="middle"
                fontSize="11"
              >
                {h} {"h"}
              </text>
            ))}
            <text x="4" y="9" fill="var(--color-ice)" fontSize="11">
              {"m³/s"}
            </text>
            <text x="680" y="13" textAnchor="end" fill="var(--color-sandstone)" fontSize="11">
              {tr("Rain: 0–32 mm/h (gold); Q (blue); dashed: rain and Q peaks")}
            </text>
          </svg>
          <input
            type="range"
            min="0"
            max=".999"
            step=".001"
            value={t}
            onChange={(e) => setT(Number(e.target.value))}
            aria-label={tr("Storm hour")}
            className="h-2 w-full accent-glacier"
          />
        </div>
        {tr("{hour} h · rain {rain} mm/h · Q {q} m³/s · peak {peak} m³/s · lag {lag} h.", {
          hour: hour.toFixed(2),
          rain: data.rainAt(hour).toFixed(1),
          q: row.q.toFixed(2),
          peak: data.peak.q.toFixed(2),
          lag: data.lag.toFixed(2),
        })}{" "}
        <div className="grid grid-cols-2 gap-4 mt-1 text-xs tabular-nums">
          <div>
            {es ? "Escorrentía en tránsito" : "Runoff in transit"} ·{" "}
            {hour === 0 ? 0 : Math.round(section[index].transit)} m³
            <div className="mt-1 h-1.5 rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-amber-300"
                style={{
                  width:
                    (hour === 0 ? 0 : Math.min(100, (100 * section[index].transit) / 18000)) + "%",
                }}
              />
            </div>
          </div>
          <div>
            {es ? "Ascenso del nivel freático" : "Water table rise"} ·{" "}
            {(hour === 0 ? 0 : section[index].riseCm).toFixed(2)} cm
            <div className="mt-1 h-1.5 rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-sky-300"
                style={{
                  width: (hour === 0 ? 0 : Math.min(100, (100 * section[index].riseCm) / 12)) + "%",
                }}
              />
            </div>
          </div>
        </div>
        <br />
        {tr("Runoff fraction {fraction}; storage time {tau} h in this model catchment.", {
          fraction: data.coefficient.toFixed(2),
          tau: data.tau.toFixed(2),
        })}
      </ScienceReadout>
    </>
  );
}
