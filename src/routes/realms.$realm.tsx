import { createFileRoute, redirect, notFound } from "@tanstack/react-router";
import { labsInRealm } from "@/lib/labs/catalog";
import { REALMS } from "@/lib/labs/realms";
import { LAB_SCENES } from "@/labs/registry";
import { isListed } from "@/lib/labs/status";
import { REALM_ALIASES } from "@/lib/redirects";
import { LabCard } from "@/components/lab-card";
import { headFor } from "@/lib/seo";
import { Figure } from "@/components/figure";
import { REALM_FIGURE } from "@/lib/figures";
import { useT } from "@/lib/i18n";

export const Route = createFileRoute("/realms/$realm")({
  beforeLoad: ({ params }) => {
    const alias = REALM_ALIASES[params.realm];
    if (alias) throw redirect({ to: "/realms/$realm", params: { realm: alias } });
    if (!REALMS.some((r) => r.slug === params.realm)) throw notFound();
  },
  loader: async ({ params }) => {
    const { REALM_FIGURE: figures } = await import("@/lib/figures");
    const fig = figures[params.realm as keyof typeof figures];
    return { image: fig?.src, imageAlt: fig?.alt };
  },
  head: ({ params, loaderData }) => {
    const meta = REALMS.find((r) => r.slug === params.realm);
    return headFor({
      title: meta?.title ?? "Subject",
      description: meta?.blurb ?? "A Geolens subject.",
      path: `/realms/${params.realm}`,
      image: loaderData?.image,
      imageAlt: loaderData?.imageAlt,
    });
  },
  component: RealmPage,
});

function RealmPage() {
  const t = useT();
  const { realm } = Route.useParams();
  const meta = REALMS.find((r) => r.slug === realm);
  if (!meta) throw notFound();
  const labs = labsInRealm(meta.slug).filter((l) => LAB_SCENES[l.slug] && isListed(l.slug));
  const fig = REALM_FIGURE[meta.slug];
  return (
    <main id="main" className="mx-auto max-w-[1280px] px-5 pb-24 pt-24">
      <div className="grid items-center gap-8 border-b border-white/10 pb-10 lg:grid-cols-[1fr_1.15fr]">
        <div>
          <h1 className="font-display text-5xl md:text-6xl">{t(meta.title)}</h1>
          <p className="mt-3 text-lg text-glacier">{t(meta.kicker)}</p>
          <p className="mt-5 max-w-xl text-lg leading-8 text-mist">{t(meta.blurb)}</p>
          <p className="mt-6 text-sm text-mist">
            {labs.length === 1
              ? t("{count} interactive lab", { count: 1 })
              : t("{count} interactive labs", { count: labs.length })}
          </p>
        </div>
        {fig && <Figure {...fig} className="realm-cover" />}
      </div>
      {labs.length === 0 ? (
        <p className="mt-16 max-w-lg text-mist">
          {t("There are no labs in this subject yet. Try Explore to find another topic.")}
        </p>
      ) : (
        <div className="mt-10 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          <h2 className="sr-only">{t("Labs in {subject}", { subject: t(meta.title) })}</h2>
          {labs.map((lab) => (
            <LabCard key={lab.slug} lab={lab} />
          ))}
        </div>
      )}
    </main>
  );
}
