import { hasPlayback } from "@/lib/labs/playback";
import {
  Pause,
  Play,
  RotateCcw,
  Tags,
  Maximize,
  Minimize,
  Spline,
  Layers2,
  Projector,
  Link2,
  Focus,
  Keyboard,
} from "lucide-react";
import type { LabMeta, ShowWhen } from "@/lib/labs/types";
import { useLabControls } from "@/lib/store/lab-controls";
import { defaultParams } from "@/lib/labs/defaults";
import { labShareUrl } from "@/labs/shared/url-state";
import { controlShown, sliderText, timeLabel, timeText } from "@/lib/labs/trials";
import { cn } from "@/lib/utils";
import { msg, useT } from "@/lib/i18n";
import { useState } from "react";

type LabPreset = { label: string; t?: number; params?: Record<string, number> };
const LAB_PRESETS: Record<string, LabPreset[]> = {
  seasons: [
    { label: msg("March equinox"), t: 0 },
    { label: msg("June solstice"), t: 0.25 },
    { label: msg("September equinox"), t: 0.5 },
    { label: msg("December solstice"), t: 0.75 },
  ],
  tides: [
    { label: msg("Spring tide"), t: 0 },
    { label: msg("Neap tide"), t: 0.25 },
  ],
  enso: [
    { label: msg("La Niña"), params: { enso: -1 } },
    { label: msg("Neutral"), params: { enso: 0 } },
    { label: msg("El Niño"), params: { enso: 1 } },
  ],
  "moon-phases": [
    { label: msg("New Moon"), t: 0 },
    { label: msg("First quarter"), t: 0.25 },
    { label: msg("Full Moon"), t: 0.5 },
    { label: msg("Last quarter"), t: 0.75 },
  ],
};

