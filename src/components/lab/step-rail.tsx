import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import type { LabMeta } from "@/lib/labs/types";
import { useLabControls } from "@/lib/store/lab-controls";
import { cn } from "@/lib/utils";
import { useT } from "@/lib/i18n";

export function StepRail({ lab }: { lab: LabMeta }) {
  const step = useLabControls((s) => s.step);
  const setStep = useLabControls((s) => s.setStep);
  const setPanelTab = useLabControls((s) => s.setPanelTab);
  const current = lab.steps[step] ?? lab.steps[0];
  const last = lab.steps.length - 1;
  const t = useT();

  const go = (next: number) => {
    const clamped = Math.max(0, Math.min(last, next));
    setStep(clamped);
    if (lab.steps[clamped]?.id === "check") setPanelTab("check");
  };

  return (
    <aside
      aria-label={t("Lab steps")}
      className="pointer-events-auto flex w-full shrink-0 flex-col gap-3 rounded-2xl border border-white/10 bg-basalt/95 p-4"
    >
      <p className="section-label">{t("Try the experiment")}</p>
      <ol className="grid grid-cols-2 gap-1">
        {lab.steps.map((s, i) => {
          const done = i < step;
          return (
            <li key={s.id}>
              <button
                type="button"
                onClick={() => go(i)}
                className={cn(
                  "flex min-h-11 w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-sm",
                  i === step
                    ? "bg-white/10 text-chalk"
                    : "text-mist hover:bg-white/6 hover:text-chalk",
                )}
                aria-current={i === step ? "step" : undefined}
              >
                <span
                  className={cn(
                    "inline-flex size-6 shrink-0 items-center justify-center rounded-full font-mono text-[13px]",
                    i === step
                      ? "bg-glacier text-basalt"
                      : done
                        ? "bg-moss/25 text-glacier"
                        : "bg-white/8 text-mist",
                  )}
                >
                  {done ? <Check aria-hidden className="size-3.5" /> : i + 1}
                </span>
                {s.title}
              </button>
            </li>
          );
        })}
      </ol>
      <p className="text-sm leading-6 text-chalk/90">{current.body}</p>
      <div className="flex items-center justify-between gap-2 border-t border-white/10 pt-2.5">
        <button
          type="button"
          disabled={step === 0}
          onClick={() => go(step - 1)}
          className="inline-flex min-h-9 items-center gap-1 rounded-lg px-2.5 text-xs text-mist hover:bg-white/6 hover:text-chalk disabled:opacity-35"
        >
          <ArrowLeft aria-hidden className="size-3.5" />
          {t("Previous")}
        </button>
        {step < last ? (
          <button
            type="button"
            onClick={() => go(step + 1)}
            className="inline-flex min-h-9 items-center gap-1 rounded-lg bg-glacier/15 px-3 text-xs font-medium text-glacier hover:bg-glacier/25"
          >
            {t("Next step")}
            <ArrowRight aria-hidden className="size-3.5" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setPanelTab("check")}
            className="inline-flex min-h-9 items-center gap-1 rounded-lg bg-glacier/15 px-3 text-xs font-medium text-glacier hover:bg-glacier/25"
          >
            {t("Open check quiz")}
            <ArrowRight aria-hidden className="size-3.5" />
          </button>
        )}
      </div>
    </aside>
  );
}
