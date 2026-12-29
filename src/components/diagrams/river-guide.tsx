import { useMemo } from "react";
import { useLang } from "@/lib/i18n";
import { useLabState } from "@/lib/store/lab-controls";
import { grainDepth } from "@/lib/river-observations";
import { settlingDistance } from "@/lib/fluvial-science";
import { annualRiverRegime } from "@/lib/river-regime-science";
import { ModelControls, type Choice } from "./process-figure";

function Retreat() {
  const { params, setParam } = useLabState("params", "setParam");
  const es = useLang() === "es";
  if ((params.feature ?? 0) !== 0) return null;
  const r = params.retreat ?? 0.36;
  return (
    <ModelControls
      title={es ? "Retroceso de la cascada" : "Waterfall retreat"}
      choices={[0, 0.4, 0.8, 1].map((n) => [
        n * 25 + " m",
        Math.abs(n - r) < 0.001,
        () => setParam("retreat", n),
      ])}
      caption={
        es
          ? "¿Por qué retrocede el borde aguas arriba al desgastarse la roca más blanda?"
          : "Why does the lip retreat upstream as the softer rock wears away?"
      }
    />
  );
}

function Settling() {
  const { params, t, setParam, setT } = useLabState("params", "t", "setParam", "setT");
  const es = useLang() === "es",
    grain = params.grain ?? 40;
  const distance = settlingDistance(grain * 1e-6);
  return (
    <ModelControls
      title={
        grain + " μm, " + (20 * t).toFixed(1) + " min, ↓ " + grainDepth(grain, t).toFixed(2) + " m"
      }
      choices={[
        ...[10, 30, 50].map((d): Choice => [d + " μm", d === grain, () => setParam("grain", d)]),
        ...[0, 10, 20].map((m): Choice => [
          m + " min",
          Math.abs(t * 20 - m) < 0.01,
          () => setT(m / 20),
        ]),
      ]}
      caption={
        es
          ? "Con una corriente horizontal de 0,1 m/s, el grano seleccionado recorrería unos " +
            distance.toFixed(0) +
            " m al caer 2 m."
          : "In a horizontal current of 0.1 m/s, the selected grain would travel about " +
            distance.toFixed(0) +
            " m while falling 2 m."
      }
    />
  );
}

function Regime() {
  const { params, t, setT, setParam } = useLabState("params", "t", "setT", "setParam");
  const es = useLang() === "es",
    dam = params.dam > 0.5,
    day = Math.min(364, Math.floor(t * 365));
  const data = useMemo(() => {
    const free = annualRiverRegime(true, false).series,
      regulated = annualRiverRegime(true, true).series;
    const peak = (series: typeof free, key: "snow" | "melt" | "flow") =>
      series.reduce((a, b) => (a[key] >= b[key] ? a : b));
    return {
      free,
      regulated,
      snow: peak(free, "snow"),
      melt: peak(free, "melt"),
      natural: peak(free, "flow"),
      delayed: peak(regulated, "flow"),
    };
  }, []);
  const peak = dam ? data.delayed : data.natural,
    row = (dam ? data.regulated : data.free)[day];
  const date = (d: number) =>
    new Date(Date.UTC(2001, 0, d + 1)).toLocaleDateString(es ? "es-ES" : "en-US", {
      day: "numeric",
      month: "short",
      timeZone: "UTC",
    });
  const labels = es ? ["Nieve", "Deshielo", "Caudal"] : ["Snow", "Melt", "Flow"];
  return (
    <ModelControls
      title={es ? "De la nieve al río" : "From snowpack to streamflow"}
      caption={
        (es ? "Máximo caudal el " : "Peak flow on ") +
        date(peak.day) +
        " (" +
        peak.flow.toFixed(2) +
        " m³/s). " +
        date(day) +
        " (" +
        row.flow.toFixed(2) +
        " m³/s)."
      }
      choices={[
        ...[data.snow, data.melt, peak].map((s, i): Choice => [
          (es ? "Máx. " : "Peak ") + labels[i].toLowerCase(),
          day === s.day,
          () => setT((s.day + 0.5) / 365),
        ]),
        [es ? "Presa" : "Dam", dam, () => setParam("dam", Number(!dam))],
      ]}
    />
  );
}

export default function RiverGuide({ slug }: { slug: string }) {
  switch (slug) {
    case "river-erosion":
      return <Retreat />;
    case "river-deposition":
      return <Settling />;
    case "river-hydrology":
      return <Regime />;
    default:
      return null;
  }
}
