import { useT } from "@/lib/i18n";
import { C, DiagramFigure, Label } from "../kit";

/** A composite volcano in cross-section. */
export default function VolcanoesDiagram() {
  const t = useT();
  return (
    <DiagramFigure
      title={t("Inside a composite volcano")}
      caption={t(
        "Magma collects in a magma chamber below the volcano and rises through the main vent when it erupts. A composite volcano, or stratovolcano, is built of alternating layers of ash and hardened lava, which give it steep sides. Some magma escapes through side vents. Gas-rich, sticky magma makes explosive eruptions with ash clouds.",
      )}
    >
      <rect width={480} height={300} fill={C.sky} />
      {/* Ash cloud */}
      <path
        d="M210,40 C190,30 196,6 220,10 C230,-4 256,-2 262,12 C286,6 296,30 278,40 C266,52 226,52 210,40 Z"
        fill="#8f949b"
      />
      {/* Layers */}
      {[0, 1, 2, 3, 4].map((i) => {
        const k = 1 - i * 0.16;
        return (
          <path
            key={i}
            d={`M${240 - 200 * k},230 L${232 - 4 * k},${66 + (1 - k) * 160} L${248 + 4 * k},${66 + (1 - k) * 160} L${240 + 200 * k},230 Z`}
            fill={i % 2 === 0 ? C.stoneDark : "#b3a48f"}
          />
        );
      })}
      <rect y={230} width={480} height={70} fill={C.crust} />
      <ellipse cx={240} cy={272} rx={80} ry={22} fill={C.magma} />
      <path d="M234,252 L234,62 L246,62 L246,252 Z" fill={C.magma} />
      <path d="M244,170 L310,140 L314,148 L246,180 Z" fill={C.magma} />
      <path
        d="M312,140 C340,150 360,180 380,214"
        stroke={C.magma}
        strokeWidth={6}
        fill="none"
        strokeLinecap="round"
      />
      <Label x={300} y={30} text={t("Ash cloud")} size={12} />
      <Label x={110} y={60} text={t("Crater")} size={12} to={[234, 66]} />
      <Label x={20} y={110} text={t("Main vent")} size={12} to={[234, 140]} />
      <Label x={380} y={100} text={t("Side vent")} size={12} to={[314, 144]} />
      <Label x={470} y={200} anchor="end" text={t("Lava flow")} size={12} to={[376, 208]} />
      <Label x={20} y={164} text={t("Layers of ash and lava")} size={12} max={12} to={[104, 210]} />
      <Label
        x={340}
        y={280}
        text={t("Magma chamber")}
        size={12}
        color="#ffffff"
        halo={false}
        weight={700}
      />
    </DiagramFigure>
  );
}
