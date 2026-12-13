import { useT } from "@/lib/i18n";
import { Arrow, C, DiagramFigure, Label } from "../kit";

/** How wind moves sand, and the cross-section of a dune. */
export default function AeolianDiagram() {
  const t = useT();
  return (
    <DiagramFigure
      title={t("How wind moves sand and builds a dune")}
      caption={t(
        "Wind lifts fine dust high into the air (suspension), bounces sand grains along in short hops (saltation) and rolls bigger grains along the ground (creep). On a dune, grains hop up the gentle windward slope, pass the crest and slide down the steep slip face, so the whole dune slowly moves downwind.",
      )}
    >
      <rect width={480} height={300} fill={C.sky} />
      <path
        d="M0,240 L160,240 C220,236 280,180 330,150 L350,148 C370,180 390,220 410,240 L480,240 L480,300 L0,300 Z"
        fill={C.rockLight}
      />
      <path d="M350,148 C370,180 390,220 410,240" fill="none" stroke={C.rockDark} strokeWidth={2} />
      {/* Wind */}
      <Arrow from={[20, 30]} to={[150, 30]} color={C.ink} width={3} />
      <Label x={20} y={20} text={t("Wind")} size={13} weight={700} />
      {/* Suspension */}
      {[60, 90, 120, 150, 180, 210].map((x, i) => (
        <circle key={x} cx={x} cy={80 + (i % 2) * 14} r={1.8} fill={C.soil} />
      ))}
      <Label x={230} y={84} text={t("Suspension: fine dust carried high")} size={11} max={24} />
      {/* Saltation */}
      <path
        d="M30,240 Q50,200 70,240 Q90,204 110,240 Q130,206 150,240"
        fill="none"
        stroke={C.soil}
        strokeWidth={1.5}
        strokeDasharray="3 3"
      />
      <circle cx={150} cy={238} r={3} fill={C.soilDark} />
      <Label x={40} y={186} text={t("Saltation: grains hop")} size={11} max={14} />
      {/* Creep */}
      <circle cx={60} cy={268} r={6} fill={C.rockDark} />
      <circle cx={84} cy={268} r={6} fill={C.rockDark} />
      <Label x={100} y={272} text={t("Creep: large grains roll")} size={11} />
      <Arrow from={[230, 220]} to={[320, 162]} color={C.warm} width={2.5} />
      <Arrow from={[352, 162]} to={[396, 228]} color={C.warm} width={2.5} />
      <Label x={190} y={180} text={t("Gentle windward slope")} size={11} max={12} />
      <Label x={340} y={136} anchor="middle" text={t("Crest")} size={11} />
      <Label x={410} y={196} text={t("Steep slip face (about 34°)")} size={11} max={14} />
      <Arrow from={[300, 280]} to={[400, 280]} color={C.muted} width={2} dashed />
      <Label x={290} y={284} anchor="end" text={t("Dune moves downwind")} size={11} />
    </DiagramFigure>
  );
}
