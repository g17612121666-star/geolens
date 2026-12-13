import { useT } from "@/lib/i18n";
import { Arrow, C, DiagramFigure, Label } from "../kit";

/** The North Atlantic gyre: winds drive a clockwise loop of warm and cold currents. */
export default function OceanCurrentsDiagram() {
  const t = useT();
  return (
    <DiagramFigure
      title={t("The North Atlantic gyre")}
      caption={t(
        "Trade winds push surface water west near the equator and the westerlies push it east farther north, so the North Atlantic turns clockwise. The Gulf Stream carries warm water north along the US East Coast and on toward Europe; the cold Canary Current returns south along Africa. This heat transport helps keep western Europe mild.",
      )}
    >
      <rect width={480} height={300} fill={C.sea} />
      {/* North America */}
      <path
        d="M0,0 L150,0 C140,40 120,70 118,100 C116,130 96,160 70,190 C60,206 66,230 80,250 L0,262 Z"
        fill={C.land}
      />
      {/* Europe and Africa */}
      <path
        d="M480,0 L380,0 C372,30 360,60 368,90 C352,110 340,140 352,170 C356,200 372,240 390,300 L480,300 Z"
        fill={C.land}
      />
      {/* Gyre */}
      <Arrow from={[340, 236]} to={[120, 236]} color={C.warm} width={5} bend={6} />
      <Arrow from={[96, 214]} to={[136, 110]} color={C.warm} width={6} bend={-14} />
      <Arrow from={[150, 90]} to={[344, 60]} color={C.warm} width={5} bend={-12} />
      <Arrow from={[350, 100]} to={[350, 214]} color={C.cool} width={5} bend={-10} />
      {/* Winds */}
      <Arrow from={[300, 286]} to={[190, 286]} color={C.ink} width={2} head={8} dashed />
      <Arrow from={[180, 18]} to={[300, 18]} color={C.ink} width={2} head={8} dashed />
      <Label
        x={130}
        y={168}
        text={t("Gulf Stream (warm)")}
        size={13}
        max={10}
        weight={700}
        color={C.warm}
      />
      <Label
        x={250}
        y={56}
        anchor="middle"
        text={t("North Atlantic Drift (warm)")}
        size={12}
        max={30}
        color={C.warm}
      />
      <Label
        x={344}
        y={160}
        anchor="end"
        text={t("Canary Current (cold)")}
        size={12}
        max={10}
        weight={700}
        color={C.cool}
      />
      <Label
        x={230}
        y={226}
        anchor="middle"
        text={t("North Equatorial Current")}
        size={12}
        max={30}
      />
      <Label x={310} y={30} text={t("Westerlies")} size={11} />
      <Label x={180} y={280} anchor="end" text={t("Trade winds")} size={11} />
      <Label x={10} y={40} text={t("North America")} size={12} max={10} />
      <Label x={470} y={40} anchor="end" text={t("Europe")} size={12} />
      <Label x={470} y={240} anchor="end" text={t("Africa")} size={12} />
      <Label x={240} y={150} anchor="middle" text={t("Clockwise gyre")} size={13} color={C.muted} />
    </DiagramFigure>
  );
}
