import { useId, type ComponentType } from "react";
import { useT } from "@/lib/i18n";
import { C, DiagramFigure, Label } from "./kit";

/** Small labelled pictures for the Rocks page's "How geologists identify a mineral" cards. */

const W = 300;
const H = 150;

/** A quartz crystal: a six-sided column ending in a point, seen from the side. */
function Quartz({
  x,
  y,
  fill,
  edge,
  s = 1,
}: {
  x: number;
  y: number;
  fill: string;
  edge: string;
  s?: number;
}) {
  // (x, y) is the middle of the base.
  return (
    <g
      transform={`translate(${x} ${y}) scale(${s})`}
      stroke={edge}
      strokeWidth={1.4}
      strokeLinejoin="round"
    >
      <path d="M-16,0 L-16,-46 L0,-70 L16,-46 L16,0 Z" fill={fill} />
      <path
        d="M-6,0 L-6,-46 L0,-70 M6,0 L6,-46 L0,-70 M-16,-46 L-6,-46 L6,-46 L16,-46"
        fill="none"
      />
      <path d="M-13,-10 L-13,-40" stroke="#ffffff" strokeOpacity={0.7} strokeWidth={2} />
    </g>
  );
}

function ColorPicture() {
  const t = useT();
  const kinds = [
    { name: t("Clear"), fill: "#eef3f6", edge: "#8d9aa3" },
    { name: t("Rose"), fill: "#f2b8c6", edge: "#b9748a" },
    { name: t("Amethyst"), fill: "#a678c9", edge: "#6d4590" },
    { name: t("Smoky"), fill: "#8a7461", edge: "#5a4a3c" },
  ];
  return (
    <DiagramFigure
      bare
      width={W}
      height={H}
      title={t(
        "Four quartz crystals of the same mineral in four colors: clear, rose, amethyst and smoky.",
      )}
    >
      <Label
        x={W / 2}
        y={20}
        anchor="middle"
        text={t("All four are quartz")}
        size={14}
        max={40}
        weight={600}
      />
      {kinds.map((k, i) => (
        <g key={k.name}>
          <Quartz x={45 + i * 70} y={120} fill={k.fill} edge={k.edge} />
          <Label x={45 + i * 70} y={140} anchor="middle" text={k.name} size={13} max={12} />
        </g>
      ))}
    </DiagramFigure>
  );
}

function StreakPicture() {
  const t = useT();
  return (
    <DiagramFigure
      bare
      width={W}
      height={H}
      title={t(
        "A silver-gray piece of hematite rubbed on a white streak plate leaves a reddish-brown streak.",
      )}
    >
      {/* Streak plate */}
      <path
        d="M30,112 L200,112 L232,82 L62,82 Z"
        fill="#ffffff"
        stroke="#9aa3a8"
        strokeWidth={1.5}
      />
      <path
        d="M30,112 L200,112 L200,120 L30,120 Z"
        fill="#e3e6e8"
        stroke="#9aa3a8"
        strokeWidth={1.5}
      />
      {/* Streak */}
      <path
        d="M78,100 C105,95 140,96 168,92"
        stroke="#8e3b22"
        strokeWidth={9}
        strokeLinecap="round"
        fill="none"
        opacity={0.85}
      />
      {/* Hematite lump */}
      <path
        d="M166,90 L176,62 L198,52 L220,60 L224,80 L206,94 Z"
        fill="#5e6266"
        stroke="#2f3336"
        strokeWidth={1.4}
      />
      <path d="M180,66 L196,58 L210,62" stroke="#b9bec2" strokeWidth={2} fill="none" />
      <Label
        x={256}
        y={22}
        anchor="middle"
        text={t("Hematite: silver-gray")}
        size={13}
        max={14}
        to={[212, 58]}
      />
      <Label
        x={60}
        y={40}
        anchor="middle"
        text={t("Streak: reddish brown")}
        size={13}
        max={14}
        to={[110, 96]}
      />
      <Label
        x={115}
        y={140}
        anchor="middle"
        text={t("Unglazed porcelain streak plate")}
        size={12}
        max={40}
        color={C.muted}
      />
    </DiagramFigure>
  );
}

