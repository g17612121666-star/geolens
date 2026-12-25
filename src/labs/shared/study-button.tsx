import type { ComponentProps } from "react";
export function StudyButton(props: ComponentProps<"button">) {
  return (
    <button
      type="button"
      className="pointer-events-auto rounded-full border border-white/20 px-3 py-1 text-xs hover:border-glacier focus-visible:outline-glacier aria-pressed:border-glacier aria-pressed:text-glacier disabled:opacity-40"
      {...props}
    />
  );
}
