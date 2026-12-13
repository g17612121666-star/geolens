import { useT } from "@/lib/i18n";
import { Arrow, C, DiagramFigure, Label } from "../kit";

/** A tsunami: seafloor uplift lifts the water, the wave races across deep ocean and grows near shore. */
export default function TsunamiDiagram() {
  const t = useT();
  return (
    <DiagramFigure
      title={t("How a tsunami forms and grows")}
      caption={t(
        "When an undersea earthquake suddenly lifts or drops the seafloor, the whole column of water above it moves too. In deep ocean the wave can travel as fast as a jet plane yet be less than a meter high. As the water gets shallower near the coast, the wave slows down and piles up into a wall of water. The sea often draws back first, which is a warning to move to high ground.",
      )}
    >
      <rect width={480} height={300} fill={C.sky} />
      {/* Water surface with waves */}
      <path
        d="M0,100 C30,100 40,92 60,92 C80,92 90,100 120,100 L300,100 C320,100 330,96 340,96 C350,96 356,100 370,100 L380,108 C400,108 404,60 416,58 C428,58 430,104 440,104 L480,104 L480,300 L0,300 Z"
        fill={C.water}
      />
      {/* Seafloor */}
      <path
        d="M0,280 L50,280 L60,264 L110,264 L120,280 C260,280 320,260 400,200 C430,170 450,120 480,104 L480,300 L0,300 Z"
        fill={C.rock}
      />
      <line x1={88} y1={300} x2={56} y2={262} stroke={C.ink} strokeWidth={2.5} />
      <Arrow from={[85, 276]} to={[85, 252]} color={C.warm} width={2.5} head={8} />
      <Arrow from={[150, 80]} to={[300, 80]} color={C.ink} width={2.5} />
      <Label
        x={20}
        y={30}
        text={t("1. Seafloor lifts and pushes the water up")}
        size={11}
        max={20}
      />
      <Label x={160} y={66} text={t("2. Deep ocean: fast and low")} size={11} max={30} />
      <Label
        x={470}
        y={30}
        anchor="end"
        text={t("3. Shallow water: slows and grows tall")}
        size={11}
        max={20}
      />
      <Label
        x={22}
        y={200}
        text={t("Fault moves under the sea")}
        size={11}
        max={14}
        color="#ffffff"
        halo={false}
        to={[72, 270]}
      />
      <Label
        x={250}
        y={200}
        anchor="middle"
        text={t("Deep ocean: about 4,000 m")}
        size={11}
        color="#ffffff"
        halo={false}
      />
      <Label x={440} y={252} anchor="end" text={t("Coast")} size={11} weight={700} />
    </DiagramFigure>
  );
}
