/**
 * Embedding a lab in another site, such as a course page in Canvas, Schoology or Google Sites:
 * the lab runs at /embed/<slug>, without the site's header and footer, and any site may frame it.
 */
export type EmbedLang = "en" | "es";

const attribute = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export const embedUrl = (origin: string, slug: string, lang: EmbedLang = "en") =>
  `${origin.replace(/\/$/, "")}/embed/${slug}${lang === "es" ? "?lang=es" : ""}`;

/**
 * The code a teacher pastes: the lab at the page's full width and a height that leaves room for
 * the model, its controls and results. Fullscreen and copying (links, data tables) are allowed.
 */
export function embedCode(origin: string, slug: string, title: string, lang: EmbedLang = "en") {
  return (
    `<iframe src="${attribute(embedUrl(origin, slug, lang))}" title="${attribute(`${title} · Geolens`)}" ` +
    `width="100%" height="720" style="border:0;border-radius:12px;max-width:100%" ` +
    `allow="fullscreen; clipboard-write" loading="lazy"></iframe>`
  );
}

/** The language an embed link asks for, if any. */
export function linkedLang(search: string): EmbedLang | null {
  const lang = new URLSearchParams(search).get("lang");
  return lang === "en" || lang === "es" ? lang : null;
}
