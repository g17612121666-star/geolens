import { useLabControls } from "@/lib/store/lab-controls";

// Keep study selections in the same reset cycle as the lab's regular controls.
export function useStudyChoice(key: string, count: number, initial = -1) {
  const n = useLabControls((s) => s.params[key]);
  const setParam = useLabControls((s) => s.setParam);
  return [
    Number.isInteger(n) && n >= 0 && n < count ? n : initial,
    (value: number) => setParam(key, value),
  ] as const;
}
