import { useT } from "@/lib/i18n";
import { Arrow, C, Cloud, DiagramFigure, Label, Rain, Sun, Tree } from "../kit";

/** Stores and flows of the water cycle. */
export default function WaterCycleDiagram() {
  const t = useT();
  return (
    <DiagramFigure
      title={t("The water cycle")}
      caption={t(
        "The Sun evaporates water from the ocean and land, and plants give off water through their leaves (transpiration). Rising vapor cools and condenses into clouds, which drop precipitation. Water then runs off the surface into rivers or soaks into the ground and flows slowly as groundwater back toward the sea.",
      )}
    >
      <rect width={480} height={300} fill={C.sky} />
      <Sun x={40} y={36} r={16} />
      <path d="M0,230 L170,230 L170,300 L0,300 Z" fill={C.water} />
      <path
        d="M170,230 C220,226 260,180 320,110 C350,80 370,70 400,60 L480,56 L480,300 L170,300 Z"
        fill={C.rock}
      />
      <path
        d="M170,230 C220,226 260,180 320,110 C350,80 370,70 400,60 L480,56 L480,64 L400,68 C372,78 352,90 324,118 C264,188 222,236 170,238 Z"
        fill={C.grass}
      />
      <path d="M440,60 L460,52 L480,50 L480,58 L450,63 Z" fill="#ffffff" stroke={C.iceEdge} />
      {/* Groundwater zone */}
      <path
        d="M170,268 C240,262 340,230 480,220 L480,300 L170,300 Z"
        fill={C.waterLight}
        opacity={0.7}
      />
      <Cloud x={150} y={56} s={1.2} />
      <Cloud x={300} y={40} s={1} />
      <Rain x={300} y={56} w={50} n={6} />
      {[250, 274].map((x) => (
        <Tree key={x} x={x} y={190 - (x - 250) * 1.1} s={1.2} />
      ))}
      <Arrow from={[90, 222]} to={[120, 90]} color={C.warm} width={3} dashed />
      <Arrow from={[262, 150]} to={[274, 90]} color={C.leaf} width={2.5} dashed />
      <Arrow from={[200, 56]} to={[262, 44]} color={C.muted} width={2.5} />
      <Arrow from={[350, 104]} to={[210, 224]} color={C.water} width={3} bend={10} />
      <Arrow from={[300, 196]} to={[300, 240]} color={C.cool} width={2.5} />
      <Arrow from={[400, 260]} to={[190, 280]} color={C.cool} width={3} />
      <Label x={20} y={140} text={t("Evaporation")} size={12} color={C.warm} />
      <Label x={186} y={130} text={t("Transpiration")} size={11} color={C.leaf} />
      <Label x={230} y={20} anchor="middle" text={t("Condensation: clouds")} size={12} max={30} />
      <Label x={352} y={54} text={t("Precipitation")} size={12} color={C.cool} />
      <Label x={330} y={168} text={t("Surface runoff")} size={12} />
      <Label x={310} y={238} text={t("Infiltration")} size={12} />
      <Label x={400} y={292} anchor="middle" text={t("Groundwater flow")} size={12} />
      <Label
        x={60}
        y={274}
        anchor="middle"
        text={t("Ocean")}
        size={13}
        color="#ffffff"
        halo={false}
        weight={700}
      />
      <Label x={470} y={36} anchor="end" text={t("Snow and ice")} size={11} />
    </DiagramFigure>
  );
}
