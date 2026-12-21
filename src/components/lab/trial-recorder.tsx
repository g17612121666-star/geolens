import { memo, useEffect, useRef, useState, type RefObject } from "react";
import { ClipboardPlus, Table2, X } from "lucide-react";
import { useLabControls } from "@/lib/store/lab-controls";
import { labSettings, resultText, trialTable, trialsCsv, trialsTsv } from "@/lib/labs/trials";
import { useTrials } from "@/lib/student-work";
import { useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { useCurrentLab } from "./lab-context";

/**
 * The text of a results box, one line per paragraph, grid row or table row, with the cells of a
 * row separated by tabs, so `resultText` can keep a small results table readable on one line.
 */
function boxText(root: HTMLElement): string {
  const lines: string[] = [];
  let line = "";
  const flush = () => {
    if (line.trim()) lines.push(line);
    line = "";
  };
  const cell = (element: Element) =>
    (element as HTMLElement).innerText?.replace(/\s+/g, " ").trim() ?? "";
  const walk = (node: Node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      line += node.textContent ?? "";
      return;
    }
    if (!(node instanceof HTMLElement)) return;
    if (node.tagName === "BR") return flush();
    const style = getComputedStyle(node);
    if (style.display === "none" || node.getAttribute("aria-hidden") === "true") return;
    if (node instanceof HTMLTableElement) {
      flush();
      for (const row of node.rows) lines.push([...row.cells].map(cell).join("\t"));
      return;
    }
    if (style.display.endsWith("grid")) {
      flush();
      const columns = style.gridTemplateColumns.split(/\s+/).filter(Boolean).length || 1;
      const cells = [...node.children].map(cell);
      for (let i = 0; i < cells.length; i += columns)
        lines.push(cells.slice(i, i + columns).join("\t"));
      return;
    }
    const block = !style.display.startsWith("inline");
    if (block) flush();
    node.childNodes.forEach(walk);
    if (block) flush();
  };
  walk(root);
  flush();
  return lines.join("\n");
}

const BUTTON =
  "inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-white/15 px-2.5 text-[13px] text-chalk hover:bg-white/10";

/**
 * Record and Table buttons for a lab's results box. Recording keeps the control bar's settings
 * and the result as the box shows it at that moment. The settings are read when the student
 * records, so nothing here changes while a lab plays. The table opens in a dialog, so it never
 * covers the model while the student works.
 */
export const TrialButtons = memo(function TrialButtons({
  result,
}: {
  result: RefObject<HTMLElement | null>;
}) {
  const lab = useCurrentLab();
  const t = useT();
  const { trials, add } = useTrials(lab?.slug ?? "");
  const [note, setNote] = useState("");
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  if (!lab) return null;
  function record() {
    if (!lab) return;
    const state = useLabControls.getState();
    add({
      at: Date.now(),
      settings: labSettings(lab, state, t),
      result: result.current ? resultText(boxText(result.current)) : "",
    });
    setNote(t("Trial {n} recorded.", { n: Math.min(trials.length + 1, 40) }));
  }
  return (
    <div className="flex shrink-0 items-center gap-1.5">
      <button
        type="button"
        onClick={record}
        title={t("Record this result in your data table")}
        className={BUTTON}
      >
        <ClipboardPlus aria-hidden className="size-4" />
        {t("Record")}
      </button>
      {trials.length > 0 && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-haspopup="dialog"
          className={BUTTON}
        >
          <Table2 aria-hidden className="size-4" />
          {t("Table ({n})", { n: trials.length })}
        </button>
      )}
      <span role="status" className="sr-only">
        {note}
      </span>
      <dialog
        ref={dialog}
        aria-label={t("Recorded trials")}
        onClose={() => setOpen(false)}
        // A click on the dimmed page outside the panel closes it.
        onClick={(e) => e.target === e.currentTarget && setOpen(false)}
        className="m-auto max-h-[85vh] w-[min(64rem,calc(100vw-2rem))] rounded-2xl border border-white/15 bg-basalt p-0 text-chalk backdrop:bg-black/55"
      >
        {open && <TrialTable onClose={() => setOpen(false)} />}
      </dialog>
    </div>
  );
});

