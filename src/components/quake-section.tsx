/**
 * The Live earthquakes tool's depth cross-section: the line on the globe, picking a line's ends,
 * and the chart of the earthquakes beneath it.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { Line } from "@react-three/drei";
import { latLonToXYZ, xyzToLatLon } from "@/lib/geo";
import { DEPTH_COLOUR, depthClass } from "@/lib/quakes";
import {
  HALF_WIDTH_KM,
  MAX_DEPTH_KM,
  depthStretch,
  distanceStep,
  pointOnSection,
  type Crossing,
  type Frame,
  type LatLon,
  type SectionQuake,
} from "@/lib/quake-section";
import { useLang, useT, type Lang } from "@/lib/i18n";

const GLOBE_LINE = 1.007;
const toScene = (p: LatLon, r: number) => latLonToXYZ(p.lat, p.lon, r);

function letterTexture(letter: string) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const g = canvas.getContext("2d")!;
  g.beginPath();
  g.arc(64, 64, 54, 0, Math.PI * 2);
  g.fillStyle = "#0b1813";
  g.fill();
  g.lineWidth = 9;
  g.strokeStyle = "#ffffff";
  g.stroke();
  g.fillStyle = "#ffffff";
  g.font = "700 68px system-ui, sans-serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(letter, 64, 69);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** A lettered end marker; the globe hides it when it is round the far side. */
function EndMarker({ letter, at }: { letter: string; at: LatLon }) {
  const texture = useMemo(() => letterTexture(letter), [letter]);
  useEffect(() => () => texture.dispose(), [texture]);
  return (
    <sprite position={toScene(at, 1.035)} scale={[0.075, 0.075, 1]}>
      <spriteMaterial map={texture} transparent toneMapped={false} />
    </sprite>
  );
}

/** The section line, the edges of its band, and its lettered ends. */
export function SectionOnGlobe({ frame, start }: { frame: Frame | null; start?: LatLon | null }) {
  const lines = useMemo(() => {
    if (!frame) return null;
    const steps = Math.max(24, Math.ceil(frame.lengthKm / 40));
    const track = (across: number, r: number) =>
      Array.from({ length: steps + 1 }, (_, i) =>
        toScene(pointOnSection(frame, (frame.lengthKm * i) / steps, across), r),
      );
    return {
      middle: track(0, GLOBE_LINE),
      left: track(HALF_WIDTH_KM, GLOBE_LINE - 0.001),
      right: track(-HALF_WIDTH_KM, GLOBE_LINE - 0.001),
      a: pointOnSection(frame, 0),
      b: pointOnSection(frame, frame.lengthKm),
    };
  }, [frame]);
  return (
    <>
      {lines && (
        <>
          <Line points={lines.middle} color="#ffffff" lineWidth={2.6} toneMapped={false} />
          {[lines.left, lines.right].map((edge, i) => (
            <Line
              key={i}
              points={edge}
              color="#ffffff"
              lineWidth={1.2}
              dashed
              dashSize={0.012}
              gapSize={0.01}
              transparent
              opacity={0.7}
              toneMapped={false}
            />
          ))}
          <EndMarker letter="A" at={lines.a} />
          <EndMarker letter="B" at={lines.b} />
        </>
      )}
      {!lines && start && <EndMarker letter="A" at={start} />}
    </>
  );
}

const sphere = new THREE.Sphere(new THREE.Vector3(), 1);

/** Catches a tap or click on the globe while a line is being drawn; a drag still turns it. */
export function PickSurface({ onPick }: { onPick: (point: LatLon) => void }) {
  useEffect(() => () => void (document.body.style.cursor = "auto"), []);
  return (
    <mesh
      onClick={(e) => {
        if (e.delta > 6) return;
        e.stopPropagation();
        const hit = e.ray.intersectSphere(sphere, new THREE.Vector3());
        if (hit) onPick(xyzToLatLon(hit.x, hit.y, hit.z));
      }}
      onPointerOver={() => void (document.body.style.cursor = "crosshair")}
      onPointerOut={() => void (document.body.style.cursor = "auto")}
    >
      <sphereGeometry args={[1.05, 48, 32]} />
      <meshBasicMaterial transparent opacity={0} depthWrite={false} />
    </mesh>
  );
}

