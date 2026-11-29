import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { CASE_BY_SLUG } from "@/lib/cases";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { MiniMap } from "@/components/map/mini-map";
import { LAB_BY_SLUG, useLabSummary } from "@/lib/labs/catalog";
import { headFor, learningResourceJsonLd, siteOrigin } from "@/lib/seo";
import { ClassroomShare } from "@/components/classroom-share";
import { Figure } from "@/components/figure";
import { caseFigure } from "@/lib/case-figures";
import { Gallery } from "@/components/gallery";
import { CASE_GALLERY } from "@/lib/media-galleries";
import { useT } from "@/lib/i18n";
import { caseInSpanish, useSpanishCase } from "@/lib/cases-es";

export const Route = createFileRoute("/case/$slug")({
  // Case texts and the photo register are large, so only case pages load them.
  loader: async ({ params }) => {
    const [{ CASE_BY_SLUG: cases }, { caseFigure: figure }] = await Promise.all([
      import("@/lib/cases"),
      import("@/lib/case-figures"),
    ]);
    const c = cases[params.slug];
    if (!c) throw notFound();
    const fig = figure(c.slug);
    return { title: c.title, lede: c.lede, image: fig?.src, imageAlt: fig?.alt };
  },
  component: CasePage,
  head: ({ params, loaderData }) =>
    headFor({
      title: loaderData?.title ?? "Case",
      description: loaderData?.lede ?? "A Geolens case study.",
      path: `/case/${params.slug}`,
      image: loaderData?.image,
      imageAlt: loaderData?.imageAlt,
    }),
});

function CasePage() {
  const t = useT();
  const summary = useLabSummary();
  const { slug } = Route.useParams();
  const spanish = useSpanishCase(slug);
  const english = CASE_BY_SLUG[slug];
  if (!english) throw notFound();
  const c = caseInSpanish(english, spanish);
  const labs = c.labs
    .map((s) => LAB_BY_SLUG[s])
    .filter(Boolean)
    .map(summary);
  const openSlug = c.labs[0];
  const href = openSlug ? `/lab/${openSlug}${c.state ? `?${c.state}` : ""}` : "/explore";
  const fig = caseFigure(c.slug);
  const gallery = (CASE_GALLERY[c.slug] ?? []).filter((g) => g.src !== fig?.src);
  const jsonLd = learningResourceJsonLd({
    name: c.title,
    description: c.lede,
    url: `${siteOrigin()}/case/${c.slug}`,
    educationalLevel: ["NGSS", "APES", "HS Earth Science", "KS3", "GCSE", "A-level"],
    about: c.place,
    image: fig?.src,
  });
  return (
    <main id="main" className="mx-auto max-w-[720px] px-5 pb-24 pt-24">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <p className="section-label">
        {t("Case study")} <span className="ml-3 text-mist">{t(c.region)}</span>
      </p>
      <h1 className="mt-3 font-display text-4xl">{c.title}</h1>
      <p className="mt-2 text-glacier">{c.place}</p>
      <p className="mt-3 text-sm" data-print-hide>
        <ClassroomShare href={`${siteOrigin()}/case/${c.slug}`} className="text-ice underline" />
      </p>
      <p className="mt-6 text-lg leading-7 text-chalk/90">{c.lede}</p>
      {fig && <Figure {...fig} className="mt-6" />}
      <div className="mt-8">
        <MiniMap
          lat={c.lat}
          lon={c.lon}
          zoom={c.zoom}
          label={c.title}
          second={c.also}
          area={c.area}
        />
        <p className="mt-2 font-mono text-[11px] text-mist">
          {t("Location: ")}
          {c.lat.toFixed(2)}°, {c.lon.toFixed(2)}°
          {c.also && (
            <>
              {t(" · second marker: ")}
              {c.also.name} ({c.also.lat.toFixed(2)}°, {c.also.lon.toFixed(2)}°)
            </>
          )}
          {c.area && t(" · outlined: {area}", { area: c.area.name })}
        </p>
      </div>
      <div className="mt-8 space-y-4 text-[17px] leading-7 text-mist">
        {c.body.map((p) => (
          <p key={p.slice(0, 48)}>{p}</p>
        ))}
      </div>
      {gallery.length > 0 && (
        <section className="mt-8">
          <p className="section-label mb-3">{t("More from this case")}</p>
          <Gallery figures={gallery} />
        </section>
      )}
      {openSlug && (
        <div className="mt-8">
          <Button asChild>
            <a href={href}>{t("Open this setup in the lab")}</a>
          </Button>
        </div>
      )}
      <section className="mt-10 rounded-2xl border border-white/10 bg-white/[0.04] p-5">
        <p className="section-label">{t("Exam-style question")}</p>
        <p className="mt-3 text-chalk">{c.exam.prompt}</p>
        <p className="mt-3 text-sm text-mist">
          {t("Teacher hint: ")}
          {c.exam.hint}
        </p>
      </section>
      {labs.length > 0 && (
        <div className="mt-10">
          <p className="section-label mb-3">{t("Related labs")}</p>
          <div className="flex flex-wrap gap-2">
            {labs.map((lab) => (
              <Link key={lab.slug} to="/lab/$slug" params={{ slug: lab.slug }}>
                <Badge tone="ice">{lab.title}</Badge>
              </Link>
            ))}
          </div>
        </div>
      )}
      <div className="mt-10">
        <p className="section-label mb-2">{t("Sources")}</p>
        {/* Sources keep their own titles, in English. */}
        <ul className="space-y-1 text-sm text-mist" lang="en">
          {c.sources.map((s) => (
            <li key={s.label}>
              {s.href ? (
                <a
                  href={s.href}
                  className="text-ice hover:underline"
                  target="_blank"
                  rel="noreferrer"
                >
                  {s.label}
                </a>
              ) : (
                s.label
              )}
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}