/** The recorded trials, with ways to take them to a spreadsheet. */
function TrialTable({ onClose }: { onClose: () => void }) {
  const lab = useCurrentLab();
  const t = useT();
  const { trials, remove, clear } = useTrials(lab?.slug ?? "");
  const [confirming, setConfirming] = useState(false);
  const [copied, setCopied] = useState<"" | "done" | "failed">("");
  if (!lab || trials.length === 0) return null;
  const rows = trialTable(trials, t);
  function download() {
    const blob = new Blob([trialsCsv(trials, t)], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `geolens-${lab!.slug}-trials.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }
  function copy() {
    if (!navigator.clipboard) return setCopied("failed");
    navigator.clipboard.writeText(trialsTsv(trials, t)).then(
      () => setCopied("done"),
      () => setCopied("failed"),
    );
  }
  function clearAll() {
    if (!confirming) return setConfirming(true);
    clear();
    setConfirming(false);
    onClose();
  }
  return (
    <div className="p-4 md:p-5">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="font-display text-xl text-chalk">{t("Your data")}</h2>
        <p className="text-xs text-mist">{t("Saved in this browser only.")}</p>
        <span className="flex-1" />
        <button type="button" onClick={download} className={BUTTON}>
          {t("Download CSV")}
        </button>
        <button type="button" onClick={copy} className={BUTTON}>
          {copied === "done"
            ? t("Copied")
            : copied === "failed"
              ? t("Copy failed")
              : t("Copy for a spreadsheet")}
        </button>
        <button
          type="button"
          onClick={clearAll}
          onBlur={() => setConfirming(false)}
          className={cn(BUTTON, confirming && "border-magma/60 text-magma")}
        >
          {confirming ? t("Select again to clear") : t("Clear")}
        </button>
        <button
          type="button"
          onClick={onClose}
          aria-label={t("Close the table")}
          title={t("Close the table")}
          className={BUTTON}
        >
          <X aria-hidden className="size-4" />
        </button>
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-sm text-mist">
        <p>{lab.title}</p>
        {trials.length > 1 && (
          <p className="text-xs text-glacier">
            {t("Highlighted cells changed from the previous trial.")}
          </p>
        )}
      </div>
      <div className="mt-3 max-h-[60vh] overflow-auto rounded-lg border border-white/10">
        <table className="w-full border-collapse text-left text-xs leading-5">
          <thead className="sticky top-0 bg-basalt text-mist">
            <tr>
              {rows[0].map((head, i) => (
                <th
                  key={i}
                  scope="col"
                  className={cn(
                    "px-2 py-1.5 font-medium",
                    i === rows[0].length - 1 ? "min-w-64" : "whitespace-nowrap",
                  )}
                >
                  {head}
                </th>
              ))}
              <th scope="col" className="w-8">
                <span className="sr-only">{t("Remove")}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.slice(1).map((row, i) => {
              const prev = i > 0 ? rows[i] : null;
              return (
                <tr key={trials[i].at} className="border-t border-white/10 align-top">
                  {row.map((cell, j) => {
                    const changed = Boolean(prev && j > 0 && cell !== prev[j]);
                    return j === 0 ? (
                      <th key={j} scope="row" className="px-2 py-1.5 font-medium tabular-nums">
                        {cell}
                      </th>
                    ) : (
                      <td
                        key={j}
                        className={cn(
                          "px-2 py-1.5",
                          changed ? "bg-glacier/12 font-medium text-glacier" : "text-chalk/90",
                          j < row.length - 1 && "whitespace-nowrap tabular-nums",
                        )}
                      >
                        {cell}
                      </td>
                    );
                  })}
                  <td className="px-1 py-1">
                  <button
                    type="button"
                    onClick={() => {
                      remove(i);
                      if (trials.length === 1) onClose();
                    }}
                    aria-label={t("Remove trial {n}", { n: i + 1 })}
                    title={t("Remove trial {n}", { n: i + 1 })}
                    className="inline-flex size-8 items-center justify-center rounded-md text-mist hover:bg-white/10 hover:text-chalk"
                  >
                    <X aria-hidden className="size-3.5" />
                  </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
