import { useRef, type ReactNode } from "react";
import { useLang } from "@/lib/i18n";
export type Choice = [string, boolean, () => void];
export function Figure({
  title,
  children,
  caption,
  choices,
}: {
  title: string;
  children: ReactNode;
  caption: string;
  choices: Choice[];
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const es = useLang() === "es";
  const content = (
    <>
      <svg
        viewBox="0 0 320 166"
        role="img"
        aria-label={title}
        className="w-full rounded-xl bg-glacier/5 text-chalk"
        fontSize={12}
        fill="currentColor"
      >
        {children}
      </svg>
      <div className="flex flex-wrap gap-1 my-2">
        {choices.map(([label, on, select]) => (
          <button
            type="button"
            key={label}
            aria-pressed={on}
            onClick={select}
            className="rounded-full border border-current/25 px-3 min-h-11 text-xs text-mist aria-pressed:bg-glacier aria-pressed:text-void"
          >
            {label}
          </button>
        ))}
      </div>
      <p className="text-sm text-chalk">{caption}</p>
    </>
  );
  return (
    <section className="border-b border-current/15 pb-4">
      <div className="flex items-center justify-between gap-2 mb-2">
        <h3 className="font-semibold">{title}</h3>
        <button
          type="button"
          className="min-h-11 text-xs text-glacier underline"
          onClick={() => dialog.current?.showModal()}
        >
          {es ? "Ampliar" : "Expand"}
        </button>
      </div>
      {content}
      <dialog
        ref={dialog}
        aria-label={title}
        className="m-auto w-[min(94vw,740px)] max-h-[92dvh] rounded-xl bg-basalt p-4 text-chalk backdrop:bg-black/70"
      >
        <div className="flex items-center justify-between mb-2">
          {title}
          <button
            type="button"
            className="min-h-11 px-2 text-glacier"
            onClick={() => dialog.current?.close()}
          >
            {es ? "Cerrar" : "Close"}
          </button>
        </div>
        {content}
      </dialog>
    </section>
  );
}
