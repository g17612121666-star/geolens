import { useT } from "@/lib/i18n";
import { C, DiagramFigure, Label, LitBody, Sun } from "../kit";

/** Earth at the two solstices, its axis tilted the same way all year. */
export default function SeasonsDiagram() {
  const t = useT();
  const tilt = 23.5;
  const axis = (x: number, y: number, r: number) => {
    const a = (tilt * Math.PI) / 180;
    const dx = Math.sin(a) * (r + 16);
    const dy = Math.cos(a) * (r + 16);
    return <line x1={x - dx} y1={y + dy} x2={x + dx} y2={y - dy} stroke={C.ink} strokeWidth={2} />;
  };
  const equator = (x: number, y: number, r: number) => (
    <line
      x1={x - r}
      y1={y}
      x2={x + r}
      y2={y}
      stroke="#f6f0d8"
      strokeWidth={1.2}
      transform={`rotate(${tilt} ${x} ${y})`}
    />
  );
  return (
    <DiagramFigure
      title={t("Why we have seasons")}
      caption={t(
        "Earth's axis is tilted 23.5° and keeps pointing the same way as Earth orbits. In June the Northern Hemisphere leans toward the Sun, so the Sun is higher and days are longer there; in December it leans away. Distance from the Sun is not the cause: Earth is closest to the Sun in early January.",
      )}
    >
      <rect width={480} height={300} fill={C.space} />
      <ellipse
        cx={240}
        cy={160}
        rx={150}
        ry={60}
        fill="none"
        stroke="#6c7a91"
        strokeWidth={1.4}
        strokeDasharray="5 5"
      />
      <Sun x={240} y={160} r={26} />
      {/* June: Earth to the left of the Sun, light from the right */}
      <LitBody x={90} y={160} r={30} toward={0} />
      {equator(90, 160, 30)}
      {axis(90, 160, 30)}
      {/* December: Earth to the right, light from the left */}
      <LitBody x={390} y={160} r={30} toward={180} />
      {equator(390, 160, 30)}
      {axis(390, 160, 30)}
      <Label
        x={90}
        y={44}
        anchor="middle"
        text={t("June solstice")}
        weight={700}
        color="#ffffff"
        halo={false}
      />
      <Label
        x={90}
        y={236}
        anchor="middle"
        text={t("North leans toward the Sun: northern summer")}
        max={16}
        size={13}
        color="#dfe7f2"
        halo={false}
      />
      <Label
        x={390}
        y={44}
        anchor="middle"
        text={t("December solstice")}
        weight={700}
        color="#ffffff"
        halo={false}
      />
      <Label
        x={390}
        y={236}
        anchor="middle"
        text={t("North leans away: northern winter")}
        max={16}
        size={13}
        color="#dfe7f2"
        halo={false}
      />
      <Label
        x={240}
        y={82}
        anchor="middle"
        text={t("Axis tilted 23.5°, always pointing toward Polaris")}
        max={26}
        size={13}
        color="#dfe7f2"
        halo={false}
      />
      <Label
        x={240}
        y={286}
        anchor="middle"
        text={t("Sizes and distances not to scale")}
        size={12}
        max={40}
        color="#9fb0c6"
        halo={false}
      />
    </DiagramFigure>
  );
}
