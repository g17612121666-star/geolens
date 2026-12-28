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
  const { spread, riseCm } = hour === 0 ? { spread: 0, riseCm: 0 } : section[i];
  const y = 173 - riseCm * 4.7;
  const channel = 7 + 20 * Math.sqrt(q / 5);
  const ground = "M0 77 Q55 74 94 96 T175 115 L192 127 Q210 148 228 127 L244 115 Q275 106 320 80";
  const title = es ? "Del aguacero al río" : "From rainfall to river";
  return (
    <div className="mb-4">
      <div className="flex items-center justify-between gap-1 font-medium">
        {title}
        <span className="font-mono text-xs">{hour.toFixed(1)} h</span>
      </div>
      <svg className="mt-2 w-full rounded-xl" viewBox="0 0 320 209" role="img" aria-label={title}>
        <rect width="320" height="209" fill="#e6f2f4" />
        <path d="M0 68 Q44 23 80 54 T158 55 Q220 23 320 51 V135 H0Z" fill="#bdd2c8" />
        <path d="M0 76 Q38 45 98 68 T230 73 L320 56 V145 H0Z" fill="#89ad96" />
        <path d={ground + " V209 H0Z"} fill="#b99668" />
        <path d={ground + " V209 H0Z"} fill="#80664b" opacity=".52" transform="translate(0 12)" />
        <path d={ground} fill="none" stroke="#547342" strokeWidth="6" />
        {Array.from({ length: Math.round(urban * 7) }, (_, j) => (
          <g key={j} transform={`translate(${8 + j * 19} ${76 + Math.pow(j, 1.6) * 2.1})`}>
            <rect y="-11" width="15" height="12" fill="#fbefdb" />
            <path d="M-2 -11L7 -19L17 -11Z" fill="#a65c40" />
          </g>
        ))}
        <path
          d={`M0 ${y} Q115 ${y + 5} 210 ${180 - riseCm * 3} Q260 ${y + 4} 320 ${y} V209H0Z`}
          fill="#276886"
          stroke="#92daee"
          strokeWidth="2"
        />
        <path
          d="M0 173 Q115 178 210 180 Q260 177 320 173"
          fill="none"
          stroke="white"
          strokeDasharray="3 4"
          opacity=".75"
        />
        <path
          d={`M${210 - channel} ${135 - channel * 0.42} h${2 * channel} Q210 ${142 + channel * 0.25} ${210 - channel} ${135 - channel * 0.42}`}
          fill="#067eae"
        />
        {spread > 0.001 && (
          <path
            d={ground}
            fill="none"
            stroke="#0c87b6"
            strokeWidth={1 + spread * 6}
            pathLength="100"
            strokeDasharray={`0 ${60 - 57 * spread} ${57 * spread} 9 ${31 * spread} 100`}
          />
        )}
        {Array.from({ length: Math.ceil(intensity * 1.6) }, (_, j) => {
          const x = 8 + ((j * 79) % 304),
            drop = 29 + ((t * 5000 + j * 17) % 36);
          return <path key={j} d={`M${x} ${drop}l-2 7`} stroke="#297ba1" strokeWidth="1.6" />;
        })}
        <g fontSize="14" fontWeight="600" fill="#173e4c">
          <text x="12" y="21">
            {intensity.toFixed(1)} mm/h
          </text>
          <text x="303" y="21" textAnchor="end">
            {q.toFixed(2)} m³/s
          </text>
          <text x="12" y="198" fill="white">
            {es ? "Nivel freático" : "Water table"} +{riseCm.toFixed(1)} cm
          </text>
        </g>
      </svg>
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
          ? "Elige la lluvia máxima. Fuera de la tormenta, la vista vuelve a la hora 2. La franja azul muestra la escorrentía. La línea discontinua indica el nivel inicial."
          : "Choose peak rainfall. Outside the storm, this returns to hour 2. The blue band shows runoff. The dashed line marks the starting water table."}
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
