import { StudyButton } from "../shared/study-button";
import { Line } from "@react-three/drei";
import { useState, useMemo } from "react";
import * as THREE from "three";
import { useLabState } from "@/lib/store/lab-controls";
import { catenaProfile } from "@/lib/soil-profile-science";
import { ScienceStudio, ScienceReadout, Arrow } from "../shared/science-kit";
import { landscapeNoise as noise, landscapeRandom as random } from "../shared/landscape-noise";
import { useT } from "@/lib/i18n";
import { bank } from "../shared/cut-bank";
import { range, type XYZ } from "../shared/relief-geometry";
import { HabitatMesh, Channel } from "../shared/relief";
import { GrassPatch } from "../shared/geomorphic-terrain";
import { gauss, ramp } from "../shared/shores";
const brook = (z: number) => 2.55 + 0.14 * Math.sin(4 * z);
export default function SoilCatena() {
  const tr = useT();
  const { params, trueScale } = useLabState("params", "trueScale"),
    slope = params.slope ?? 0.55,
    thicknessScale = (trueScale ? 1 : 20) / 20;
  const { height, land, grass, stream } = useMemo(() => {
    const height = (x: number, z: number) =>
      catenaProfile(x, slope).surface +
      0.018 * noise(x * 8, z * 8) +
      ramp((1 - z) / 2.9) * (0.6 * noise(x * 1.4, z * 2) + 0.1) * (1 - ramp((x - 1) / 1.3)) -
      0.07 * gauss((x - brook(z)) / 0.12);
    const land = bank(
      3,
      3.8,
      -1.52,
      height,
      (x, z, y, c) => {
        c.set("#809445")
          .lerp(new THREE.Color("#c6a169"), slope * gauss((x + 0.67) / 0.9))
          .lerp(new THREE.Color("#577a41"), ramp((x - 1) / 1.5));
        if (Math.abs(x - brook(z)) < 0.18) c.set("#ad9967");
      },
      (x, z, d, c) => {
        const h = catenaProfile(x, slope).thicknessM * thicknessScale;
        const wet = ramp((x - 1.1) / 1.14);
        const seam = Math.sin(22 * (d - h) + 0.5 * Math.sin(x * 4) + noise(x * 4, z * 7));
        if (d < h) {
          c.set(d < h * 0.19 ? "#4b301c" : "#b66938").lerp(
            new THREE.Color("#647e7b"),
            wet * ramp((d / h) * 3),
          );
          if (wet > 0.5 && noise(x * 19 + z, d * 20) > 0.73) c.set("#ce8137");
        } else c.set(seam > 0.82 ? "#977657" : "#ccb187").multiplyScalar(0.85 + seam * 0.14);
      },
    );
    const grass: XYZ[] = [];
    for (let i = 0; i < 2400; i++) {
      const z = 1 - random(i + 80) * 3.8,
        x = (random(i + 4900) * 2 - 1) * 2.96 * Math.sqrt(1 - 0.94 * ((1 - z) / 3.8) ** 2);
      if (Math.abs(x - brook(z)) < 0.15) continue;
      if (x < -1.48 && z < 0.67 && random(i + 8500) < 0.41) {
        land.trees.push([x, height(x, z), z]);
        land.sizes.push(0.056 + random(i + 5300) * 0.108);
      } else if (x > 1.2 || random(i + 4) > slope) grass.push([x, height(x, z), z]);
    }
    const stream = range(70).map((u): XYZ => {
      const z = -0.58 + 1.58 * u,
        x = brook(z);
      return [x, height(x, z) + 0.041, z];
    });
    return { height, land, grass, stream };
  }, [slope, thicknessScale]);
  const [site, setSite] = useState(1);
  const names = [tr("Crest"), tr("Backslope"), tr("Slope toe")],
    positions = [-2.5, -0.7, 2.4];
  const xProbe = positions[site],
    topProbe = height(xProbe, 1),
    actual = catenaProfile(xProbe, slope).thicknessM,
    baseProbe = topProbe - actual * thicknessScale;
  return (
    <>
      <ScienceStudio
        slug="soil-catena"
        camera={[-1.4, 3.55, 7]}
        scale={tr("Soil thickness ×20 · 120 m hillslope · topographic slope to scale")}
        trueScale={tr(
          "1 scene unit = 20 m · soil and relief use a common scale · grass and roots enlarged",
        )}
      >
        <HabitatMesh land={land} />
        <GrassPatch positions={grass} height={0.11} color="#92a348" />
        <Channel path={stream} width={0.088} count={0} />
        {[-1.93, -0.49, 0.89].map((x) => (
          <Arrow
            key={x}
            from={[x, height(x, 0.49) + 0.22, 0.49]}
            to={[x + 0.84, height(x + 0.84, 0.49) + 0.22, 0.49]}
            color="#9feaff"
            width={2.6}
          />
        ))}
        <Line
          points={[
            [xProbe, topProbe, 1.03],
            [xProbe, baseProbe, 1.03],
          ]}
          color="#ffe153"
          lineWidth={4}
        />
        {[topProbe, baseProbe].map((y) => (
          <Line
            key={y}
            points={[
              [xProbe - 0.11, y, 1.03],
              [xProbe + 0.11, y, 1.03],
            ]}
            color="#fff9cc"
            lineWidth={3}
          />
        ))}
      </ScienceStudio>
      <ScienceReadout>
        <div className="mb-1 flex flex-wrap items-center justify-center gap-2">
          {names.map((n, i) => (
            <StudyButton
              key={n}
              aria-pressed={site === i}
              onClick={() => {
                setSite(i);
              }}
            >
              {n}
            </StudyButton>
          ))}
          <strong>{actual.toFixed(2)} m</strong>
        </div>
        {tr("Soil thickness: {list}.", {
          list: positions
            .map(
              (x, i) =>
                `${names[i].toLowerCase()} ${catenaProfile(x, slope).thicknessM.toFixed(2)} m`,
            )
            .join(", "),
        })}{" "}
        {tr(
          "Soils share the same parent material, but their position on the slope changes drainage and sediment movement: the crest and backslope lose material, while the toe receives water and sediment.",
        )}{" "}
        <br />
        {tr(
          "Pale blue arrows show water and sediment moving downslope. Change Slope to compare the soil thicknesses. Only soil thickness is exaggerated in the teaching view, and the model does not calculate rates of soil formation, erosion or deposition.",
        )}
      </ScienceReadout>
    </>
  );
}
