import { createFileRoute, Link } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { Download, Upload } from "lucide-react";
import { headFor } from "@/lib/seo";
import { MailLink } from "@/components/mail-link";
import { useT } from "@/lib/i18n";
import { exportLocalProgress, importLocalProgress } from "@/lib/student-work";

export const Route = createFileRoute("/student-data")({
  component: StudentData,
  head: () =>
    headFor({
      title: "Student data",
      description:
        "Geolens collects no personal information from students: no accounts, no database, no tracking. How that relates to COPPA and FERPA.",
      path: "/student-data",
    }),
});

const heading = "mt-10 font-display text-2xl text-chalk";

function StudentData() {
  const t = useT();
  const fileRef = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState("");

  function handleExport() {
    const json = exportLocalProgress();
    const blob = new Blob([json], { type: "application/json" });
    const a = document.createElement("a");
    const day = new Date().toISOString().slice(0, 10);
    a.href = URL.createObjectURL(blob);
    a.download = `geolens-progress-${day}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    setStatus(t("Progress file downloaded."));
  }

  async function handleImport(file: File | undefined) {
    if (!file) return;
    const text = await file.text();
    const count = importLocalProgress(text);
    if (count < 0) {
      setStatus(t("That file does not look like a Geolens progress backup."));
    } else {
      setStatus(t("Progress imported on this device."));
    }
  }
  return (
    <main id="main" className="mx-auto max-w-[720px] px-5 pb-24 pt-24">
      <p className="section-label">{t("Student data")}</p>
      <h1 className="mt-3 font-display text-4xl text-chalk md:text-5xl">
        {t("Student data, COPPA and FERPA")}
      </h1>
      <div className="mt-8 text-[17px] leading-7 text-chalk/90">
        <p>
          {t(
            "Geolens is built so that a school can use it without sharing student data. Students do not create accounts or log in, and Geolens has no database: nothing a student types or answers is sent to Geolens.",
          )}
        </p>

        <h2 className={heading}>{t("What stays on the student’s device")}</h2>
        <p className="mt-4">
          {t(
            "Quiz answers, written predictions and explanations, trials recorded in a lab’s data table, the name a student types on a hand-in slip, practice results, field-trip progress and recently opened labs are saved only in that browser, so the student can carry on later on the same device. Clearing the site’s data in the browser removes them.",
          )}
        </p>
        <p className="mt-4">
          {t(
            "A hand-in code is also made on the student’s device. It records the lab, the date, the first answer to each Check question and whether a prediction and an explanation were written. It contains no name and no written text. The student gives it to the teacher, and the teacher decodes it in the teacher’s own browser; Geolens never receives it.",
          )}
        </p>

        <section className="mt-6 rounded-2xl border border-white/10 bg-basalt p-5">
          <h3 className="font-display text-xl text-chalk">{t("Back up or move your progress")}</h3>
          <p className="mt-2 text-sm leading-6 text-mist">
            {t(
              "Switching to another computer or browser? Download your saved labs, quiz scores, daily streak and lab work as a file, then import it on the new device. Everything stays local.",
            )}
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex min-h-11 items-center gap-2 rounded-full bg-glacier px-4 text-sm font-medium text-void hover:bg-glacier/90"
            >
              <Download aria-hidden className="size-4" />
              {t("Export progress")}
            </button>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/15 px-4 text-sm font-medium text-chalk hover:border-glacier"
            >
              <Upload aria-hidden className="size-4" />
              {t("Import progress")}
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              className="sr-only"
              onChange={(e) => {
                void handleImport(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
          </div>
          {status && (
            <p role="status" className="mt-3 text-sm text-glacier">
              {status}
            </p>
          )}
        </section>

        <h2 className={heading}>{"COPPA"}</h2>
        <p className="mt-4">
          {t(
            "The Children’s Online Privacy Protection Act covers websites that collect personal information from children under 13. Geolens does not collect names, email addresses, photos, voice recordings or any other personal information from students; a name typed on a hand-in slip stays in that browser. Geolens uses no advertising, no analytics and no tracking cookies.",
          )}
        </p>
        <p className="mt-4">
          {t(
            "Like any website, a device’s IP address reaches the host (Vercel), and reaches an outside service such as a map or weather service when a page uses it. Geolens does not use IP addresses to identify or follow anyone. The",
          )}{" "}
          <Link
            to="/privacy"
            className="text-ice underline decoration-ice/40 underline-offset-4 hover:decoration-ice"
          >
            {t("privacy page")}
          </Link>{" "}
          {t(
            "lists every outside service. Films load nothing from YouTube until someone presses play.",
          )}
        </p>

        <h2 className={heading}>{"FERPA"}</h2>
        <p className="mt-4">
          {t(
            "The Family Educational Rights and Privacy Act protects students’ education records. Geolens does not receive, keep or have access to education records: it stores no grades, no names and no student work. Hand-in codes, worksheets or screenshots that a teacher collects stay in the school’s own systems, under the school’s own policies.",
          )}
        </p>

        <h2 className={heading}>{t("For a district review")}</h2>
        <p className="mt-4">
          {t("If your district needs this information in its own form or questionnaire, write to")}{" "}
          <MailLink className="underline decoration-ice/40 underline-offset-4 hover:decoration-ice" />
          .
        </p>

        <p className="mt-10 text-sm text-mist">
          {t(
            "This page describes how Geolens works; it is not legal advice. Last reviewed November 28, 2026. See also",
          )}{" "}
          <Link
            to="/accessibility"
            className="text-ice underline decoration-ice/40 underline-offset-4 hover:decoration-ice"
          >
            {t("Accessibility")}
          </Link>
          .
        </p>
      </div>
    </main>
  );
}
