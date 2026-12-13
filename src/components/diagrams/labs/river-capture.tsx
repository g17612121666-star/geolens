import { useT } from "@/lib/i18n";
import { C, DiagramFigure, Label, PanelGaps } from "../kit";

/** River capture in plan view: before and after headward erosion breaks through a divide. */
export default function RiverCaptureDiagram() {
  const t = useT();
  const panel = (after: boolean) => (
    <g>
      <rect width={230} height={250} fill={C.land} />
      {/* Divide */}
      {!after && (
        <path
          d="M132,30 C126,60 130,90 138,130"
          fill="none"
          stroke={C.warm}
          strokeWidth={2}
          strokeDasharray="6 4"
        />
      )}
      {/* River A (higher, flows down to bottom) */}
      <path
        d={
          after
            ? "M40,10 C60,50 80,80 110,96"
            : "M40,10 C60,50 80,80 110,96 C130,130 120,190 130,250"
        }
        fill="none"
        stroke={C.water}
        strokeWidth={4}
      />
      {after && (
        <path
          d="M110,96 C130,130 120,190 130,250"
          fill="none"
          stroke={C.water}
          strokeWidth={1.5}
          strokeDasharray="4 4"
        />
      )}
      {/* River B (lower, more energetic), eroding headward toward A */}
      <path
        d={after ? "M110,96 C150,80 190,70 230,60" : "M150,82 C180,74 200,66 230,60"}
        fill="none"
        stroke={C.water}
        strokeWidth={after ? 6 : 4}
      />
      {after && <circle cx={112} cy={96} r={5} fill={C.ink} />}
    </g>
  );
  return (
    <DiagramFigure
      title={t("How river capture happens")}
      caption={t(
        "A river with a steeper gradient erodes back toward its source (headward erosion) until it breaks through the divide into a neighboring river. It then captures that river's upper course. The sharp bend where they join is the elbow of capture, and the beheaded lower stream is left too small for its old valley, a misfit stream in a dry gap.",
      )}
    >
      <rect width={480} height={300} fill={C.paper} />
      <g transform="translate(5 30)">{panel(false)}</g>
      <g transform="translate(245 30)">{panel(true)}</g>
      <Label x={120} y={20} anchor="middle" text={t("Before")} size={14} weight={700} />
      <Label x={360} y={20} anchor="middle" text={t("After")} size={14} weight={700} />
      <Label x={14} y={70} text={t("River A")} size={12} weight={700} />
      <Label x={225} y={78} anchor="end" text={t("River B: headward erosion")} size={11} max={14} />
      <Label x={150} y={176} text={t("Divide")} size={11} color={C.warm} to={[142, 150]} />
      <Label x={348} y={170} text={t("Elbow of capture")} size={11} max={10} to={[357, 128]} />
      <Label
        x={392}
        y={240}
        text={t("Misfit stream in a dry gap")}
        size={11}
        max={12}
        to={[372, 230]}
      />
      <Label x={330} y={58} text={t("Captured water")} size={11} />
      <PanelGaps at={[240]} />
    </DiagramFigure>
  );
}
