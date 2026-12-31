import { useTexture } from "@react-three/drei";
import { useMemo, useEffect } from "react";
import * as T from "three";
// Local NASA maps. Do not mutate the loader cache used by other labs.
export function BluePlanet({ r = 1, cloud = 0.42 }: { r?: number; cloud?: number }) {
  const [day, bump, sky] = useTexture([
    "/textures/earth-day-small.webp",
    "/textures/earth-bump-small.webp",
    "/textures/clouds.png",
  ]);
  const map = useMemo(() => {
    const m = day.clone();
    m.colorSpace = T.SRGBColorSpace;
    m.anisotropy = 4;
    m.needsUpdate = true;
    return m;
  }, [day]);
  useEffect(() => () => map.dispose(), [map]);
  return (
    <>
      <mesh>
        <sphereGeometry args={[r, 96, 56]} />
        <meshStandardMaterial
          map={map}
          bumpMap={bump}
          bumpScale={r * 0.009}
          emissiveMap={map}
          emissive="#666666"
          roughness={0.81}
        />
      </mesh>
      {cloud > 0 && (
        <mesh>
          <sphereGeometry args={[r * 1.003, 80, 48]} />
          <meshBasicMaterial map={sky} transparent opacity={cloud} depthWrite={false} />
        </mesh>
      )}
    </>
  );
}
