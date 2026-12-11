import { useEffect } from "react";
import { useRouterState } from "@tanstack/react-router";
import { Header } from "./header";
import { Footer } from "./footer";
import { PageHelp } from "./page-help";
import { initialisePreferences } from "@/lib/preferences";
import { useLang, useSpanishReady, useT } from "@/lib/i18n";

/**
 * Pages whose own text is translated into Spanish. While a Spanish reader is on one of them the
 * document is marked lang="es"; elsewhere the page keeps lang="en", as its text is English. Labs
 * set their own language (LabPlayer).
 */
const SPANISH_PAGES: RegExp[] = [
  /^\/$/,
  /^\/(explore|search|skills|glossary|rocks|atlas|about|privacy|accessibility|student-data|image-credits)$/,
  /^\/tools(\/(map|live-weather|earthquakes|earth-motion))?$/,
  /^\/teachers(\/[^/]+)?$/,
  /^\/(worksheet|slip)\/[^/]+$/,
  /^\/realms\/[^/]+$/,
  /^\/practice(\/(daily|where|landforms))?$/,
  /^\/trips(\/[^/]+)?$/,
  /^\/case\/[^/]+$/,
];

export function SiteShell({ children }: { children: React.ReactNode }) {
  useEffect(initialisePreferences, []);
  const t = useT();
  const lang = useLang();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  useEffect(() => {
    let timer: number | undefined;
    const warm = (event: Event) => {
      const link = (event.target as Element)?.closest<HTMLAnchorElement>("a[href]");
      if (!link) return;
      const url = new URL(link.href, location.href),
        match = url.pathname.match(/^\/lab\/([^/]+)$/);
      if (url.origin !== location.origin || !match) return;
      if ((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData)
        return;
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        void import("@/labs/registry").then((m) => m.preloadLab(match[1])).catch(() => {});
        if (match[1] === "continental-drift") {
          const age = Math.max(
            0,
            Math.min(250, Math.round(Number(url.searchParams.get("ageMa") ?? 200) / 10) * 10),
          );
          if (age > 0)
            void import("@react-three/drei")
              .then(({ useTexture }) => useTexture.preload(`/geo/reconstruction/paleo-${age}.webp`))
              .catch(() => {});
        }
      }, 120);
    };
    document.addEventListener("pointerover", warm);
    document.addEventListener("focusin", warm);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("pointerover", warm);
      document.removeEventListener("focusin", warm);
    };
  }, []);
  const isLab = pathname.startsWith("/lab/");
  // An embedded lab shows inside another site's page, so it has no header, footer or help.
  const isEmbed = pathname.startsWith("/embed/");
  const spanishPage =
    useSpanishReady() && lang === "es" && !isLab && SPANISH_PAGES.some((p) => p.test(pathname));
  useEffect(() => {
    if (!spanishPage) return;
    const root = document.documentElement;
    root.lang = "es";
    return () => {
      root.lang = "en";
    };
  }, [spanishPage]);
  if (isEmbed) return <div className="min-h-dvh bg-void text-chalk">{children}</div>;
  return (
    <div className={isLab ? "min-h-dvh bg-void text-chalk" : "site-bg min-h-dvh text-chalk"}>
      <a
        href="#main"
        lang={lang}
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-glacier focus:px-4 focus:py-2 focus:text-basalt"
      >
        {t("Skip to content")}
      </a>
      <Header variant={isLab ? "lab" : "default"} />
      <div className="route-content" key={pathname}>
        {children}
      </div>
      {!isLab && <Footer />}
      {!isLab && <PageHelp pathname={pathname} />}
    </div>
  );
}
