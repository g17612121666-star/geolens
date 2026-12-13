import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ArrowRight, Printer, RotateCcw } from "lucide-react";
import { headFor } from "@/lib/seo";
import { msg, useT } from "@/lib/i18n";
import { usePhotoText } from "@/lib/photos-es";
import { CARD_SIZES, photoSrcSet } from "@/lib/responsive-image";
import { VERIFIED_PHOTOS } from "@/lib/verified-photos";
import { Figure } from "@/components/figure";
import { LabCard } from "@/components/lab-card";
import { MINERAL_TEST_PICTURES } from "@/components/diagrams/mineral-tests";
import { LAB_BY_SLUG } from "@/lib/labs/catalog";
import { isListed } from "@/lib/labs/status";
import {
  METAMORPHIC_GRADE,
  MOHS_SCALE,
  ROCK_LABS,
  ROCK_SOURCES,
  identify,
  identifyRock,
  scratch,
  type HardnessBand,
  type Mineral,
  type MineralFilter,
  type Rock,
  type RockColor,
  type RockFamily,
  type RockFilter,
  type RockTest,
  type RockTexture,
  type Special,
  type Streak,
} from "@/lib/rocks";
import { useLocalRocks } from "@/lib/rocks-es";
import { quizRound, type QuizChoice, type QuizQuestion } from "@/lib/rock-quiz";

type RocksSearch = { family?: RockFamily };
const FAMILIES: RockFamily[] = ["igneous", "sedimentary", "metamorphic"];

export const Route = createFileRoute("/rocks")({
  component: RocksPage,
  validateSearch: (s: Record<string, unknown>): RocksSearch =>
    FAMILIES.includes(s.family as RockFamily) ? { family: s.family as RockFamily } : {},
  head: () =>
    headFor({
      title: "Rocks and minerals",
      description:
        "Identify common minerals by hardness, streak, luster and cleavage, test the Mohs scale, and learn how igneous, sedimentary and metamorphic rocks form, with places to see them in the United States.",
      path: "/rocks",
      image: VERIFIED_PHOTOS["rainy-lake-shield-rock"]?.src,
      imageAlt: VERIFIED_PHOTOS["rainy-lake-shield-rock"]?.alt,
    }),
});

const SECTIONS = [
  { id: "what", label: msg("Mineral or rock?") },
  { id: "tests", label: msg("Identification tests") },
  { id: "mohs", label: msg("Mohs scale") },
  { id: "minerals", label: msg("Mineral identifier") },
  { id: "rocks", label: msg("Rock families") },
  { id: "rock-identifier", label: msg("Rock identifier") },
  { id: "quiz", label: msg("Practice quiz") },
  { id: "labs", label: msg("Labs") },
];

const MINERAL_TESTS = [
  msg("It forms naturally."),
  msg("It is a solid."),
  msg("It is inorganic: not made by a living thing."),
  msg("It has a definite chemical makeup, written as a formula."),
  msg("Its atoms are arranged in a regular, repeating pattern (a crystal structure)."),
];

const PROPERTIES = [
  {
    name: msg("Color"),
    text: msg(
      "The first thing you notice, and the least reliable: a trace of another element can turn quartz pink, purple or smoky gray.",
    ),
  },
  {
    name: msg("Streak"),
    text: msg(
      "The color of the mineral's powder, made by rubbing it on an unglazed porcelain streak plate. Streak stays the same even when the color varies.",
    ),
  },
  {
    name: msg("Luster"),
    text: msg(
      "How the surface reflects light. Metallic minerals shine like metal; nonmetallic ones look glassy, pearly, silky, greasy or dull and earthy.",
    ),
  },
  {
    name: msg("Hardness"),
    text: msg(
      "How easily the mineral is scratched, ranked on the Mohs scale from 1 (talc) to 10 (diamond). Test it with a fingernail, a copper penny, a steel nail and a glass plate.",
    ),
  },
  {
    name: msg("Cleavage and fracture"),
    text: msg(
      "Cleavage is breaking along smooth, flat surfaces where the bonds between atoms are weakest. A mineral without cleavage fractures: it breaks along uneven or curved surfaces.",
    ),
  },
  {
    name: msg("Crystal shape"),
    text: msg(
      "Crystals that grew freely show the shape of their atomic pattern: cubes of halite, six-sided columns of quartz.",
    ),
  },
  {
    name: msg("Density"),
    text: msg(
      "How heavy a piece feels for its size, measured as specific gravity: how many times heavier it is than the same volume of water. Galena (7.5) feels far heavier than quartz (2.65).",
    ),
  },
  {
    name: msg("Special properties"),
    text: msg(
      "Some minerals have a giveaway: calcite fizzes in dilute acid, magnetite attracts a magnet, talc feels soapy and many fluorite pieces glow under ultraviolet light.",
    ),
  },
];

const LUSTER_OPTIONS: { value: boolean; label: string }[] = [
  { value: true, label: msg("Metallic") },
  { value: false, label: msg("Nonmetallic") },
];
const HARDNESS_OPTIONS: { value: HardnessBand; label: string }[] = [
  { value: "soft", label: msg("A fingernail scratches it (under 2.5)") },
  { value: "medium", label: msg("Steel scratches it, a fingernail does not (2.5 to 5.5)") },
  { value: "hard", label: msg("It scratches glass (over 5.5)") },
];
const STREAK_OPTIONS: { value: Streak; label: string }[] = [
  { value: "white", label: msg("White or none") },
  { value: "dark", label: msg("Black, gray or greenish black") },
  { value: "red-brown", label: msg("Reddish brown") },
  { value: "yellow", label: msg("Golden yellow") },
];
const BREAK_OPTIONS: { value: boolean; label: string }[] = [
  { value: true, label: msg("Cleavage: flat, shiny surfaces") },
  { value: false, label: msg("Fracture: uneven or curved surfaces") },
];
const SPECIAL_OPTIONS: { value: Special; label: string }[] = [
  { value: "fizzes", label: msg("Fizzes in dilute acid") },
  { value: "magnetic", label: msg("Attracts a magnet") },
  { value: "sheets", label: msg("Peels into thin sheets") },
  { value: "soapy", label: msg("Feels soapy or greasy") },
  { value: "heavy", label: msg("Very heavy for its size") },
  { value: "marks", label: msg("Leaves marks on paper") },
  { value: "glows", label: msg("Often glows under ultraviolet light") },
  { value: "salty", label: msg("Tastes salty (never taste specimens in class)") },
];

