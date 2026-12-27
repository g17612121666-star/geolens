import { useT } from "@/lib/i18n";
import { LabThumb } from "@/components/lab-thumb";

export function GenericFallback({
  slug,
  title,
  caption,
}: {
  slug: string;
  title: string;
  caption?: string;
}) {
  const t = useT();
  return (
    <div className="flex size-full flex-col items-center justify-center gap-1 bg-void px-3 py-1">
      <div className="min-h-0 w-full max-w-lg flex-1">
        <LabThumb slug={slug} className="object-contain" />
      </div>
      <p className="text-center font-mono text-xs text-mist">
        <span className="inline-flex flex-wrap justify-center gap-x-3">
          <strong className="sr-only sm:not-sr-only">{title}</strong>
          <span>{t("2D view")}</span>
          <span>{t("WebGL unavailable")}</span>
        </span>
      </p>
      {caption && (
        <p className="max-h-16 max-w-md overflow-y-auto text-center text-sm text-chalk/80">
          {caption}
        </p>
      )}
    </div>
  );
}
