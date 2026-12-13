import { useT } from "@/lib/i18n";
import { C, DiagramFigure, Label, LitBody, Sun } from "../kit";

/** Solar and lunar eclipses: who is in whose shadow. */
export default function EclipsesDiagram() {
  const t = useT();
  return (
    <DiagramFigure
      title={t("Solar and lunar eclipses")}
      caption={t(
        "An eclipse needs the Sun, Earth and Moon in a straight line. In a solar eclipse the Moon's shadow falls on Earth: people in the dark umbra see a total eclipse, people in the wider penumbra a partial one. In a lunar eclipse the full Moon passes into Earth's shadow.",
      )}
      height={310}
    >
      <rect width={480} height={310} fill={C.space} />
      <Label
        x={10}
        y={22}
        text={t("Solar eclipse: the Moon blocks the Sun")}
        color="#ffffff"
        halo={false}
        weight={700}
        size={14}
        max={60}
      />
      <Sun x={34} y={86} r={28} />
      {/* Penumbra and umbra from the Moon toward Earth */}
      <path d="M250,79 L420,52 L420,120 L250,93 Z" fill="#8a93a3" opacity={0.35} />
      <path d="M250,79 L404,86 L250,93 Z" fill="#0b0f18" opacity={0.9} />
      <LitBody x={250} y={86} r={7} toward={180} lit="#f1ead2" dark="#3a4252" edge="#8a93a3" />
      <LitBody x={440} y={86} r={34} toward={180} />
      <Label
        x={250}
        y={124}
        anchor="middle"
        text={t("Moon")}
        color="#ffffff"
        halo={false}
        size={12}
      />
      <Label
        x={330}
        y={48}
        anchor="middle"
        text={t("Penumbra: partial eclipse")}
        color="#dfe7f2"
        halo={false}
        size={12}
        max={30}
      />
      <Label
        x={330}
        y={140}
        anchor="middle"
        text={t("Umbra: total eclipse")}
        color="#dfe7f2"
        halo={false}
        size={12}
        max={30}
      />
      <line x1={330} y1={130} x2={360} y2={88} stroke="#dfe7f2" strokeWidth={1} />
      <Label
        x={440}
        y={140}
        anchor="middle"
        text={t("Earth")}
        color="#ffffff"
        halo={false}
        size={12}
      />
      <line x1={0} y1={160} x2={480} y2={160} stroke="#4b566a" />
      <Label
        x={10}
        y={184}
        text={t("Lunar eclipse: Earth's shadow covers the Moon")}
        color="#ffffff"
        halo={false}
        weight={700}
        size={14}
        max={60}
      />
      <Sun x={34} y={248} r={28} />
      <path d="M210,214 L440,224 L440,272 L210,282 Z" fill="#8a93a3" opacity={0.3} />
      <path d="M210,214 L460,248 L210,282 Z" fill="#0b0f18" opacity={0.9} />
      <LitBody x={210} y={248} r={34} toward={180} />
      <circle cx={400} cy={248} r={9} fill="#9a4a32" stroke="#c26a4c" />
      <Label
        x={210}
        y={300}
        anchor="middle"
        text={t("Earth")}
        color="#ffffff"
        halo={false}
        size={12}
      />
      <Label
        x={400}
        y={286}
        anchor="middle"
        text={t("Full Moon turns red-brown in the umbra")}
        color="#dfe7f2"
        halo={false}
        size={12}
        max={24}
      />
    </DiagramFigure>
  );
}