function LusterPicture() {
  const t = useT();
  const id = useId();
  return (
    <DiagramFigure
      bare
      width={W}
      height={H}
      title={t(
        "Three minerals with different lusters: metallic galena, glassy quartz and dull, earthy hematite.",
      )}
    >
      <defs>
        <linearGradient id={`${id}m`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f4f6f7" />
          <stop offset="0.35" stopColor="#9ba3a9" />
          <stop offset="0.6" stopColor="#5d656b" />
          <stop offset="1" stopColor="#c7ccd0" />
        </linearGradient>
        <linearGradient id={`${id}g`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.5" stopColor="#dbe8ee" />
          <stop offset="1" stopColor="#a9c3cf" />
        </linearGradient>
      </defs>
      {/* Metallic: galena cube */}
      <path d="M22,60 L62,48 L92,60 L52,72 Z" fill="#e5e8ea" stroke="#4b5257" strokeWidth={1.3} />
      <path
        d="M22,60 L52,72 L52,112 L22,100 Z"
        fill={`url(#${id}m)`}
        stroke="#4b5257"
        strokeWidth={1.3}
      />
      <path d="M52,72 L92,60 L92,100 L52,112 Z" fill="#7d858b" stroke="#4b5257" strokeWidth={1.3} />
      <path d="M58,80 L84,72" stroke="#ffffff" strokeWidth={3} strokeLinecap="round" />
      {/* Glassy: quartz */}
      <g stroke="#7f98a4" strokeWidth={1.3} strokeLinejoin="round">
        <path d="M134,112 L134,62 L150,38 L166,62 L166,112 Z" fill={`url(#${id}g)`} />
        <path d="M144,112 L144,62 L150,38 L156,62 L156,112" fill="none" />
      </g>
      <path d="M138,104 L138,70" stroke="#ffffff" strokeWidth={3} strokeLinecap="round" />
      <path d="M160,100 L160,90" stroke="#ffffff" strokeWidth={2} strokeLinecap="round" />
      {/* Earthy: dull lump, no highlight */}
      <path
        d="M210,110 C200,96 206,74 226,68 C246,62 270,70 274,90 C278,106 262,116 240,116 C226,116 216,116 210,110 Z"
        fill="#9b4a35"
        stroke="#6b3020"
        strokeWidth={1.3}
      />
      {[
        [222, 86],
        [238, 98],
        [252, 82],
        [262, 102],
        [230, 106],
        [246, 74],
      ].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r={1.6} fill="#6b3020" />
      ))}
      <Label x={57} y={134} anchor="middle" text={t("Metallic")} size={13} />
      <Label x={57} y={148} anchor="middle" text={t("galena")} size={11} color={C.muted} />
      <Label x={150} y={134} anchor="middle" text={t("Glassy")} size={13} />
      <Label x={150} y={148} anchor="middle" text={t("quartz")} size={11} color={C.muted} />
      <Label x={241} y={134} anchor="middle" text={t("Dull, earthy")} size={13} />
      <Label x={241} y={148} anchor="middle" text={t("hematite")} size={11} color={C.muted} />
      <Label
        x={W / 2}
        y={20}
        anchor="middle"
        text={t("Light on each surface")}
        size={13}
        max={40}
        color={C.muted}
      />
    </DiagramFigure>
  );
}

function HardnessPicture() {
  const t = useT();
  const x = (h: number) => 24 + (h - 1) * 28;
  const tools = [
    { h: 2.5, name: t("Fingernail"), up: true },
    { h: 3.5, name: t("Penny"), up: false },
    { h: 5.5, name: t("Steel nail, glass"), up: true },
  ];
  return (
    <DiagramFigure
      bare
      width={W}
      height={H}
      title={t(
        "The Mohs scale from 1, talc, to 10, diamond, with a fingernail at 2.5, a copper penny at 3.5, and a steel nail and glass at 5.5.",
      )}
    >
      <rect x={x(1)} y={70} width={x(10) - x(1)} height={12} rx={6} fill="#d9e7ef" />
      <rect x={x(1)} y={70} width={x(10) - x(1)} height={12} rx={6} fill="none" stroke="#7f98a4" />
      {Array.from({ length: 10 }, (_, i) => (
        <g key={i}>
          <line x1={x(i + 1)} y1={66} x2={x(i + 1)} y2={86} stroke={C.line} strokeWidth={1.2} />
          <text x={x(i + 1)} y={100} textAnchor="middle" fontSize={12} fill={C.ink}>
            {i + 1}
          </text>
        </g>
      ))}
      {tools.map((tool) => (
        <g key={tool.name}>
          <path
            d={tool.up ? `M${x(tool.h)},64 l-5,-9 l10,0 z` : `M${x(tool.h)},104 l-5,9 l10,0 z`}
            fill={C.warm}
          />
          <Label
            x={x(tool.h)}
            y={tool.up ? 24 : 128}
            anchor="middle"
            text={`${tool.name} ${tool.h}`}
            size={12}
            max={tool.up ? 11 : 22}
          />
        </g>
      ))}
      <Label x={x(1) - 6} y={128} anchor="start" text={t("Talc")} size={12} color={C.muted} />
      <Label x={x(10) + 6} y={128} anchor="end" text={t("Diamond")} size={12} color={C.muted} />
    </DiagramFigure>
  );
}

