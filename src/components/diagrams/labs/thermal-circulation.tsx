import { useT } from "@/lib/i18n";
import { Arrow, C, DiagramFigure, Label, Sun } from "../kit";

/** A daytime sea breeze: warm land, cooler sea, and the loop of air between them. */
export default function ThermalCirculationDiagram() {
  const t = useT();
  return (
    <DiagramFigure
      title={t("A sea breeze on a sunny afternoon")}
      caption={t(
        "Land heats up faster than water. Air over the warm land expands and rises, leaving lower pressure at the surface; cooler, denser air over the sea sinks, giving higher pressure. Surface air flows from high to low pressure, so a cool breeze blows in from the sea. At night the loop reverses as a land breeze.",
      )}
    >
      <rect width={480} height={300} fill={C.sky} />
      <Sun x={430} y={40} r={16} />
      <rect y={236} width={240} height={64} fill={C.sea} />
      <path d="M240,236 L240,226 L480,222 L480,300 L240,300 Z" fill={C.rock} />
      <path d="M240,226 L480,222" stroke={C.leaf} strokeWidth={4} />
      {/* The loop */}
      <Arrow from={[150, 214]} to={[330, 210]} color={C.cool} width={5} head={14} />
      <Arrow from={[360, 196]} to={[360, 80]} color={C.warm} width={5} head={14} />
      <Arrow from={[330, 66]} to={[150, 66]} color={C.muted} width={4} head={12} />
      <Arrow from={[120, 80]} to={[120, 196]} color={C.cool} width={5} head={14} />
      <Label
        x={360}
        y={260}
        anchor="middle"
        text={t("Land heats quickly")}
        size={13}
        weight={700}
      />
      <Label x={120} y={270} anchor="middle" text={t("Sea stays cooler")} size={13} weight={700} />
      <Label x={378} y={140} text={t("Warm air rises")} size={13} max={10} color={C.warm} />
      <Label
        x={104}
        y={140}
        anchor="end"
        text={t("Cool air sinks")}
        size={13}
        max={8}
        color={C.cool}
      />
      <Label
        x={240}
        y={196}
        anchor="middle"
        text={t("Sea breeze")}
        size={14}
        weight={700}
        color={C.cool}
      />
      <Label x={360} y={244} anchor="middle" text={t("Low pressure")} size={12} max={20} />
      <Label x={120} y={252} anchor="middle" text={t("High pressure")} size={12} max={20} />
      <Label
        x={240}
        y={52}
        anchor="middle"
        text={t("Return flow aloft")}
        size={12}
        max={30}
        color={C.muted}
      />
    </DiagramFigure>
  );
}
