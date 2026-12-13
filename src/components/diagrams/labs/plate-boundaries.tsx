import { useT } from "@/lib/i18n";
import { Arrow, C, DiagramFigure, Label, PanelGaps } from "../kit";

/** Divergent, convergent and transform boundaries side by side. */
export default function PlateBoundariesDiagram() {
  const t = useT();
  return (
    <DiagramFigure
      title={t("Three kinds of plate boundary")}
      caption={t(
        "At a divergent boundary plates move apart and magma rises to make new crust. At a convergent boundary the denser oceanic plate sinks under the other, forming a trench and a line of volcanoes. At a transform boundary plates slide past each other, causing earthquakes but no volcanoes.",
      )}
    >
      <rect width={480} height={300} fill={C.sky} />
      <Label x={80} y={24} anchor="middle" text={t("Divergent")} weight={700} />
      <Label x={240} y={24} anchor="middle" text={t("Convergent")} weight={700} />
      <Label x={400} y={24} anchor="middle" text={t("Transform")} weight={700} />
      {/* Divergent: mid-ocean ridge */}
      <rect x={0} y={100} width={160} height={40} fill={C.sea} />
      <path d="M0,140 L60,130 L76,112 L84,112 L100,130 L160,140 L160,180 L0,180 Z" fill={C.crust} />
      <rect x={0} y={180} width={160} height={100} fill={C.mantle} />
      <path d="M70,280 C70,220 74,170 78,118 L82,118 C86,170 90,220 90,280 Z" fill={C.magma} />
      <Arrow from={[52, 158]} to={[12, 158]} color={C.ink} width={2.5} />
      <Arrow from={[108, 158]} to={[148, 158]} color={C.ink} width={2.5} />
      <Arrow from={[30, 250]} to={[66, 210]} color={C.ink} width={1.5} head={7} bend={10} />
      <Label
        x={80}
        y={70}
        anchor="middle"
        text={t("Ridge: new crust")}
        size={13}
        max={16}
        to={[80, 110]}
      />
      <Label x={80} y={296} anchor="middle" text={t("Magma rises")} size={13} />
      {/* Convergent: ocean plate sinks under a continent */}
      <rect x={160} y={100} width={80} height={36} fill={C.sea} />
      <rect x={160} y={136} width={160} height={144} fill={C.mantle} />
      <path d="M160,130 L226,134 L310,214 L298,232 L216,152 L160,150 Z" fill={C.crust} />
      <path
        d="M232,136 L248,98 L266,96 L280,64 L294,96 L320,98 L320,168 L264,168 Z"
        fill={C.rock}
      />
      <path d="M282,70 C284,110 288,160 292,198" fill="none" stroke={C.magma} strokeWidth={4} />
      <Arrow from={[176, 140]} to={[212, 142]} color={C.ink} width={2.5} />
      <Label x={196} y={84} anchor="middle" text={t("Trench")} size={13} to={[226, 134]} />
      <Label x={290} y={52} anchor="middle" text={t("Volcanoes")} size={13} />
      <Label
        x={200}
        y={262}
        anchor="middle"
        text={t("Oceanic plate sinks (subduction)")}
        max={18}
        size={13}
        to={[262, 190]}
      />
      {/* Transform, seen from above */}
      <rect x={330} y={70} width={140} height={170} fill={C.land} stroke={C.leaf} />
      <path d="M400,64 L400,246" stroke={C.warm} strokeWidth={2.5} />
      <Arrow from={[365, 210]} to={[365, 110]} color={C.ink} width={2.5} />
      <Arrow from={[435, 110]} to={[435, 210]} color={C.ink} width={2.5} />
      {[100, 150, 200].map((y) => (
        <path key={y} d={`M396,${y} l4,-6 l4,6 l-4,6 z`} fill={C.warm} />
      ))}
      <Label
        x={400}
        y={266}
        anchor="middle"
        text={t("Seen from above: earthquakes, no volcanoes")}
        max={22}
        size={12}
      />
      <PanelGaps at={[160, 320]} />
    </DiagramFigure>
  );
}
