import { useT } from "@/lib/i18n";
import { Arrow, C, DiagramFigure, Label } from "../kit";

/** A north–south section of the Atlantic: warm water north at the top, cold water south at depth. */
export default function ThermohalineDiagram() {
  const t = useT();
  return (
    <DiagramFigure
      title={t("How the thermohaline circulation starts")}
      caption={t(
        "Warm surface water flows north and gives its heat to the air. Near Greenland it becomes cold, and when sea ice forms it leaves salt behind, so the water becomes saltier. Cold, salty water is dense, so it sinks and spreads south along the ocean floor. Over centuries it rises again elsewhere, completing the loop.",
      )}
    >
      <rect width={480} height={60} fill={C.sky} />
      <rect y={60} width={480} height={240} fill="#6f9fd1" />
      <rect y={60} width={480} height={60} fill="#9cc3ec" />
      {/* Sea ice near the pole */}
      <path d="M390,54 L470,54 L470,66 L390,66 Z" fill="#ffffff" stroke={C.iceEdge} />
      <rect x={470} y={20} width={10} height={280} fill={C.land} />
      <path d="M0,280 C120,270 300,276 470,262 L470,300 L0,300 Z" fill={C.rock} />
      <Arrow from={[40, 84]} to={[380, 84]} color={C.warm} width={5} />
      <Arrow from={[420, 90]} to={[420, 210]} color={C.cool} width={5} />
      <Arrow from={[400, 236]} to={[80, 236]} color={C.cool} width={5} />
      <Arrow from={[50, 220]} to={[50, 110]} color={C.muted} width={3} dashed />
      <Label x={40} y={46} text={t("South")} size={12} weight={700} />
      <Label x={460} y={44} anchor="end" text={t("North: near Greenland")} size={12} weight={700} />
      <Label
        x={200}
        y={110}
        anchor="middle"
        text={t("Warm surface water flows north")}
        size={13}
        max={40}
      />
      <Label
        x={406}
        y={140}
        anchor="end"
        text={t("Cools and gets saltier: dense water sinks")}
        size={12}
        max={16}
      />
      <Label
        x={240}
        y={262}
        anchor="middle"
        text={t("Cold, deep water flows south")}
        size={13}
        color="#ffffff"
        halo={false}
      />
      <Label
        x={64}
        y={170}
        text={t("Rises slowly elsewhere")}
        size={12}
        max={12}
        color="#ffffff"
        halo={false}
      />
      <Label x={430} y={30} anchor="end" text={t("Sea ice")} size={11} />
    </DiagramFigure>
  );
}
