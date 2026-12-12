import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";
import { headFor, siteOrigin } from "@/lib/seo";
import { useT } from "@/lib/i18n";
import { VERIFIED_PHOTOS } from "@/lib/verified-photos";
import { MOHS_SCALE, ROCK_BY_ID, type RockFamily } from "@/lib/rocks";
import {
  CHART_COLUMNS,
  PARENT_ROCKS,
  ROCK_SHEET_QUESTIONS,
  SORT_ROCKS,
  metamorphicFrom,
} from "@/lib/rocks-worksheet";
import { useLocalRocks } from "@/lib/rocks-es";

export const Route = createFileRoute("/worksheet/rocks")({
  component: RocksWorksheet,
  head: () =>
    headFor({
      title: "Worksheet · Rocks and minerals",
      description:
        "A printable rocks and minerals worksheet: a mineral test chart to fill in, rock families, the rock cycle and quiz questions, with an optional answer key.",
      path: "/worksheet/rocks",
      image: VERIFIED_PHOTOS["rainy-lake-shield-rock"]?.src,
      imageAlt: VERIFIED_PHOTOS["rainy-lake-shield-rock"]?.alt,
    }),
});

const LETTERS = ["A", "B", "C", "D"];
const SAMPLES = ["A", "B", "C", "D", "E", "F"];
const FAMILIES: RockFamily[] = ["igneous", "sedimentary", "metamorphic"];

function Lines({ count }: { count: number }) {
  return (
    <div aria-hidden className="mt-2 space-y-6">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="border-b border-white/25" />
      ))}
    </div>
  );
}

