import { useCallback, useEffect, useState } from "react";
import { MAX_TRIALS, type Trial } from "./labs/trials.ts";

/**
 * A student's work for each lab (prediction, claim–evidence–reasoning and recorded trials), kept
 * only in this browser. Nothing is sent anywhere; the hand-in slip and code are made from it on
 * demand.
 */
const KEY = "geolens-work-v1";
const NAME_KEY = "geolens-student-name";

export type LabWork = {
  prediction?: string;
  claim?: string;
  evidence?: string;
  reasoning?: string;
  trials?: Trial[];
};
type Store = Record<string, LabWork>;
const listeners = new Set<() => void>();

function read(): Store {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    return raw && typeof raw === "object" ? (raw as Store) : {};
  } catch {
    return {};
  }
}

function write(store: Store) {
  try {
    localStorage.setItem(KEY, JSON.stringify(store));
  } catch {
    // Private windows or blocked storage: the work still lasts for this visit.
  }
  listeners.forEach((fn) => fn());
}

export function useStudentWork(slug: string) {
  const [work, setWork] = useState<LabWork>({});
  useEffect(() => {
    const load = () => setWork(read()[slug] ?? {});
    load();
    listeners.add(load);
    return () => {
      listeners.delete(load);
    };
  }, [slug]);
  const update = useCallback(
    (changes: Partial<LabWork>) => {
      const store = read();
      store[slug] = { ...(store[slug] ?? {}), ...changes };
      write(store);
    },
    [slug],
  );
  const clear = useCallback(() => {
    const store = read();
    delete store[slug];
    write(store);
  }, [slug]);
  return { work, update, clear };
}

/** A lab's recorded trials, oldest first, and ways to add, remove and clear them. */
export function useTrials(slug: string) {
  const { work } = useStudentWork(slug);
  const change = useCallback(
    (edit: (trials: Trial[]) => Trial[]) => {
      const store = read();
      const lab = store[slug] ?? {};
      const trials = edit(Array.isArray(lab.trials) ? lab.trials : []).slice(-MAX_TRIALS);
      store[slug] = { ...lab, trials: trials.length ? trials : undefined };
      write(store);
    },
    [slug],
  );
  return {
    trials: Array.isArray(work.trials) ? work.trials : [],
    add: useCallback((trial: Trial) => change((all) => [...all, trial]), [change]),
    remove: useCallback((i: number) => change((all) => all.filter((_, j) => j !== i)), [change]),
    clear: useCallback(() => change(() => []), [change]),
  };
}

/** The name a student types for their slip; stored on this device only, never in the code. */
export function useStudentName() {
  const [name, setName] = useState("");
  useEffect(() => {
    try {
      setName(localStorage.getItem(NAME_KEY) ?? "");
    } catch {
      /* storage blocked */
    }
  }, []);
  const save = useCallback((value: string) => {
    setName(value);
    try {
      localStorage.setItem(NAME_KEY, value);
    } catch {
      /* storage blocked */
    }
  }, []);
  return [name, save] as const;
}

/** A written answer counts once it has a few words in it. */
export function written(text?: string) {
  return (text ?? "").trim().split(/\s+/).filter(Boolean).length >= 3;
}

const SAVED_KEY = "geolens-saved-labs-v1";
const savedListeners = new Set<() => void>();

function readSaved(): string[] {
  try {
    const raw = JSON.parse(localStorage.getItem(SAVED_KEY) ?? "[]");
    return Array.isArray(raw) ? raw.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

function writeSaved(slugs: string[]) {
  try {
    localStorage.setItem(SAVED_KEY, JSON.stringify(slugs));
  } catch {
    /* storage blocked */
  }
  savedListeners.forEach((fn) => fn());
}

/** Labs bookmarked in this browser for lesson planning or revision. */
export function useSavedLabs() {
  const [saved, setSaved] = useState<string[]>([]);
  useEffect(() => {
    const load = () => setSaved(readSaved());
    load();
    savedListeners.add(load);
    return () => {
      savedListeners.delete(load);
    };
  }, []);
  const toggle = useCallback((slug: string) => {
    const current = readSaved();
    const next = current.includes(slug) ? current.filter((s) => s !== slug) : [slug, ...current];
    writeSaved(next);
  }, []);
  const has = useCallback((slug: string) => saved.includes(slug), [saved]);
  return { saved, has, toggle };
}

/** Export all Geolens progress stored in this browser as a JSON string. */
export function exportLocalProgress(): string {
  const data: Record<string, string> = {};
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith("geolens-")) {
        const v = localStorage.getItem(k);
        if (v !== null) data[k] = v;
      }
    }
  } catch {
    /* storage blocked */
  }
  return JSON.stringify({ app: "geolens", version: 1, exportedAt: new Date().toISOString(), data }, null, 2);
}

/** Restore Geolens localStorage keys from an exported JSON string. Returns keys restored, or -1 if invalid. */
export function importLocalProgress(raw: string): number {
  try {
    const parsed = JSON.parse(raw) as { app?: unknown; data?: unknown };
    if (parsed?.app !== "geolens" || !parsed.data || typeof parsed.data !== "object") return -1;
    let count = 0;
    for (const [k, v] of Object.entries(parsed.data as Record<string, unknown>)) {
      if (k.startsWith("geolens-") && typeof v === "string") {
        localStorage.setItem(k, v);
        count++;
      }
    }
    listeners.forEach((fn) => fn());
    savedListeners.forEach((fn) => fn());
    return count;
  } catch {
    return -1;
  }
}
