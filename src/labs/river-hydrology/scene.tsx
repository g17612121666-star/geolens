import { StudyButton } from "../shared/study-button";
import { useMemo } from "react";
import { useLabState } from "@/lib/store/lab-controls";
import { useLabTick } from "@/labs/tick";
import { annualRiverRegime } from "@/lib/river-regime-science";
import { ScienceStudio, ScienceReadout } from "../shared/science-kit";
import { useLang, useT } from "@/lib/i18n";
import { Runoff } from "../shared/runoff";
export default function RiverHydrology() {
  const tr = useT(),
    locale = useLang() === "es" ? "es-US" : "en-US";
  const { params, t, trueScale, setT } = useLabState("params", "t", "trueScale", "setT");
  useLabTick(1 / 65);
  const dam = params.dam > 0.5,
    a = useMemo(() => annualRiverRegime(false, false), []),
    b = useMemo(() => annualRiverRegime(true, dam), [dam]),
    free = useMemo(() => annualRiverRegime(true, false), []),
    day = Math.min(364, Math.floor(t * 365)),
    av = a.series[day],
    bv = b.series[day],
    f = trueScale ? 0.1 : 1,
    // Fixed axis (undammed snow-fed peak) so switching the dam on visibly lowers the peak.
    max = Math.max(...a.series.map((s) => s.flow), ...free.series.map((s) => s.flow)) * 1.1,
    date = (d: number) =>
      new Date(Date.UTC(2001, 0, d + 1)).toLocaleDateString(locale, {
        day: "numeric",
        month: "short",
        timeZone: "UTC",
      }),
    peak = (series: typeof a.series) =>
      series.reduce((p, s) => (s.flow > p.flow ? s : p), series[0]),
    pa = peak(a.series),
    pb = peak(b.series);
  const days = [
    pa.day,
    pb.day,
    peak(free.series).day,
    free.series.reduce((p, s) => (s.snow > p.snow ? s : p)).day,
  ];
  const poly = (series: typeof a.series) =>
    series
      .map(
        (s) => `${(35 + (s.day / 364) * 530).toFixed(3)},${(78 - (s.flow / max) * 67).toFixed(3)}`,
      )
      .join(" ");
  return (
    <>
      <ScienceStudio
        slug="river-hydrology"
        camera={[0.42, 5.9, 6.7]}
        scale={tr("Two invented 100 km² catchments · relief ×10 · channel width symbolic")}
        trueScale={tr(
          "Unexaggerated relief · basin outlines, river width, dam and vegetation are schematic",
        )}
      >
        {[av, bv].map((sample, i) => (
          <group key={i} position={[i ? 1.89 : -1.89, 0, 0]} scale={[0.49, 0.73, 0.78]}>
            <Runoff
              kind={i ? "alpine" : "rain"}
              vertical={f}
              q={sample.flow / max}
              rain={i ? 0 : sample.precipitation / 5}
              snow={i ? sample.snow : 0}
              dam={!!i && dam}
            />
          </group>
        ))}
      </ScienceStudio>
      <ScienceReadout>
        <div className="flex justify-center gap-4">
          <strong className="text-amber-200">
            {tr("Rain-fed · {av} m³/s", { av: av.flow.toFixed(2) })}
          </strong>
          <strong className="text-sky-200">
            {tr("Snow-fed · {bv} m³/s", { bv: bv.flow.toFixed(2) })}
          </strong>
        </div>
        <div className="mb-1 flex flex-wrap items-center justify-center gap-2">
          {[tr("Rain-fed peak"), tr("Snow-fed peak"), tr("Undammed peak"), tr("Most stored snow")]
            .filter((_, i) => dam || i !== 2)
            .map((n, i) => (
              <StudyButton
                key={n}
                aria-pressed={day === days[!dam && i === 2 ? 3 : i]}
                onClick={() => {
                  const d = days[!dam && i === 2 ? 3 : i];
                  setT((d + 0.5) / 365);
                }}
              >
                {n}
              </StudyButton>
            ))}
        </div>
        <svg
          viewBox="0 0 600 106"
          className="mx-auto h-28 w-full"
          role="img"
          aria-label={tr(
            "Annual daily discharge: rain-fed in gold and snow-fed in blue (dashed: snow-fed without the dam), linked to the selected day",
          )}
        >
          <line x1="35" x2="565" y1="78" y2="78" stroke="#718a84" />
          <polyline
            points={poly(a.series)}
            fill="none"
            stroke="var(--color-sandstone)"
            strokeWidth="2"
          />
          {dam && (
            <polyline
              points={poly(free.series)}
              fill="none"
              stroke="var(--color-ice)"
              strokeWidth="1.5"
              strokeDasharray="4 4"
              opacity="0.6"
            />
          )}
          <polyline points={poly(b.series)} fill="none" stroke="var(--color-ice)" strokeWidth="2" />
          <line
            x1={35 + (day / 364) * 530}
            x2={35 + (day / 364) * 530}
            y1="10"
            y2="80"
            stroke="var(--color-chalk)"
          />
          <text x="1" y="14" fill="var(--color-mist)" fontSize="12">
            {max.toFixed(1)}
          </text>
          <text x="1" y="42" fill="var(--color-mist)" fontSize="12">
            {"m³/s"}
          </text>
          <text x="35" y="101" fill="var(--color-mist)" fontSize="12">
            {tr("Jan")}
          </text>
          <text x="295" y="101" fill="var(--color-mist)" fontSize="12">
            {tr("Jul")}
          </text>
          <text x="540" y="101" fill="var(--color-mist)" fontSize="12">
            {tr("Dec")}
          </text>
        </svg>
        {tr("{date} · snow store {snow} mm water equivalent, melt {melt} mm/day.", {
          date: date(day),
          snow: bv.snow.toFixed(0),
          melt: bv.melt.toFixed(1),
        })}{" "}
        {tr(
          "Annual peak: rain-fed (gold) {rain} m³/s on {rainDate}; snow-fed (blue) {snow} m³/s on {snowDate}.",
          {
            rain: pa.flow.toFixed(1),
            rainDate: date(pa.day),
            snow: pb.flow.toFixed(1),
            snowDate: date(pb.day),
          },
        )}{" "}
        {dam &&
          tr("Without the dam (dashed), the snow-fed peak would be {flow} m³/s on {date}.", {
            flow: peak(free.series).flow.toFixed(1),
            date: date(peak(free.series).day),
          })}
        <br />
        {tr("Day {day} of a repeating year.", { day: day + 1 })}{" "}
        {dam
          ? tr("Dam on: the reservoir stores the melt peak and releases it more slowly.")
          : tr("Dam off.")}{" "}
        {tr(
          "Both regimes are invented and repeat every year; they are not forecasts or records of real rivers.",
        )}
      </ScienceReadout>
    </>
  );
}
