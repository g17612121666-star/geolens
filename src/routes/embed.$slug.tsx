import { createFileRoute, notFound, redirect } from "@tanstack/react-router";
import { Suspense, useEffect, useState } from "react";
import { loadLab } from "@/lib/labs/catalog";
import { LAB_SCENES } from "@/labs/registry";
import { LAB_ALIASES } from "@/lib/redirects";
import { LabPlayer } from "@/components/lab/lab-player";
import { LabLoadFallback, LabEntry } from "@/components/lab/load-gate";
import { headFor } from "@/lib/seo";
import { linkedLang } from "@/lib/embed";
import { preferLanguage } from "@/lib/preferences";

/**
 * A lab on its own, for a course page in another site (Canvas, Schoology, Google Sites): no
 * site header or footer, and links open Geolens in a new tab instead of inside the frame.
 */
export const Route = createFileRoute("/embed/$slug")({
  beforeLoad: ({ params }) => {
    const alias = LAB_ALIASES[params.slug];
    if (alias) throw redirect({ to: "/embed/$slug", params: { slug: alias } });
    if (!LAB_SCENES[params.slug]) throw notFound();
  },
  loader: async ({ params }) => {
    const lab = await loadLab(params.slug);
    if (!lab) throw notFound();
    return { lab };
  },
  // The lab's own page is the one search engines should list.
  head: ({ params, loaderData }) =>
    headFor({
      title: loaderData?.lab.title ?? "Lab",
      description: loaderData?.lab.objective ?? "",
      path: `/lab/${params.slug}`,
    }),
  component: EmbedPage,
});

function EmbedPage() {
  const { slug } = Route.useParams();
  const { lab } = Route.useLoaderData();
  const Scene = LAB_SCENES[slug];
  // Read before the lab writes its settings into the address.
  const [lang] = useState(() =>
    typeof window === "undefined" ? null : linkedLang(window.location.search),
  );
  useEffect(() => {
    if (lang) preferLanguage(lang);
  }, [lang]);
  useEffect(() => {
    const openOutside = (event: MouseEvent) => {
      if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)
        return;
      const link = (event.target as Element | null)?.closest?.<HTMLAnchorElement>("a[href]");
      const href = link?.getAttribute("href") ?? "";
      if (!link || !href || href.startsWith("#") || link.hasAttribute("download")) return;
      if (link.target === "_blank") return;
      event.preventDefault();
      event.stopPropagation();
      window.open(link.href, "_blank", "noopener");
    };
    document.addEventListener("click", openOutside, true);
    return () => document.removeEventListener("click", openOutside, true);
  }, []);
  if (!Scene) throw notFound();
  return (
    <LabEntry key={slug} slug={slug} title={lab.title}>
      <Suspense fallback={<LabLoadFallback slug={lab.slug} title={lab.title} />}>
        <LabPlayer lab={lab} scene={<Scene />} embedded />
      </Suspense>
    </LabEntry>
  );
}
