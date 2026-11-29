import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { LAB_BY_SLUG, useLabSummary } from "@/lib/labs/catalog";
import { findHandIns } from "@/lib/hand-in";
import { headFor } from "@/lib/seo";
import { useLang, useT } from "@/lib/i18n";

export const Route = createFileRoute("/teachers/check")({
  component: CheckCodes,
  head: () =>
    headFor({
      title: "Check hand-in codes",
      description:
        "Paste students' Geolens hand-in codes to see their quiz scores and completed tasks. Nothing is uploaded.",
      path: "/teachers/check",
    }),
});

const LETTERS = ["A", "B", "C", "D"];

/** Decodes pasted hand-in codes entirely in the browser; nothing is sent or stored. */
function CheckCodes() {
  const t = useT();
  const lang = useLang();
  const summary = useLabSummary();
  const [text, setText] = useState("");
  const rows = useMemo(
    () =>
      findHandIns(text).map((row) => {
        const lab = row.result ? LAB_BY_SLUG[row.result.slug] : undefined;
        const marks = lab
          ? lab.answers.map((correct, i) => {
              const a = row.result!.answers[i];
              return a == null ? null : a === correct;
            })
          : [];
        return {
          ...row,
          lab,
          marks,
          score: marks.filter((m) => m === true).length,
        };
      }),
    [text],
  );
  const valid = rows.filter((r) => r.lab);
  function downloadCsv() {
    const head = [
      t("Name or note"),
      t("Code"),
      t("Lab"),
      t("Date"),
      t("Score"),
      ...[1, 2, 3, 4, 5].map((n) => t("Q{n}", { n })),
      t("Prediction"),
      t("Explanation"),
    ];
    const lines = rows.map((r) =>
      [
        // Pasted names are text: a leading = + - or @ would run as a spreadsheet formula.
        /^[=+\-@\t\r]/.test(r.label) ? `'${r.label}` : r.label,
        r.code,
        r.lab ? summary(r.lab).title : t("Invalid code"),
        r.result?.date.toISOString().slice(0, 10) ?? "",
        r.lab ? `${r.score}/5` : "",
        ...(r.lab
          ? r.result!.answers.map((a, i) =>
              a == null ? "-" : `${LETTERS[a]} ${r.marks[i] ? t("correct") : t("wrong")}`,
            )
          : ["", "", "", "", ""]),
        r.lab ? (r.result!.predicted ? t("yes") : t("no")) : "",
        r.lab ? (r.result!.explained ? t("yes") : t("no")) : "",
      ]
        .map((cell) => `"${String(cell).replace(/"/g, '""')}"`)
        .join(","),
    );
    const blob = new Blob([[head.join(","), ...lines].join("\n")], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "geolens-hand-ins.csv";
    a.click();
    URL.revokeObjectURL(a.href);
  }
  return (
    <main id="main" className="mx-auto max-w-[960px] px-5 pb-24 pt-24 text-chalk">
      <Link
        to="/teachers"
        className="inline-flex min-h-11 items-center text-sm text-ice hover:underline"
      >
        {t("Teachers")}
      </Link>
      <h1 className="mt-2 font-display text-4xl">{t("Check hand-in codes")}</h1>
      <p className="mt-3 max-w-2xl text-mist">
        {t(
          "At the end of a lab, each student gets a 10-character code in the Check tab. Paste the codes below, one per line, with a name or note on the same line if you like (a copied spreadsheet column works). The codes are read in this browser; nothing is uploaded or saved.",
        )}
      </p>
      <label className="mt-6 block text-sm text-mist">
        {t("Codes")}
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={8}
          placeholder={"Maya R.  1A2B3-C4D5E\nJordan   5F6G7-H8J9K"}
          className="mt-2 block w-full rounded-xl border border-white/15 bg-basalt p-3 font-mono text-sm text-chalk"
        />
      </label>
      <p className="mt-2 text-sm text-mist" role="status">
        {rows.length === 0
          ? t("No codes yet.")
          : rows.length > valid.length
            ? t("{valid} valid, {bad} not recognized (check for typos).", {
                valid: valid.length,
                bad: rows.length - valid.length,
              })
            : valid.length === 1
              ? t("1 valid code.")
              : t("{n} valid codes.", { n: valid.length })}
      </p>
      {rows.length > 0 && (
        <>
          <div className="mt-4 overflow-x-auto rounded-xl border border-white/10">
            <table className="w-full min-w-[720px] text-left text-sm">
              <caption className="sr-only">{t("Decoded hand-in codes")}</caption>
              <thead className="text-mist">
                <tr className="border-b border-white/10">
                  <th className="p-2 font-medium">{t("Name or note")}</th>
                  <th className="p-2 font-medium">{t("Lab")}</th>
                  <th className="p-2 font-medium">{t("Date")}</th>
                  <th className="p-2 font-medium">{t("Score")}</th>
                  <th className="p-2 font-medium">{t("First answers")}</th>
                  <th className="p-2 font-medium">{t("Prediction")}</th>
                  <th className="p-2 font-medium">{t("Explanation")}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={`${r.code}-${i}`} className="border-b border-white/5 align-top">
                    <td className="p-2">{r.label || "—"}</td>
                    {r.lab ? (
                      <>
                        <td className="p-2">
                          <Link
                            to="/teachers/$slug"
                            params={{ slug: r.lab.slug }}
                            className="text-ice hover:underline"
                          >
                            {summary(r.lab).title}
                          </Link>
                        </td>
                        <td className="p-2 whitespace-nowrap">
                          {r.result!.date.toLocaleDateString(lang === "es" ? "es-US" : "en-US", {
                            timeZone: "UTC",
                            dateStyle: "medium",
                          })}
                        </td>
                        <td className="p-2 font-medium">{`${r.score}/5`}</td>
                        <td className="p-2 font-mono">
                          {r.result!.answers.map((a, j) => (
                            <span
                              key={j}
                              className={
                                a == null
                                  ? "text-mist"
                                  : r.marks[j]
                                    ? "text-glacier"
                                    : "text-sandstone"
                              }
                              title={
                                a == null
                                  ? t("Question {n}: not answered", { n: j + 1 })
                                  : r.marks[j]
                                    ? t("Question {n}: correct", { n: j + 1 })
                                    : t("Question {n}: wrong", { n: j + 1 })
                              }
                            >
                              {`${j + 1}${a == null ? "–" : LETTERS[a]}${a == null ? "" : r.marks[j] ? "✓" : "✗"} `}
                            </span>
                          ))}
                        </td>
                        <td className="p-2">{r.result!.predicted ? t("Written") : "—"}</td>
                        <td className="p-2">{r.result!.explained ? t("Written") : "—"}</td>
                      </>
                    ) : (
                      <td colSpan={6} className="p-2 text-sandstone">
                        {t("{code} is not a valid code. Check for a mistyped character.", {
                          code: r.code,
                        })}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={downloadCsv}
              className="inline-flex min-h-11 items-center rounded-full border border-white/20 px-5"
            >
              {t("Download as a spreadsheet (CSV)")}
            </button>
          </div>
        </>
      )}
      <section className="mt-10 max-w-2xl text-sm text-mist">
        <h2 className="font-display text-xl text-chalk">{t("What a code shows")}</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>{t("The lab and the day the code was made.")}</li>
          <li>
            {t(
              "The first answer the student chose for each of the five Check questions. Students see feedback straight away and can change answers afterwards; the code keeps the first choice.",
            )}
          </li>
          <li>
            {t(
              "Whether the student wrote a prediction and a claim–evidence–reasoning explanation in Guided mode. The writing itself is on the student's printed slip, not in the code.",
            )}
          </li>
        </ul>
        <p className="mt-3">
          {t(
            "A check character catches typing mistakes. It is not a lock: a determined student could make up a valid code, so use the codes for a quick overview and the slips for grading.",
          )}
        </p>
      </section>
    </main>
  );
}
