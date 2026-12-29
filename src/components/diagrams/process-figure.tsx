export type Choice = [string, boolean, () => void];
export function ModelControls({
  title,
  choices,
  caption,
}: {
  title: string;
  choices: Choice[];
  caption: string;
}) {
  return (
    <details className="border-t border-current/15 pt-3">
      <summary className="cursor-pointer text-glacier">{title}</summary>
      <div className="my-2 flex flex-wrap gap-1">
        {choices.map(([label, on, select]) => (
          <button
            type="button"
            key={label}
            aria-pressed={on}
            onClick={select}
            className="rounded-full border border-current/25 px-3 min-h-11 text-xs text-mist aria-pressed:bg-glacier aria-pressed:text-void"
          >
            {label}
          </button>
        ))}
      </div>
      <p className="text-sm text-chalk">{caption}</p>
    </details>
  );
}
