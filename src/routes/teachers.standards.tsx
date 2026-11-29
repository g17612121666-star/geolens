import { createFileRoute, Link } from "@tanstack/react-router";
import { LABS, useLabSummary } from "@/lib/labs/catalog";
import { LAB_SCENES } from "@/labs/registry";
import { isListed } from "@/lib/labs/status";
import { FRAMEWORKS, STANDARDS, standardLabel, type Standard } from "@/lib/labs/standards";
import type { LabSummary } from "@/lib/labs/types";
import { headFor, siteOrigin } from "@/lib/seo";
import { NGSS_DIMENSIONS } from "@/lib/labs/ngss";
import { NgssDimensions } from "@/components/ngss-dimensions";
import { useT } from "@/lib/i18n";

export const Route = createFileRoute("/teachers/standards")({
  component: StandardsPage,
  head: () =>
    headFor({
      title: "Standards alignment",
      description:
        "Every Geolens lab mapped to NGSS, AP Environmental Science, AP Human Geography and the C3 Framework, with England's KS3, GCSE and A-level specifications.",
      path: "/teachers/standards",
    }),
});

const LABS_BY_STANDARD = (() => {
  const map = new Map<string, LabSummary[]>();
  for (const lab of LABS) {
    if (!LAB_SCENES[lab.slug] || !isListed(lab.slug)) continue;
    for (const id of lab.standards) map.set(id, [...(map.get(id) ?? []), lab]);
  }
  return map;
})();

/** NGSS rows stay even without a lab, so coverage gaps are visible; other frameworks list taught standards. */
const rowsFor = (framework: string) =>
  STANDARDS.filter(
    (s) => s.framework === framework && (framework === "NGSS" || LABS_BY_STANDARD.has(s.id)),
  );

function downloadCsv() {
  const cell = (value: string) => `"${value.replace(/"/g, '""')}"`;
  const lines = [
    [
      "Framework",
      "Code",
      "Standard",
      "NGSS practice",
      "NGSS crosscutting concept",
      "NGSS core ideas",
      "Lab",
      "Lab address",
    ],
  ];
  for (const framework of FRAMEWORKS) {
    for (const s of rowsFor(framework.id)) {
      const d = NGSS_DIMENSIONS[s.id];
      const dims = [d?.practice ?? "", d?.concept ?? "", d?.coreIdeas.join(", ") ?? ""];
      for (const lab of LABS_BY_STANDARD.get(s.id) ?? []) {
        lines.push([
          framework.name,
          s.code,
          s.title,
          ...dims,
          lab.title,
          `${siteOrigin()}/lab/${lab.slug}`,
        ]);
      }
    }
  }
  const blob = new Blob([lines.map((row) => row.map(cell).join(",")).join("\n")], {
    type: "text/csv;charset=utf-8",
  });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "geolens-standards.csv";
  a.click();
  URL.revokeObjectURL(a.href);
}

function StandardTable({ rows }: { rows: Standard[] }) {
  const t = useT();
  const summary = useLabSummary();
  return (
    <div className="mt-3 overflow-x-auto rounded-xl border border-white/10">
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead className="text-mist">
          <tr className="border-b border-white/10">
            <th className="w-44 p-2 font-medium">{t("Code")}</th>
            <th className="p-2 font-medium">{t("Standard (short title)")}</th>
            <th className="p-2 font-medium">{t("Labs")}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((s) => {
            const labs = LABS_BY_STANDARD.get(s.id) ?? [];
            return (
              <tr key={s.id} className="border-b border-white/5 align-top">
                <td lang="en" className="p-2 font-mono text-glacier">
                  {standardLabel(s.id)}
                </td>
                <td className="p-2 text-chalk/90">
                  {s.title && t(s.title)}
                  <NgssDimensions id={s.id} />
                </td>
                <td className="p-2">
                  {labs.length === 0 ? (
                    <span className="text-mist">{t("No lab yet")}</span>
                  ) : (
                    labs.map((lab, i) => (
                      <span key={lab.slug}>
                        {i > 0 && ", "}
                        <Link
                          to="/teachers/$slug"
                          params={{ slug: lab.slug }}
                          className="text-ice hover:underline"
                        >
                          {summary(lab).title}
                        </Link>
                      </span>
                    ))
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function StandardsPage() {
  const t = useT();
  const ngss = rowsFor("NGSS"),
    covered = ngss.filter((s) => LABS_BY_STANDARD.has(s.id)).length;
  const us = FRAMEWORKS.filter((f) => f.country === "US"),
    uk = FRAMEWORKS.filter((f) => f.country === "UK" && rowsFor(f.id).length > 0);
  return (
    <main id="main" className="mx-auto max-w-[1040px] px-5 pb-24 pt-24 text-chalk">
      <Link
        to="/teachers"
        className="inline-flex min-h-11 items-center text-sm text-ice hover:underline"
      >
        {t("Teachers")}
      </Link>
      <h1 className="mt-2 font-display text-4xl">{t("Standards alignment")}</h1>
      <p className="mt-3 max-w-2xl text-mist">
        {t(
          "Every lab mapped to the standards it teaches toward. Each NGSS expectation also lists the three dimensions it combines: a science and engineering practice, a crosscutting concept and disciplinary core ideas. Titles are short paraphrases; check each framework for its full wording. Open a lab's teacher notes for its lesson plan.",
        )}
      </p>
      <p className="mt-3 text-sm text-mist">
        {t(
          "Labs address {covered} of the {total} NGSS Earth and space science performance expectations.",
          { covered, total: ngss.length },
        )}
      </p>
      <button
        type="button"
        onClick={downloadCsv}
        className="mt-4 inline-flex min-h-11 items-center rounded-full border border-glacier/30 bg-glacier/10 px-4 text-sm text-glacier"
      >
        {t("Download as a spreadsheet (CSV)")}
      </button>
      {us.map((f) => (
        <section key={f.id} className="mt-10" aria-labelledby={`fw-${f.id}`}>
          <h2 id={`fw-${f.id}`} className="font-display text-2xl">
            {t(f.name)}
          </h2>
          <StandardTable rows={rowsFor(f.id)} />
        </section>
      ))}
      <section className="mt-12" aria-labelledby="fw-uk">
        <h2 id="fw-uk" className="font-display text-2xl">
          {t("England: KS3, GCSE and A-level")}
        </h2>
        {uk.map((f) => (
          <details key={f.id} className="mt-4">
            <summary className="min-h-11 cursor-pointer py-2 text-chalk">{t(f.name)}</summary>
            <StandardTable rows={rowsFor(f.id)} />
          </details>
        ))}
      </section>
    </main>
  );
}
