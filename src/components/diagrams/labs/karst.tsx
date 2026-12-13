import { useT } from "@/lib/i18n";
import { C, DiagramFigure, Label, Rain } from "../kit";

/** Limestone dissolved along joints: pavement, a sinkhole, a cave and its formations. */
export default function KarstDiagram() {
  const t = useT();
  const joints = [40, 80, 120, 300, 350, 400, 450];
  return (
    <DiagramFigure
      title={t("Limestone landforms above and below ground")}
      caption={t(
        "Rainwater takes up carbon dioxide and becomes a weak acid that dissolves limestone. It widens joints into grykes, opens sinkholes and carves caves, where dripping water leaves calcite as stalactites and stalagmites.",
      )}
    >
      <rect width={480} height={300} fill={C.sky} />
      <path
        d="M0,80 L170,80 C190,80 196,100 214,104 C232,100 238,80 256,80 L480,80 L480,300 L0,300 Z"
        fill="#d8d4c4"
        stroke="#8d8a7c"
        strokeWidth={1.4}
      />
      {/* Bedding planes */}
      {[130, 180, 250].map((y) => (
        <line key={y} x1={0} x2={480} y1={y} y2={y} stroke="#9e9a89" strokeWidth={1} />
      ))}
      {/* Joints widened into grykes near the surface */}
      {joints.map((x) => (
        <g key={x}>
          <line x1={x} y1={80} x2={x} y2={250} stroke="#9e9a89" strokeWidth={1} />
          <path d={`M${x - 4},80 L${x},104 L${x + 4},80 Z`} fill="#8d8a7c" />
        </g>
      ))}
      {/* Sinkhole shaft */}
      <path d="M206,104 L222,104 L222,182 L206,182 Z" fill="#b8b3a0" />
      {/* Cave */}
      <path
        d="M170,182 C200,170 300,168 360,184 C370,206 360,232 340,236 L190,236 C168,230 160,200 170,182 Z"
        fill="#6c6758"
      />
      {/* Underground stream */}
      <path d="M180,232 L346,232 L346,236 L180,236 Z" fill={C.water} />
      <path d="M346,234 C380,240 420,244 480,246" fill="none" stroke={C.water} strokeWidth={5} />
      {/* Stalactites, stalagmites and a column */}
      {[260, 290].map((x) => (
        <path key={x} d={`M${x - 5},176 L${x + 5},176 L${x},206 Z`} fill="#efe9d7" />
      ))}
      {[262, 300].map((x) => (
        <path
          key={x}
          d={`M${x - 7},232 L${x + 7},232 L${x},${x === 262 ? 214 : 210} Z`}
          fill="#efe9d7"
        />
      ))}
      <path d="M322,178 L330,178 L328,205 L332,232 L320,232 L324,205 Z" fill="#efe9d7" />
      <Rain x={420} y={28} w={70} />
      <Label
        x={476}
        y={16}
        anchor="end"
        text={t("Rain + CO₂ = weak carbonic acid")}
        size={13}
        max={40}
      />
      <Label
        x={14}
        y={36}
        text={t("Limestone pavement: clints and grykes")}
        max={22}
        size={13}
        to={[80, 96]}
      />
      <Label x={254} y={56} text={t("Sinkhole")} to={[216, 100]} />
      <Label
        x={476}
        y={112}
        anchor="end"
        text={t("Joints and bedding planes")}
        max={14}
        size={13}
        to={[450, 160]}
      />
      <Label
        x={150}
        y={274}
        anchor="middle"
        text={t("Cave with an underground stream")}
        max={40}
        size={13}
        to={[220, 234]}
      />
      <Label x={404} y={166} anchor="middle" text={t("Stalactite")} size={13} to={[290, 192]} />
      <Label x={404} y={210} anchor="middle" text={t("Column")} size={13} to={[332, 206]} />
      <Label x={404} y={286} anchor="middle" text={t("Stalagmite")} size={13} to={[300, 220]} />
      <Label x={476} y={262} anchor="end" text={t("Spring")} size={13} color={C.cool} />
    </DiagramFigure>
  );
}