export function ControlBar({
  lab,
  fullscreen,
  onToggleFullscreen,
  onOpenKeys,
  viewTools = true,
}: {
  lab: LabMeta;
  fullscreen: boolean;
  onToggleFullscreen: () => void;
  onOpenKeys: () => void;
  /** Show labels, scale, projector, share, fullscreen and shortcuts here; off when a ViewTools rail shows them. */
  viewTools?: boolean;
}) {
  const playing = useLabControls((s) => s.playing);
  const speed = useLabControls((s) => s.speed);
  const explode = useLabControls((s) => s.explode);
  const slice = useLabControls((s) => s.slice);
  const params = useLabControls((s) => s.params);
  const toggle = useLabControls((s) => s.toggle);
  const setSpeed = useLabControls((s) => s.setSpeed);
  const setExplode = useLabControls((s) => s.setExplode);
  const setSlice = useLabControls((s) => s.setSlice);
  const setParam = useLabControls((s) => s.setParam);
  const setT = useLabControls((s) => s.setT);
  const reset = useLabControls((s) => s.reset);
  const resetView = useLabControls((s) => s.resetView);
  const t = useT();
  const presets = LAB_PRESETS[lab.slug];

  const playback = hasPlayback(lab, params, explode);
  // Hide controls that do nothing in the current view (for example a slider for one experiment).
  const shown = (c: { showWhen?: ShowWhen }) => controlShown(lab, params, c);
  const clock = timeLabel(lab, params, explode);

  return (
    <div
      data-lab-controls
      className="pointer-events-auto flex w-full flex-col gap-2 rounded-2xl border border-white/10 bg-basalt/90 px-3 py-2 shadow-[0_8px_30px_rgb(0_0_0/0.12)] backdrop-blur-xl md:flex-row md:flex-wrap md:items-center md:gap-x-4 md:gap-y-1.5"
    >
      <div className="flex flex-wrap items-center gap-1.5">
        {playback && (
          <IconBtn label={playing ? "Pause" : "Play"} onClick={toggle} showLabel primary>
            {playing ? <Pause className="size-4" /> : <Play className="size-4" />}
          </IconBtn>
        )}
        {playback && (
          <div className="flex rounded-[10px] bg-white/6 p-0.5">
            {[1, 2, 4].map((s) => (
              <button
                key={s}
                aria-pressed={speed === s}
                onClick={() => setSpeed(s)}
                className={cn(
                  "inline-flex h-9 min-w-10 items-center justify-center rounded-[8px] px-2 text-[13px] tabular-nums",
                  speed === s ? "bg-glacier text-basalt" : "text-mist hover:text-chalk",
                )}
              >
                {s}×
              </button>
            ))}
          </div>
        )}
        <IconBtn label={"Reset lab"} onClick={() => reset(defaultParams(lab))}>
          <RotateCcw className="size-4" />
        </IconBtn>
        <IconBtn label={"Reset view"} onClick={resetView}>
          <Focus className="size-4" />
        </IconBtn>
      </div>

      {clock && <TimeSlider lab={lab} label={clock} />}

      {presets && (
        <div role="group" aria-label={t("Quick presets")} className="flex flex-wrap items-center gap-1">
          {presets.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => {
                if (p.t !== undefined) setT(p.t);
                if (p.params) {
                  for (const [k, v] of Object.entries(p.params)) setParam(k, v);
                }
              }}
              className="inline-flex h-8 shrink-0 items-center rounded-full border border-white/15 bg-white/5 px-2.5 text-xs text-chalk transition-colors hover:border-glacier/60 hover:bg-glacier/15 hover:text-glacier"
            >
              {t(p.label)}
            </button>
          ))}
        </div>
      )}

      {lab.controls.extra?.filter(shown).map((ex) =>
        ex.options ? (
          <label key={ex.key} className="flex shrink-0 items-center gap-2 text-[13px] text-mist">
            <span>{ex.label}</span>
            <select
              aria-label={ex.label}
              className="min-h-10 max-w-56 rounded-lg border border-white/15 bg-basalt px-2.5 text-[13px] text-chalk"
              value={params[ex.key] ?? ex.default ?? ex.min}
              onChange={(e) => setParam(ex.key, Number(e.target.value))}
            >
              {ex.options.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <label key={ex.key} className="flex shrink-0 items-center gap-2">
            <span className="max-w-48 text-[13px] text-mist">{ex.label}</span>
            <input
              type="range"
              min={ex.min}
              max={ex.max}
              step={ex.step}
              value={params[ex.key] ?? ex.default ?? ex.min}
              onChange={(e) => setParam(ex.key, Number(e.target.value))}
              className="h-2 w-28 shrink-0 accent-sandstone"
              aria-label={ex.label}
              aria-valuenow={Number(params[ex.key] ?? ex.default ?? ex.min)}
              aria-valuetext={sliderText(params[ex.key] ?? ex.default ?? ex.min, ex.step, ex.unit)}
              suppressHydrationWarning
            />
            <span className="min-w-12 shrink-0 whitespace-nowrap text-[13px] tabular-nums text-chalk">
              {sliderText(params[ex.key] ?? ex.default ?? ex.min, ex.step, ex.unit)}
            </span>
          </label>
        ),
      )}

      {lab.controls.toggles?.filter(shown).map((tg) => {
        const on = (params[tg.key] ?? (tg.defaultOn ? 1 : 0)) > 0.5;
        return (
          <button
            key={tg.key}
            type="button"
            aria-pressed={on}
            onClick={() => setParam(tg.key, on ? 0 : 1)}
            className={cn(
              "inline-flex h-9 shrink-0 items-center rounded-full border px-3 text-[13px]",
              on
                ? "border-glacier/40 bg-glacier/15 text-glacier"
                : "border-white/10 text-mist hover:text-chalk",
            )}
          >
            {tg.label}
            <span className="ml-2 text-xs">{on ? t("On") : t("Off")}</span>
          </button>
        );
      })}

      <div
        className={cn(
          "flex flex-wrap items-center gap-1 md:ml-auto",
          (viewTools || lab.controls.explode || lab.controls.slice) &&
            "md:border-l md:border-white/10 md:pl-3",
        )}
      >
        {lab.controls.explode && (
          <label className="flex items-center gap-1.5 pr-2">
            <Layers2 className="size-3.5 text-mist" />
            <span className="text-[13px] text-mist">{t("Separate layers")}</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={explode}
              onChange={(e) => setExplode(Number(e.target.value))}
              className="h-2 w-16 accent-magma"
              aria-label={t("Separate layers")}
              aria-valuenow={explode}
              aria-valuetext={`${Math.round(explode * 100)}%`}
              suppressHydrationWarning
            />
            <output className="text-[13px] tabular-nums text-chalk">
              {Math.round(explode * 100)}%
            </output>
          </label>
        )}
        {lab.controls.slice && (
          <label className="flex items-center gap-1.5 pr-2">
            <Spline className="size-3.5 text-mist" />
            <span className="text-[13px] text-mist">{t("Cutaway")}</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={slice}
              onChange={(e) => setSlice(Number(e.target.value))}
              className="h-2 w-16 accent-ice"
              aria-label={t("Cutaway")}
              aria-valuenow={slice}
              aria-valuetext={`${Math.round(slice * 100)}%`}
              suppressHydrationWarning
            />
            <output className="text-[13px] tabular-nums text-chalk">
              {Math.round(slice * 100)}%
            </output>
          </label>
        )}
        {viewTools && (
          <ViewTools
            fullscreen={fullscreen}
            onToggleFullscreen={onToggleFullscreen}
            onOpenKeys={onOpenKeys}
          />
        )}
      </div>
    </div>
  );
}

/**
 * View tools: labels, teaching or physical scale, projector, share, fullscreen and shortcuts.
 * Inline in the control bar on phones and in projector mode; a slim rail beside the model on
 * laptops, so the controls fit on one row and the model gets the height.
 */
