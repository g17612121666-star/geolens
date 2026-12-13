import { useT } from "@/lib/i18n";
import { Arrow, C, Cloud, DiagramFigure, Label, Rain } from "../kit";

/** One equatorial Pacific section in normal years and in El Niño. */
function Section({ y0, nino }: { y0: number; nino: boolean }) {
  const sea = y0 + 70;
  // The thermocline: deep in the west, shallow in the east (flatter in El Niño).
  const east = nino ? sea + 46 : sea + 18;
  return (
    <g>
      <rect y={y0} width={480} height={70} fill={C.sky} />
      <rect y={sea} width={480} height={70} fill="#8fbbe6" />
      <path
        d={`M40,${sea} L${nino ? 400 : 230},${sea} C${nino ? 420 : 300},${sea + 10} 360,${east} 440,${east} L40,${sea + 56} Z`}
        fill={C.warm}
        opacity={0.55}
      />
      <path
        d={`M40,${sea + 56} C160,${sea + 50} 320,${east + 4} 440,${east}`}
        fill="none"
        stroke={C.ink}
        strokeWidth={1.5}
        strokeDasharray="5 4"
      />
      <rect x={0} y={y0 + 40} width={40} height={100} fill={C.land} />
      <rect x={440} y={y0 + 30} width={40} height={110} fill={C.land} />
      <Cloud x={nino ? 200 : 80} y={y0 + 24} s={0.8} />
      <Rain x={nino ? 200 : 80} y={y0 + 38} w={40} n={5} />
      {!nino && <Arrow from={[400, sea - 10]} to={[140, sea - 10]} color={C.ink} width={3} />}
      {nino && <Arrow from={[400, sea - 10]} to={[320, sea - 10]} color={C.ink} width={2} />}
      {!nino && (
        <Arrow from={[430, sea + 40]} to={[430, sea + 6]} color={C.cool} width={2.5} head={8} />
      )}
    </g>
  );
}

/** Normal conditions and El Niño across the equatorial Pacific. */
export default function EnsoDiagram() {
  const t = useT();
  return (
    <DiagramFigure
      title={t("Normal conditions and El Niño in the Pacific")}
      caption={t(
        "Normally the trade winds blow west, piling warm water near Indonesia, where moist air rises and rain falls, while cold water wells up off Peru. In El Niño the trade winds weaken, warm water spreads east, and the heaviest rain moves to the central and eastern Pacific. La Niña is a stronger version of the normal pattern.",
      )}
      height={300}
    >
      <Section y0={0} nino={false} />
      <Section y0={150} nino />
      <line x1={0} x2={480} y1={150} y2={150} stroke={C.paper} strokeWidth={4} />
      <Label x={330} y={20} anchor="middle" text={t("Normal year")} weight={700} size={14} />
      <Label x={330} y={170} anchor="middle" text={t("El Niño")} weight={700} size={14} />
      <Label x={270} y={60} anchor="middle" text={t("Strong trade winds")} size={12} />
      <Label x={370} y={204} anchor="middle" text={t("Trade winds weaken")} size={12} max={30} />
      <Label x={110} y={100} text={t("Warm pool")} size={12} />
      <Label x={426} y={136} anchor="end" text={t("Cold upwelling")} size={11} />
      <Label x={4} y={34} text={t("Asia, Australia")} size={10} max={10} />
      <Label x={476} y={24} anchor="end" text={t("South America")} size={10} max={10} />
      <Label
        x={250}
        y={284}
        anchor="middle"
        text={t("Warm water spreads east")}
        size={12}
        max={40}
      />
    </DiagramFigure>
  );
}
