import { Link } from "@tanstack/react-router";
import { hasPlayback } from "@/lib/labs/playback";
import { useEffect, useMemo, useRef, useState, type ReactNode, type CSSProperties } from "react";
import type { LabMeta } from "@/lib/labs/types";
import { defaultParams } from "@/lib/labs/defaults";
import { useLabControls } from "@/lib/store/lab-controls";
import { PanelSplitter } from "./panel-splitter";
import { StepRail } from "./step-rail";
import { WhyPanel } from "./why-panel";
import { GuidedGate, GuidedPanel } from "./guided";
import { LiveData } from "./live-data";
import { ControlBar, ViewTools } from "./control-bar";
import { useIsCompact, useMediaQuery } from "@/hooks/use-media";
import { labShareUrl, applyLabUrl, useLabUrlSync } from "@/labs/shared/url-state";
import { ClassroomShare } from "@/components/classroom-share";
import { absUrl } from "@/lib/seo";
import { recordLabVisit } from "@/lib/recent-labs";
import { MODEL_DESCRIPTION_ID, MODEL_LABEL_ID, ORBIT_KEYS } from "@/labs/shared/model-access";
import { diagramLabs } from "./diagram-labs";
import { TextSpacingScope, LangScope, useT, type Lang } from "@/lib/i18n";
import { usePreferences } from "@/lib/preferences";
import { hasSpanish, inSpanish, useSpanishLab } from "@/lib/labs/spanish";
import { LabContext } from "./lab-context";
import { EmbedButton } from "./embed-button";
import {
  Bookmark,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  PanelRightClose,
  PanelRightOpen,
  Projector,
} from "lucide-react";
import { useSavedLabs } from "@/lib/student-work";

const KEYS: { key: string; does: string }[] = [
  { key: "Space", does: "Play / pause" },
  { key: "← →", does: "Scrub time" },
  { key: "L", does: "Show or hide labels" },
  { key: "R", does: "Reset the experiment" },
  { key: "F", does: "Fullscreen" },
  { key: "P", does: "Projector view on or off" },
  { key: "T", does: "Switch teaching / physical scale" },
  { key: "Click", does: "Inspect a named part" },
  { key: "Drag", does: "Rotate the model" },
  { key: "Ctrl + scroll", does: "Zoom in or out" },
  { key: "Tab", does: "Focus the 3D view, then use these keys:" },
  ...ORBIT_KEYS,
  { key: "?", does: "This list" },
];

/**
 * A lab in the reader's language. A lab with a Spanish translation shows it to Spanish readers;
 * one without stays wholly in English, interface included, with a note in Spanish saying so.
 */
export function LabPlayer({
  lab: source,
  scene,
  embedded = false,
}: {
  lab: LabMeta;
  scene: ReactNode;
  /** Shown inside another site's page (/embed/<slug>): no site header above it. */
  embedded?: boolean;
}) {
  const preferred = usePreferences((s) => s.lang);
  const spanish = useSpanishLab(source.slug, preferred === "es");
  const lab = useMemo(() => (spanish ? inSpanish(source, spanish) : source), [source, spanish]);
  const lang: Lang = preferred === "es" && spanish ? "es" : "en";
  // The page is Spanish only while it shows a translated lab; the rest of the site is English.
  useEffect(() => {
    if (lang !== "es") return;
    const root = document.documentElement;
    root.lang = "es";
    return () => {
      root.lang = "en";
    };
  }, [lang]);
  return (
    <LangScope value={lang}>
      <TextSpacingScope value={diagramLabs.has(lab.slug)}>
        <LabContext.Provider value={lab}>
          <LabPlayerView
            lab={lab}
            scene={scene}
            lang={lang}
            untranslated={preferred === "es" && !hasSpanish(source.slug)}
            embedded={embedded}
          />
        </LabContext.Provider>
      </TextSpacingScope>
    </LangScope>
  );
}

