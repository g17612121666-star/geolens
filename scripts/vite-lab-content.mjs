/**
 * Serves the lab content (src/lib/labs/content.json) in pieces, so each page downloads only what
 * it shows. content.json stays the one file editors change; these modules are derived from it
 * at build time (and on every change in development):
 *
 *   virtual:lab-index    LAB_INDEX: a summary of every lab (titles, hooks, terms, answer keys)
 *   virtual:lab-lessons  LESSONS: one lazy import per lab of its full lesson, with definitions
 *   virtual:lab-search   TEACHER_SCRIPTS and TEACHER_ARTICLES by lab, for site search
 *   virtual:lab-quiz     QUIZ: every lab's Check questions, for the Daily quiz
 *   virtual:lab-index-es Spanish titles, hooks and glossary terms from src/lib/labs/es/, which
 *                        lists load only for readers who pick Spanish
 *   virtual:lab-glossary-es  every glossary term's Spanish name and definition, by English term:
 *                        from the first lab that teaches it, else src/lib/es/glossary-extra.json
 */
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { summarize, withDefinitions } from "../src/lib/labs/summary.ts";
import { teacherArticle } from "../src/lib/teachers/article.ts";

const CONTENT = fileURLToPath(new URL("../src/lib/labs/content.json", import.meta.url));
const DEFINITIONS = fileURLToPath(new URL("./glossary-definitions.json", import.meta.url));
const SPANISH = fileURLToPath(new URL("../src/lib/labs/es/", import.meta.url));
const GLOSSARY_EXTRA = fileURLToPath(new URL("../src/lib/es/glossary-extra.json", import.meta.url));
const INDEX = "virtual:lab-index";
const LESSONS = "virtual:lab-lessons";
const LESSON = "virtual:lab-lesson/";
const SEARCH = "virtual:lab-search";
const QUIZ = "virtual:lab-quiz";
const INDEX_ES = "virtual:lab-index-es";
const GLOSSARY_ES = "virtual:lab-glossary-es";

const read = (file) => JSON.parse(readFileSync(file, "utf8"));

/** A lab's summary in Spanish, in the English summary's terms, or null without a translation. */
function spanishSummary(slug) {
  const file = `${SPANISH}${slug}.json`;
  if (!existsSync(file)) return null;
  const es = read(file);
  return {
    title: es.title,
    hook: es.hook,
    objective: es.objective,
    preview: es.questions[0]?.prompt ?? es.misconceptions[0]?.claim ?? "",
    terms: es.glossary.map((g) => g.term),
  };
}

/** Each glossary term's Spanish name and definition, keyed by the English term. */
export function spanishGlossary(labs) {
  const out = {};
  for (const lab of labs) {
    const file = `${SPANISH}${lab.slug}.json`;
    if (!existsSync(file)) continue;
    const es = read(file);
    lab.glossary.forEach((g, i) => {
      const s = es.glossary[i];
      if (s && !(g.term in out)) out[g.term] = { term: s.term, def: s.def };
    });
  }
  for (const [term, s] of Object.entries(read(GLOSSARY_EXTRA))) out[term] ??= s;
  return out;
}

function moduleFor(id) {
  const labs = read(CONTENT).labs;
  if (id === INDEX) return `export const LAB_INDEX = ${JSON.stringify(labs.map(summarize))};`;
  if (id === LESSONS) {
    const entries = labs.map(
      (lab) => `${JSON.stringify(lab.slug)}: () => import(${JSON.stringify(LESSON + lab.slug)})`,
    );
    return `export const LESSONS = {\n${entries.join(",\n")}\n};`;
  }
  if (id === SEARCH) {
    const scripts = Object.fromEntries(labs.map((lab) => [lab.slug, lab.teacher.script])),
      definitions = read(DEFINITIONS),
      articles = Object.fromEntries(
        labs.map((lab) => [lab.slug, teacherArticle(withDefinitions(lab, definitions))]),
      );
    return `export const TEACHER_SCRIPTS = ${JSON.stringify(scripts)};
export const TEACHER_ARTICLES = ${JSON.stringify(articles)};`;
  }
  if (id === GLOSSARY_ES) return `export default ${JSON.stringify(spanishGlossary(labs))};`;
  if (id === INDEX_ES) {
    const entries = labs.flatMap((lab) => {
      const es = spanishSummary(lab.slug);
      return es ? [[lab.slug, es]] : [];
    });
    return `export default ${JSON.stringify(Object.fromEntries(entries))};`;
  }
  if (id === QUIZ) {
    const quiz = labs.map(({ slug, title, questions }) => ({ slug, title, questions }));
    return `export const QUIZ = ${JSON.stringify(quiz)};`;
  }
  if (id.startsWith(LESSON)) {
    const slug = id.slice(LESSON.length),
      lab = labs.find((l) => l.slug === slug);
    if (!lab) throw new Error(`No lab "${slug}" in src/lib/labs/content.json`);
    return `export default ${JSON.stringify(withDefinitions(lab, read(DEFINITIONS)))};`;
  }
  return null;
}

export function labContent() {
  return {
    name: "geolens-lab-content",
    resolveId(id) {
      if (
        [INDEX, LESSONS, SEARCH, QUIZ, INDEX_ES, GLOSSARY_ES].includes(id) ||
        id.startsWith(LESSON)
      )
        return `\0${id}`;
    },
    load(id) {
      if (!id.startsWith("\0virtual:lab-")) return null;
      this.addWatchFile(CONTENT);
      this.addWatchFile(DEFINITIONS);
      if (id === `\0${INDEX_ES}` || id === `\0${GLOSSARY_ES}`) this.addWatchFile(SPANISH);
      if (id === `\0${GLOSSARY_ES}`) this.addWatchFile(GLOSSARY_EXTRA);
      return moduleFor(id.slice(1));
    },
    // In development, editing the content or the definitions refreshes every derived module.
    hotUpdate({ file, modules }) {
      if (
        file !== CONTENT &&
        file !== DEFINITIONS &&
        file !== GLOSSARY_EXTRA &&
        !file.startsWith(SPANISH)
      )
        return;
      // Keep the edited file's own importers (glossary-data.ts imports the definitions).
      const graph = this.environment.moduleGraph,
        derived = [...modules];
      for (const [id, mod] of graph.idToModuleMap) {
        if (!id.startsWith("\0virtual:lab-")) continue;
        graph.invalidateModule(mod);
        derived.push(mod);
      }
      return derived;
    },
  };
}
