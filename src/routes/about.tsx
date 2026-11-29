import { createFileRoute, Link } from "@tanstack/react-router";
import { headFor, learningResourceJsonLd, siteOrigin } from "@/lib/seo";
import { MailLink } from "@/components/mail-link";
import {
  PRODUCER_IG,
  PRODUCER_IG_HANDLE,
  PRODUCER_X,
  PRODUCER_X_HANDLE,
  PRODUCER_SITE,
} from "@/lib/contact";
import { photoSrcSet } from "@/lib/responsive-image";
import { useT } from "@/lib/i18n";
export const Route = createFileRoute("/about")({
  component: About,
  head: () =>
    headFor({
      title: "About Geolens",
      description:
        "Meet Li Zeyu, Earth science educator and founder of the geography club at Shanghai Pinghe School.",
      path: "/about",
      image: "/photos/li-zeyu-field.jpg",
      imageAlt: "Li Zeyu examining a rock outcrop in the field.",
    }),
});
function About() {
  const t = useT();
  const jsonLd = learningResourceJsonLd({
    name: "Geolens",
    description: "Free 3D geography and Earth science education.",
    url: siteOrigin() + "/about",
    type: "WebPage",
    about: "Earth science education",
    image: "/photos/li-zeyu-field.jpg",
  });
  return (
    <main id="main" className="mx-auto max-w-[1100px] px-5 pb-16 pt-24">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <h1 className="max-w-3xl font-display text-5xl leading-tight md:text-6xl">
        {t("About Geolens")}
      </h1>
      <div className="mt-7 max-w-3xl space-y-4 text-lg leading-8 text-mist">
        <p>
          {t(
            "Geolens is a free collection of interactive 3D models for learning geography and Earth science. Students can examine a process from different angles, change its conditions and connect what they see to a real landscape.",
          )}
        </p>
        <p>
          {t(
            "Teachers and school geography clubs can use the models with teaching notes, case studies and discussion questions. Everything is free, with no account, ads or paywall.",
          )}
        </p>
      </div>
      <article className="mt-12 grid overflow-hidden rounded-2xl border border-white/15 bg-basalt md:grid-cols-[0.8fr_1.2fr]">
        <img
          src="/photos/li-zeyu-field.jpg"
          srcSet={photoSrcSet("/photos/li-zeyu-field.jpg")}
          sizes="(min-width: 768px) 40vw, 100vw"
          alt={t("Li Zeyu examining a rock outcrop in the field.")}
          className="h-full min-h-80 w-full object-cover object-top"
        />
        <div className="p-6 md:p-10">
          <p className="section-label">{t("Creator and educator")}</p>
          <h2 className="mt-3 font-display text-4xl">Li Zeyu</h2>
          <p className="mt-3 text-glacier">
            {t("Earth science educator and science communication enthusiast")}
          </p>
          <p className="mt-5 leading-7 text-mist">
            {t(
              "Li Zeyu is the founder and president of the geography club at Shanghai Pinghe School and a member of the IB Class of 2028. Through Geolens, he works to make Earth processes easier for students to investigate and explain.",
            )}
          </p>
          <p className="mt-4 leading-7 text-mist">
            {t(
              "As a student docent at the Shanghai Natural History Museum, he also shares science with museum visitors. Geolens turns that interest in teaching and public science into something students, teachers and geography clubs can use together.",
            )}
          </p>
          <p className="mt-4 leading-7 text-mist">
            {t(
              "Each lab pairs an interactive model with explanations, photographs and teaching prompts, so an unfamiliar process becomes something a student can investigate and describe.",
            )}
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3 text-sm">
            <MailLink />
            <a href={PRODUCER_IG} target="_blank" rel="noreferrer" className="text-ice">
              Instagram {PRODUCER_IG_HANDLE}
            </a>
            <a href={PRODUCER_X} target="_blank" rel="noreferrer" className="text-ice">
              X {PRODUCER_X_HANDLE}
            </a>
            <a href={PRODUCER_SITE} target="_blank" rel="noreferrer" className="text-ice">
              {t("Personal website")}
            </a>
          </div>
        </div>
      </article>
      <div className="mt-12 grid gap-10 md:grid-cols-2">
        <section>
          <h2 className="font-display text-2xl">{t("Using Geolens in a lesson")}</h2>
          <p className="mt-4 leading-7 text-mist">
            {t(
              "Start with something students can see, then use a model to test their explanation. Curriculum filters help teachers find topics, and the teaching notes offer prompts to adapt for a class or a geography club meeting.",
            )}
          </p>
          <Link to="/teachers" className="mt-4 inline-flex min-h-11 items-center text-glacier">
            {t("Browse teaching resources →")}
          </Link>
        </section>
        <section>
          <h2 className="font-display text-2xl">{t("Sources and reuse")}</h2>
          <p className="mt-4 leading-7 text-mist">
            {t(
              "The labs draw on resources from NASA, USGS, the British Geological Survey, NOAA and the Met Office. Original models, text and diagrams are shared under",
            )}{" "}
            <a
              className="text-ice underline"
              href="https://creativecommons.org/licenses/by-nc/4.0/"
            >
              CC BY-NC 4.0
            </a>
            {t(", so they can be used for non-commercial teaching with attribution.")}
          </p>
          <p className="mt-4 leading-7 text-mist">
            {t("Photographs and datasets keep their own credits and licenses.")}{" "}
            <Link to="/image-credits" className="text-ice underline">
              {t("Image credits")}
            </Link>{" "}
            {t("collects those details in one place. Read our")}{" "}
            <Link to="/privacy" className="text-ice underline">
              {t("privacy information")}
            </Link>{" "}
            {t("for details about external maps, weather and video services.")}
          </p>
        </section>
      </div>
    </main>
  );
}