function LabPlayerView({
  lab,
  scene,
  lang,
  untranslated,
  embedded,
}: {
  lab: LabMeta;
  scene: ReactNode;
  lang: Lang;
  untranslated: boolean;
  embedded: boolean;
}) {
  const t = useT();
  const [interactive, setInteractive] = useState(false);
  const hydrate = useLabControls((s) => s.hydrate);
  const toggle = useLabControls((s) => s.toggle);
  const reset = useLabControls((s) => s.reset);
  const setT = useLabControls((s) => s.setT);
  const setLabels = useLabControls((s) => s.setLabels);
  const labels = useLabControls((s) => s.labels);
  const setExplode = useLabControls((s) => s.setExplode);
  const explode = useLabControls((s) => s.explode);
  const setSlice = useLabControls((s) => s.setSlice);
  const slice = useLabControls((s) => s.slice);
  const layout = useLabControls((s) => s.layout);
  const setLayout = useLabControls((s) => s.setLayout);
  const panelOpen = useLabControls((s) => s.panelOpen);
  const setPanelOpen = useLabControls((s) => s.setPanelOpen);
  const setEmbedded = useLabControls((s) => s.setEmbedded);
  const setPanelTab = useLabControls((s) => s.setPanelTab);
  const setTrueScale = useLabControls((s) => s.setTrueScale);
  const trueScale = useLabControls((s) => s.trueScale);
  const params = useLabControls((s) => s.params);
  const playback = hasPlayback(lab, params, explode);
  useEffect(() => {
    if (!playback) useLabControls.getState().pause();
  }, [playback]);
  const compact = useIsCompact();
  const shortViewport = useMediaQuery("(max-height: 800px)");
  const root = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = heading.current,
      container = root.current;
    if (!element || !container || compact) return;
    const measure = () =>
      container.style.setProperty(
        "--lab-heading-bottom",
        `${element.getBoundingClientRect().bottom - container.getBoundingClientRect().top + 12}px`,
      );
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    measure();
    return () => observer.disconnect();
  }, [compact, layout, lab.slug]);
  const [fs, setFs] = useState(false);
  const [drawer, setDrawer] = useState<"steps" | "why" | null>(null);
  const [keysOpen, setKeysOpen] = useState(false);
  const [teacherMenuOpen, setTeacherMenuOpen] = useState(false);
  const teacherMenuRef = useRef<HTMLDivElement>(null);
  const [mobileTab, setMobileTab] = useState<"controls" | "steps" | "why">("controls");
  const [mobileModelVisible, setMobileModelVisible] = useState(true);
  const { has: isSaved, toggle: toggleSaved } = useSavedLabs();
  const saved = isSaved(lab.slug);
  const [shareStatus, setShareStatus] = useState("Copy this lab’s link");
  const [barHeight, setBarHeight] = useState(130);
  useEffect(() => {
    setEmbedded(embedded);
    return () => setEmbedded(false);
  }, [embedded, setEmbedded]);
  useEffect(() => {
    if (!teacherMenuOpen) return;
    const onPointer = (e: MouseEvent) => {
      if (!teacherMenuRef.current?.contains(e.target as Node)) setTeacherMenuOpen(false);
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setTeacherMenuOpen(false);
    };
    document.addEventListener("mousedown", onPointer);
    window.addEventListener("keydown", onEsc);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      window.removeEventListener("keydown", onEsc);
    };
  }, [teacherMenuOpen]);
  useEffect(() => {
    const bar = root.current?.querySelector("[data-lab-controls]");
    if (!bar) return;
    const observer = new ResizeObserver(() => setBarHeight(bar.getBoundingClientRect().height));
    observer.observe(bar);
    return () => observer.disconnect();
  }, [compact, lab.slug]);
  const projector = layout === "projector" && !compact;
  useEffect(() => {
    const changed = () => setFs(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", changed);
    return () => document.removeEventListener("fullscreenchange", changed);
  }, []);
  useLabUrlSync();

  useEffect(() => {
    hydrate(defaultParams(lab));
    recordLabVisit(lab.slug);
    setInteractive(true);
    if (lab.controls.slice) {
      useLabControls.getState().setSlice(0.42);
    }
    applyLabUrl(lab);
    if (useLabControls.getState().step === 3) {
      useLabControls.getState().setPanelTab("check");
      setDrawer("why");
      setMobileTab("why");
    } else if (new URLSearchParams(window.location.search).get("lesson") === "1") {
      setDrawer("steps");
      setMobileTab("steps");
    } else {
      setMobileTab("controls");
    }
    setTeacherMenuOpen(false);
    setMobileModelVisible(true);
  }, [lab.slug, hydrate, lab]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (root.current?.closest('[data-lab-entry="loading"]')) return;
      // Leave browser shortcuts alone: Ctrl/Cmd+F is find, Ctrl/Cmd+P is print, and so on.
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (
        tag === "INPUT" ||
        tag === "TEXTAREA" ||
        tag === "SELECT" ||
        (e.target as HTMLElement | null)?.isContentEditable
      )
        return;
      if (
        e.code === "Space" &&
        (e.target as HTMLElement | null)?.closest('button,a,[role="button"]')
      )
        return;
      if (e.key === "?" || (e.shiftKey && e.key === "/")) {
        e.preventDefault();
        setKeysOpen((v) => !v);
        return;
      }
      if (e.key === "Escape") {
        setKeysOpen(false);
        return;
      }
      if (e.code === "Space" && playback) {
        e.preventDefault();
        toggle();
      } else if (e.key === "r" || e.key === "R") {
        reset(defaultParams(lab));
      } else if (e.key === "l" || e.key === "L") {
        setLabels(!labels);
      } else if ((e.key === "e" || e.key === "E") && lab.controls.explode) {
        setExplode(explode > 0.5 ? 0 : 1);
      } else if ((e.key === "x" || e.key === "X") && lab.controls.slice) {
        setSlice(slice > 0.5 ? 0 : 1);
      } else if (e.key === "p" || e.key === "P") {
        setLayout(layout === "projector" ? "hud" : "projector");
      } else if (e.key === "f" || e.key === "F") {
        void toggleFs();
      } else if (e.key === "t" || e.key === "T") {
        setTrueScale(!trueScale);
      } else if (e.key === "ArrowRight" && playback) {
        e.preventDefault();
        setT(useLabControls.getState().t + 0.02);
      } else if (e.key === "ArrowLeft" && playback) {
        e.preventDefault();
        setT(useLabControls.getState().t - 0.02);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [
    toggle,
    reset,
    lab,
    playback,
    setT,
    setLabels,
    labels,
    setExplode,
    explode,
    setSlice,
    slice,
    layout,
    setLayout,
    setTrueScale,
    trueScale,
  ]);

  async function toggleFs() {
    if (!root.current) return;
    if (!document.fullscreenElement) {
      await root.current.requestFullscreen().catch(() => undefined);
    } else {
      await document.exitFullscreen().catch(() => undefined);
    }
  }

  const extraKeys = [
    ...(lab.controls.explode ? [{ key: "E", does: "Separate layers" }] : []),
    ...(lab.controls.slice ? [{ key: "X", does: "Cutaway" }] : []),
  ];

  const keysPanel = keysOpen && (
    <div
      role="dialog"
      aria-label={t("Shortcuts")}
      className="pointer-events-auto fixed left-1/2 top-24 z-50 max-h-[70vh] w-[min(26rem,calc(100%-2rem))] -translate-x-1/2 overflow-y-auto rounded-2xl border border-white/10 bg-basalt/95 p-4 backdrop-blur-xl"
    >
      <div className="flex items-center justify-between">
        <p className="section-label">{t("Shortcuts")}</p>
        <button
          type="button"
          className="text-sm text-mist hover:text-chalk"
          onClick={() => setKeysOpen(false)}
        >
          {t("Close")}
        </button>
      </div>
      <ul className="mt-3 space-y-1.5 font-mono text-sm text-chalk">
        {[
          ...KEYS.filter((row) => playback || !["Space", "← →"].includes(row.key)).map((row) =>
            row.key === "Ctrl + scroll" && !compact && !embedded ? { ...row, key: "Scroll" } : row,
          ),
          ...extraKeys,
        ].map((row) => (
          <li key={row.key} className="flex justify-between gap-4">
            <span className="text-glacier">{row.key === "Scroll" ? t("Scroll") : row.key}</span>
            <span className="text-mist">{t(row.does)}</span>
          </li>
        ))}
      </ul>
    </div>
  );

  const titleBlock = (
    <div ref={heading} className={projector ? "max-w-3xl" : "max-w-2xl"}>
      {untranslated && (
        <p lang="es" className="mb-2 text-sm text-sandstone">
          Este laboratorio todavía no está traducido al español, así que se muestra en inglés.
        </p>
      )}
      <h1 className="font-display text-[24px] leading-8 text-chalk md:text-[32px] md:leading-10">
        {lab.title}
      </h1>
      <span id={MODEL_LABEL_ID} className="sr-only">
        {t("{title}: 3D model", { title: lab.title })}
      </span>
      {lab.modelDescription && (
        <p id={MODEL_DESCRIPTION_ID} className="sr-only">
          {lab.modelDescription}
        </p>
      )}
      {!projector && !embedded && (compact || !shortViewport) && (
        <p className="mt-1.5 text-sm leading-6 text-chalk/85">{lab.objective}</p>
      )}
      {embedded && !projector && (
        <p className="mt-1 text-xs text-mist">
          <a
            href={`/lab/${lab.slug}`}
            target="_blank"
            rel="noopener"
            className="text-glacier underline underline-offset-2"
          >
            {t("Open in Geolens")}
            <ExternalLink aria-hidden className="ml-1 inline size-3 align-[-1px]" />
            <span className="sr-only">{t(" (opens in a new tab)")}</span>
          </a>
        </p>
      )}
      {!projector && !embedded && (
        <div className="mt-2.5 flex flex-wrap items-center gap-2 text-sm">
          <div ref={teacherMenuRef} className="relative">
            <button
              type="button"
              aria-expanded={teacherMenuOpen}
              aria-haspopup="menu"
              onClick={() => setTeacherMenuOpen((v) => !v)}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/15 bg-basalt/90 px-3 text-chalk hover:border-glacier"
            >
              {t("For teachers & share")}
              <ChevronDown
                aria-hidden
                className={`size-4 text-mist transition-transform ${teacherMenuOpen ? "rotate-180" : ""}`}
              />
            </button>
            {teacherMenuOpen && (
              <div
                role="menu"
                className="absolute left-0 top-11 z-40 flex w-64 flex-col gap-1 rounded-xl border border-white/15 bg-basalt/98 p-2 shadow-[0_14px_36px_rgb(0_0_0/0.35)] backdrop-blur-xl"
              >
                <Link
                  role="menuitem"
                  to="/teachers/$slug"
                  params={{ slug: lab.slug }}
                  onClick={() => setTeacherMenuOpen(false)}
                  className="flex min-h-10 items-center rounded-lg px-3 text-sm text-chalk hover:bg-white/8"
                >
                  {t("Teacher notes")}
                </Link>
                <Link
                  role="menuitem"
                  to="/worksheet/$slug"
                  params={{ slug: lab.slug }}
                  onClick={() => setTeacherMenuOpen(false)}
                  className="flex min-h-10 items-center rounded-lg px-3 text-sm text-chalk hover:bg-white/8"
                >
                  {t("Worksheet")}
                </Link>
                <ClassroomShare
                  href={absUrl(`/lab/${lab.slug}`)}
                  current={labShareUrl}
                  className="flex min-h-10 items-center rounded-lg px-3 text-sm text-glacier hover:bg-white/8"
                />
                <div className="px-1 pt-0.5">
                  <EmbedButton
                    slug={lab.slug}
                    title={lab.title}
                    className="inline-flex min-h-10 w-full items-center gap-1.5 rounded-lg px-2 text-left text-sm text-chalk hover:bg-white/8"
                  />
                </div>
              </div>
            )}
          </div>
          <button
            type="button"
            aria-pressed={saved}
            onClick={() => toggleSaved(lab.slug)}
            className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 transition-colors ${
              saved
                ? "border-glacier/50 bg-glacier/15 text-glacier"
                : "border-white/15 bg-basalt/90 text-mist hover:border-glacier hover:text-chalk"
            }`}
          >
            <Bookmark aria-hidden className={`size-4 ${saved ? "fill-current" : ""}`} />
            {t(saved ? "Saved" : "Save")}
          </button>
          {!compact && (
            <>
              <button
                type="button"
                aria-pressed={!panelOpen}
                onClick={() => setPanelOpen(!panelOpen)}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/15 bg-basalt/90 px-3 text-mist hover:border-glacier hover:text-chalk"
              >
                {panelOpen ? (
                  <>
                    <PanelRightClose aria-hidden className="size-4" />
                    {t("Hide panel")}
                  </>
                ) : (
                  <>
                    <PanelRightOpen aria-hidden className="size-4" />
                    {t("Show panel")}
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => setLayout("projector")}
                title={t("Projector view on or off")}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/15 bg-basalt/90 px-3 text-mist hover:border-glacier hover:text-chalk"
              >
                <Projector aria-hidden className="size-4" />
                {t("Classroom mode")}
              </button>
            </>
          )}
        </div>
      )}
      {projector && <p className="sr-only">{lab.objective}</p>}
    </div>
  );

  if (compact) {
    return (
      <div
        ref={root}
        data-lab-slug={lab.slug}
        data-lab-ready={interactive}
        inert={!interactive}
        id="main"
        role="main"
        lang={lang}
        className={`min-h-dvh bg-void ${embedded ? "pt-3" : "pt-16"}`}
      >
        <div className="px-4 pb-3">{titleBlock}</div>
        {/* Sticky 3D viewport on phones so students can read steps or answer check questions while watching the model. */}
        <div
          className={`sticky z-20 border-y border-white/10 bg-void shadow-[0_8px_24px_rgb(0_0_0/0.28)] ${embedded ? "top-0" : "top-14"}`}
        >
          {mobileModelVisible ? (
            <div
              className="relative"
              style={{
                height:
                  "calc(var(--model-height, clamp(220px, 40svh, 340px)) + var(--science-readout-height, 0px))",
              }}
            >
              {scene}
              <GuidedGate lab={lab} />
            </div>
          ) : null}
          {mobileModelVisible && diagramLabs.has(lab.slug) && (
            <PanelSplitter horizontal lang={lang} />
          )}
          <div className="flex items-center justify-between gap-2 border-t border-white/10 bg-basalt/95 px-3 py-1.5 backdrop-blur-md">
            <div
              role="tablist"
              aria-label={t("Lab panels")}
              className="flex flex-1 gap-1 rounded-full bg-white/6 p-0.5"
            >
              {(
                [
                  ["controls", "Controls"],
                  ["steps", "Steps"],
                  ["why", "Why & check"],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={mobileTab === id}
                  onClick={() => setMobileTab(id)}
                  className={`min-h-9 flex-1 rounded-full px-2.5 text-xs font-medium transition-colors ${
                    mobileTab === id ? "bg-glacier text-void" : "text-mist hover:text-chalk"
                  }`}
                >
                  {t(label)}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setMobileModelVisible((v) => !v)}
              aria-expanded={mobileModelVisible}
              className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-full border border-white/15 px-2.5 text-xs text-mist hover:text-chalk"
            >
              {mobileModelVisible ? (
                <>
                  <ChevronUp aria-hidden className="size-3.5" />
                  {t("Hide 3D model")}
                </>
              ) : (
                <>
                  <ChevronDown aria-hidden className="size-3.5" />
                  {t("Show 3D model")}
                </>
              )}
            </button>
          </div>
        </div>
        <div className="relative z-10 bg-basalt pb-10">
          {mobileTab === "controls" && (
            <div className="p-3">
              <ControlBar
                lab={lab}
                fullscreen={fs}
                onToggleFullscreen={() => void toggleFs()}
                onOpenKeys={() => setKeysOpen((v) => !v)}
              />
              <p className="px-1 pt-3 text-xs text-mist">
                <button
                  type="button"
                  className="text-glacier underline"
                  onClick={() => {
                    if (!navigator.clipboard) {
                      setShareStatus("Use the address bar to share");
                      return;
                    }
                    void navigator.clipboard
                      .writeText(labShareUrl())
                      .then(() => setShareStatus("Link copied"))
                      .catch(() => setShareStatus("Use the address bar to share"));
                  }}
                >
                  {t(shareStatus)}
                </button>
                {diagramLabs.has(lab.slug) ? "\u2003" : " · "}
                <button
                  type="button"
                  className="text-glacier underline"
                  onClick={() => setKeysOpen((v) => !v)}
                >
                  {t("Shortcuts")}
                </button>
              </p>
            </div>
          )}
          {mobileTab === "steps" && (
            <div className="grid gap-3 p-3">
              <GuidedPanel lab={lab} />
              <LiveData slug={lab.slug} />
              <StepRail lab={lab} />
            </div>
          )}
          {mobileTab === "why" && (
            <div className="p-3">
              <WhyPanel lab={lab} />
            </div>
          )}
        </div>
        {keysPanel}
      </div>
    );
  }

  return (
    <div
      ref={root}
      data-lab-slug={lab.slug}
      data-lab-ready={interactive}
      inert={!interactive}
      id="main"
      role="main"
      lang={lang}
      style={{ "--lab-controls-height": `${barHeight}px` } as CSSProperties}
      className="relative h-dvh overflow-hidden bg-void"
    >
      <div className="absolute inset-0">
        {scene}
        <GuidedGate lab={lab} />
      </div>

      {projector && (
        <div className="pointer-events-none absolute inset-x-0 top-14 z-10 px-4 pt-3 md:px-6">
          <div className="pointer-events-auto">{titleBlock}</div>
        </div>
      )}

      {!projector && (
        <>
          <div
            className={`pointer-events-auto absolute left-6 z-10 ${panelOpen ? "right-[calc(var(--guide-width,22rem)+3rem)]" : "right-6"} ${embedded ? "top-4" : "top-20"}`}
          >
            {titleBlock}
          </div>
          <div
            className="absolute left-6 z-10"
            style={{ top: "calc(var(--lab-heading-bottom, 160px) + 8px)" }}
          >
            <ViewTools
              vertical
              fullscreen={fs}
              onToggleFullscreen={() => void toggleFs()}
              onOpenKeys={() => setKeysOpen((v) => !v)}
            />
          </div>
          {panelOpen && diagramLabs.has(lab.slug) && (
            <PanelSplitter lang={lang} embedded={embedded} />
          )}
          {panelOpen && (
            <div
              style={{ scrollbarWidth: "thin" }}
              className={`${diagramLabs.has(lab.slug) ? "lab-study-guide" : ""} pointer-events-auto absolute bottom-4 right-6 z-10 flex w-[var(--guide-width,22rem)] flex-col gap-4 overflow-x-hidden overflow-y-auto pr-1 ${embedded ? "top-4" : "top-20"}`}
            >
              <GuidedPanel lab={lab} />
              <LiveData slug={lab.slug} />
              <StepRail lab={lab} />
              <WhyPanel lab={lab} />
            </div>
          )}
        </>
      )}

      {projector && (
        <div className="pointer-events-auto absolute right-4 top-16 z-20 flex gap-2 md:right-6">
          <button
            type="button"
            className="h-11 rounded-full border border-white/10 bg-basalt/80 px-4 text-sm text-chalk hover:border-glacier"
            onClick={() => setDrawer(drawer === "steps" ? null : "steps")}
          >
            {t("Steps")}
          </button>
          <button
            type="button"
            className="h-11 rounded-full border border-white/10 bg-basalt/80 px-4 text-sm text-chalk hover:border-glacier"
            onClick={() => {
              setPanelTab("why");
              setDrawer(drawer === "why" ? null : "why");
            }}
          >
            {t("Why")}
          </button>
          <button
            type="button"
            className="inline-flex h-11 items-center gap-1.5 rounded-full border border-glacier/40 bg-basalt/90 px-4 text-sm text-glacier hover:bg-glacier/15"
            onClick={() => setLayout("hud")}
          >
            <Projector aria-hidden className="size-4" />
            {t("Exit classroom mode")}
          </button>
        </div>
      )}

      {projector && drawer === "steps" && (
        <div className="pointer-events-auto absolute bottom-24 left-4 top-28 z-20 w-72 overflow-y-auto md:left-6">
          <StepRail lab={lab} />
        </div>
      )}
      {projector && drawer === "why" && (
        <div className="pointer-events-auto absolute bottom-24 right-4 top-28 z-20 w-[22rem] overflow-y-auto md:right-6">
          <WhyPanel lab={lab} />
        </div>
      )}

      <div
        className={`pointer-events-none absolute bottom-4 z-10 ${projector ? "inset-x-6 mx-auto max-w-[1100px]" : panelOpen ? "left-6 right-[calc(var(--guide-width,22rem)+3rem)]" : "left-6 right-6"}`}
      >
        <ControlBar
          lab={lab}
          fullscreen={fs}
          onToggleFullscreen={() => void toggleFs()}
          onOpenKeys={() => setKeysOpen((v) => !v)}
          viewTools={projector}
        />
      </div>

      {keysPanel}
    </div>
  );
}
