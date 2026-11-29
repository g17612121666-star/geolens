import { NGSS_DIMENSIONS, CORE_IDEAS } from "@/lib/labs/ngss";
import { useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/**
 * An NGSS expectation's three dimensions: its science and engineering practice, crosscutting
 * concept and disciplinary core ideas. `detail` adds the core ideas' titles and any ideas the
 * expectation borrows from other disciplines; otherwise it is one short line.
 */
export function NgssDimensions({
  id,
  detail = false,
  className,
}: {
  id: string;
  detail?: boolean;
  className?: string;
}) {
  const t = useT();
  const d = NGSS_DIMENSIONS[id];
  if (!d) return null;
  /** "ESS2.A Earth’s Materials and Systems", in the reader's language. */
  const label = (code: string) => (CORE_IDEAS[code] ? `${code} ${t(CORE_IDEAS[code])}` : code);
  const ideas = detail
    ? [
        d.coreIdeas.map(label).join("; "),
        ...(d.secondary.length
          ? [t("also {ideas}", { ideas: d.secondary.map(label).join("; ") })]
          : []),
      ].join("; ")
    : d.coreIdeas.join(", ");
  const rows: [string, string][] = [
    [t("Science practice"), t(d.practice)],
    ...(d.concept ? [[t("Crosscutting concept"), t(d.concept)] as [string, string]] : []),
    [t("Core ideas"), ideas],
  ];
  return (
    <dl
      className={cn(
        "text-xs leading-5 text-mist",
        detail ? "space-y-0.5" : "flex flex-wrap gap-x-4",
        className,
      )}
    >
      {rows.map(([term, value]) => (
        <div key={term}>
          <dt className="inline">{t("{term}: ", { term })}</dt>
          <dd className="inline text-chalk/85">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
