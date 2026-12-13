import { useT } from "@/lib/i18n";
import { Arrow, C, DiagramFigure, Label } from "../kit";

/** Cross-section through a hurricane: eye, eyewall, rainbands and the warm ocean below. */
export default function TropicalCycloneDiagram() {
  const t = useT();
  const cx = 240;
  const tower = (x: number, h: number, w: number) => (
    <path
      d={`M${x - w},250 C${x - w},${250 - h} ${x + w},${250 - h} ${x + w},250 Z`}
      fill={C.cloud}
      stroke={C.cloudEdge}
    />
  );
  return (
    <DiagramFigure
      title={t("Inside a hurricane")}
      caption={t(
        "Warm ocean water, usually above about 26.5 °C, evaporates and feeds the storm. Moist air spirals in near the surface, rises in the eyewall, where winds and rain are strongest, and flows out at the top. In the eye, air sinks, so it is calm and often clear. Spiral rainbands bring bursts of heavy rain farther out.",
      )}
    >
      <rect width={480} height={300} fill={C.sky} />
      <path
        d="M30,60 C120,40 360,40 450,60 L450,72 C360,56 120,56 30,72 Z"
        fill={C.cloud}
        stroke={C.cloudEdge}
      />
      {tower(cx - 50, 190, 30)}
      {tower(cx + 50, 190, 30)}
      {tower(cx - 130, 110, 22)}
      {tower(cx + 130, 110, 22)}
      {tower(cx - 190, 70, 16)}
      {tower(cx + 190, 70, 16)}
      <rect y={250} width={480} height={50} fill={C.water} />
      <Arrow from={[cx, 136]} to={[cx, 230]} color={C.cool} width={3} />
      <Arrow from={[30, 244]} to={[cx - 84, 244]} color={C.warm} width={3} />
      <Arrow from={[450, 244]} to={[cx + 84, 244]} color={C.warm} width={3} />
      <Arrow from={[cx - 50, 230]} to={[cx - 50, 80]} color={C.warm} width={3} />
      <Arrow from={[cx + 50, 230]} to={[cx + 50, 80]} color={C.warm} width={3} />
      <Arrow from={[cx - 70, 50]} to={[60, 40]} color={C.muted} width={2.5} />
      <Arrow from={[cx + 70, 50]} to={[420, 40]} color={C.muted} width={2.5} />
      <Label x={cx} y={24} anchor="middle" text={t("Outflow at the top")} size={13} />
      <Label x={cx} y={104} anchor="middle" text={t("Eye: sinking air, calm")} size={11} max={17} />
      <Label
        x={380}
        y={112}
        text={t("Eyewall: strongest winds")}
        size={12}
        max={12}
        to={[cx + 70, 140]}
      />
      <Label x={60} y={150} anchor="middle" text={t("Rainbands")} size={12} to={[cx - 130, 180]} />
      <Label
        x={cx}
        y={280}
        anchor="middle"
        text={t("Warm ocean, above about 26.5 °C")}
        size={13}
        color="#ffffff"
        halo={false}
        max={40}
      />
      <Label x={20} y={236} text={t("Moist air spirals in")} size={11} max={30} />
    </DiagramFigure>
  );
}
