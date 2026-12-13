import { useT } from "@/lib/i18n";
import { C, DiagramFigure, Label } from "../kit";

/** A drainage basin seen from above: watershed, tributaries, confluence, source and mouth. */
export default function DrainageBasinDiagram() {
  const t = useT();
  return (
    <DiagramFigure
      title={t("Parts of a drainage basin")}
      caption={t(
        "A drainage basin is all the land that drains into one river. Its edge, the watershed (or divide), runs along the high ground. Small streams called tributaries begin at their sources and join at confluences, and the main river carries the water to its mouth at the sea or a lake.",
      )}
    >
      <rect width={480} height={300} fill={C.land} />
      <rect x={400} width={80} height={300} fill={C.sea} />
      {/* Basin */}
      <path
        d="M402,150 C380,90 330,40 250,30 C170,22 90,40 50,90 C20,130 30,190 70,230 C120,276 220,284 300,262 C350,248 388,210 402,150 Z"
        fill="#b7d397"
        stroke={C.warm}
        strokeWidth={2.5}
        strokeDasharray="8 5"
      />
      {/* Main river */}
      <path
        d="M80,130 C130,140 170,150 220,150 C280,150 340,150 402,150"
        fill="none"
        stroke={C.water}
        strokeWidth={5}
        strokeLinecap="round"
      />
      {/* Tributaries */}
      {[
        "M150,48 C160,90 180,120 200,150",
        "M260,40 C262,90 268,120 282,150",
        "M340,64 C330,100 330,130 336,150",
        "M110,236 C150,200 170,170 190,150",
        "M240,268 C246,220 252,180 262,150",
        "M330,240 C320,200 314,170 312,150",
        "M60,170 C80,160 92,150 104,136",
      ].map((d) => (
        <path key={d} d={d} fill="none" stroke={C.water} strokeWidth={2.5} strokeLinecap="round" />
      ))}
      <circle cx={200} cy={150} r={5} fill={C.ink} />
      <circle cx={80} cy={130} r={5} fill={C.ink} />
      <Label
        x={20}
        y={20}
        text={t("Watershed: the edge of the basin")}
        size={13}
        max={20}
        color={C.warm}
        weight={700}
      />
      <Label x={60} y={104} text={t("Source")} size={13} to={[78, 126]} />
      <Label x={176} y={196} text={t("Confluence")} size={13} to={[198, 156]} />
      <Label x={286} y={120} text={t("Tributary")} size={13} to={[272, 110]} />
      <Label x={300} y={174} text={t("Main river")} size={13} weight={700} />
      <Label x={472} y={120} anchor="end" text={t("Mouth")} size={13} to={[404, 150]} />
      <Label x={472} y={40} anchor="end" text={t("Sea")} size={13} />
      <Label
        x={12}
        y={290}
        text={t("Rain falling outside the watershed drains to a different river")}
        size={11}
        max={70}
      />
    </DiagramFigure>
  );
}
