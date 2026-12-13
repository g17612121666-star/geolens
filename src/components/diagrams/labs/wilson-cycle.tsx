import { useT } from "@/lib/i18n";
import { C, DiagramFigure, Label, PanelGaps } from "../kit";

/** Four stages of the Wilson cycle: rift, young ocean, subduction and collision. */
export default function WilsonCycleDiagram() {
  const t = useT();
  const W = 240;
  const H = 150;
  const cont = C.crust;
  const ocean = C.stoneDark;
  return (
    <DiagramFigure
      title={t("The Wilson cycle: oceans open and close")}
      caption={t(
        "A continent can split apart along a rift, and the gap floods to become a new ocean that widens by seafloor spreading. Later the old, cold ocean crust sinks back into the mantle at a subduction zone, so the ocean narrows. When the continents on either side collide, the ocean is gone and a mountain belt rises. The Atlantic is opening today, while the Himalayas formed where an ocean closed.",
      )}
    >
      <rect width={480} height={300} fill={C.paper} />
      {/* 1 Rift */}
      <g>
        <rect width={W} height={H} fill={C.sky} />
        <rect y={110} width={W} height={40} fill={C.mantle} />
        <path d="M10,80 L104,80 L114,96 L126,96 L136,80 L230,80 L230,110 L10,110 Z" fill={cont} />
        <path d="M116,110 L120,96 L124,110 Z" fill={C.magma} />
        <Label
          x={10}
          y={22}
          text={t("1. A continent splits along a rift")}
          size={11}
          max={30}
          weight={700}
        />
      </g>
      {/* 2 Young ocean */}
      <g transform={`translate(${W} 0)`}>
        <rect width={W} height={H} fill={C.sky} />
        <rect y={110} width={W} height={40} fill={C.mantle} />
        <rect x={70} y={84} width={100} height={12} fill={C.water} />
        <path d="M10,80 L70,80 L70,110 L10,110 Z M170,80 L230,80 L230,110 L170,110 Z" fill={cont} />
        <rect x={70} y={96} width={100} height={10} fill={ocean} />
        <rect x={117} y={96} width={6} height={14} fill={C.magma} />
        <Label x={10} y={22} text={t("2. A new ocean widens")} size={11} max={30} weight={700} />
      </g>
      {/* 3 Subduction */}
      <g transform={`translate(0 ${H})`}>
        <rect width={W} height={H} fill={C.sky} />
        <rect y={110} width={W} height={40} fill={C.mantle} />
        <rect x={50} y={84} width={110} height={12} fill={C.water} />
        <path d="M10,80 L50,80 L50,110 L10,110 Z" fill={cont} />
        <path d="M50,96 L160,96 L190,140 L178,146 L150,106 L50,106 Z" fill={ocean} />
        <path d="M160,76 L230,76 L230,110 L170,110 Z" fill={cont} />
        <path d="M186,76 l8,-14 l8,14 Z" fill={C.magma} />
        <Label
          x={10}
          y={22}
          text={t("3. Ocean crust sinks: the ocean closes")}
          size={11}
          max={30}
          weight={700}
        />
      </g>
      {/* 4 Collision */}
      <g transform={`translate(${W} ${H})`}>
        <rect width={W} height={H} fill={C.sky} />
        <rect y={110} width={W} height={40} fill={C.mantle} />
        <path
          d="M10,80 L90,80 C104,50 118,40 130,46 C140,52 150,70 230,80 L230,110 C160,130 120,140 100,124 L10,110 Z"
          fill={cont}
        />
        <Label
          x={10}
          y={22}
          text={t("4. Continents collide: mountains rise")}
          size={11}
          max={30}
          weight={700}
        />
      </g>
      <PanelGaps at={[240]} />
      <line x1={0} x2={480} y1={150} y2={150} stroke={C.paper} strokeWidth={6} />
    </DiagramFigure>
  );
}
