import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { GuideLine } from "@/labs/shared/guide-line";
import { Line } from "@react-three/drei";
import { useLabState } from "@/lib/store/lab-controls";
import { useIsCompact } from "@/hooks/use-media";
import { useLabTick } from "@/labs/tick";
import { mountainParcel } from "@/lib/atmosphere-science";
import { ScienceStudio, ScienceReadout, Arrow } from "../shared/science-kit";
import { Tag } from "../shared/kit";
import { PlantStand } from "../shared/natural-world";
import { GrassPatch } from "../shared/geomorphic-terrain";
import { landscapeRandom as random } from "../shared/landscape-noise";
import { AirStreaks, OrographicCloud, ParcelBubble } from "./parts";
import {
  DEPTH,
  WIDTH,
  airTemperature,
  climate,
  ground,
  groundColor,
  cloudEdge,
  ridge,
  temperatureColor,
  toScene,
} from "./terrain";
import { useT } from "@/lib/i18n";

function halfWidth(z: number) {
  const u = Math.max(0, (Math.abs(z) - 0.9) / (DEPTH / 2 - 0.9));
  return WIDTH / 2 - 0.65 * (1 - Math.sqrt(Math.max(0, 1 - u * u)));
}

export default function RainShadow() {
  const tr = useT();
  const { params, t, trueScale } = useLabState("params", "t", "trueScale");
  useLabTick(1 / 30);
  const crest = params.ridge ?? 2100,
    humidity = (params.wind ?? 70) / 100,
    f = trueScale ? 1 : 2.5;
  const zones = useMemo(() => climate(crest, humidity), [crest, humidity]);
  const terrain = useMemo(() => {
    const surface = new THREE.PlaneGeometry(WIDTH, DEPTH, 224, 128);
    surface.rotateX(-Math.PI / 2);
    const pos = surface.attributes.position;
    const colors = new THREE.BufferAttribute(new Float32Array(pos.count * 3), 3);
    const c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const z = pos.getZ(i);
      // Round the footprint without changing the measured central profile.
      const x = (pos.getX(i) * halfWidth(z)) / (WIDTH / 2);
      const y = ground(x, z, crest, f);
      pos.setXYZ(i, x, y, z);
      groundColor(x, y, z, zones, f, c);
      colors.setXYZ(i, c.r, c.g, c.b);
    }
    surface.setAttribute("color", colors);
    surface.computeVertexNormals();
    return surface;
  }, [zones, crest, f]);
  useEffect(() => () => terrain.dispose(), [terrain]);
  // Forest on the windward slopes up to the tree line; scattered junipers, sage and dry grass
  // on the lee, thinning as the rain shadow strengthens. Plants are not to scale.
  const plants = useMemo(() => {
    const treeTop = toScene(zones.treeline, f),
      conifers: [number, number, number][] = [],
      junipers: [number, number, number][] = [],
      shrubs: [number, number, number][] = [];
    for (let i = 0; i < 760; i++) {
      const x = -2.9 + 5.8 * random(i + 475),
        z = -1.58 + 3.16 * random(i + 491),
        y = ground(x, z, crest, f);
      if (Math.abs(z) < 0.22 || y > treeTop || Math.abs(x) > halfWidth(z) - 0.08) continue;
      const lee = THREE.MathUtils.smoothstep(x, -0.25, 0.95) * zones.dryness,
        r = random(i + 523);
      if (x < 0.2 && r < 0.5 - 0.35 * lee) conifers.push([x, y - 0.004, z]);
      else if (x > 0.2 && r < 0.12 * (1 - lee) + 0.05) junipers.push([x, y - 0.003, z]);
      else if (x > 0.2 && r > 0.72) shrubs.push([x, y - 0.002, z]);
    }
    return { conifers, junipers, shrubs };
  }, [zones, crest, f]);

  const x = -3 + t * 6,
    metres = ridge(x, crest),
    parcel = mountainParcel(metres, crest, humidity, x > 0),
    downstream = mountainParcel(0, crest, humidity, true),
    saturated = parcel.relativeHumidity > 0.99 && x < 0.05,
    parcelY = toScene(metres, f) + 0.2;
  // The parcel's path, colored by its temperature as it cools and warms again.
  const path = useMemo(() => {
    const points: [number, number, number][] = [],
      colors: THREE.Color[] = [];
    for (let i = 0; i <= 128; i++) {
      const xx = -3 + (i / 128) * 6;
      points.push([xx, toScene(ridge(xx, crest), f) + 0.2, 0.05]);
      colors.push(temperatureColor(airTemperature(xx, crest, humidity)));
    }
    return { points, colors };
  }, [crest, humidity, f]);
  const compact = useIsCompact(),
    cloudLabel = tr("Cloud base ≈ {height} m", {
      height: (Math.round(zones.lcl / 10) * 10).toLocaleString("en-US"),
    });
  const cloudBase = toScene(zones.lcl, f),
    cloudStart = cloudEdge(crest, zones.lcl);
  return (
    <>
      <ScienceStudio
        slug="rain-shadow"
        scale={tr(
          "Relief ×2.5 · parcel ascent and descent · simplified lapse rates · plants and clouds not to scale",
        )}
        trueScale={tr(
          "1 scene unit = 3 km in every direction · parcel marker, plants and clouds enlarged",
        )}
        camera={[0.7, 2.2, 8]}
      >
        <mesh geometry={terrain} receiveShadow>
          <meshStandardMaterial vertexColors roughness={0.96} side={THREE.DoubleSide} />
        </mesh>
        <PlantStand positions={plants.conifers} scale={0.075} kind="conifer" seed={5} />
        <PlantStand positions={plants.junipers} scale={0.045} kind="conifer" seed={9} />
        <GrassPatch positions={plants.shrubs} height={0.07} color="#9d9a6b" />
        <Line points={path.points} vertexColors={path.colors} lineWidth={2.4} />
        <AirStreaks crest={crest} humidity={humidity} f={f} />
        <Arrow from={[-2.95, 0.75, 0.05]} to={[-2.05, 0.75, 0.05]} color="#8fd2de" width={1.4} />
        <ParcelBubble
          position={[x, parcelY, 0.05]}
          temperature={parcel.temperature}
          saturated={saturated}
        />
        {!compact && (
          <Tag
            pos={[x, parcelY + 0.3, 0.05]}
            text={tr("{parcel} °C · {parcel2}% RH", {
              parcel: parcel.temperature.toFixed(1),
              parcel2: (parcel.relativeHumidity * 100).toFixed(0),
            })}
            tone="sandstone"
            note={tr(
              "The air parcel's temperature and relative humidity at this point, from the lab's parcel model.",
            )}
            occlude={false}
          />
        )}
        {zones.cloud && (
          <>
            <OrographicCloud crest={crest} lcl={zones.lcl} f={f} />
            <GuideLine
              points={[
                [-3, cloudBase, 0.05],
                [cloudStart, cloudBase, 0.05],
              ]}
              color="#cfe3ea"
              dashed
              dashSize={0.08}
              gapSize={0.06}
              lineWidth={1.5}
            />
            <Tag
              pos={[compact ? -1.75 : -2.45, cloudBase + 0.13, 0.05]}
              text={compact ? "3" : cloudLabel}
              title={compact ? `3\u2003${cloudLabel}` : undefined}
              tone="ice"
              note={tr(
                "Rising air cools until it reaches its dew point. Condensation then starts: the lifting condensation level. The model puts it about 125 m higher for every 1 °C between the starting temperature and dew point.",
              )}
              occlude={false}
            />
          </>
        )}
        <Tag
          pos={[
            compact ? -2.6 : -2.3,
            (compact ? 1.3 : 1.05) + (zones.cloud && cloudBase > 0.85 ? 0.45 : 0),
            0.05,
          ]}
          text={compact ? "1" : tr("Wind · windward side rising")}
          title={compact ? tr("1 · Wind · windward side rising") : undefined}
          note={tr(
            "Unsaturated air cools at about 9.8 °C/km. Above cloud base the model uses 6 °C/km; real saturated rates vary with temperature and pressure. Forest grows on the wetter windward slopes.",
          )}
          occlude={false}
        />
        <Tag
          pos={[2, 1.05, 0.05]}
          text={compact ? "2" : tr("Leeward · descending")}
          title={compact ? tr("2 · Leeward · descending") : undefined}
          note={tr(
            "Once its condensed water has rained out, the sinking air warms at about 9.8 °C/km, so it arrives warmer and drier. The lee slopes get less rain: steppe, sagebrush and scattered junipers instead of forest.",
          )}
          occlude={false}
        />
      </ScienceStudio>
      <ScienceReadout>
        {compact && (
          <div className="mb-2 text-chalk">
            {tr("1 · Wind, windward side rising · 2 · Leeward, descending")}
            {zones.cloud ? `\u20033\u2003${cloudLabel}` : ""}
          </div>
        )}
        {tr(
          "Parcel {height} m · {temp} °C · RH {rh}%. Cloud base ≈ {base} m. Leeward foot: {leeTemp} °C, {leeRh}% RH.",
          {
            height: metres.toFixed(0),
            temp: parcel.temperature.toFixed(1),
            rh: (parcel.relativeHumidity * 100).toFixed(0),
            base: Math.max(0, zones.lcl).toFixed(0),
            leeTemp: downstream.temperature.toFixed(1),
            leeRh: (downstream.relativeHumidity * 100).toFixed(0),
          },
        )}{" "}
        <br />
        {tr("Windward foot (start): 20 °C, {rh}% RH.", { rh: (humidity * 100).toFixed(0) })}{" "}
        {crest <= zones.lcl
          ? tr("This ridge is too low for the air to reach cloud base.")
          : tr("Condensation removes moisture as the air crosses the ridge.")}{" "}
        {Number.isFinite(zones.snowline) &&
          tr("Above about {height} m the air is below freezing, so snow falls there.", {
            height: (Math.round(zones.snowline / 50) * 50).toLocaleString("en-US"),
          }) + " "}
        {tr("Colors along the path show the air's temperature: blue is cold, orange is warm.")}
      </ScienceReadout>
    </>
  );
}