function CleavagePicture() {
  const t = useT();
  return (
    <DiagramFigure
      bare
      width={W}
      height={H}
      title={t(
        "Left, a mineral broken along flat, smooth cleavage planes like steps; right, quartz broken with curved, shell-like fracture.",
      )}
    >
      {/* Cleavage: stepped flat faces */}
      <g stroke="#7a6a4f" strokeWidth={1.3} strokeLinejoin="round">
        <path
          d="M20,110 L20,80 L50,72 L50,58 L80,50 L80,36 L110,28 L130,36 L130,98 L50,118 Z"
          fill="#efe2c4"
        />
        <path d="M20,80 L40,86 L70,78 L70,64 L100,56 L100,42 L130,36" fill="none" />
        <path d="M40,86 L40,114 M70,78 L70,108 M100,56 L100,100" fill="none" />
        <path d="M50,72 L70,78 M80,50 L100,56 M110,28 L130,36" fill="none" />
      </g>
      {/* Fracture: conchoidal, curved ripples */}
      <path
        d="M176,112 C170,80 186,42 222,34 C258,28 284,54 282,84 C280,108 256,120 224,120 C204,120 184,120 176,112 Z"
        fill="#e7eef1"
        stroke="#7f98a4"
        strokeWidth={1.3}
      />
      {[14, 26, 38, 50, 62].map((r) => {
        const a0 = (-88 * Math.PI) / 180;
        return (
          <path
            key={r}
            d={`M${196 + r * Math.cos(a0)},${112 + r * Math.sin(a0)} A${r},${r} 0 0 1 ${196 + r},112`}
            fill="none"
            stroke="#8fa6b1"
            strokeWidth={1.2}
          />
        );
      })}
      <Label
        x={75}
        y={132}
        anchor="middle"
        text={t("Cleavage: flat, smooth faces")}
        size={12}
        max={18}
      />
      <Label
        x={229}
        y={132}
        anchor="middle"
        text={t("Fracture: curved and shell-like (quartz)")}
        size={12}
        max={22}
      />
    </DiagramFigure>
  );
}

function CrystalPicture() {
  const t = useT();
  return (
    <DiagramFigure
      bare
      width={W}
      height={H}
      title={t(
        "A cube-shaped halite crystal next to a six-sided quartz column with a pointed end.",
      )}
    >
      {/* Halite cube */}
      <g stroke="#8a9aa4" strokeWidth={1.4} strokeLinejoin="round">
        <path d="M40,52 L90,38 L130,52 L80,66 Z" fill="#ffffff" />
        <path d="M40,52 L80,66 L80,116 L40,102 Z" fill="#e8eff3" />
        <path d="M80,66 L130,52 L130,102 L80,116 Z" fill="#d3e0e7" />
      </g>
      <Quartz x={215} y={116} fill="#eef3f6" edge="#8d9aa3" s={1.25} />
      <Label x={85} y={134} anchor="middle" text={t("Halite: cubes")} size={13} max={14} />
      <Label
        x={215}
        y={134}
        anchor="middle"
        text={t("Quartz: six-sided columns")}
        size={13}
        max={18}
      />
    </DiagramFigure>
  );
}

function DensityPicture() {
  const t = useT();
  const tilt = -9; // degrees; the galena side sinks
  return (
    <DiagramFigure
      bare
      width={W}
      height={H}
      title={t(
        "A balance with two cubes of the same size: the galena cube sinks because galena is about three times denser than quartz.",
      )}
    >
      <path d="M150,132 L150,62" stroke={C.line} strokeWidth={4} />
      <path d="M126,134 L174,134" stroke={C.line} strokeWidth={5} strokeLinecap="round" />
      <g transform={`rotate(${tilt} 150 62)`}>
        <line
          x1={60}
          y1={62}
          x2={240}
          y2={62}
          stroke={C.line}
          strokeWidth={4}
          strokeLinecap="round"
        />
        {/* Pans hang straight down, so undo the tilt for each */}
        <g transform={`rotate(${-tilt} 60 62)`}>
          <line x1={60} y1={62} x2={60} y2={100} stroke={C.line} strokeWidth={1.5} />
          <path d="M34,100 L86,100 L80,106 L40,106 Z" fill={C.stone} />
          <rect
            x={44}
            y={72}
            width={32}
            height={28}
            fill="#7b8389"
            stroke="#3f4549"
            strokeWidth={1.3}
          />
        </g>
        <g transform={`rotate(${-tilt} 240 62)`}>
          <line x1={240} y1={62} x2={240} y2={100} stroke={C.line} strokeWidth={1.5} />
          <path d="M214,100 L266,100 L260,106 L220,106 Z" fill={C.stone} />
          <rect
            x={224}
            y={72}
            width={32}
            height={28}
            fill="#eef3f6"
            stroke="#8d9aa3"
            strokeWidth={1.3}
          />
        </g>
      </g>
      <circle cx={150} cy={62} r={4} fill={C.line} />
      <Label x={60} y={140} anchor="middle" text={t("Galena 7.5")} size={13} max={14} />
      <Label x={240} y={122} anchor="middle" text={t("Quartz 2.65")} size={13} max={14} />
      <Label
        x={W / 2}
        y={20}
        anchor="middle"
        text={t("Same size, different weight")}
        size={13}
        max={40}
        color={C.muted}
      />
    </DiagramFigure>
  );
}

