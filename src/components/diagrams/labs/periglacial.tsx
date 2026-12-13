import { useT } from "@/lib/i18n";
import { C, DiagramFigure, Label } from "../kit";

/** Permafrost, the active layer and an ice wedge in cross-section. */
export default function PeriglacialDiagram() {
  const t = useT();
  return (
    <DiagramFigure
      title={t("Permafrost and an ice wedge")}
      caption={t(
        "Permafrost is ground that stays at or below 0 °C for at least two years in a row. Only the top part, the active layer, thaws each summer. In winter, intense cold makes the frozen ground shrink and crack. Meltwater fills the crack in spring and freezes, and as this repeats year after year, a wedge of ice grows downward.",
      )}
    >
      <rect width={480} height={300} fill={C.sky} />
      {/* Active layer */}
      <rect y={90} width={480} height={50} fill={C.soil} />
      <path d="M0,86 L480,86 L480,92 L0,92 Z" fill={C.grass} />
      {/* Permafrost */}
      <rect y={140} width={480} height={160} fill="#8d9aa6" />
      {[160, 190, 220, 250, 280].map((y) => (
        <line
          key={y}
          x1={0}
          x2={480}
          y1={y}
          y2={y}
          stroke="#a7b3bd"
          strokeWidth={1}
          strokeDasharray="2 6"
        />
      ))}
      <line
        x1={0}
        x2={480}
        y1={140}
        y2={140}
        stroke={C.ink}
        strokeWidth={1.5}
        strokeDasharray="8 5"
      />
      {/* Ice wedge, with ground pushed up on each side */}
      <path
        d="M210,90 L270,90 L246,250 L234,250 Z"
        fill={C.ice}
        stroke={C.iceEdge}
        strokeWidth={2}
      />
      {[230, 236, 242, 248].map((x) => (
        <line key={x} x1={x} y1={96} x2={240} y2={240} stroke={C.iceEdge} strokeWidth={1} />
      ))}
      <path d="M170,86 C190,78 204,80 210,90 L210,92 L170,92 Z" fill={C.grass} />
      <path d="M270,90 C276,80 290,78 310,86 L310,92 L270,92 Z" fill={C.grass} />
      <Label
        x={20}
        y={112}
        text={t("Active layer: thaws each summer")}
        size={12}
        color="#ffffff"
        halo={false}
        weight={700}
        max={20}
      />
      <Label
        x={20}
        y={210}
        text={t("Permafrost: frozen all year")}
        size={13}
        color="#ffffff"
        halo={false}
        weight={700}
        max={16}
      />
      <Label
        x={330}
        y={200}
        text={t("Ice wedge grows a little each year")}
        size={12}
        max={18}
        to={[250, 190]}
      />
      <Label
        x={330}
        y={60}
        text={t("Raised ground on each side")}
        size={11}
        max={16}
        to={[296, 84]}
      />
      <Label
        x={470}
        y={156}
        anchor="end"
        text={t("0 °C at the base of the active layer")}
        size={11}
        max={40}
      />
      <Label x={20} y={40} text={t("Arctic tundra in summer")} size={12} color={C.muted} />
    </DiagramFigure>
  );
}