function RocksWorksheet() {
  const t = useT();
  const local = useLocalRocks();
  const [answers, setAnswers] = useState(false);
  const [qr, setQr] = useState("");
  const url = `${siteOrigin()}/rocks`;
  useEffect(() => {
    QRCode.toString(url, { type: "svg", margin: 0, errorCorrectionLevel: "M" })
      .then(setQr)
      .catch(() => setQr(""));
  }, [url]);
  const rockName = useMemo(() => new Map(local.rocks.map((r) => [r.id, r.name])), [local.rocks]);
  const mineralName = useMemo(
    () => new Map(local.minerals.map((m) => [m.id, m.name])),
    [local.minerals],
  );
  const name = (id: string) => rockName.get(id) ?? id;
  return (
    <main
      id="main"
      data-worksheet
      className="mx-auto max-w-[800px] px-5 pb-24 pt-24 text-chalk print:max-w-none print:px-0 print:pt-0"
    >
      <div className="flex flex-wrap items-center gap-2 text-sm" data-print-hide>
        <Link to="/rocks" className="inline-flex min-h-11 items-center text-ice hover:underline">
          {t("Rocks and minerals")}
        </Link>
        <span className="flex-1" />
        <label className="inline-flex min-h-11 items-center gap-2 text-mist">
          <input
            type="checkbox"
            checked={answers}
            onChange={(e) => setAnswers(e.target.checked)}
            className="accent-glacier"
          />
          {t("Include answer key")}
        </label>
        <button
          type="button"
          onClick={() => window.print()}
          className="min-h-11 rounded-full border border-glacier/30 bg-glacier/10 px-5 text-glacier"
        >
          {t("Print worksheet")}
        </button>
      </div>

      <div className="mt-6 flex items-start gap-6 border-b border-white/15 pb-5 print:mt-0">
        <div className="flex-1">
          <p className="font-mono text-xs uppercase tracking-[0.14em] text-glacier">
            {t("Geolens worksheet")}
          </p>
          <h1 className="mt-2 font-display text-4xl">{t("Rocks and minerals")}</h1>
          <p className="mt-3 leading-7 text-chalk/85">
            {t(
              "Test mineral samples to identify them, sort rocks into their families, and trace how one rock changes into another.",
            )}
          </p>
        </div>
        {qr && (
          <figure className="w-28 shrink-0 text-center">
            <div
              className="rounded-lg bg-white p-2 [&_svg]:h-auto [&_svg]:w-full"
              dangerouslySetInnerHTML={{ __html: qr }}
            />
            <figcaption className="mt-1 text-[11px] leading-4 text-mist">
              {t("Scan to open the Rocks and minerals page")}
            </figcaption>
          </figure>
        )}
      </div>

      <div className="mt-5 grid grid-cols-3 gap-4 text-sm">
        {[t("Name"), t("Class"), t("Date")].map((field) => (
          <div key={field} className="flex items-end gap-2">
            <span className="text-mist">{field}</span>
            <span className="flex-1 border-b border-white/25" />
          </div>
        ))}
      </div>
      <p className="mt-4 break-all font-mono text-xs text-mist">{url}</p>

      <section className="mt-8">
        <h2 className="font-display text-2xl">{t("Part 1 · Mineral test chart")}</h2>
        <p className="mt-2 leading-7">
          {t(
            "Test each sample your teacher gives you and record what you find. Then use the Rocks and minerals page, or the guides below, to name it.",
          )}
        </p>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-sm">
            <thead>
              <tr>
                <th scope="col" className="border border-white/25 px-2 py-2 text-left">
                  {t("Sample")}
                </th>
                {CHART_COLUMNS.map((c) => (
                  <th
                    key={c}
                    scope="col"
                    className="border border-white/25 px-2 py-2 text-left font-medium"
                  >
                    {t(c)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {SAMPLES.map((s) => (
                <tr key={s}>
                  <th scope="row" className="h-12 border border-white/25 px-2 font-mono">
                    {s}
                  </th>
                  {CHART_COLUMNS.map((c) => (
                    <td key={c} className="border border-white/25" />
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-5 grid gap-6 text-sm sm:grid-cols-2 print:grid-cols-2">
          <div className="break-inside-avoid">
            <h3 className="font-medium">{t("Hardness tools")}</h3>
            <ul className="mt-2 space-y-1">
              {local.tools.map((tool) => (
                <li key={tool.name} className="flex justify-between gap-3">
                  <span>{tool.name}</span>
                  <span className="font-mono">{tool.hardness}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="break-inside-avoid">
            <h3 className="font-medium">{t("Mohs scale")}</h3>
            <ol className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1">
              {MOHS_SCALE.map((m) => (
                <li key={m.id} className="flex gap-2">
                  <span className="w-5 text-right font-mono">{m.mohs}</span>
                  <span>{mineralName.get(m.id) ?? m.name}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
        <p className="mt-4 text-xs leading-5 text-mist">
          {t(
            "Safety: wear goggles when you use acid, scratch away from your body, and never taste a specimen.",
          )}
        </p>
      </section>

      <section className="mt-10 break-inside-avoid print:break-before-page print:mt-0">
        <h2 className="font-display text-2xl">{t("Part 2 · Rock families")}</h2>
        <p className="mt-2 leading-7">{t("Write each rock in the column for its family.")}</p>
        <p className="mt-3 flex flex-wrap gap-2">
          {SORT_ROCKS.map((id) => (
            <span
              key={id}
              className="rounded-full border border-white/20 px-3 py-1 text-sm print:border-neutral-400"
            >
              {name(id)}
            </span>
          ))}
        </p>
        <div className="mt-4 grid grid-cols-3 gap-4">
          {FAMILIES.map((f) => (
            <div key={f}>
              <p className="font-medium">{local.families[f].short}</p>
              <Lines count={3} />
            </div>
          ))}
        </div>
      </section>

      <section className="mt-10 break-inside-avoid">
        <h2 className="font-display text-2xl">{t("Part 3 · The rock cycle")}</h2>
        <p className="mt-2 leading-7">
          {t("Heat and pressure change each of these rocks. Name the metamorphic rock it becomes.")}
        </p>
        <ol className="mt-4 grid gap-4 sm:grid-cols-2 print:grid-cols-2">
          {PARENT_ROCKS.map((id, i) => (
            <li key={id} className="flex items-end gap-3">
              <span>{`${i + 1}. ${name(id)} →`}</span>
              <span className="flex-1 border-b border-white/25" />
            </li>
          ))}
        </ol>
        <p className="mt-6 leading-7">
          {t(
            "5. Basalt and gabbro are made of the same minerals. Why does gabbro have large crystals, while basalt's are too small to see?",
          )}
        </p>
        <Lines count={3} />
      </section>

      <section className="mt-10">
        <h2 className="font-display text-2xl">{t("Part 4 · Check your understanding")}</h2>
        <p className="mt-2 text-sm text-mist">{t("Circle one answer for each question.")}</p>
        <ol className="mt-4 space-y-6">
          {ROCK_SHEET_QUESTIONS.map((q, i) => (
            <li key={q.prompt} className="break-inside-avoid">
              <p className="font-medium leading-7">{`${i + 1}. ${t(q.prompt)}`}</p>
              <ul className="mt-2 space-y-1.5">
                {q.choices.map((c, j) => (
                  <li key={c} className="flex gap-3 leading-6">
                    <span
                      aria-hidden
                      className="mt-1 inline-block size-4 shrink-0 rounded border border-white/40 print:border-neutral-600"
                    />
                    <span>
                      <span className="font-mono text-xs text-mist">{LETTERS[j]}</span> {t(c)}
                    </span>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      </section>

      <p className="mt-10 text-xs text-mist">
        {t("Geolens · free Earth-science labs · ")}
        {siteOrigin()}
      </p>

      {answers && (
        <section className="mt-12 border-t border-white/15 pt-8 print:break-before-page print:border-0 print:pt-0">
          <p className="font-mono text-xs uppercase tracking-[0.14em] text-glacier">
            {t("For the teacher")}
          </p>
          <h2 className="mt-2 font-display text-2xl">
            {t("Answer key · {lab}", { lab: t("Rocks and minerals") })}
          </h2>
          <h3 className="mt-6 font-display text-xl">{t("Part 1 · Mineral test chart")}</h3>
          <p className="mt-2 leading-7 text-chalk/80">
            {t(
              "Answers depend on your samples. Check each name against the mineral cards on the Rocks and minerals page, which list hardness, streak, cleavage and special tests.",
            )}
          </p>
          <h3 className="mt-6 font-display text-xl">{t("Part 2 · Rock families")}</h3>
          <ul className="mt-2 space-y-1 leading-7">
            {FAMILIES.map((f) => (
              <li key={f}>
                <span className="font-medium">{local.families[f].short}: </span>
                {SORT_ROCKS.filter((id) => ROCK_BY_ID[id].family === f)
                  .map(name)
                  .join(", ")}
              </li>
            ))}
          </ul>
          <h3 className="mt-6 font-display text-xl">{t("Part 3 · The rock cycle")}</h3>
          <ol className="mt-2 space-y-1 leading-7">
            {PARENT_ROCKS.map((id, i) => (
              <li
                key={id}
              >{`${i + 1}. ${name(id)} → ${metamorphicFrom(id).map(name).join(", ")}`}</li>
            ))}
            <li>
              {t(
                "5. Gabbro cooled slowly underground, so its crystals had time to grow. Basalt is lava that cooled quickly at the surface.",
              )}
            </li>
          </ol>
          <p className="mt-2 text-sm leading-6 text-chalk/80">
            {t(
              "Shale becomes slate first; with more heat and pressure it becomes phyllite and then schist, so accept any of the three.",
            )}
          </p>
          <h3 className="mt-6 font-display text-xl">{t("Part 4 · Check your understanding")}</h3>
          <ol className="mt-2 space-y-4">
            {ROCK_SHEET_QUESTIONS.map((q, i) => (
              <li key={q.prompt} className="break-inside-avoid leading-7">
                <p className="font-medium">
                  {`${i + 1}. ${LETTERS[q.answer]} · ${t(q.choices[q.answer])}`}
                </p>
                <p className="text-chalk/80">{t(q.explain)}</p>
              </li>
            ))}
          </ol>
        </section>
      )}
    </main>
  );
}