export function ViewTools({
  fullscreen,
  onToggleFullscreen,
  onOpenKeys,
  vertical = false,
}: {
  fullscreen: boolean;
  onToggleFullscreen: () => void;
  onOpenKeys: () => void;
  vertical?: boolean;
}) {
  const labels = useLabControls((s) => s.labels);
  const setLabels = useLabControls((s) => s.setLabels);
  const layout = useLabControls((s) => s.layout);
  const setLayout = useLabControls((s) => s.setLayout);
  const trueScale = useLabControls((s) => s.trueScale);
  const setTrueScale = useLabControls((s) => s.setTrueScale);
  const [copied, setCopied] = useState(false);
  const [shareFailed, setShareFailed] = useState(false);
  const t = useT();
  const group = (
    <>
      <IconBtn
        label={labels ? "Labels on" : "Labels off"}
        onClick={() => setLabels(!labels)}
        active={labels}
      >
        <Tags className="size-4" />
      </IconBtn>
      <IconBtn
        label={trueScale ? "Physical scale" : "Teaching scale"}
        onClick={() => setTrueScale(!trueScale)}
        active={trueScale}
      >
        <span className="text-[11px] font-semibold tabular-nums">{trueScale ? "1:1" : "×N"}</span>
      </IconBtn>
      <IconBtn
        label={layout === "projector" ? "Exit projector" : "Projector"}
        onClick={() => setLayout(layout === "projector" ? "hud" : "projector")}
        active={layout === "projector"}
      >
        <Projector className="size-4" />
      </IconBtn>
      <IconBtn
        label={copied ? "Link copied" : shareFailed ? "Copy from address bar" : "Share"}
        onClick={() => {
          const url = labShareUrl();
          if (!navigator.clipboard) {
            setShareFailed(true);
            return;
          }
          void navigator.clipboard
            .writeText(url)
            .then(() => {
              setCopied(true);
              setShareFailed(false);
              window.setTimeout(() => setCopied(false), 1600);
            })
            .catch(() => setShareFailed(true));
        }}
        active={copied}
      >
        <Link2 className="size-4" />
      </IconBtn>
      <IconBtn label={fullscreen ? "Exit fullscreen" : "Fullscreen"} onClick={onToggleFullscreen}>
        {fullscreen ? <Minimize className="size-4" /> : <Maximize className="size-4" />}
      </IconBtn>
      <IconBtn label="Shortcuts" onClick={onOpenKeys}>
        <Keyboard className="size-4" />
      </IconBtn>
    </>
  );
  if (!vertical) return group;
  return (
    <div
      role="toolbar"
      aria-label={t("View")}
      aria-orientation="vertical"
      className="pointer-events-auto flex w-12 flex-col items-center gap-1 rounded-2xl border border-white/10 bg-basalt/90 p-1 shadow-[0_8px_30px_rgb(0_0_0/0.12)] backdrop-blur-xl"
    >
      {group}
    </div>
  );
}

/** Icon buttons show a tooltip; only the primary action also shows its text. */
function IconBtn({
  children,
  onClick,
  label,
  active,
  showLabel,
  primary,
}: {
  children: React.ReactNode;
  onClick: () => void;
  label: string;
  active?: boolean;
  showLabel?: boolean;
  primary?: boolean;
}) {
  const t = useT();
  return (
    <button
      type="button"
      aria-label={t(label)}
      aria-pressed={active}
      title={t(label)}
      onClick={onClick}
      className={cn(
        "inline-flex h-10 min-w-10 items-center justify-center gap-2 rounded-lg px-2.5 text-[13px] text-chalk hover:bg-white/10",
        primary && "bg-glacier text-basalt hover:bg-glacier/90",
        active && "bg-glacier/20 text-glacier",
      )}
    >
      {children}
      {showLabel && <span>{t(label)}</span>}
    </button>
  );
}

/** The only control that changes every frame while a lab plays, so it subscribes to time alone. */
function TimeSlider({ lab, label: timeLabel }: { lab: LabMeta; label: string }) {
  const t = useLabControls((s) => s.t);
  const setT = useLabControls((s) => s.setT);
  const tr = useT();
  return (
    <label className="flex min-w-48 flex-1 items-center gap-3">
      <span className="hidden shrink-0 text-[13px] text-mist sm:inline">{tr(timeLabel)}</span>
      <input
        type="range"
        min={0}
        max={1}
        // A day slider steps in 5-minute increments so the arrow keys visibly turn Earth.
        step={lab.controls.time === "day" ? 1 / 288 : 0.001}
        value={t}
        onChange={(e) => setT(Number(e.target.value))}
        className="h-2 w-full accent-glacier"
        aria-label={tr(timeLabel)}
        aria-valuenow={t}
        aria-valuetext={
          lab.controls.time === "day"
            ? tr("{h} hours", { h: (t * 24).toFixed(1) }) +
              (t >= 0.999 ? tr(" (the same orientation as 0 hours)") : "")
            : tr("{p}% of the process", { p: Math.round(t * 100) })
        }
        suppressHydrationWarning
      />
      <span
        className={cn(
          "shrink-0 text-[13px] tabular-nums text-chalk",
          lab.controls.time === "day" ? "w-12" : "w-9",
        )}
      >
        {/* A day runs from 0 to 24 hours, so show hours rather than a 0–1 fraction. */}
        {timeText(lab, t)}
      </span>
    </label>
  );
}
