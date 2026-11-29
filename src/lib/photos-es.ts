import { useMemo } from "react";
import { useLang } from "./i18n";
import { useSpanishContent } from "./spanish-content";

const load = () => import("./es/photos.json") as Promise<{ default: Record<string, string> }>;

/**
 * Photo alt text and captions in the reader's language: the Spanish in src/lib/es/photos.json,
 * keyed by the English, which loads only for Spanish readers. Credits stay as written. `lang`
 * marks text still in English on a Spanish page.
 */
export function usePhotoText() {
  const spanish = useLang() === "es";
  const es = useSpanishContent(load);
  return useMemo(
    () => ({
      photo: (text: string) => es?.[text] ?? text,
      lang: (text: string) => (spanish && text && !es?.[text] ? ("en" as const) : undefined),
    }),
    [es, spanish],
  );
}
