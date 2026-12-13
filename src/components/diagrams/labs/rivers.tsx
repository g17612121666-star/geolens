import { msg, useT } from "@/lib/i18n";
import { C, DiagramFigure, Label } from "../kit";

/** The long profile of a river, with a valley cross-section for each course. */
export default function RiversDiagram() {
  const t = useT();
  const sections = [
    {
      x: 80,
      title: msg("Upper course"),
      text: msg("Steep V-shaped valley, narrow and shallow channel"),
      d: "M-40,0 L-6,52 L6,52 L40,0",
      w: 6,
    },
    {
      x: 240,
      title: msg("Middle course"),
      text: msg("Wider valley, meanders, deeper channel"),
      d: "M-50,8 C-36,30 -24,46 -12,50 L12,50 C24,46 36,30 50,8",
      w: 24,
    },
    {
      x: 400,
      title: msg("Lower course"),
      text: msg("Wide flat floodplain, wide deep channel"),
      d: "M-60,30 C-50,44 -30,48 -18,50 L18,50 C30,48 50,44 60,30",
      w: 36,
    },
  ];
  return (
    <DiagramFigure
      title={t("A river from source to mouth")}
      caption={t(
        "Near its source a river is steep and cuts down, so its valley is a narrow V. Downstream the gradient eases, the river erodes sideways and meanders, and the valley widens. Near the mouth it flows over a broad, flat floodplain, carrying more water in a wider, deeper channel.",
      )}
    >
      <rect width={480} height={300} fill={C.sky} />
      {/* Long profile */}
      <path
        d="M20,200 C80,240 160,262 260,270 C340,276 400,278 470,280 L470,300 L20,300 Z"
        fill={C.rock}
      />
      <path
        d="M20,200 C80,240 160,262 260,270 C340,276 400,278 470,280"
        fill="none"
        stroke={C.water}
        strokeWidth={4}
      />
      <Label x={70} y={208} text={t("Source")} size={12} weight={700} to={[22, 202]} />
      <Label x={470} y={268} anchor="end" text={t("Mouth")} size={12} weight={700} />
      <Label
        x={250}
        y={296}
        anchor="middle"
        text={t("Long profile: the gradient gets gentler downstream")}
        size={11}
        max={60}
        halo={false}
      />
      {sections.map((s) => (
        <g key={s.title}>
          <g transform={`translate(${s.x} 60)`}>
            <path d={`${s.d} L60,70 L-60,70 Z`} fill={C.rockLight} />
            <path d={s.d} fill="none" stroke={C.rockDark} strokeWidth={2} />
            <rect x={-s.w / 2} y={44} width={s.w} height={8} fill={C.water} />
          </g>
          <Label x={s.x} y={22} anchor="middle" text={t(s.title)} size={13} weight={700} />
          <Label x={s.x} y={150} anchor="middle" text={t(s.text)} size={11} max={20} />
        </g>
      ))}
    </DiagramFigure>
  );
}
