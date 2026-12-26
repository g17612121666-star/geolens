/**
 * Recorded trials: a student's own table of runs in a lab. Each row keeps the settings shown in the
 * control bar and the result the lab reported at that moment, so a student can change one thing at
 * a time and compare. The table is kept with the student's other work, in this browser only.
 */
import { hasPlayback } from "./playback.ts";
import type { LabMeta, ShowWhen } from "./types.ts";

export type Trial = { at: number; settings: [string, string][]; result: string };
/** Plenty for one investigation; the oldest rows give way after this. */
export const MAX_TRIALS = 40;

type Translate = (text: string, vars?: Record<string, string | number>) => string;
type Params = Record<string, number>;

/** Whether a control applies in the current view (some apply to one experiment only). */
export function controlShown(lab: LabMeta, params: Params, control: { showWhen?: ShowWhen }) {
  if (lab.slug === "climate-types" && params.climateRound >= 0) return false;
  if (lab.slug === "three-cell" && params.transect >= 0) return false;
  const when = control.showWhen;
  if (!when) return true;
  const ref = lab.controls.extra?.find((e) => e.key === when.key);
  return when.values.includes(params[when.key] ?? ref?.default ?? ref?.min ?? 0);
}

/** The English name of a lab's time control, or null when the lab has no clock to run. */
export function timeLabel(lab: LabMeta, params: Params, explode: number): string | null {
  if (!hasPlayback(lab, params, explode)) return null;
  if (lab.slug === "groundwater") return "Tracer progress";
  if (lab.controls.time === "year") return "Year";
  if (lab.controls.time === "day") return "Day";
  if (lab.controls.time === "month")
    return lab.slug === "eclipses" && params.shadow > 0.5 ? "Transit" : "Month";
  // In these labs, time only animates the flow; nothing physical changes.
  if (lab.slug === "energy-budget" || lab.slug === "river-erosion") return "Animation";
  return "Process";
}

const places = (step: number) => Math.min(6, (String(step).split(".")[1] ?? "").length);
/** A slider's value as the control bar shows it: the step's decimals, then the unit. */
export const sliderText = (value: number, step: number, unit = "") =>
  `${Number(value).toFixed(places(step))}${unit}`;
/** The time slider's reading: hours in a day, otherwise the fraction of the run. */
export const timeText = (lab: LabMeta, t: number) =>
  lab.controls.time === "day" ? `${(t * 24).toFixed(1)} h` : t.toFixed(2);

/** The settings a student can see in the control bar, named and written as they appear there. */
export function labSettings(
  lab: LabMeta,
  state: { params: Params; t: number; explode: number },
  tr: Translate,
): [string, string][] {
  const { params } = state;
  const out: [string, string][] = [];
  const clock = timeLabel(lab, params, state.explode);
  if (clock) out.push([tr(clock), timeText(lab, state.t)]);
  for (const ex of lab.controls.extra ?? []) {
    if (!controlShown(lab, params, ex)) continue;
    const value = params[ex.key] ?? ex.default ?? ex.min;
    out.push([
      ex.label,
      ex.options
        ? (ex.options.find((o) => o.value === value)?.label ?? String(value))
        : sliderText(value, ex.step, ex.unit),
    ]);
  }
  for (const toggle of lab.controls.toggles ?? []) {
    if (!controlShown(lab, params, toggle)) continue;
    const on = (params[toggle.key] ?? (toggle.defaultOn ? 1 : 0)) > 0.5;
    out.push([toggle.label, on ? tr("On") : tr("Off")]);
  }
  return out;
}

/**
 * A lab's result on one line. Where the result is a small table, its cells are joined with " · "
 * and its rows with " / ", so the figures keep their order and stay readable.
 */
export const resultText = (text: string) =>
  text
    .split(/\n+/)
    .map((line) =>
      line
        .split("\t")
        .map((cell) => cell.replace(/\s+/g, " ").trim())
        .filter(Boolean)
        .join(" · "),
    )
    .filter(Boolean)
    .join(" / ");

/** The table: a header, then one row per trial. A setting a trial did not have stays blank. */
export function trialTable(trials: Trial[], tr: Translate): string[][] {
  const columns: string[] = [];
  for (const trial of trials)
    for (const [name] of trial.settings) if (!columns.includes(name)) columns.push(name);
  return [
    [tr("Trial"), ...columns, tr("Result")],
    ...trials.map((trial, i) => [
      String(i + 1),
      ...columns.map((name) => trial.settings.find(([n]) => n === name)?.[1] ?? ""),
      trial.result,
    ]),
  ];
}

// A spreadsheet runs a cell that starts with = + @, or - before something not a number, as a formula.
const safe = (cell: string) => (/^[=+@\t\r]|^-(?![\d.])/.test(cell) ? `'${cell}` : cell);

export function trialsCsv(trials: Trial[], tr: Translate): string {
  return trialTable(trials, tr)
    .map((row) => row.map((cell) => `"${safe(cell).replace(/"/g, '""')}"`).join(","))
    .join("\n");
}

/** Tab-separated, which pastes into a spreadsheet as separate columns. */
export function trialsTsv(trials: Trial[], tr: Translate): string {
  return trialTable(trials, tr)
    .map((row) => row.map((cell) => safe(cell).replace(/[\t\n\r]+/g, " ")).join("\t"))
    .join("\n");
}
