import { createContext, useCallback, useContext, useSyncExternalStore } from "react";
import { usePreferences, type Lang } from "./preferences.ts";

export type { Lang };
export type Vars = Record<string, string | number>;

/**
 * The Spanish interface strings (src/lib/i18n-es.ts), keyed by the English. They load the first
 * time a reader picks Spanish, so English readers never download them; until they arrive the
 * interface stays in English.
 */
let ES: Record<string, string> | null = null;
let loading: Promise<void> | null = null;
const listeners = new Set<() => void>();

export function loadSpanish(): Promise<void> {
  loading ??= import("./i18n-es.ts").then(
    (m) => {
      ES = m.ES;
      listeners.forEach((notify) => notify());
    },
    () => {
      loading = null; // Offline for a moment: try again the next time Spanish is wanted.
    },
  );
  return loading;
}

if (typeof window !== "undefined") {
  const want = (lang: Lang) => void (lang === "es" && loadSpanish());
  want(usePreferences.getState().lang);
  usePreferences.subscribe((s) => want(s.lang));
}

const subscribe = (notify: () => void) => {
  listeners.add(notify);
  return () => void listeners.delete(notify);
};
const spanishLoaded = () => ES !== null;
const onServer = () => false;

/**
 * An English interface string in the given language, with {name} placeholders filled. The English
 * text is the key, so a string without a Spanish translation simply stays in English.
 */
export function translate(lang: Lang, text: string, vars?: Vars): string {
  const base = lang === "es" && ES ? (ES[text] ?? text) : text;
  return vars
    ? base.replace(/\{(\w+)\}/g, (m: string, k: string) => (k in vars ? String(vars[k]) : m))
    : base;
}

/**
 * Marks English text for translation where it is defined outside a component (a list of layers,
 * say); translate it with t() where it is shown. scripts/i18n.test.mjs checks these too.
 */
export const msg = <T extends string>(text: T): T => text;

const Scope = createContext<Lang | null>(null);
/**
 * Sets the language for part of a page: a lab without a Spanish translation stays wholly in
 * English, so its interface matches its content.
 */
export const LangScope = Scope.Provider;
// Apply spacing after translation so dictionary keys and mathematical products stay intact.
const TextSpacing = createContext(false);
export const TextSpacingScope = TextSpacing.Provider;

/** The reader's interface language here. */
export function useLang(): Lang {
  const scoped = useContext(Scope);
  const preferred = usePreferences((s) => s.lang);
  return scoped ?? preferred;
}

/**
 * `t(english, vars)` in a given language, such as the language of the text a control belongs to.
 * Components re-render when the Spanish strings arrive.
 */
export function useTranslator(lang: Lang) {
  const ready = useSpanishReady();
  const spaced = useContext(TextSpacing);
  return useCallback(
    (text: string, vars?: Vars) => {
      const result = translate(ready ? lang : "en", text, vars);
      return spaced ? result.replaceAll(" · ", "\u2003") : result;
    },
    [lang, ready, spaced],
  );
}

/** Whether the Spanish interface strings have arrived (always false on the server). */
export function useSpanishReady(): boolean {
  return useSyncExternalStore(subscribe, spanishLoaded, onServer);
}

/** `t(english, vars)` in the reader's language. */
export function useT() {
  return useTranslator(useLang());
}
