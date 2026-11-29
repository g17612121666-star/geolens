import { createFileRoute, Link } from "@tanstack/react-router";
import { headFor } from "@/lib/seo";
import { MailLink } from "@/components/mail-link";
import { useT } from "@/lib/i18n";
import {
  CONTACT_LEAD,
  PRODUCER_IG,
  PRODUCER_IG_HANDLE,
  PRODUCER_X,
  PRODUCER_X_HANDLE,
} from "@/lib/contact";

export const Route = createFileRoute("/privacy")({
  component: Privacy,
  head: () =>
    headFor({
      title: "Privacy",
      description: "Geolens has no accounts, no ads and no student tracking.",
      path: "/privacy",
    }),
});

function Privacy() {
  const t = useT();
  return (
    <main id="main" className="mx-auto max-w-[720px] px-5 pb-24 pt-24">
      <p className="section-label">{t("Privacy")}</p>
      <h1 className="mt-3 font-display text-4xl text-chalk md:text-5xl">
        {t("How Geolens handles your data")}
      </h1>
      <div className="mt-8 space-y-5 text-[17px] leading-7 text-chalk/90">
        <p>
          {t(
            "Geolens is free to use. There is no login, paywall, advertising or sponsorship. We do not keep student work, scores or class lists.",
          )}
        </p>
        <p>
          {t(
            "Lab settings (such as tilt, date, viscosity or labels) are kept only in the page address and in your browser. Copy the link to share a setup. None of it is sent to a server.",
          )}
        </p>
        <p>
          {t(
            "Quiz answers, written predictions and explanations, trials recorded in a lab’s data table, the name a student types on a hand-in slip, glossary practice marks and the labs you opened recently are saved only in this browser, so a student can pick up where they left off on the same device. They are never sent to a server. Pages and files you open are also kept by your browser so they still work without a connection. Start again in a lab’s Check tab clears the visible answers but keeps the first answer to each question, which the hand-in code records; clearing the site’s data removes everything.",
          )}
        </p>
        <p>
          {t("We do not track what students do. There is no analytics software recording clicks.")}
        </p>
        <p>
          {t(
            "A hand-in code is made on the student’s device. It records the lab, the date, the first answer to each Check question and whether a prediction and explanation were written, but no name and no written text. It reaches a teacher only if the student hands it over, and the teacher’s checker decodes it in the teacher’s own browser.",
          )}
        </p>
        <p>
          {t(
            "The site is hosted on Vercel, which handles each request and may keep short-lived server logs to run and protect the service. Geolens itself sets no tracking cookies.",
          )}
        </p>
        <p>
          {t(
            "Maps load tiles from OpenFreeMap / OpenStreetMap, and relief and ocean-depth maps load elevation tiles from the Terrain Tiles open dataset on Amazon Web Services. The live-weather tool loads forecasts from the National Weather Service for places in the United States and from Open-Meteo elsewhere. When you open a live-data panel in a lab, tide predictions come from NOAA Tides & Currents and river readings from USGS Water Data; the ENSO update is fetched from NOAA by Geolens itself. Like any web request, these share your IP address with those services. If the map tiles fail to load, the atlas shows a simple Natural Earth coastline built into the site.",
          )}
        </p>
        <p>
          {t(
            "Fonts (Fraunces, Geist and Geist Mono) are served by Geolens itself, so they still load where Google Fonts is blocked.",
          )}
        </p>
        <p>
          {t(
            "Some labs include a film from youtube-nocookie.com, YouTube’s privacy-enhanced mode. Until you press play, a film is a plain panel: nothing is requested from YouTube or Google. Pressing play loads YouTube’s player, and Google’s privacy terms apply to it. You do not need a YouTube account.",
          )}
        </p>
        <p>
          {t(
            "“Share to Google Classroom” is an ordinary link to Google Classroom’s share page. Geolens loads no Google code for it, and nothing goes to Google unless you follow the link; Google then receives the address of the page you are sharing, and Google’s own privacy terms apply there.",
          )}
        </p>
        <p>
          {t(CONTACT_LEAD)} {t("Write to")} <MailLink />,{" "}
          <a
            href={PRODUCER_IG}
            className="text-ice hover:underline"
            target="_blank"
            rel="noreferrer"
          >
            {"Instagram "}
            {PRODUCER_IG_HANDLE}
          </a>
          {t(", or")}{" "}
          <a
            href={PRODUCER_X}
            className="text-ice hover:underline"
            target="_blank"
            rel="noreferrer"
          >
            {PRODUCER_X_HANDLE}
          </a>
          {"."}
        </p>
        <p>
          {t("See also")}{" "}
          <Link to="/student-data" className="text-ice hover:underline">
            {t("Student data")}
          </Link>
          {", "}
          <Link to="/accessibility" className="text-ice hover:underline">
            {t("Accessibility")}
          </Link>{" "}
          {t("and")}{" "}
          <Link to="/about" className="text-ice hover:underline">
            {t("About")}
          </Link>
          .
        </p>
      </div>
    </main>
  );
}