const dotRadius = (mag: number) => 1.8 + 1.15 * Math.max(0, mag - 4.5);
const DEPTHS = [0, 100, 200, 300, 400, 500, 600, 700];

const fmtDate = (t: number, lang: Lang) =>
  new Date(t).toLocaleDateString(lang === "es" ? "es-US" : "en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });

/**
 * Depth against distance along the line, with depth down. Drawn to true scale wherever the space
 * allows; on a narrow screen depth is stretched, and the caption says by how much.
 */
export function SectionChart({
  frame,
  quakes,
  crossings,
  fromLabel,
  toLabel,
  label,
  km,
}: {
  frame: Frame;
  quakes: SectionQuake[];
  crossings: Crossing[];
  fromLabel: string;
  toLabel: string;
  /** A sentence for screen readers saying what the chart shows. */
  label: string;
  km: (value: number) => string;
}) {
  const t = useT();
  const lang = useLang();
  const box = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState(880);
  const [hover, setHover] = useState<SectionQuake | null>(null);
  useEffect(() => {
    const element = box.current;
    if (!element) return;
    const measure = () => setRoom(Math.max(280, Math.round(element.clientWidth)));
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    measure();
    return () => observer.disconnect();
  }, []);
  const compact = room < 560;
  const m = { left: compact ? 52 : 58, right: compact ? 12 : 20, top: 54, bottom: 46 };
  const length = frame.lengthKm;
  const space = room - m.left - m.right;
  // Pixels per kilometer, the same both ways unless the screen is too narrow for that.
  const scale = Math.min(space / length, (compact ? 300 : 560) / MAX_DEPTH_KM);
  const plotW = Math.round(Math.max(scale * length, Math.min(space, 360)));
  const plotH = Math.round(Math.max(compact ? 190 : 240, scale * MAX_DEPTH_KM));
  const stretch = depthStretch(plotW, plotH, length);
  const x = (along: number) => m.left + (along / length) * plotW;
  const y = (depth: number) =>
    m.top + (Math.min(MAX_DEPTH_KM, Math.max(0, depth)) / MAX_DEPTH_KM) * plotH;
  let step = distanceStep(length);
  if ((plotW * step) / length < 58) step *= 2;
  const ticks: number[] = [];
  for (let d = 0; d <= length + 1e-6; d += step) ticks.push(d);
  // Largest first, so small events stay visible on top of large ones.
  const dots = useMemo(() => [...quakes].sort((p, q) => q.mag - p.mag), [quakes]);
  const width = m.left + plotW + m.right,
    height = m.top + plotH + m.bottom;

  function pick(clientX: number, clientY: number, svg: SVGSVGElement) {
    const rect = svg.getBoundingClientRect();
    const px = clientX - rect.left,
      py = clientY - rect.top;
    let best: SectionQuake | null = null,
      bestDistance = 12;
    for (const q of dots) {
      const d = Math.hypot(x(q.alongKm) - px, y(q.depthKm) - py) - dotRadius(q.mag);
      if (d < bestDistance) {
        best = q;
        bestDistance = d;
      }
    }
    setHover(best);
  }

  const tip = hover && {
    left: Math.min(width - 224, Math.max(0, x(hover.alongKm) - 110)),
    top: y(hover.depthKm) + (y(hover.depthKm) > height - 120 ? -104 : 14),
  };
  const across = Math.round(100 * stretch);
  return (
    <div ref={box} className="w-full">
      <div className="relative" style={{ width }}>
        <svg
          width={width}
          height={height}
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label={label}
          className="block touch-pan-y select-none"
          onPointerMove={(e) => pick(e.clientX, e.clientY, e.currentTarget)}
          onPointerDown={(e) => pick(e.clientX, e.clientY, e.currentTarget)}
          onPointerLeave={(e) => e.pointerType === "mouse" && setHover(null)}
        >
          <rect x={m.left} y={m.top} width={plotW} height={plotH} className="fill-white/[0.03]" />
          {DEPTHS.map((d) => (
            <g key={d}>
              <line
                x1={m.left}
                x2={m.left + plotW}
                y1={y(d)}
                y2={y(d)}
                className={d === 0 ? "stroke-white/60" : "stroke-white/10"}
              />
              <text
                x={m.left - 7}
                y={y(d)}
                dy="0.32em"
                textAnchor="end"
                className="fill-mist text-[11px]"
              >
                {d}
              </text>
            </g>
          ))}
          {ticks.map((d) => (
            <g key={d}>
              <line
                x1={x(d)}
                x2={x(d)}
                y1={m.top + plotH}
                y2={m.top + plotH + 5}
                className="stroke-white/40"
              />
              <text
                x={x(d)}
                y={m.top + plotH + 18}
                textAnchor={d === 0 ? "start" : "middle"}
                className="fill-mist text-[11px]"
              >
                {d.toLocaleString("en-US")}
              </text>
            </g>
          ))}
          <text
            transform={`translate(12 ${m.top + plotH / 2}) rotate(-90)`}
            textAnchor="middle"
            className="fill-mist text-[11px]"
          >
            {t("Depth (km)")}
          </text>
          <text
            x={m.left + plotW / 2}
            y={m.top + plotH + 38}
            textAnchor="middle"
            className="fill-mist text-[11px]"
          >
            {t("Distance from A (km)")}
          </text>
          <text x={m.left} y={17} className="fill-chalk text-[13px] font-semibold">
            {"A "}
            <tspan className="fill-mist font-normal">{fromLabel}</tspan>
          </text>
          <text x={m.left + plotW} y={17} textAnchor="end" className="fill-chalk text-[13px]">
            <tspan className="fill-mist">{toLabel}</tspan>
            <tspan className="font-semibold">{" B"}</tspan>
          </text>
          {crossings.map((c) => {
            const cx = x(c.alongKm);
            return (
              <g key={c.alongKm}>
                <path
                  d={`M${cx - 6} ${m.top - 13}L${cx + 6} ${m.top - 13}L${cx} ${m.top - 2}Z`}
                  className={c.trench ? "fill-chalk" : "fill-none stroke-chalk"}
                />
                {c.trench && (
                  <text
                    x={Math.min(m.left + plotW - 24, Math.max(m.left + 24, cx))}
                    y={m.top - 18}
                    textAnchor="middle"
                    className="fill-chalk text-[11px]"
                  >
                    {t("Trench")}
                  </text>
                )}
              </g>
            );
          })}
          {dots.map((q) => (
            <circle
              key={q.id}
              cx={x(q.alongKm)}
              cy={y(q.depthKm)}
              r={dotRadius(q.mag)}
              fill={DEPTH_COLOUR[depthClass(q.depthKm)]}
              fillOpacity={0.85}
              stroke="#0b1813"
              strokeOpacity={0.7}
              strokeWidth={0.6}
            />
          ))}
          {hover && (
            <circle
              cx={x(hover.alongKm)}
              cy={y(hover.depthKm)}
              r={dotRadius(hover.mag) + 3}
              className="fill-none stroke-white"
              strokeWidth={1.5}
            />
          )}
        </svg>
        {hover && tip && (
          <div
            className="pointer-events-none absolute w-[224px] rounded-lg border border-white/15 bg-basalt/95 px-3 py-2 text-xs leading-5 text-chalk"
            style={{ left: tip.left, top: tip.top }}
          >
            <p className="font-semibold">
              {t("M{mag} · depth {depth}", {
                mag: hover.mag.toFixed(1),
                depth: km(hover.depthKm),
              })}
            </p>
            <p className="text-mist">
              {t("{distance} from A · {date}", {
                distance: km(hover.alongKm),
                date: fmtDate(hover.time, lang),
              })}
            </p>
            {/* USGS names the place in English. */}
            {hover.place && (
              <p lang="en" className="text-mist">
                {hover.place}
              </p>
            )}
          </div>
        )}
      </div>
      <p className="mt-3 text-sm leading-6 text-mist">
        {Math.abs(stretch - 1) < 0.05
          ? t("Drawn to scale: depth and distance share one scale.")
          : stretch > 1
            ? t(
                "Depth is stretched: 100 km down is drawn as long as {n} km across, so slopes look steeper than they are.",
                { n: across },
              )
            : t(
                "Depth is squeezed: 100 km down is drawn as long as {n} km across, so slopes look gentler than they are.",
                { n: across },
              )}
      </p>
    </div>
  );
}
