import { useMemo } from "react";
import { useLang } from "@/lib/i18n";
import { useLabState } from "@/lib/store/lab-controls";
import { stormHydrograph, stormSection } from "@/lib/hydrology-science";

export default function StormSection() {
  const { params, t, setParam, setT } = useLabState("params", "t", "setParam", "setT");
  const es = useLang() === "es";
  const urban = params.urban ?? 0.2,
    rain = params.rain ?? 1;
  const { storm, section } = useMemo(() => {
    const storm = stormHydrograph(urban, rain);
    return { storm, section: stormSection(storm) };
  }, [urban, rain]);
  const hour = t * 24,
    i = Math.max(0, Math.round(hour / 0.05) - 1);
  const intensity = storm.rainAt(hour),
    q = storm.rows[i].q;
  const riseCm = hour === 0 ? 0 : section[i].riseCm;
  const title = es ? "Del aguacero al río" : "From rainfall to river";
  return (
    <div className="mb-4">
      <div className="flex items-center justify-between gap-1 font-medium">
        {title}
        <span className="font-mono text-xs">{hour.toFixed(1)} h</span>
      </div>
      <p>
        {intensity.toFixed(1)} mm/h, {q.toFixed(2)} m³/s
      </p>
      <p>
        {es ? "Nivel freático" : "Water table"} +{riseCm.toFixed(1)} cm
      </p>
      <div className="mt-2 flex gap-1">
        {[0.4, 1, 1.6].map((f) => (
          <button
            key={f}
            type="button"
            aria-pressed={rain === f}
            className="min-h-10 flex-1 rounded-md border border-mist/30 text-xs aria-pressed:bg-glacier aria-pressed:text-void"
            onClick={() => {
              setParam("rain", f);
              if (hour === 0 || hour >= 4) setT(2 / 24);
            }}
          >
            {f * 20} mm/h
          </button>
        ))}
      </div>
      <p className="mt-1 text-xs leading-5 text-mist">
        {es
          ? "Elige la lluvia máxima. Fuera de la tormenta, la vista vuelve a la hora 2."
          : "Choose peak rainfall. Outside the storm, this returns to hour 2."}
      </p>
      <details className="mt-1 text-xs text-mist">
        <summary className="cursor-pointer">
          {es ? "Supuestos del modelo" : "Model assumptions"}
        </summary>
        {es
          ? "La mitad de las pérdidas se filtra en 3 h de tiempo característico. El acuífero drena con una escala de 18 h y rendimiento específico de 0,2. El caudal base es constante. Extensión y altura esquemáticas."
          : "Half the storm losses feed soil storage. Percolation and drainage have 3 h and 18 h time scales. Specific yield is 0.2. Baseflow stays fixed. Runoff extent and vertical scale are illustrative."}
      </details>
    </div>
  );
}
