import { useStudyChoice } from "../shared/use-study-choice";
import { StudyButton } from "../shared/study-button";
import { useMemo } from "react";
import { Line } from "@react-three/drei";
import { useLabControls, useLabState } from "@/lib/store/lab-controls";
import { useLabTick } from "@/labs/tick";
import { ScienceStudio, ScienceReadout } from "../shared/science-kit";
import { msg, useT } from "@/lib/i18n";

const LITHOLOGY = [
  msg("Conglomerate"),
  msg("Cross-bedded sandstone"),
  msg("Shale"),
  msg("Jointed limestone"),
  msg("Red siltstone"),
];
/** One-word names for the same beds, for tags on narrow screens. */
const LITHOLOGY_SHORT = [
  msg("Conglomerate"),
  msg("Sandstone"),
  msg("Shale"),
  msg("Limestone"),
  msg("Siltstone"),
];

import { palette } from "./quarry";
import { Quarry } from "./quarry-view";
import { faultSlip, relief, BED, foldLevel } from "./geometry";
import { useLang } from "@/lib/i18n";
export default function FoldsFaults() {
  const tr = useT();
  const { params, explode, t } = useLabState("params", "explode", "t");
  useLabTick(1 / 40);
  const [stage, setStage] = useStudyChoice("erosionStep", 3),
    [tunnel, setTunnel] = useStudyChoice("tunnel", 2, 0),
    flank = tunnel === 1;
  const setT = useLabControls((s) => s.setT);
  const kind = params.structure ?? 0,
    amount = t,
    fold = kind < 2,
    syncline = kind === 1,
    slip = faultSlip(kind, amount * 0.7),
    separation = explode * 0.6,
    // Stepped in 10 m increments, so the fold block is rebuilt a few times a second while the
    // lab plays rather than on every frame; geometry, colors, trees and labels share this value.
    foldAmount = fold ? Math.round(amount * 100) / 100 : 0,
    shortening = 1 - 0.25 * foldAmount;
  const sign = syncline ? -1 : 1;
  // The eroded land surface; Explode splits the block at the axial plane.
  const foldTop = useMemo(
    () => (x: number) => relief(x, foldAmount, sign, stage),
    [foldAmount, sign, stage],
  );
  // The bed under the soil in the fold's core, named on the land surface once erosion reaches it.
  const coreBed = fold
    ? Math.min(4, Math.max(0, Math.floor(foldLevel(0, foldTop(0) - 0.002, foldAmount, sign) / BED)))
    : 0;
  const flankX = 2 * shortening;
  const flankBed = Math.max(
    0,
    Math.min(4, Math.floor(foldLevel(flankX, foldTop(flankX) - 0.002, foldAmount, sign) / BED)),
  );
  const routeX = flank ? flankX : 0.1 * shortening;
  const crown = -0.56,
    cover = foldTop(routeX) - crown;
  const compare = fold && stage >= 0;
  const [selected, select] = useStudyChoice("quarryBed", 5),
    es = useLang() === "es";
  return (
    <>
      <ScienceStudio
        slug="folds-faults"
        camera={[1.65, 3.45, 7]}
        scale={tr("Five rock types show relative age. Trees and roads are enlarged.")}
        trueScale={tr("Each unit represents 1 km. Gaps let you inspect the beds.")}
      >
        {[-1, 1].map((side) => {
          const moved = !fold && side === 1;
          return (
            <group
              key={side}
              position={[
                side * separation + (moved ? slip[0] : 0),
                moved ? slip[1] : 0,
                moved ? slip[2] : 0,
              ]}
            >
              <Quarry
                kind={kind}
                side={side}
                a={foldAmount}
                stage={stage}
                marker={selected < 0 ? 0 : selected + 0.5}
              />
            </group>
          );
        })}
        {compare &&
          [0.1 * shortening, flankX].map((x, i) => {
            const active = flank === (i === 1),
              ink = active ? "#ffe298" : "#66caff";
            return (
              <group key={i} position-x={x + separation}>
                <Line
                  color={ink}
                  points={[
                    [0, crown, 1.34],
                    [0, foldTop(x), 1.34],
                  ]}
                  lineWidth={active ? 3 : 1.8}
                  dashed
                  dashSize={0.044}
                  gapSize={0.02}
                />
                <mesh position={[0, crown - 0.082, 1.34]}>
                  <circleGeometry args={[0.084, 24]} />
                  <meshBasicMaterial color="#201722" />
                </mesh>
                <mesh position={[0, crown - 0.082, 1.35]}>
                  <torusGeometry args={[0.082, 0.016, 8, 32]} />
                  <meshBasicMaterial color={ink} />
                </mesh>
              </group>
            );
          })}
      </ScienceStudio>
      <ScienceReadout>
        <div className="flex flex-wrap gap-1 mb-2 items-center">
          {es ? "Seguir una capa" : "Trace a bed"}
          {LITHOLOGY.map((rock, i) => (
            <StudyButton
              key={rock}
              aria-label={tr(rock)}
              title={tr(rock)}
              aria-pressed={selected === i}
              onClick={() => select(selected === i ? -1 : i)}
            >
              <span
                className="inline-block w-3 h-3 mr-1 rounded-sm"
                style={{ backgroundColor: palette[i] }}
              />
              {selected === i ? tr(LITHOLOGY_SHORT[i]) : i + 1}
            </StudyButton>
          ))}
        </div>
        {fold && (
          <div className="flex flex-wrap gap-1 mb-2">
            <StudyButton
              aria-pressed={compare}
              onClick={() => {
                if (!compare) setT(0.9);
                setStage(compare ? -1 : 0);
              }}
            >
              {compare ? tr("Close study") : tr("Explore relief inversion")}
            </StudyButton>
            {compare && (
              <>
                {[tr("Before erosion"), tr("Level surface"), tr("Inverted relief")].map(
                  (label, i) => (
                    <StudyButton key={label} aria-pressed={stage === i} onClick={() => setStage(i)}>
                      {label}
                    </StudyButton>
                  ),
                )}
                <StudyButton aria-pressed={!flank} onClick={() => setTunnel(0)}>
                  {tr("Core tunnel")}
                </StudyButton>
                <StudyButton aria-pressed={flank} onClick={() => setTunnel(1)}>
                  {tr("Flank tunnel")}
                </StudyButton>
              </>
            )}
          </div>
        )}
        {compare && (
          <div>
            {foldAmount === 0
              ? tr("Move Process forward to bend the beds.")
              : stage === 0
                ? tr(
                    "The same young bed covers the entire fold. Which beds will appear as erosion levels the ground?",
                  )
                : stage === 1
                  ? tr("The ground is flat. Follow the beds below it to find the fold.")
                  : syncline
                    ? tr("The flanks wore down faster. The trough now forms a ridge.")
                    : tr("The crest wore down faster. A valley now follows the arch.")}{" "}
            {tr("Core bed {core}. Flank bed {flank}.", {
              core: tr(LITHOLOGY_SHORT[coreBed]),
              flank: tr(LITHOLOGY_SHORT[flankBed]),
            })}
            <p className="text-glacier">
              {tr(
                "Rock above the tunnel crown measures {m} m. Compare both routes at the same elevation.",
                { m: Math.round(cover * 1000) },
              )}
            </p>
          </div>
        )}
        {!compare && (
          <>
            {
              [
                tr("Upright anticline"),
                tr("Upright syncline"),
                tr("Extension on a normal fault"),
                tr("Shortening on a reverse fault"),
                tr("Strike-slip fault"),
              ][kind]
            }
            .{" "}
            {fold
              ? tr(
                  "The fold has an amplitude of {amp} m. The beds shorten by {pct}% and keep their volume. Erosion exposes the layers as they bend.",
                  {
                    amp: (foldAmount * 1000).toFixed(0),
                    pct: (foldAmount * 25).toFixed(0),
                  },
                )
              : kind === 4
                ? tr("Relative slip {slip} m.", {
                    slip: (amount * 0.7 * 1000).toFixed(0),
                  })
                : tr("The blocks slip {slip} m. The vertical offset is {throw} m.", {
                    slip: (amount * 0.7 * 1000).toFixed(0),
                    throw: Math.abs(slip[1] * 1000).toFixed(0),
                  })}{" "}
          </>
        )}
        <br />
        {compare
          ? tr(
              "Gold marks the selected route. The blue line shows how much rock covers the other tunnel.",
            )
          : tr(
              "Press Play or drag Process to deform the section. Use Explode to look inside. The gap opens only so you can inspect the beds.",
            )}
      </ScienceReadout>
    </>
  );
}
