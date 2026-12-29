import { useMemo } from "react";
import { Color } from "three";
import { useT } from "@/lib/i18n";
import { useLabState } from "@/lib/store/lab-controls";
import { shoreMesh, ramp, inside } from "../shared/shores";
import { TidalSurface } from "../shared/tidal-surface";
import { HabitatMesh } from "../shared/relief";
import { Buildings } from "../shared/hazard-parts";
import { settlement } from "../shared/hazard-utils";
import { ScienceStudio, ScienceReadout } from "../shared/science-kit";
import { StudyButton } from "../shared/study-button";
import { shoreBed, shoreSequence } from "./inlet";
export function Inlet({ back }: { back: () => void }) {
  const tr = useT(),
    { t, setT } = useLabState("t", "setT");
  const { land, town } = useMemo(() => {
    const land = shoreMesh(
      shoreBed,
      (x, z, y, c) => {
        c.set("#e1bf80")
          .lerp(new Color("#94ac5b"), ramp((y - 0.03) / 0.075))
          .lerp(new Color("#665c43"), ramp((y - 0.24) / 0.51));
        if (y < -0.02) c.multiplyScalar(0.71);
      },
      (x, z) => (shoreBed(x, z) > 0.15 && Math.abs(x) > 1.62 ? 0.91 : 0),
    );
    const town = settlement(
      0,
      -1.34,
      54,
      1.61,
      0.147,
      7,
      (x, z) => inside(x, z) && Math.abs(x) < 1.55 && Math.abs(x) > 0.31 && shoreBed(x, z) > 0.058,
    );
    return { land, town };
  }, []);
  const level = useMemo(() => shoreSequence(t), [t]);
  return (
    <>
      <ScienceStudio
        slug="tsunami"
        camera={[3.8, 5.15, 6.3]}
        scale={tr("Local shore · illustrative sequence only")}
        trueScale={tr("Local shore · illustrative sequence only")}
      >
        <HabitatMesh land={land} />
        <Buildings items={town} ground={shoreBed} />
        <TidalSurface bed={shoreBed} level={level} wind={0.37} />
      </ScienceStudio>
      <ScienceReadout>
        <div className="flex flex-wrap gap-1 mb-1">
          <StudyButton onClick={back}>{tr("Back to buoys")}</StudyButton>
          {[tr("Drawdown"), tr("Inundation"), tr("Recession")].map((label, i) => (
            <StudyButton key={label} onClick={() => setT([0.24, 0.62, 0.87][i])}>
              {label}
            </StudyButton>
          ))}
        </div>
        {tr(
          "An independent illustration of one possible arrival. Water can also rise first. The offshore calculation does not predict flooding.",
        )}
      </ScienceReadout>
    </>
  );
}