const TEXTURE_OPTIONS: { value: RockTexture; label: string }[] = [
  { value: "crystals", label: msg("Interlocking crystals you can see") },
  { value: "fine", label: msg("Grains too small to see") },
  { value: "glassy", label: msg("Glassy, with no grains at all") },
  { value: "holes", label: msg("Full of gas holes") },
  { value: "pieces", label: msg("Pebbles, sand or broken pieces stuck together") },
  { value: "shells", label: msg("Made of shells") },
  { value: "foliated", label: msg("Lined-up flat flakes, or light and dark bands") },
];
const COLOR_OPTIONS: { value: RockColor; label: string }[] = [
  { value: "light", label: msg("Light: white, cream, pink or pale gray") },
  { value: "medium", label: msg("Medium: gray, tan, red or green") },
  { value: "dark", label: msg("Dark gray to black") },
];
const ROCK_TEST_OPTIONS: { value: RockTest; label: string }[] = [
  { value: "fizzes", label: msg("Fizzes in dilute acid") },
  { value: "fossils", label: msg("Has fossils") },
  { value: "floats", label: msg("Floats on water") },
  { value: "soft", label: msg("A fingernail scratches it") },
  { value: "sharp", label: msg("Breaks with sharp, curved edges") },
  { value: "sparkly", label: msg("Sparkles, or has a silky sheen") },
  { value: "smudges", label: msg("Leaves black smudges on your fingers") },
  { value: "salty", label: msg("Tastes salty (never taste specimens in class)") },
];

/** "6–6.5", or "7" when the range is one value. */
const range = ([lo, hi]: [number, number]) => (lo === hi ? `${lo}` : `${lo}–${hi}`);

const sectionHeading = "font-display text-4xl leading-tight text-chalk md:text-5xl";
const card = "rounded-[18px] border border-white/10 bg-basalt";
const chip =
  "inline-flex min-h-11 items-center rounded-full border px-4 py-2 text-left text-sm transition-colors";

/** Scrolls to an element once it is on the page (after a filter or tab change renders it). */
function useScrollTo() {
  const target = useRef<string | null>(null);
  const [, rerender] = useState(0);
  useEffect(() => {
    const el = target.current ? document.getElementById(target.current) : null;
    if (!el) return;
    target.current = null;
    el.scrollIntoView({ behavior: "smooth", block: "start" });
  });
  return useCallback((id: string) => {
    target.current = id;
    rerender((n) => n + 1);
  }, []);
}