function SpecialPicture() {
  const t = useT();
  return (
    <DiagramFigure
      bare
      width={W}
      height={H}
      title={t(
        "Three giveaways: calcite fizzing in a drop of dilute acid, magnetite pulling a magnet, and fluorite glowing under ultraviolet light.",
      )}
    >
      {/* Calcite fizzing */}
      <path
        d="M18,104 L30,82 L64,76 L84,90 L78,108 Z"
        fill="#f4efe2"
        stroke="#a89c80"
        strokeWidth={1.3}
      />
      <ellipse cx={52} cy={84} rx={14} ry={5} fill={C.waterLight} />
      {[
        [46, 74, 3],
        [56, 68, 2.4],
        [50, 60, 2],
        [60, 56, 1.6],
        [44, 64, 1.8],
      ].map(([x, y, r]) => (
        <circle
          key={`${x}-${y}`}
          cx={x}
          cy={y}
          r={r}
          fill="none"
          stroke={C.water}
          strokeWidth={1.2}
        />
      ))}
      <path d="M52,24 L52,42" stroke={C.muted} strokeWidth={4} strokeLinecap="round" />
      <path d="M52,46 q-3,5 0,7 q3,-2 0,-7" fill={C.waterLight} stroke={C.water} />
      {/* Magnet and magnetite */}
      <path
        d="M128,30 L128,58 A22,22 0 0 0 172,58 L172,30 L160,30 L160,58 A10,10 0 0 1 140,58 L140,30 Z"
        fill={C.warm}
        stroke="#8c2a22"
        strokeWidth={1.3}
      />
      <rect x={128} y={30} width={12} height={10} fill="#e6e6e6" />
      <rect x={160} y={30} width={12} height={10} fill="#e6e6e6" />
      <path
        d="M134,106 L142,92 L160,88 L170,98 L164,110 L144,112 Z"
        fill="#3d4246"
        stroke="#1f2326"
        strokeWidth={1.3}
      />
      <path d="M150,84 L150,92" stroke={C.ink} strokeWidth={1.5} strokeDasharray="2 2" />
      <path d="M140,84 L144,90 M160,84 L156,90" stroke={C.ink} strokeWidth={1.5} />
      {/* Fluorite under UV */}
      <rect x={222} y={22} width={50} height={14} rx={4} fill="#3b3550" />
      <path
        d="M230,36 L216,70 M247,36 L247,74 M264,36 L278,70"
        stroke="#9b7bff"
        strokeWidth={2}
        strokeDasharray="4 3"
      />
      <path
        d="M228,108 L228,86 L248,76 L268,86 L268,108 L248,118 Z"
        fill="#8f6bff"
        stroke="#5b3fd1"
        strokeWidth={1.3}
      />
      <path
        d="M228,86 L248,96 L268,86 M248,96 L248,118"
        stroke="#5b3fd1"
        strokeWidth={1.2}
        fill="none"
      />
      <ellipse cx={248} cy={97} rx={34} ry={28} fill="#9b7bff" opacity={0.18} />
      <Label x={50} y={130} anchor="middle" text={t("Calcite fizzes in acid")} size={12} max={17} />
      <Label
        x={150}
        y={130}
        anchor="middle"
        text={t("Magnetite attracts a magnet")}
        size={12}
        max={17}
      />
      <Label
        x={248}
        y={130}
        anchor="middle"
        text={t("Fluorite glows under UV")}
        size={12}
        max={17}
      />
    </DiagramFigure>
  );
}

/** Pictures for the identification cards, keyed by the card's English name. */
export const MINERAL_TEST_PICTURES: Record<string, ComponentType> = {
  Color: ColorPicture,
  Streak: StreakPicture,
  Luster: LusterPicture,
  Hardness: HardnessPicture,
  "Cleavage and fracture": CleavagePicture,
  "Crystal shape": CrystalPicture,
  Density: DensityPicture,
  "Special properties": SpecialPicture,
};
