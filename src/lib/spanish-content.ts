import { useEffect, useState } from "react";
import { useLang } from "./i18n";

type Loader<T> = () => Promise<{ default: T }>;
const loaded = new Map<Loader<unknown>, unknown>();

/**
 * Spanish text for a page's content (a case study, a field trip, the glossary), from a file that
 * loads only when the reader wants Spanish. Null in English, until the file arrives, or when there
 * is no translation, so the page shows its English text meanwhile. Once loaded, a file is kept for
 * the rest of the visit.
 */
export function useSpanishContent<T>(load: Loader<T> | undefined): T | null {
  const wanted = useLang() === "es" && load !== undefined;
  const [, arrived] = useState(0);
  useEffect(() => {
    if (!wanted || !load || loaded.has(load)) return;
    let live = true;
    load().then(
      (m) => {
        loaded.set(load, m.default);
        if (live) arrived((n) => n + 1);
      },
      () => {}, // Offline: the page stays in English.
    );
    return () => {
      live = false;
    };
  }, [wanted, load]);
  return wanted && load ? ((loaded.get(load) as T | undefined) ?? null) : null;
}