function RocksPage() {
  const t = useT();
  const local = useLocalRocks();
  const [filter, setFilter] = useState<MineralFilter>({});
  const scrollTo = useScrollTo();
  const showMineral = useCallback(
    (id: string) => {
      setFilter({});
      scrollTo(`mineral-${id}`);
    },
    [scrollTo],
  );
  return (
    <main id="main" className="pb-24 pt-14">
      <SectionBar />
      <div className="mx-auto max-w-[1280px] px-5">
        <header className="pt-16 text-center md:pt-24">
          <h1 className="font-display text-[3rem] leading-[1.04] tracking-[-0.03em] sm:text-6xl lg:text-[5.25rem]">
            {t("Rocks and minerals")}
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg leading-8 text-mist md:text-xl md:leading-9">
            {t(
              "Every rock is a record of how it formed: cooled from melted rock, built from layers of sediment, or changed by heat and pressure. Learn to read that record, starting with the minerals rocks are made of.",
            )}
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-x-7 gap-y-3">
            <a
              href="#minerals"
              className="inline-flex min-h-12 items-center rounded-full bg-glacier px-7 font-medium text-void hover:bg-glacier/90"
            >
              {t("Start identifying")}
            </a>
            <Link
              to="/worksheet/rocks"
              className="inline-flex min-h-11 items-center gap-2 font-medium text-glacier hover:underline"
            >
              <Printer className="size-4" aria-hidden="true" />
              {t("Printable worksheet for this page")}
            </Link>
          </div>
        </header>
        {VERIFIED_PHOTOS["rainy-lake-shield-rock"] && (
          <Figure
            {...VERIFIED_PHOTOS["rainy-lake-shield-rock"]}
            className="rocks-hero mt-12 rounded-[28px] md:mt-16"
          />
        )}

        <MineralOrRock />
        <IdentificationTests />
        <MohsScale tools={local.tools} minerals={local.minerals} onMineral={showMineral} />
        <MineralIdentifier
          minerals={local.minerals}
          groups={local.groups}
          filter={filter}
          setFilter={setFilter}
        />
        <RockFamilies
          onMineral={showMineral}
          rocks={local.rocks}
          minerals={local.minerals}
          families={local.families}
          chart={local.chart}
          grains={local.grains}
        />
        <RockQuiz minerals={local.minerals} rocks={local.rocks} families={local.families} />
        <RockLabs />

        <section aria-labelledby="sources" className="mt-24 border-t border-white/10 pt-10">
          <h2 id="sources" className="font-display text-2xl text-chalk">
            {t("Sources")}
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-mist">
            {t(
              "Mineral properties follow standard mineralogy references. Hardness and specific gravity vary a little between samples, so ranges are given where a mineral varies.",
            )}
          </p>
          <ul className="mt-3 space-y-1 text-sm">
            {ROCK_SOURCES.map((s) => (
              <li key={s.url}>
                <a
                  href={s.url}
                  lang="en"
                  className="text-ice underline decoration-ice/40 underline-offset-4"
                >
                  {s.title}
                </a>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </main>
  );
}

/**
 * The page's own section bar, pinned under the site header: the page name, its sections (the one
 * being read is marked) and the worksheet. On a phone the sections scroll sideways.
 */
function SectionBar() {
  const t = useT();
  const [current, setCurrent] = useState<string | null>(null);
  useEffect(() => {
    const seen = new Map<string, boolean>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) seen.set(e.target.id, e.isIntersecting);
        setCurrent(SECTIONS.map((s) => s.id).find((id) => seen.get(id)) ?? null);
      },
      // A section counts as current while it crosses a band just under the two bars.
      { rootMargin: "-120px 0px -55% 0px" },
    );
    for (const s of SECTIONS) {
      const el = document.getElementById(s.id);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, []);
  return (
    <nav
      aria-label={t("On this page")}
      className="frosted sticky top-14 z-30 border-b border-white/10"
      data-print-hide=""
    >
      <div className="mx-auto flex h-12 max-w-[1280px] items-center gap-6 px-5">
        <a href="#main" className="hidden shrink-0 font-semibold text-chalk md:block">
          {t("Rocks and minerals")}
        </a>
        <ul className="-mx-2 flex min-w-0 flex-1 items-center overflow-x-auto [scrollbar-width:none] md:justify-end">
          {SECTIONS.map((s) => (
            <li key={s.id} className="shrink-0">
              <a
                href={`#${s.id}`}
                aria-current={current === s.id ? "location" : undefined}
                className="local-link inline-flex h-12 items-center whitespace-nowrap px-2.5 text-[13px]"
              >
                {t(s.label)}
              </a>
            </li>
          ))}
        </ul>
        <Link
          to="/worksheet/rocks"
          className="hidden shrink-0 items-center rounded-full bg-glacier px-3.5 py-1 text-[13px] font-medium text-void hover:bg-glacier/90 sm:inline-flex"
        >
          {t("Worksheet")}
        </Link>
      </div>
    </nav>
  );
}

function Section({
  id,
  title,
  lede,
  children,
}: {
  id: string;
  title: string;
  lede?: string;
  children: ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="reveal mt-24 scroll-mt-32 md:mt-32">
      <h2 id={`${id}-title`} className={sectionHeading}>
        {title}
      </h2>
      {lede && (
        <p className="mt-4 max-w-3xl text-lg leading-8 text-mist md:text-xl md:leading-9">{lede}</p>
      )}
      {children}
    </section>
  );
}

function MineralOrRock() {
  const t = useT();
  return (
    <Section id="what" title={t("Mineral or rock?")}>
      <div className="mt-6 grid gap-5 md:grid-cols-2">
        <div className={`${card} p-6`}>
          <h3 className="font-display text-2xl text-chalk">{t("A mineral")}</h3>
          <p className="mt-2 text-mist">{t("A substance passes all five tests:")}</p>
          <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-chalk">
            {MINERAL_TESTS.map((test) => (
              <li key={test}>{t(test)}</li>
            ))}
          </ol>
          <p className="mt-4 text-sm leading-6 text-mist">
            {t(
              "Ice in a glacier is a mineral; ice cubes from a freezer are not, because they did not form naturally. Coal and pearls fail too, because living things made them.",
            )}
          </p>
        </div>
        <div className={`${card} p-6`}>
          <h3 className="font-display text-2xl text-chalk">{t("A rock")}</h3>
          <p className="mt-2 text-chalk">
            {t(
              "A rock is a solid mixture of minerals, or of other natural materials such as volcanic glass or plant remains.",
            )}
          </p>
          <p className="mt-3 text-mist">
            {t(
              "Granite, for example, is made of quartz, feldspar and mica crystals that you can see with your own eyes. A mineral has one recipe; a rock can vary from place to place.",
            )}
          </p>
          <p className="mt-3 text-mist">
            {t(
              "About 4,000 named minerals are known, yet fewer than a dozen, the rock-forming minerals, make up most of the rocks you will ever pick up.",
            )}
          </p>
        </div>
      </div>
    </Section>
  );
}

function IdentificationTests() {
  const t = useT();
  return (
    <Section
      id="tests"
      title={t("How geologists identify a mineral")}
      lede={t(
        "No single test is enough. Geologists combine several properties, then compare the results with a table like the mineral identifier below.",
      )}
    >
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {PROPERTIES.map((p) => (
          <div key={p.name} className={`${card} p-5`}>
            <TestPicture name={p.name} />
            <h3 className="mt-4 text-lg font-semibold text-chalk">{t(p.name)}</h3>
            <p className="mt-2 text-sm leading-6 text-mist">{t(p.text)}</p>
          </div>
        ))}
      </div>
      <p className="mt-4 max-w-3xl rounded-xl border border-sandstone/30 bg-sandstone/10 p-4 text-sm leading-6 text-chalk">
        {t(
          "Safety: test with acid only when your teacher provides it, wear goggles, and never taste a specimen.",
        )}
      </p>
    </Section>
  );
}

function TestPicture({ name }: { name: string }) {
  const Picture = MINERAL_TEST_PICTURES[name];
  return Picture ? <Picture /> : null;
}

type Hard = { key: string; name: string; hardness: number };

function MohsScale({
  tools,
  minerals,
  onMineral,
}: {
  tools: { name: string; hardness: number }[];
  minerals: Mineral[];
  onMineral: (id: string) => void;
}) {
  const t = useT();
  const byId = useMemo(() => new Map(minerals.map((m) => [m.id, m])), [minerals]);
  const scale = useMemo(() => MOHS_SCALE.map((m) => byId.get(m.id) ?? m), [byId]);
  // Reference minerals and everyday tools, softest first, for the scratch test.
  const things: Hard[] = useMemo(
    () =>
      [
        ...scale.map((m) => ({ key: m.id, name: m.name, hardness: m.mohs ?? 0 })),
        ...tools.map((tool, i) => ({ key: `tool-${i}`, name: tool.name, hardness: tool.hardness })),
      ].sort((a, b) => a.hardness - b.hardness),
    [scale, tools],
  );
  const [a, setA] = useState("quartz");
  const [b, setB] = useState("tool-3");
  const first = things.find((x) => x.key === a) ?? things[0];
  const second = things.find((x) => x.key === b) ?? things[1];
  const result = scratch(first.hardness, second.hardness);
  const select = "h-12 w-full rounded-xl border border-white/15 bg-basalt px-3 text-chalk";
  return (
    <Section
      id="mohs"
      title={t("The Mohs hardness scale")}
      lede={t(
        "In 1812 the German mineralogist Friedrich Mohs ranked ten minerals so that each one scratches all the minerals below it. A mineral scratches anything softer than itself and is scratched by anything harder.",
      )}
    >
      <ol
        className="mt-8 grid grid-cols-5 gap-x-2 gap-y-6 md:grid-cols-10"
        aria-label={t("The ten Mohs minerals, softest first")}
      >
        {scale.map((m) => (
          <li key={m.id} className="flex min-w-0 flex-col items-center gap-2 text-center">
            <span aria-hidden="true" className="flex h-[6.2rem] w-full items-end">
              <span
                className="block w-full rounded-t-md bg-gradient-to-t from-glacier/25 to-glacier/70"
                style={{ height: `${0.7 + (m.mohs ?? 0) * 0.55}rem` }}
              />
            </span>
            <span className="font-display text-2xl text-chalk">{m.mohs}</span>
            <a
              href={`#mineral-${m.id}`}
              onClick={(e) => {
                e.preventDefault();
                onMineral(m.id);
              }}
              className="text-xs leading-4 text-ice [hyphens:auto] [overflow-wrap:anywhere] hover:underline sm:text-sm sm:leading-5"
            >
              {m.name.replace(/ \(.*\)$/, "")}
            </a>
          </li>
        ))}
      </ol>
      <p className="mt-4 max-w-3xl text-sm leading-6 text-mist">
        {t(
          "The scale ranks minerals; it does not measure equal steps. Diamond (10) is several times harder than corundum (9), a far bigger jump than from talc (1) to gypsum (2).",
        )}
      </p>
      <div className="mt-6 grid gap-5 lg:grid-cols-[1fr_1.2fr]">
        <div className={`${card} p-5`}>
          <h3 className="text-lg font-semibold text-chalk">{t("Classroom scratch tools")}</h3>
          <ul className="mt-3 space-y-2 text-sm">
            {tools.map((tool) => (
              <li
                key={tool.name}
                className="flex justify-between gap-4 border-b border-white/5 pb-2"
              >
                <span className="text-chalk">{tool.name}</span>
                <span className="text-mist">{t("about {value}", { value: tool.hardness })}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className={`${card} p-5`}>
          <h3 className="text-lg font-semibold text-chalk">{t("Try a scratch test")}</h3>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <label className="block text-sm text-mist">
              {t("Rub this")}
              <select
                value={first.key}
                onChange={(e) => setA(e.target.value)}
                className={`${select} mt-1`}
              >
                {things.map((x) => (
                  <option key={x.key} value={x.key}>
                    {`${x.name} (${x.hardness})`}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-sm text-mist">
              {t("against this")}
              <select
                value={second.key}
                onChange={(e) => setB(e.target.value)}
                className={`${select} mt-1`}
              >
                {things.map((x) => (
                  <option key={x.key} value={x.key}>
                    {`${x.name} (${x.hardness})`}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div role="status" className="mt-4 rounded-xl bg-white/[0.04] p-4 text-chalk">
            {first.key === second.key ? (
              t("Pick two different things to compare.")
            ) : result === "even" ? (
              t(
                "About equally hard: each may barely scratch the other, or neither may leave a mark.",
              )
            ) : (
              <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
                <dt className="text-mist">{t("Makes the scratch")}</dt>
                <dd className="font-semibold">
                  {`${(result === "a" ? first : second).name} (${(result === "a" ? first : second).hardness})`}
                </dd>
                <dt className="text-mist">{t("Gets scratched")}</dt>
                <dd>
                  {`${(result === "a" ? second : first).name} (${(result === "a" ? second : first).hardness})`}
                </dd>
              </dl>
            )}
          </div>
          <p className="mt-3 text-sm leading-6 text-mist">
            {t(
              "Check a scratch by rubbing it with your finger: a real groove stays, while a line of powder from the softer material wipes away.",
            )}
          </p>
        </div>
      </div>
    </Section>
  );
}

function Choice<T>({
  legend,
  options,
  value,
  onChange,
}: {
  legend: string;
  options: { value: T; label: string }[];
  value: T | undefined;
  onChange: (value: T | undefined) => void;
}) {
  const t = useT();
  return (
    <fieldset>
      <legend className="text-sm font-semibold text-chalk">{legend}</legend>
      <div className="mt-2 flex flex-wrap gap-2">
        {[{ value: undefined, label: msg("Any") }, ...options].map((o) => {
          const on = o.value === value;
          return (
            <button
              key={o.label}
              type="button"
              aria-pressed={on}
              onClick={() => onChange(o.value)}
              className={`${chip} ${on ? "border-glacier bg-glacier/15 text-glacier" : "border-white/15 text-chalk hover:bg-white/10"}`}
            >
              {t(o.label)}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

function MineralIdentifier({
  minerals,
  groups,
  filter,
  setFilter,
}: {
  minerals: Mineral[];
  groups: ReturnType<typeof useLocalRocks>["groups"];
  filter: MineralFilter;
  setFilter: (update: (f: MineralFilter) => MineralFilter) => void;
}) {
  const t = useT();
  const set =
    <K extends keyof MineralFilter>(key: K) =>
    (value: MineralFilter[K]) =>
      setFilter((f) => ({ ...f, [key]: value }));
  const matches = identify(filter, minerals);
  const active = Object.values(filter).some((v) => v !== undefined);
  return (
    <Section
      id="minerals"
      title={t("Mineral identifier")}
      lede={t(
        "Test a specimen, then choose what you saw. The guide keeps only the minerals that fit every result. Start with luster and hardness: they rule out the most.",
      )}
    >
      <div className={`${card} mt-6 grid gap-5 p-5 lg:grid-cols-2`}>
        <Choice
          legend={t("Luster")}
          options={LUSTER_OPTIONS}
          value={filter.metallic}
          onChange={set("metallic")}
        />
        <Choice
          legend={t("Hardness")}
          options={HARDNESS_OPTIONS}
          value={filter.hardness}
          onChange={set("hardness")}
        />
        <Choice
          legend={t("Streak")}
          options={STREAK_OPTIONS}
          value={filter.streak}
          onChange={set("streak")}
        />
        <Choice
          legend={t("How it breaks")}
          options={BREAK_OPTIONS}
          value={filter.cleavage}
          onChange={set("cleavage")}
        />
        <div className="lg:col-span-2">
          <Choice
            legend={t("Special property")}
            options={SPECIAL_OPTIONS}
            value={filter.special}
            onChange={set("special")}
          />
        </div>
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-4">
        <p role="status" className="text-chalk">
          {matches.length === 0
            ? t(
                "No mineral in this guide fits all of these results. Check one test again, or set it back to Any.",
              )
            : matches.length === 1
              ? t("1 mineral fits: {name}", { name: matches[0].name })
              : active
                ? t("{count} minerals fit these results", { count: matches.length })
                : t("{count} common minerals", { count: matches.length })}
        </p>
        {active && (
          <button
            type="button"
            onClick={() => setFilter(() => ({}))}
            className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/15 px-4 text-sm hover:bg-white/10"
          >
            <RotateCcw className="size-4" aria-hidden="true" />
            {t("Clear all tests")}
          </button>
        )}
      </div>
      <ul className="mt-6 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {matches.map((m) => (
          <li key={m.id} id={`mineral-${m.id}`} className="min-w-0 scroll-mt-32">
            <MineralCard mineral={m} group={groups[m.group].name} />
          </li>
        ))}
      </ul>
      {active && matches.length < minerals.length && (
        <p className="mt-4 text-sm text-mist">
          {t("Hidden by your test results: {names}.", {
            names: minerals
              .filter((m) => !matches.includes(m))
              .map((m) => m.name)
              .join(", "),
          })}
        </p>
      )}
    </Section>
  );
}

function Photo({ id, note, fallback }: { id?: string; note?: string; fallback: string }) {
  const pt = usePhotoText();
  const photo = id ? VERIFIED_PHOTOS[id] : undefined;
  if (!photo)
    return (
      <div
        aria-hidden="true"
        className={`flex aspect-[16/10] items-center justify-center bg-gradient-to-br from-slate to-trench px-5 text-center font-display text-chalk/80 [overflow-wrap:anywhere] ${fallback.length > 16 ? "text-2xl" : "text-3xl"}`}
      >
        {fallback}
      </div>
    );
  return (
    <figure>
      <div className="aspect-[16/10] overflow-hidden bg-trench">
        <img
          src={photo.src}
          srcSet={photoSrcSet(photo.src)}
          sizes={CARD_SIZES}
          alt={pt.photo(photo.alt)}
          lang={pt.lang(photo.alt)}
          loading="lazy"
          className="zoom-img size-full object-cover"
        />
      </div>
      {note && <figcaption className="px-5 pt-3 text-xs leading-5 text-mist">{note}</figcaption>}
    </figure>
  );
}

function Facts({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
      {rows.map(([k, v]) => (
        <div key={k} className="contents">
          <dt className="text-mist">{k}</dt>
          <dd className="text-chalk">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

function MineralCard({ mineral: m, group }: { mineral: Mineral; group: string }) {
  const t = useT();
  return (
    <article className={`zoom-card flex h-full flex-col overflow-hidden ${card}`}>
      <Photo id={m.photo} note={m.photoNote} fallback={m.formula} />
      <div className="flex flex-1 flex-col gap-3 p-5">
        <div>
          <p className="text-sm text-glacier">
            {group}
            {m.mohs !== undefined && ` · ${t("Mohs reference mineral {n}", { n: m.mohs })}`}
          </p>
          <h3 className="mt-1 font-display text-2xl text-chalk">{m.name}</h3>
          <p className="text-sm text-mist [overflow-wrap:anywhere]">{m.formula}</p>
        </div>
        <Facts
          rows={[
            [t("Hardness"), range(m.hardness)],
            [t("Luster"), m.luster],
            [t("Streak"), m.streakText],
            [t("Cleavage"), m.cleavageText],
            [t("Specific gravity"), range(m.density)],
          ]}
        />
        <details className="group mt-auto border-t border-white/10 pt-3">
          <summary className="cursor-pointer text-sm text-ice">
            {t("Color, uses and where to see it")}
          </summary>
          <div className="mt-3 space-y-2 text-sm leading-6">
            <p>
              <span className="text-mist">{t("Color")}: </span>
              {m.color}
            </p>
            <p>
              <span className="text-mist">{t("Crystal shape")}: </span>
              {m.crystals}
            </p>
            <p>
              <span className="text-mist">{t("Tell it apart")}: </span>
              {m.tellApart}
            </p>
            <p>
              <span className="text-mist">{t("Uses")}: </span>
              {m.uses}
            </p>
            <p>
              <span className="text-mist">{t("Where to see it")}: </span>
              {m.where}
            </p>
          </div>
        </details>
      </div>
    </article>
  );
}

type Local = ReturnType<typeof useLocalRocks>;

function RockFamilies({
  rocks,
  minerals,
  families,
  chart,
  grains,
  onMineral,
}: Pick<Local, "rocks" | "minerals" | "families" | "chart" | "grains"> & {
  onMineral: (id: string) => void;
}) {
  const t = useT();
  // Kept here, so it re-runs when a tab change renders the rock it waits for.
  const scrollTo = useScrollTo();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const family = search.family ?? "igneous";
  const byId = useMemo(() => new Map(rocks.map((r) => [r.id, r])), [rocks]);
  const name = (id: string) => byId.get(id)?.name ?? id;
  const mineralName = useMemo(() => new Map(minerals.map((m) => [m.id, m.name])), [minerals]);
  const meta = families[family];
  const list = rocks.filter((r) => r.family === family);
  const choose = (f: RockFamily) =>
    void navigate({
      search: (prev) => ({ ...prev, family: f }),
      replace: true,
      resetScroll: false,
    });
  // A rock in another family opens that family's tab first.
  const rockLink = (id: string) => (
    <a
      href={`#rock-${id}`}
      onClick={(e) => {
        e.preventDefault();
        const other = byId.get(id)?.family;
        if (other && other !== family) choose(other);
        scrollTo(`rock-${id}`);
      }}
      className="text-ice hover:underline"
    >
      {name(id)}
    </a>
  );
  return (
    <Section
      id="rocks"
      title={t("The three rock families")}
      lede={t(
        "Geologists sort rocks by how they formed. Each family leaves clues you can see, and over time any rock can be changed into another: that is the rock cycle.",
      )}
    >
      <div
        role="tablist"
        aria-label={t("Rock families")}
        className="mt-8 inline-flex max-w-full gap-1 overflow-x-auto rounded-full bg-basalt p-1"
        onKeyDown={(e) => {
          // Arrow keys, Home and End move between the tabs, as in any tab list.
          const i = FAMILIES.indexOf(family);
          const next =
            e.key === "ArrowRight" || e.key === "ArrowDown"
              ? FAMILIES[(i + 1) % FAMILIES.length]
              : e.key === "ArrowLeft" || e.key === "ArrowUp"
                ? FAMILIES[(i + FAMILIES.length - 1) % FAMILIES.length]
                : e.key === "Home"
                  ? FAMILIES[0]
                  : e.key === "End"
                    ? FAMILIES[FAMILIES.length - 1]
                    : undefined;
          if (!next) return;
          e.preventDefault();
          choose(next);
          document.getElementById(`tab-${next}`)?.focus();
        }}
      >
        {FAMILIES.map((f) => (
          <button
            key={f}
            type="button"
            role="tab"
            id={`tab-${f}`}
            aria-selected={f === family}
            aria-controls="family-panel"
            tabIndex={f === family ? 0 : -1}
            onClick={() => choose(f)}
            className={`min-h-11 shrink-0 rounded-full px-4 text-sm font-medium transition-colors sm:px-6 sm:text-base ${f === family ? "segment-on text-chalk shadow-[0_1px_3px_rgb(0_0_0/0.18)]" : "text-mist hover:text-chalk"}`}
          >
            {families[f].name}
          </button>
        ))}
      </div>
      <div
        id="family-panel"
        role="tabpanel"
        tabIndex={0}
        aria-labelledby={`tab-${family}`}
        className="mt-6"
      >
        <div className="grid gap-5 lg:grid-cols-[1fr_1.2fr]">
          <div className={`${card} p-6`}>
            <h3 className="font-display text-2xl text-chalk">{meta.name}</h3>
            <p className="mt-3 leading-7 text-chalk">{meta.forms}</p>
            <p className="mt-3 text-sm leading-6 text-mist">
              <span className="font-semibold text-chalk">{t("Clues to look for")}: </span>
              {meta.clues}
            </p>
            <Link
              to="/glossary"
              search={{
                term:
                  family === "igneous"
                    ? "Igneous"
                    : family === "sedimentary"
                      ? "Sedimentary"
                      : "Metamorphic",
              }}
              className="mt-4 inline-flex items-center gap-1 text-sm text-ice hover:underline"
            >
              {t("Look up {term} in the glossary", { term: meta.short })}
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>
          <div className={`${card} overflow-x-auto p-6`}>
            {family === "igneous" && (
              <table className="w-full min-w-[30rem] text-sm">
                <caption className="mb-3 text-left text-mist">
                  {t("Texture shows how fast the rock cooled; color shows what it is made of.")}
                </caption>
                <thead>
                  <tr>
                    <th scope="col" className="p-2 text-left text-mist">
                      {t("Texture")}
                    </th>
                    {chart.compositions.map((c) => (
                      <th key={c.name} scope="col" className="p-2 text-left align-bottom">
                        <span className="block text-chalk">{c.name}</span>
                        <span className="block text-xs font-normal text-mist">{c.note}</span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {chart.rows.map((row) => (
                    <tr key={row.texture} className="border-t border-white/10">
                      <th scope="row" className="p-2 text-left align-top">
                        <span className="block text-chalk">{row.texture}</span>
                        <span className="block text-xs font-normal text-mist">{row.note}</span>
                      </th>
                      {row.rocks.map((id, i) => (
                        <td key={i} className="p-2 align-top">
                          {id ? rockLink(id) : <span className="text-mist">–</span>}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            {family === "sedimentary" && (
              <>
                <table className="w-full text-sm">
                  <caption className="mb-3 text-left text-mist">
                    {t(
                      "Rocks made of broken pieces (clastic rocks) are named by the size of their grains.",
                    )}
                  </caption>
                  <thead>
                    <tr className="text-left text-mist">
                      <th scope="col" className="p-2">
                        {t("Sediment")}
                      </th>
                      <th scope="col" className="p-2">
                        {t("Grain size")}
                      </th>
                      <th scope="col" className="p-2">
                        {t("Rock")}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {grains.map((g) => (
                      <tr key={g.name} className="border-t border-white/10">
                        <th scope="row" className="p-2 text-left text-chalk">
                          {g.name}
                        </th>
                        <td className="p-2 text-chalk">{g.size}</td>
                        <td className="p-2">
                          {g.rocks.map((id, i) => (
                            <span key={id}>
                              {i > 0 && ", "}
                              {rockLink(id)}
                            </span>
                          ))}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p className="mt-4 text-sm leading-6 text-mist">
                  {t(
                    "Chemical rocks such as rock salt form when minerals come out of evaporating water. Biochemical and organic rocks such as limestone and coal are built from the remains of living things.",
                  )}
                </p>
              </>
            )}
            {family === "metamorphic" && (
              <>
                <p className="text-sm text-mist">
                  {t("As heat and pressure rise, shale changes step by step:")}
                </p>
                <ol
                  className="mt-3 flex flex-wrap items-center gap-2 text-sm"
                  aria-label={t("From low to high grade")}
                >
                  {METAMORPHIC_GRADE.map((id, i) => (
                    <li key={id} className="flex items-center gap-2">
                      {i > 0 && <ArrowRight className="size-4 text-magma" aria-hidden="true" />}
                      <span className="rounded-full border border-white/15 px-3 py-1.5">
                        {rockLink(id)}
                      </span>
                    </li>
                  ))}
                </ol>
                <p className="mt-5 text-sm text-mist">{t("Rocks without bands change too:")}</p>
                <ul className="mt-2 space-y-1.5 text-sm">
                  {rocks
                    .filter(
                      (r) =>
                        r.family === "metamorphic" && r.parent && !METAMORPHIC_GRADE.includes(r.id),
                    )
                    .map((r) => (
                      <li key={r.id} className="flex items-center gap-2">
                        {rockLink(r.parent as string)}
                        <ArrowRight className="size-4 text-magma" aria-hidden="true" />
                        {rockLink(r.id)}
                      </li>
                    ))}
                </ul>
                <p className="mt-4 text-sm leading-6 text-mist">
                  {t(
                    "Foliated rocks have minerals lined up in sheets or bands by pressure. Nonfoliated rocks, made mostly of one mineral, grow interlocking crystals instead.",
                  )}
                </p>
              </>
            )}
          </div>
        </div>
        <ul className="mt-6 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {list.map((r) => (
            <li key={r.id} id={`rock-${r.id}`} className="min-w-0 scroll-mt-32">
              <RockCard
                rock={r}
                parent={r.parent ? byId.get(r.parent) : undefined}
                mineralName={mineralName}
                onMineral={onMineral}
              />
            </li>
          ))}
        </ul>
      </div>
      <RockIdentifier rocks={rocks} families={families} rockLink={rockLink} />
    </Section>
  );
}

function RockIdentifier({
  rocks,
  families,
  rockLink,
}: {
  rocks: Rock[];
  families: Local["families"];
  rockLink: (id: string) => ReactNode;
}) {
  const t = useT();
  const [filter, setFilter] = useState<RockFilter>({});
  const set =
    <K extends keyof RockFilter>(key: K) =>
    (value: RockFilter[K]) =>
      setFilter((f) => ({ ...f, [key]: value }));
  const active = Object.values(filter).some((v) => v !== undefined);
  const matches = identifyRock(filter, rocks);
  return (
    <div id="rock-identifier" className="mt-12 scroll-mt-32">
      <h3 className="font-display text-2xl text-chalk md:text-3xl">{t("Rock identifier")}</h3>
      <p className="mt-2 max-w-3xl leading-7 text-mist">
        {t(
          "Look closely at a specimen, with a hand lens if you have one, and choose what you see. Texture rules out the most, so start there. Real rocks vary, so treat the result as a short list to check against the descriptions above.",
        )}
      </p>
      <div className={`${card} mt-5 grid gap-5 p-5 lg:grid-cols-2`}>
        <div className="lg:col-span-2">
          <Choice
            legend={t("Texture")}
            options={TEXTURE_OPTIONS}
            value={filter.texture}
            onChange={set("texture")}
          />
        </div>
        <Choice
          legend={t("Color")}
          options={COLOR_OPTIONS}
          value={filter.color}
          onChange={set("color")}
        />
        <Choice
          legend={t("Simple test")}
          options={ROCK_TEST_OPTIONS}
          value={filter.test}
          onChange={set("test")}
        />
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-4">
        <p role="status" className="text-chalk">
          {matches.length === 0
            ? t(
                "No rock in this guide fits all of these. Check one choice again, or set it back to Any.",
              )
            : matches.length === 1 && active
              ? t("1 rock fits: {name}", { name: matches[0].name })
              : active
                ? t("{count} rocks fit", { count: matches.length })
                : t("{count} common rocks", { count: matches.length })}
        </p>
        {active && (
          <button
            type="button"
            onClick={() => setFilter({})}
            className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/15 px-4 text-sm hover:bg-white/10"
          >
            <RotateCcw className="size-4" aria-hidden="true" />
            {t("Clear all choices")}
          </button>
        )}
      </div>
      {active && matches.length > 0 && (
        <ul className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {matches.map((r) => (
            <li
              key={r.id}
              className={`${card} flex items-baseline justify-between gap-3 px-4 py-3`}
            >
              <span className="font-medium">{rockLink(r.id)}</span>
              <span className="text-sm text-mist">{families[r.family].short}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function RockCard({
  rock: r,
  parent,
  mineralName,
  onMineral,
}: {
  rock: Rock;
  parent?: Rock;
  mineralName: Map<string, string>;
  onMineral: (id: string) => void;
}) {
  const t = useT();
  const made = r.madeOf.filter((id) => mineralName.has(id));
  return (
    <article className={`zoom-card flex h-full flex-col overflow-hidden ${card}`}>
      <Photo id={r.photo} note={r.photoNote} fallback={r.name} />
      <div className="flex flex-1 flex-col gap-3 p-5">
        <div>
          <p className="text-sm text-glacier">{r.kind}</p>
          <h3 className="mt-1 font-display text-2xl text-chalk">{r.name}</h3>
        </div>
        <Facts
          rows={[
            [t("Texture"), r.texture],
            [t("Made of"), r.minerals],
            [t("How it forms"), r.forms],
            ...(parent ? [[t("Forms from"), parent.name] as [string, ReactNode]] : []),
            [t("Where to see it"), r.where],
            [t("Uses"), r.uses],
          ]}
        />
        {made.length > 0 && (
          <p className="mt-auto border-t border-white/10 pt-3 text-sm">
            <span className="text-mist">{t("Its minerals in the identifier")}: </span>
            {made.map((id, i) => (
              <span key={id}>
                {i > 0 && ", "}
                <a
                  href={`#mineral-${id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    onMineral(id);
                  }}
                  className="text-ice hover:underline"
                >
                  {mineralName.get(id)}
                </a>
              </span>
            ))}
          </p>
        )}
      </div>
    </article>
  );
}

function RockLabs() {
  const t = useT();
  const labs = ROCK_LABS.map((slug) => LAB_BY_SLUG[slug]).filter((l) => l && isListed(l.slug));
  return (
    <Section
      id="labs"
      title={t("See it happen in the labs")}
      lede={t(
        "These 3D labs show the processes behind the rocks on this page, from magma cooling in a volcano to limestone dissolving into caves.",
      )}
    >
      <div className="mt-6 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {labs.map((lab) => (
          <LabCard key={lab.slug} lab={lab} />
        ))}
      </div>
    </Section>
  );
}

const STREAK_PROMPTS: Record<string, string> = {
  dark: msg("Which mineral leaves a black or dark gray streak?"),
  "red-brown": msg("Which mineral leaves a reddish-brown streak?"),
  yellow: msg("Which mineral leaves a golden-yellow streak?"),
};
const SPECIAL_PROMPTS: Record<string, string> = {
  fizzes: msg("Which mineral fizzes in dilute acid?"),
  magnetic: msg("Which mineral attracts a magnet?"),
  sheets: msg("Which mineral peels into thin, flexible sheets?"),
  soapy: msg("Which mineral feels soapy or greasy?"),
  marks: msg("Which mineral leaves gray marks on paper?"),
  glows: msg("Which mineral often glows under ultraviolet light?"),
};
const QUIZ_LENGTH = 6;

function RockQuiz({ minerals, rocks, families }: Pick<Local, "minerals" | "rocks" | "families">) {
  const t = useT();
  // The first round has a fixed seed, so the server and the browser draw the same questions.
  const [seed, setSeed] = useState(1);
  const [picks, setPicks] = useState<(number | undefined)[]>([]);
  const questions = useMemo(() => quizRound(seed, QUIZ_LENGTH), [seed]);
  const mineralById = useMemo(() => new Map(minerals.map((m) => [m.id, m])), [minerals]);
  const rockById = useMemo(() => new Map(rocks.map((r) => [r.id, r])), [rocks]);
  const name = (c: QuizChoice) =>
    c.type === "family"
      ? families[c.id].short
      : c.type === "mineral"
        ? (mineralById.get(c.id)?.name ?? c.id)
        : (rockById.get(c.id)?.name ?? c.id);
  const answered = picks.filter((p) => p !== undefined).length;
  const score = questions.filter((q, i) => picks[i] === q.answer).length;
  const fresh = () => {
    setSeed((s) => (s * 48271 + Date.now()) % 2147483647 || 1);
    setPicks([]);
  };

  const prompt = (q: QuizQuestion) => {
    const subject = q.subject ? rockById.get(q.subject)?.name : undefined;
    switch (q.kind) {
      case "hardest":
        return t("Which of these minerals is the hardest?");
      case "streak":
        return t(STREAK_PROMPTS[q.subject!]);
      case "special":
        return t(SPECIAL_PROMPTS[q.subject!]);
      case "fracture":
        return t("Which mineral has no cleavage, so it fractures when it breaks?");
      case "family":
        return t("Which family of rocks does {rock} belong to?", {
          rock: subject?.toLowerCase() ?? "",
        });
      case "parent":
        return t("{rock} is metamorphic. Which rock does it most often form from?", {
          rock: subject ?? "",
        });
      case "texture":
        return t("Which of these rocks can look like this: {texture}?", {
          texture: t(TEXTURE_OPTIONS.find((o) => o.value === q.subject)?.label ?? "").toLowerCase(),
        });
      case "mineral":
        return t("Which of these is a mineral, not a rock?");
    }
  };

  /** A fact shown under every choice once the question is answered, where one helps. */
  const fact = (q: QuizQuestion, c: QuizChoice) => {
    const m = c.type === "mineral" ? mineralById.get(c.id) : undefined;
    const r = c.type === "rock" ? rockById.get(c.id) : undefined;
    if (q.kind === "hardest" && m) return t("Hardness {h}", { h: range(m.hardness) });
    if (q.kind === "streak" && m) return m.streakText;
    if (q.kind === "fracture" && m) return m.cleavageText;
    if (q.kind === "texture" && r) return r.texture;
    if (q.kind === "mineral") return m ? m.formula : t("Rock");
    return undefined;
  };

  const explain = (q: QuizQuestion) => {
    const right = q.choices[q.answer];
    const subject = q.subject ? rockById.get(q.subject) : undefined;
    switch (q.kind) {
      case "family":
        return subject ? `${subject.name}: ${subject.kind}.` : "";
      case "parent":
        return t("Heat and pressure turn {parent} into {rock} without melting it.", {
          parent: name(right).toLowerCase(),
          rock: subject?.name.toLowerCase() ?? "",
        });
      case "special": {
        const label = SPECIAL_OPTIONS.find((o) => o.value === q.subject)?.label;
        return label
          ? t("A giveaway for {name}: {test}.", {
              name: name(right).toLowerCase(),
              test: t(label).toLowerCase(),
            })
          : "";
      }
      case "mineral":
        return t(
          "A mineral has one chemical makeup, written as a formula. A rock is a mix of one or more minerals.",
        );
      default:
        return "";
    }
  };

  return (
    <Section
      id="quiz"
      title={t("Practice quiz")}
      lede={t(
        "Six quick questions drawn from the minerals and rocks on this page. Choose an answer to check it, and ask for new questions as often as you like.",
      )}
    >
      <ol className="mt-6 grid gap-5 lg:grid-cols-2">
        {questions.map((q, i) => {
          const pick = picks[i];
          const done = pick !== undefined;
          return (
            <li key={`${seed}-${i}`} className={`${card} p-5`}>
              <fieldset>
                <legend className="font-display text-xl leading-snug text-chalk">
                  <span className="text-mist">{i + 1}. </span>
                  {prompt(q)}
                </legend>
                <div className="mt-4 grid gap-2 sm:grid-cols-2">
                  {q.choices.map((c, k) => {
                    const right = done && k === q.answer;
                    const wrong = done && k === pick && k !== q.answer;
                    const note = done ? fact(q, c) : undefined;
                    return (
                      <button
                        key={`${c.type}-${c.id}`}
                        type="button"
                        disabled={done}
                        aria-pressed={k === pick}
                        onClick={() => setPicks((p) => Object.assign([...p], { [i]: k }))}
                        className={`min-h-12 rounded-xl border px-4 py-2 text-left transition ${
                          right
                            ? "border-glacier bg-glacier/15 text-chalk"
                            : wrong
                              ? "border-magma/60 bg-magma/10 text-chalk"
                              : "border-white/12 text-mist hover:border-white/30 hover:text-chalk disabled:hover:border-white/12"
                        }`}
                      >
                        <span className="block">
                          {right ? "✓ " : wrong ? "✗ " : ""}
                          {name(c)}
                        </span>
                        {note && (
                          <span className="mt-0.5 block text-xs leading-5 text-mist">{note}</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
              <div aria-live="polite">
                {done && (
                  <p className="mt-4 text-sm leading-6 text-mist">
                    <span className="font-semibold text-chalk">
                      {pick === q.answer
                        ? t("Correct. ")
                        : t("Not quite. The answer is {answer}. ", {
                            answer: name(q.choices[q.answer]).toLowerCase(),
                          })}
                    </span>
                    {explain(q)}
                  </p>
                )}
              </div>
            </li>
          );
        })}
      </ol>
      <div className="mt-5 flex flex-wrap items-center gap-4">
        <p role="status" className="text-chalk">
          {answered === questions.length
            ? t("You got {score} of {total} right.", { score, total: questions.length })
            : t("{n} of {total} answered", { n: answered, total: questions.length })}
        </p>
        <button
          type="button"
          onClick={fresh}
          className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/15 px-4 text-sm hover:bg-white/10"
        >
          <RotateCcw className="size-4" aria-hidden="true" />
          {t("New questions")}
        </button>
      </div>
    </Section>
  );
}
