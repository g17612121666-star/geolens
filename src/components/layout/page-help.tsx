import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { HelpCircle, X } from "lucide-react";
import { msg, useLang, useT } from "@/lib/i18n";

/** Short, page-specific tips; the first matching prefix wins. */
const TIPS: [string, string, string[]][] = [
  [
    "/trips/",
    msg("Field trip"),
    [
      msg("Press Next or the → key to fly to the next stop; ← goes back."),
      msg("The colored box is the one fact to remember from each stop."),
      msg("Open the lab to see the process at work, set up for that place."),
      msg("Your progress is kept on this device, so you can continue later."),
    ],
  ],
  [
    "/trips",
    msg("Field trips"),
    [
      msg("Pick a trip, or search for a place or word to jump straight to a stop."),
      msg("The bar on each card shows how far along you are."),
    ],
  ],
  [
    "/practice/where",
    msg("Where on Earth?"),
    [
      msg("Look for clues in the photo: rock, ice, plants, coast and sky."),
      msg("Click the map to place a guess; you can move it before locking it in."),
      msg("Only your first game each day counts toward your streak."),
    ],
  ],
  [
    "/practice/landforms",
    msg("World landforms"),
    [
      msg("Study first: click a name to fly to it on the map."),
      msg(
        "In Quiz and Speed round, click where the named feature is. Large features accept a wide area.",
      ),
      msg("Use the filters to practice one type of feature or an easier level."),
    ],
  ],
  [
    "/practice",
    msg("Practice"),
    [
      msg("The Daily 5 and Where on Earth? are the same for everyone each day."),
      msg("Do either one each day to keep your streak going."),
      msg("Points, levels and streaks stay in this browser only."),
    ],
  ],
  [
    "/tools/map",
    msg("World map studio"),
    [
      msg(
        "Open ‘Basemap and optional teaching layers’ to add plates, rivers, currents or live day and night.",
      ),
      msg("Use Measure km or Measure km² and click points on the map."),
      msg("Copy view link to share exactly what you see, including layers."),
    ],
  ],
  [
    "/atlas",
    msg("Atlas"),
    [
      msg("Search for a place, then compare it with another side by side."),
      msg("Open a lab from ‘Read the evidence’ to explain what the place shows."),
    ],
  ],
  ["/explore", msg("Explore"), [msg("Filter the labs by subject or age, or search by topic.")]],
  [
    "/",
    msg("Geolens"),
    [
      msg("New here? Start with a field trip, then open the labs it links to."),
      msg("Try today’s Daily 5 to keep a streak going."),
      msg("Every lab has its own keyboard shortcuts: press ? inside a lab."),
    ],
  ],
];

const SHORTCUTS: [string, string][] = [
  ["?", msg("Open or close this help")],
  ["/", msg("Search Geolens")],
  ["← →", msg("Previous or next stop on a field trip")],
  ["Esc", msg("Close this panel")],
];

export function PageHelp({ pathname }: { pathname: string }) {
  const t = useT();
  const lang = useLang();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const panel = useRef<HTMLDivElement>(null);
  const [, title, tips] =
    TIPS.find(([p]) => (p === "/" ? pathname === "/" : pathname.startsWith(p))) ??
    TIPS[TIPS.length - 1];
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && (/INPUT|TEXTAREA|SELECT/.test(el.tagName) || el.isContentEditable)) return;
      if (e.key === "?") {
        e.preventDefault();
        setOpen((o) => !o);
      } else if (e.key === "Escape") setOpen(false);
      else if (e.key === "/" && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        // Wide screens show a search box in the header; elsewhere open the search page.
        const box = document.querySelector<HTMLInputElement>('header input[type="search"]');
        if (box?.offsetParent) box.focus();
        else void navigate({ to: "/search" });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [navigate]);
  useEffect(() => {
    if (open) panel.current?.focus();
  }, [open]);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls="page-help"
        aria-label={t("Tips for this page")}
        className="fixed bottom-3 right-3 z-40 inline-flex size-10 items-center justify-center rounded-full border border-white/15 bg-basalt/95 text-chalk shadow-lg backdrop-blur hover:text-glacier md:bottom-5 md:left-5 md:right-auto md:size-12"
      >
        <HelpCircle className="size-6" aria-hidden="true" />
      </button>
      {open && (
        <div
          id="page-help"
          ref={panel}
          tabIndex={-1}
          role="dialog"
          aria-label={t("Tips: {page}", { page: t(title) })}
          lang={lang}
          className="fixed bottom-16 right-3 z-40 w-[min(22rem,calc(100vw-1.5rem))] md:bottom-20 md:left-5 md:right-auto rounded-2xl border border-white/12 bg-basalt/98 p-5 shadow-2xl outline-none"
        >
          <div className="flex items-start justify-between gap-3">
            <p className="font-display text-xl text-chalk">
              {t("Tips: {page}", { page: t(title) })}
            </p>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label={t("Close tips")}
              className="inline-flex size-9 items-center justify-center rounded-full text-mist hover:bg-white/8"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          </div>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6 text-mist">
            {tips.map((tip) => (
              <li key={tip}>{t(tip)}</li>
            ))}
          </ul>
          <p className="section-label mt-5">{t("Keyboard shortcuts")}</p>
          <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 text-sm">
            {SHORTCUTS.map(([k, v]) => (
              <div key={k} className="contents">
                <dt>
                  <kbd className="rounded border border-white/20 px-1.5 py-0.5 font-mono text-xs text-chalk">
                    {k}
                  </kbd>
                </dt>
                <dd className="text-mist">{t(v)}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-4 text-sm text-mist">
            {t("New to Geolens? ")}
            <Link to="/trips" className="text-glacier hover:underline">
              {t("Start with a field trip")}
            </Link>
            {"."}
          </p>
        </div>
      )}
    </>
  );
}
