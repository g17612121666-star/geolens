import { lazy, Suspense, type ComponentType, type LazyExoticComponent } from "react";

/**
 * Each lab's labelled teaching diagram, drawn by Geolens in `./labs/<slug>.tsx`. A diagram's code
 * downloads only when its lab's Why tab shows it.
 */
const FILES = import.meta.glob<{ default: ComponentType }>("./labs/*.tsx");

const DIAGRAMS: Record<string, LazyExoticComponent<ComponentType>> = {};
for (const [path, load] of Object.entries(FILES)) {
  const slug = path.slice("./labs/".length, -".tsx".length);
  DIAGRAMS[slug] = lazy(load);
}

/** Slugs that have a diagram. */
export const DIAGRAM_SLUGS = Object.keys(DIAGRAMS);

export function LabDiagram({ slug }: { slug: string }) {
  const Diagram = DIAGRAMS[slug];
  if (!Diagram) return null;
  return (
    <Suspense fallback={<div className="mt-3 aspect-[8/5] rounded-[10px] bg-white/5" />}>
      <Diagram />
    </Suspense>
  );
}
