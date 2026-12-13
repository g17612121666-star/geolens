import { useId, useRef, type ReactNode } from "react";
import { Maximize2, X } from "lucide-react";
import { useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/**
 * Building blocks for Geolens's own labelled teaching diagrams. Diagrams are drawn in SVG on a
 * light "paper" panel in both themes, like a textbook figure, so their colors stay fixed.
 * Labels are passed through t() by each diagram, so the Spanish site shows Spanish labels.
 */

/** Fixed diagram colors. */
export const C = {
  paper: "#fbfaf5",
  ink: "#1d2520",
  muted: "#5d6862",
  line: "#2b3430",
  sky: "#e7f1fa",
  rock: "#d2ad62",
  rockDark: "#a9853e",
  rockLight: "#e8cf98",
  stone: "#a3a7a2",
  stoneDark: "#7d827c",
  water: "#3f7fcb",
  waterLight: "#a9cbee",
  ice: "#e3f3fb",
  iceEdge: "#8cbcd6",
  soil: "#8b5e3c",
  soilDark: "#6b4529",
  grass: "#6aa84f",
  leaf: "#4f8a3a",
  magma: "#d9482b",
  mantle: "#e8924a",
  outerCore: "#f0b443",
  innerCore: "#f7dc7a",
  crust: "#9c7b56",
  warm: "#d64a3d",
  cool: "#2f6fbf",
  sun: "#f6c445",
  cloud: "#ffffff",
  cloudEdge: "#9aa6ae",
  space: "#1c2333",
  land: "#9cc07a",
  sea: "#bcd8f2",
} as const;

export type Pt = readonly [number, number];

/** Splits a label into lines of at most `max` characters, at spaces. */
export function wrap(text: string, max: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(" ")) {
    if (line && (line + " " + word).length > max) {
      lines.push(line);
      line = word;
    } else line = line ? line + " " + word : word;
  }
  if (line) lines.push(line);
  return lines;
}

/** A text label, wrapped to `max` characters a line, with an optional leader line to `to`. */
export function Label({
  x,
  y,
  text,
  anchor = "start",
  max = 18,
  size = 15,
  to,
  color = C.ink,
  weight = 500,
  halo = true,
}: {
  x: number;
  y: number;
  text: string;
  anchor?: "start" | "middle" | "end";
  max?: number;
  size?: number;
  to?: Pt;
  color?: string;
  weight?: number;
  /** A paper-colored outline that keeps the label readable over drawings. */
  halo?: boolean;
}) {
  const lines = wrap(text, max);
  const lead = size * 1.15;
  return (
    <g>
      {to && (
        <line
          x1={x}
          y1={to[1] > y ? y + (lines.length - 1) * lead + 5 : y - size * 0.85}
          x2={to[0]}
          y2={to[1]}
          stroke={C.line}
          strokeWidth={1.2}
        />
      )}
      {to && <circle cx={to[0]} cy={to[1]} r={2.4} fill={C.line} />}
      <text
        x={x}
        y={y}
        textAnchor={anchor}
        fontSize={size}
        fontWeight={weight}
        fill={color}
        stroke={halo ? C.paper : undefined}
        strokeWidth={halo ? 3.5 : undefined}
        strokeLinejoin="round"
        paintOrder="stroke"
      >
        {lines.map((l, i) => (
          <tspan key={i} x={x} dy={i === 0 ? 0 : lead}>
            {l}
          </tspan>
        ))}
      </text>
    </g>
  );
}

/** A straight or gently curved arrow. `bend` lifts the middle of the arrow sideways. */
export function Arrow({
  from,
  to,
  color = C.ink,
  width = 2.5,
  head = 10,
  bend = 0,
  dashed = false,
  both = false,
}: {
  from: Pt;
  to: Pt;
  color?: string;
  width?: number;
  head?: number;
  bend?: number;
  dashed?: boolean;
  both?: boolean;
}) {
  const [x1, y1] = from;
  const [x2, y2] = to;
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  const len = Math.hypot(x2 - x1, y2 - y1) || 1;
  const nx = -(y2 - y1) / len;
  const ny = (x2 - x1) / len;
  const cx = mx + nx * bend;
  const cy = my + ny * bend;
  const tip = (px: number, py: number, qx: number, qy: number) => {
    const a = Math.atan2(py - qy, px - qx);
    const w = head * 0.55;
    const bx = px - Math.cos(a) * head;
    const by = py - Math.sin(a) * head;
    return `${px},${py} ${bx + Math.sin(a) * w},${by - Math.cos(a) * w} ${bx - Math.sin(a) * w},${by + Math.cos(a) * w}`;
  };
  // Stop the line short of the tip so its end does not poke through the head.
  const a2 = Math.atan2(y2 - cy, x2 - cx);
  const ex = x2 - Math.cos(a2) * head * 0.8;
  const ey = y2 - Math.sin(a2) * head * 0.8;
  const a1 = Math.atan2(y1 - cy, x1 - cx);
  const sx = both ? x1 - Math.cos(a1) * head * 0.8 : x1;
  const sy = both ? y1 - Math.sin(a1) * head * 0.8 : y1;
  return (
    <g>
      <path
        d={bend ? `M${sx},${sy} Q${cx},${cy} ${ex},${ey}` : `M${sx},${sy} L${ex},${ey}`}
        fill="none"
        stroke={color}
        strokeWidth={width}
        strokeLinecap="round"
        strokeDasharray={dashed ? "6 5" : undefined}
      />
      <polygon points={tip(x2, y2, cx, cy)} fill={color} />
      {both && <polygon points={tip(x1, y1, cx, cy)} fill={color} />}
    </g>
  );
}

