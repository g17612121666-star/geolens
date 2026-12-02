import { useEffect, useId, useRef, useState } from "react";
import { Code2 } from "lucide-react";
import { embedCode, type EmbedLang } from "@/lib/embed";
import { useLang, useT } from "@/lib/i18n";

const BUTTON =
  "inline-flex min-h-11 items-center gap-2 rounded-full border border-white/15 px-4 text-sm text-chalk hover:border-glacier";

/**
 * Embed code for a lab, for teachers who put it in a course page (Canvas, Schoology, Google Sites).
 * The code uses the address the teacher is on, so it always points at this deployment.
 */
export function EmbedButton({
  slug,
  title,
  className,
  label,
}: {
  slug: string;
  title: string;
  className?: string;
  label?: string;
}) {
  const t = useT();
  const pageLang = useLang();
  const [open, setOpen] = useState(false);
  const [lang, setLang] = useState<EmbedLang>(pageLang);
  const [copied, setCopied] = useState<"" | "done" | "failed">("");
  const dialog = useRef<HTMLDialogElement>(null);
  const code = useRef<HTMLTextAreaElement>(null);
  const heading = useId();
  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  const html = open ? embedCode(window.location.origin, slug, title, lang) : "";
  function copy() {
    const done = () => setCopied("done");
    const failed = () => {
      setCopied("failed");
      code.current?.select();
    };
    if (!navigator.clipboard) return failed();
    navigator.clipboard.writeText(html).then(done, failed);
  }
  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => {
          setLang(pageLang);
          setCopied("");
          setOpen(true);
        }}
        className={className ?? BUTTON}
      >
        <Code2 aria-hidden className="size-4" />
        {label ?? t("Embed")}
      </button>
      <dialog
        ref={dialog}
        aria-labelledby={heading}
        onClose={() => setOpen(false)}
        // A click on the dimmed page outside the panel closes it.
        onClick={(e) => e.target === e.currentTarget && setOpen(false)}
        className="m-auto w-[min(40rem,calc(100vw-2rem))] rounded-2xl border border-white/15 bg-basalt p-0 text-chalk backdrop:bg-black/55"
      >
        {open && (
          <div className="space-y-4 p-5 text-sm leading-6">
            <h2 id={heading} className="font-display text-2xl">
              {t("Embed this lab in a course page")}
            </h2>
            <p className="text-chalk/90">
              {t(
                "Paste this code into a page in Canvas, Schoology, Google Sites or any site that accepts embed code. Students use the whole lab inside the page: the model, its steps and its Check questions.",
              )}
            </p>
            <fieldset>
              <legend className="text-mist">{t("Language of the lab")}</legend>
              <div className="mt-1 flex gap-2">
                {(
                  [
                    ["en", "English"],
                    ["es", "Español"],
                  ] as const
                ).map(([value, name]) => (
                  <label
                    key={value}
                    lang={value}
                    className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border px-4 ${lang === value ? "border-glacier bg-glacier/15" : "border-white/15"}`}
                  >
                    <input
                      type="radio"
                      name={`${heading}-lang`}
                      value={value}
                      checked={lang === value}
                      onChange={() => {
                        setLang(value);
                        setCopied("");
                      }}
                      className="accent-glacier"
                    />
                    {name}
                  </label>
                ))}
              </div>
            </fieldset>
            <label className="block text-mist">
              {t("Embed code")}
              <textarea
                ref={code}
                readOnly
                rows={4}
                value={html}
                onFocus={(e) => e.currentTarget.select()}
                className="mt-1 block w-full rounded-xl border border-white/15 bg-void p-3 font-mono text-xs leading-5 text-chalk"
              />
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={copy}
                className="min-h-11 rounded-full bg-glacier px-5 font-medium text-void hover:bg-glacier/90"
              >
                {copied === "done" ? t("Copied") : t("Copy code")}
              </button>
              <button type="button" onClick={() => setOpen(false)} className={BUTTON}>
                {t("Close")}
              </button>
              <span role="status" className="text-mist">
                {copied === "failed" ? t("Select the code and copy it with Ctrl+C or ⌘C.") : ""}
              </span>
            </div>
            <p className="text-xs leading-5 text-mist">
              {t(
                "Students’ answers and recorded data stay in their own browser, as on Geolens. Links inside the lab open Geolens in a new tab.",
              )}
            </p>
          </div>
        )}
      </dialog>
    </>
  );
}
