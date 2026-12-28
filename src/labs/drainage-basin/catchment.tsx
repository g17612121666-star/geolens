import { StudyButton } from "../shared/study-button";
import { useLabState } from "@/lib/store/lab-controls";
import { useLabTick } from "@/labs/tick";
import { CatchmentLandscape } from "../shared/catchment-landscape";
import { catchmentHeight } from "../shared/catchment-height";
import { ScienceStudio, ScienceReadout } from "../shared/science-kit";
import { Line } from "@react-three/drei";
import { Tag } from "../shared/kit";
import { useT } from "@/lib/i18n";

// Drainage divide drawn just inside the block edge and lifted clear of the trees, so it reads as
// a ridge-top line rather than the rim of the model. It is open at the outlet end.
const divide: [number, number, number][] = [
  ...Array.from({ length: 33 }, (_, i) => [2 - (i / 32) * 3.94, 1.55] as const),
  ...Array.from({ length: 33 }, (_, i) => [-1.94, 1.55 - (i / 32) * 3.1] as const),
  ...Array.from({ length: 33 }, (_, i) => [-1.94 + (i / 32) * 3.94, -1.55] as const),
].map(([x, z]) => [x, catchmentHeight(x, z) + 0.06, z]);
export default function DrainageBasin() {
  const tr = useT();
  const { params, t, setParam, setT } = useLabState("params", "t", "setParam", "setT");
  useLabTick(1 / 20);
  const focus = Math.round(params.feature ?? 0),
    parts = [
      {
        p: [-1.8, catchmentHeight(-1.8, 0) + 0.25, 0] as [number, number, number],
        name: tr("Source"),
        note: tr(
          "The beginning of this channel. Real headwaters can be springs, wet ground, snow or glacier melt.",
        ),
      },
      {
        p: [-1, catchmentHeight(-1, 0.7) + 0.25, 0.7] as [number, number, number],
        name: tr("Tributary"),
        note: tr("A stream that joins a larger river."),
      },
      {
        p: [0, catchmentHeight(0, 0) + 0.25, 0] as [number, number, number],
        name: tr("Confluence"),
        note: tr("The place where two channels join."),
      },
      {
        p: [2, catchmentHeight(2, 0) + 0.25, 0] as [number, number, number],
        name: tr("Outlet"),
        note: tr(
          "Water leaves the catchment here. A river’s mouth is where it enters a lake, the sea or a larger river.",
        ),
      },
    ];
  const route = (time: number, side: number): [number, number, number] => {
    const x = time < 0.5 ? (side ? -1.7 : -1.8) * (1 - time * 2) : 4 * (time - 0.5);
    const z = side * 1.2 * Math.max(0, 1 - 2 * time);
    return [x, catchmentHeight(x, z) + 0.052, z];
  };
  const stops = [0, 0.2, 0.5, 1];
  return (
    <>
      <ScienceStudio
        slug="drainage-basin"
        scale={tr("Idealized surface catchment · relief, channels and vegetation enlarged")}
        trueScale={tr("Shows how the catchment fits together · not a surveyed elevation model")}
        camera={[3, 3.8, 5]}
      >
        <CatchmentLandscape />
        {params.overlay > 0.5 && (
          <>
            <Line points={divide} color="#ffc93c" lineWidth={4} />
            <Tag
              pos={[0, catchmentHeight(0, -1.55) + 0.2, -1.55]}
              text={tr("Drainage divide")}
              short={tr("Divide")}
              tone="sandstone"
              note={tr(
                "The ridge line around the basin. Rain falling inside it drains toward this river's outlet; rain falling outside it drains to a neighboring river.",
              )}
              occlude={false}
            />
          </>
        )}
        <Tag
          pos={parts[focus].p}
          text={parts[focus].name}
          note={parts[focus].note}
          occlude={false}
          priority={1}
        />
        {/* The outlet stays named, because every slope inside the divide drains to it. */}
        {focus !== 3 && (
          <Tag pos={parts[3].p} text={parts[3].name} note={parts[3].note} occlude={false} />
        )}
        {(focus === 1 || focus === 2) && t < 0.5 && (
          <mesh position={route(t, focus === 1 ? 0 : 1)}>
            <sphereGeometry args={[0.051, 18, 12]} />
            <meshBasicMaterial color="#98deff" />
          </mesh>
        )}
        {t > 0.001 && (
          <Line
            points={Array.from({ length: 32 }, (_, i) => route((t * i) / 31, focus === 1 ? 1 : 0))}
            color="#ffe2a5"
            lineWidth={2}
          />
        )}
        <mesh position={route(t, focus === 1 ? 1 : 0)}>
          <sphereGeometry args={[0.053, 16, 16]} />
          <meshBasicMaterial color="#ffcf74" />
        </mesh>
      </ScienceStudio>
      <ScienceReadout>
        <div className="mb-1 flex flex-wrap items-center justify-center gap-2">
          {parts
            .map((p) => p.name)
            .map((n, i) => (
              <StudyButton
                key={n}
                aria-pressed={focus === i}
                onClick={() => {
                  setParam("feature", i);
                  setT(stops[i]);
                }}
              >
                {n}
              </StudyButton>
            ))}
        </div>
        <strong>{parts[focus].name}.</strong> {parts[focus].note}{" "}
        {params.overlay > 0.5
          ? tr(
              "The gold line is the surface drainage divide: all the land inside it drains to the outlet, not just the blue channel. Groundwater divides can differ.",
            )
          : tr(
              "Turn on Basin overlay to see the drainage divide. All the land inside it drains to the outlet, not just the blue channel.",
            )}
      </ScienceReadout>
    </>
  );
}
