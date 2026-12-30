import { toPlate } from "@/labs/soil-texture/settling";
import { useLabControls } from "@/lib/store/lab-controls";
import { soilFractions, soilTexture } from "@/lib/soil-science";
import { useT } from "@/lib/i18n";

// The printed USDA triangle has vertices (5,766), (873,766), (439,16).
// Use the same mass fractions as the settling jar in 3D.
export function TexturePoint() {
  const sand = useLabControls((s) => s.params.sand ?? 40);
  const clay = useLabControls((s) => s.params.clay ?? 20);
  const sample = soilFractions(sand, clay);
  const [u, v] = toPlate(sample.sand, sample.clay);
  const x = u * 916,
    y = (1 - v) * 878;
  return (
    <svg
      className="pointer-events-none absolute inset-0 h-full w-full"
      viewBox="0 0 916 878"
      aria-hidden="true"
    >
      <circle cx={x} cy={y} r={14} stroke="white" strokeWidth={5} fill="#103543" />
      <circle cx={x} cy={y} r={6} fill="#6dffea" />
    </svg>
  );
}

export function TextureSliders() {
  const tr = useT();
  const sand = useLabControls((s) => s.params.sand ?? 40);
  const clay = useLabControls((s) => s.params.clay ?? 20);
  const set = useLabControls((s) => s.setParam);
  return (
    <fieldset className="mt-3 grid gap-1 text-sm">
      <legend className="mb-1 text-glacier">
        {tr("Current sample")} {tr(soilTexture(sand, clay))}
      </legend>
      {(["sand", "clay"] as const).map((key) => {
        const v = key === "sand" ? sand : clay;
        return (
          <label key={key} className="flex items-center gap-3">
            <span className="min-w-16">{tr(key)}</span>
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={v}
              onChange={(e) => set(key, e.target.valueAsNumber)}
              className="min-w-0 flex-1 accent-glacier"
            />
            <span className="w-12 text-right tabular-nums">{v}%</span>
          </label>
        );
      })}
      <div className="flex justify-between">
        <span>{tr("silt")}</span>
        <span>{100 - sand - clay}%</span>
      </div>
    </fieldset>
  );
}
