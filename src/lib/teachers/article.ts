import type { LabMeta } from "../labs/types.ts";
import { translate, type Vars } from "../i18n.ts";

export type ArticleSection = { heading: string; paragraphs: string[] };

/** Puts English text into the reader's language: the page's t(), or English by default. */
type Translate = (text: string, vars?: Vars) => string;
const english: Translate = (text, vars) => translate("en", text, vars);

/** A lab's teacher article, built from its lesson text (pass a Spanish lab and t() for Spanish). */
export function teacherArticle(lab: LabMeta, tr: Translate = english) {
  const myths = lab.misconceptions;
  const sections: ArticleSection[] = [
    {
      heading: tr("Before the lesson"),
      paragraphs: [
        lab.objective,
        tr(
          "Open the model before the lesson and choose a view that makes the important feature easy to see. Drag to rotate, and use the on-screen controls to change one variable at a time. The Shortcuts button lists the keyboard shortcuts.",
        ),
        lab.controls.playback === false
          ? tr(
              "Ask students to predict the result before you change a setting. Compare the new view with the starting state.",
            )
          : tr(
              "Pause the animation at a useful moment. Ask students what should happen next, then play it to test their explanation.",
            ),
      ],
    },
    {
      heading: tr("Guide the demonstration"),
      paragraphs: lab.teacher.script.split(/\n+/).filter(Boolean),
    },
    {
      heading: tr("Discuss a common misconception"),
      paragraphs: myths.map((m) => tr("“{claim}” {truth}", { claim: m.claim, truth: m.truth })),
    },
    { heading: tr("Build the explanation"), paragraphs: lab.why },
    { heading: tr("Teaching notes"), paragraphs: lab.teacher.pitfalls },
    {
      heading: tr("Check understanding"),
      paragraphs: [
        tr(
          "Open Check for {count} questions. Ask students to explain their choice before revealing the answer.",
          { count: lab.questions.length },
        ),
        tr(
          "Return to the opening photograph. Ask students to identify one visible feature and explain which part of the model helps account for it.",
        ),
      ],
    },
  ];
  return {
    title: lab.title,
    kicker: tr("A lesson for your classroom or geography club"),
    sections,
    wordCount: sections
      .flatMap((s) => s.paragraphs)
      .join(" ")
      .trim()
      .split(/\s+/).length,
  };
}
