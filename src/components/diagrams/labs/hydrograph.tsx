import { useT } from "@/lib/i18n";
import { C, DiagramFigure, Label } from "../kit";

/** A storm hydrograph: rainfall bars and river discharge, with a rural and an urban basin. */
export default function HydrographDiagram() {
  const t = useT();
  const x0 = 60;
  const y0 = 260;
  const rural =
    "M60,230 C120,230 150,226 180,200 C210,170 230,150 250,152 C280,156 300,190 340,214 C380,226 420,228 460,229";
  const urban =
    "M60,230 C100,230 120,220 140,170 C152,130 160,96 172,98 C186,100 196,160 220,200 C250,224 300,229 460,230";
  return (
    <DiagramFigure
      title={t("Reading a storm hydrograph")}
      caption={t(
        "After a storm, river discharge rises (the rising limb) to a peak and then falls (the falling limb). Lag time is the gap between peak rainfall and peak discharge. A built-up basin with roofs, roads and drains sends water to the river faster, so it has a shorter lag time and a higher, sharper peak than a rural basin with fields and woods.",
      )}
    >
      <rect width={480} height={300} fill="#ffffff" />
      {/* Rain bars */}
      {[
        [70, 20],
        [90, 46],
        [110, 30],
        [130, 12],
      ].map(([x, h]) => (
        <rect key={x} x={x} y={30} width={18} height={h} fill={C.cool} opacity={0.7} />
      ))}
      <Label x={152} y={44} text={t("Rainfall")} size={12} color={C.cool} />
      {/* Axes */}
      <line x1={x0} y1={30} x2={x0} y2={y0} stroke={C.ink} strokeWidth={1.5} />
      <line x1={x0} y1={y0} x2={470} y2={y0} stroke={C.ink} strokeWidth={1.5} />
      <Label x={30} y={150} anchor="middle" text={t("River discharge")} size={11} max={9} />
      <Label x={265} y={290} anchor="middle" text={t("Time (hours)")} size={12} />
      {/* Baseflow */}
      <path
        d="M60,234 C200,234 300,232 460,232"
        fill="none"
        stroke={C.muted}
        strokeWidth={1.5}
        strokeDasharray="5 4"
      />
      <Label x={400} y={250} text={t("Baseflow")} size={11} color={C.muted} />
      <path d={rural} fill="none" stroke={C.leaf} strokeWidth={3} />
      <path d={urban} fill="none" stroke={C.warm} strokeWidth={3} />
      {/* Lag times */}
      <line x1={99} y1={76} x2={99} y2={260} stroke={C.cool} strokeDasharray="3 3" />
      <line x1={172} y1={98} x2={172} y2={260} stroke={C.warm} strokeDasharray="3 3" />
      <line x1={250} y1={152} x2={250} y2={260} stroke={C.leaf} strokeDasharray="3 3" />
      <Label
        x={196}
        y={92}
        text={t("Urban peak: higher and sooner")}
        size={12}
        max={16}
        color={C.warm}
        weight={700}
      />
      <Label
        x={270}
        y={140}
        text={t("Rural peak: lower and later")}
        size={12}
        max={16}
        color={C.leaf}
        weight={700}
      />
      <Label
        x={110}
        y={184}
        anchor="end"
        text={t("Rising limb")}
        size={11}
        max={8}
        to={[140, 172]}
      />
      <Label x={360} y={190} text={t("Falling limb")} size={11} to={[330, 210]} />
      <line x1={99} y1={248} x2={250} y2={248} stroke={C.ink} strokeWidth={1.2} />
      <Label x={175} y={244} anchor="middle" text={t("Lag time (rural)")} size={11} />
    </DiagramFigure>
  );
}