/** Thin paper-colored gaps between the panels of a diagram split into equal columns. */
export function PanelGaps({ at, height = 300 }: { at: number[]; height?: number }) {
  return (
    <g>
      {at.map((x) => (
        <line key={x} x1={x} y1={0} x2={x} y2={height} stroke={C.paper} strokeWidth={4} />
      ))}
    </g>
  );
}

/** A planet or moon lit on the half that faces `toward` (degrees; 180 = light from the left). */
export function LitBody({
  x,
  y,
  r,
  toward = 180,
  lit = "#7fb2e6",
  dark = "#2c3a4d",
  edge = "#1d2520",
}: {
  x: number;
  y: number;
  r: number;
  toward?: number;
  lit?: string;
  dark?: string;
  edge?: string;
}) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${toward})`}>
      <circle r={r} fill={dark} />
      <path d={`M0,${-r} A${r},${r} 0 0 1 0,${r} Z`} fill={lit} />
      <circle r={r} fill="none" stroke={edge} strokeWidth={1} />
    </g>
  );
}

/** A small cloud shape centered on (x, y). */
export function Cloud({
  x,
  y,
  s = 1,
  fill = C.cloud,
}: {
  x: number;
  y: number;
  s?: number;
  fill?: string;
}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path
        d="M-34,10 a14,14 0 0 1 4,-22 a18,18 0 0 1 30,-8 a16,16 0 0 1 28,8 a12,12 0 0 1 6,22 z"
        fill={fill}
        stroke={C.cloudEdge}
        strokeWidth={1.4}
      />
    </g>
  );
}

/** Raindrops falling below a point. */
export function Rain({
  x,
  y,
  w = 50,
  n = 6,
  color = C.water,
}: {
  x: number;
  y: number;
  w?: number;
  n?: number;
  color?: string;
}) {
  return (
    <g stroke={color} strokeWidth={2} strokeLinecap="round">
      {Array.from({ length: n }, (_, i) => {
        const px = x - w / 2 + (w / Math.max(1, n - 1)) * i;
        const py = y + (i % 2) * 8;
        return <line key={i} x1={px} y1={py} x2={px - 4} y2={py + 12} />;
      })}
    </g>
  );
}

/** A simple sun: a disc with rays. */
export function Sun({ x, y, r = 18 }: { x: number; y: number; r?: number }) {
  return (
    <g>
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2;
        return (
          <line
            key={i}
            x1={x + Math.cos(a) * (r + 4)}
            y1={y + Math.sin(a) * (r + 4)}
            x2={x + Math.cos(a) * (r + 11)}
            y2={y + Math.sin(a) * (r + 11)}
            stroke={C.sun}
            strokeWidth={2.5}
            strokeLinecap="round"
          />
        );
      })}
      <circle cx={x} cy={y} r={r} fill={C.sun} stroke="#d9a21f" strokeWidth={1.5} />
    </g>
  );
}

/** A simple conifer-free tree. */
export function Tree({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x={-2} y={-14} width={4} height={14} fill={C.soilDark} />
      <circle cx={0} cy={-20} r={10} fill={C.leaf} />
    </g>
  );
}

/**
 * A labelled diagram in a figure, with a caption, an "Enlarge" button that opens it full size,
 * and the credit and scale note every Geolens diagram carries.
 */
export function DiagramFigure({
  title,
  caption,
  width = 480,
  height = 300,
  scale = "schematic",
  className,
  bare = false,
  children,
}: {
  title: string;
  caption?: string;
  width?: number;
  height?: number;
  /** "schematic" adds "Schematic, not to scale."; "none" adds nothing. */
  scale?: "schematic" | "none";
  className?: string;
  /** Picture only: no caption, credit or Enlarge button (for small card pictures). */
  bare?: boolean;
  children: ReactNode;
}) {
  const t = useT();
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const svg = (big: boolean) => (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-labelledby={big ? undefined : `${id}-t`}
      aria-label={big ? title : undefined}
      className={cn("block h-auto w-full", big && "max-h-[80vh]")}
      style={{ fontFamily: "var(--font-sans)" }}
    >
      {!big && <title id={`${id}-t`}>{title}</title>}
      <rect width={width} height={height} fill={C.paper} />
      {children}
    </svg>
  );
  if (bare) return <div className={cn("overflow-hidden rounded-xl", className)}>{svg(false)}</div>;
  return (
    <figure
      className={cn("my-3 overflow-hidden rounded-xl border border-white/10 bg-void", className)}
    >
      <div className="relative">
        {svg(false)}
        <button
          type="button"
          onClick={() => dialog.current?.showModal()}
          className="absolute right-2 top-2 flex h-9 w-9 items-center justify-center rounded-full border border-black/10 bg-white/85 text-[#1d2520] shadow-sm hover:bg-white"
          aria-label={t("Enlarge the diagram: {title}", { title })}
          title={t("Enlarge")}
        >
          <Maximize2 className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
      <figcaption className="px-4 py-3 text-sm leading-6 text-mist">
        <span className="font-medium text-chalk">{title}. </span>
        {caption && <>{caption} </>}
        {scale === "schematic" && <>{t("Schematic, not to scale.")} </>}
        <span className="text-mist/80">{t("Diagram: Geolens.")}</span>
      </figcaption>
      <dialog
        ref={dialog}
        className="m-auto w-[min(96vw,1000px)] rounded-2xl bg-[#fbfaf5] p-0 backdrop:bg-black/70"
        onClick={(e) => {
          if (e.target === e.currentTarget) dialog.current?.close();
        }}
      >
        <div className="flex items-center justify-between gap-3 px-4 py-2 text-[#1d2520]">
          <p className="font-semibold">{title}</p>
          <button
            type="button"
            onClick={() => dialog.current?.close()}
            className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-black/5"
            aria-label={t("Close")}
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        {svg(true)}
      </dialog>
    </figure>
  );
}
