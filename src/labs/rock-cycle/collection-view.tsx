import { useRef, useState, useId } from "react";
import { Box, ExternalLink, X } from "lucide-react";
import { useLang } from "@/lib/i18n";
import { useLabControls } from "@/lib/store/lab-controls";
import { specimens } from "./collection";

export function CollectionView({
  initial,
  trace,
}: {
  initial: number;
  trace: (step: number) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [index, select] = useState<number | null>(null);
  const title = useId();
  const es = useLang() === "es",
    lang = es ? 1 : 0;
  const label = es ? "Muestras en 3D" : "3D specimens";
  const sample = index === null ? null : specimens[index];
  return (
    <>
      <button
        type="button"
        className="inline-flex items-center justify-center gap-1.5 rounded-full border border-glacier/60 px-3 py-1 text-xs font-semibold text-glacier"
        aria-haspopup="dialog"
        onClick={() => {
          useLabControls.getState().pause();
          select(initial);
          dialog.current?.showModal();
        }}
      >
        <Box className="size-4" aria-hidden />
        {label} · Sketchfab
      </button>
      <dialog
        ref={dialog}
        aria-labelledby={title}
        className="m-auto max-h-[94dvh] w-[min(48rem,95vw)] overflow-y-auto rounded-2xl border border-white/15 bg-basalt p-0 text-chalk backdrop:bg-black/60"
        onClose={() => select(null)}
        onClick={(e) => {
          if (e.target === e.currentTarget) dialog.current?.close();
        }}
      >
        <div className="space-y-3 p-3 sm:p-5">
          <div className="flex items-center justify-between">
            <h2 id={title} className="font-display text-xl">
              {label}
            </h2>
            <button
              className="grid size-11 place-items-center rounded-full hover:bg-glacier/10"
              type="button"
              aria-label={es ? "Cerrar" : "Close"}
              onClick={() => dialog.current?.close()}
            >
              <X aria-hidden />
            </button>
          </div>
          <div className="flex flex-wrap gap-1">
            {specimens.map((s, i) => (
              <button
                type="button"
                key={s.id}
                className="min-h-11 rounded-xl border border-white/20 px-2 text-sm aria-pressed:border-glacier aria-pressed:bg-glacier/15"
                aria-pressed={index === i}
                onClick={() => select(i)}
              >
                {s.name[lang]}
              </button>
            ))}
          </div>
          {sample && (
            <>
              <a
                href={"https://sketchfab.com/models/" + sample.id + "/embed"}
                target="_blank"
                rel="noopener noreferrer"
                className="relative grid min-h-28 place-items-center overflow-hidden rounded-xl bg-black/10"
              >
                <img
                  key={sample.id}
                  src={sample.preview}
                  alt={sample.name[lang]}
                  referrerPolicy="no-referrer"
                  className="max-h-[45dvh] w-full object-contain"
                  onError={(e) => {
                    e.currentTarget.hidden = true;
                  }}
                />
                <span className="absolute bottom-3 rounded-full bg-black/80 px-4 py-2 text-sm font-semibold text-white">
                  {es ? "Abrir modelo 3D" : "Open 3D model"}{" "}
                  <ExternalLink aria-hidden className="inline size-4" />
                </span>
              </a>
              <a
                href={"https://sketchfab.com/models/" + sample.id}
                target="_blank"
                rel="noopener noreferrer"
                className="block text-xs text-mist underline"
              >
                {sample.author} · Sketchfab <ExternalLink aria-hidden className="inline size-3" />
              </a>
              <p className="text-sm leading-6">{sample.prompt[lang]}</p>
              <button
                type="button"
                className="min-h-11 rounded-full bg-glacier px-4 text-sm font-semibold text-basalt"
                onClick={() => {
                  trace(sample.step);
                  dialog.current?.close();
                }}
              >
                {sample.action[lang]} →
              </button>
            </>
          )}
        </div>
      </dialog>
    </>
  );
}
