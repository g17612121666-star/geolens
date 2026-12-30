import { useGLTF, useTexture, RoundedBox } from "@react-three/drei";
import { useEffect, useMemo } from "react";
import * as T from "three";
import { useLabControls } from "@/lib/store/lab-controls";
import { fromPlate, sediment, toPlate } from "./settling";

const colors = ["#dcaf63", "#99724f", "#98492e"];
const bottom = 0.228,
  column = 1.47,
  surface = 2.45;
const vertexShader = `
varying vec3 direction;
varying vec3 normalV;
varying vec3 local;
void main(){
  local=position;
  vec4 p=modelViewMatrix*vec4(position,1.);
  direction=-p.xyz;
  normalV=normalMatrix*normal;
  gl_Position=projectionMatrix*p;
}`;

function Vessel() {
  const { nodes } = useGLTF("/models/scientific/soil-jar.glb");
  const [glass, lid] = useMemo(
    () =>
      ["Glass", "Lid"].map((name) => {
        const g = (nodes[name] as T.Mesh).geometry.clone();
        g.computeVertexNormals();
        return g;
      }),
    [nodes],
  );
  useEffect(
    () => () => {
      glass.dispose();
      lid.dispose();
    },
    [glass, lid],
  );
  return (
    <group scale={18}>
      <mesh geometry={glass} renderOrder={4}>
        <shaderMaterial
          transparent
          depthWrite={false}
          vertexShader={vertexShader}
          fragmentShader={`
    varying vec3 direction;
    varying vec3 normalV;
    void main(){
      vec3 n=normalize(normalV), v=normalize(direction);
      float rim=pow(1.-abs(dot(n,v)),2.8);
      vec3 ray=reflect(-v,n);
      float strip=pow(max(0.,dot(normalize(ray.xz),normalize(vec2(-.96,.28)))),82.);
      float glint=pow(max(0.,dot(ray,normalize(vec3(.8,.4,.44)))),25.);
      vec3 c=mix(vec3(.14,.42,.49),vec3(.032,.13,.14),rim);
      gl_FragColor=vec4(mix(c,vec3(1.),min(1.,strip+glint)),.07+.66*rim+.39*strip+.5*glint);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`}
        />
      </mesh>
      <mesh geometry={lid} castShadow>
        <shaderMaterial
          vertexShader={vertexShader}
          fragmentShader={`
      varying vec3 direction;
      varying vec3 normalV;
      varying vec3 local;
      void main(){
       vec3 n=normalize(normalV), r=reflect(-normalize(direction),n);
       float knurl=sin(136.*atan(local.x,local.z));
       float brushed=.86+.09*knurl+.05*sin(local.y*9700.);
       float studio=.23+.45*abs(r.y)+.46*pow(abs(r.x),8.)+.32*pow(abs(r.z),28.);
       gl_FragColor=vec4(vec3(.66,.74,.77)*studio*brushed,1.);
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
      }`}
        />
      </mesh>
    </group>
  );
}

function Suspended({
  fraction,
  amount,
  level,
  index,
  t,
}: {
  fraction: number;
  amount: number;
  level: number;
  index: number;
  t: number;
}) {
  const geometry = useMemo(() => {
    const p = [];
    for (let i = 0; i < 36 * fraction; i++) {
      const r = 0.922 * Math.sqrt(((i + 1) * 0.754877666) % 1);
      const a = i * 2.399963;
      p.push(r * Math.sin(a), ((i + 1) * 0.56984029) % 1, r * Math.cos(a));
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    return g;
  }, [fraction]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  const depth = (surface - level) * amount;
  return (
    <points geometry={geometry} position-y={level} scale-y={depth} rotation-y={(index + 1) * t * 2}>
      <pointsMaterial
        color={colors[index]}
        size={[0.032, 0.018, 0.012][index]}
        transparent
        opacity={Math.min(0.89, amount * 3)}
        depthWrite={false}
      />
    </points>
  );
}

function Deposit({ index, height, base }: { index: number; height: number; base: number }) {
  const uniforms = useMemo(
    () => ({ tint: { value: new T.Color(colors[index]) }, freq: { value: [55, 115, 185][index] } }),
    [index],
  );
  return (
    <mesh position-y={base + height / 2} scale-y={height}>
      <cylinderGeometry args={[0.953, 0.953, 1, 80]} />
      <shaderMaterial
        uniforms={uniforms}
        vertexShader={vertexShader}
        fragmentShader={`
    varying vec3 local;
    varying vec3 normalV;
    uniform vec3 tint;
    uniform float freq;
    float hash(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
    void main(){
      float grain=hash(floor(local*freq));
      float light=.53+.56*max(0.,dot(normalize(normalV),normalize(vec3(-.4,.5,.8))));
      float lamina=.92+.07*sin(42.*local.y+.9*sin(local.x*6.));
      float shadow=smoothstep(-.5,-.42,local.y);
      gl_FragColor=vec4(tint*light*lamina*(.72+.65*grain)*(.68+.32*shadow),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`}
      />
    </mesh>
  );
}
function Contents({ sand, clay }: { sand: number; clay: number }) {
  const t = useLabControls((s) => s.t);
  const real = useLabControls((s) => s.trueScale);
  const layers = sediment(sand, clay, t);
  const level = bottom + (column * layers.reduce((sum, l) => sum + l.deposit, 0)) / 100;
  const cloud = layers.reduce((sum, l) => sum + l.suspended, 0) / 100;
  const water = new T.Color("#63c3cc").lerp(new T.Color("#b28048"), Math.sqrt(cloud));
  return (
    <>
      {layers.map(
        (l, i) =>
          l.deposit > 0 && (
            <Deposit
              key={i}
              index={i}
              height={(column * l.deposit) / 100}
              base={
                bottom + (column * layers.slice(0, i).reduce((sum, m) => sum + m.deposit, 0)) / 100
              }
            />
          ),
      )}
      {layers.map(
        (l, i) =>
          !real &&
          l.suspended > 0 && (
            <Suspended
              fraction={l.fraction}
              key={i}
              amount={l.suspended / l.fraction}
              level={level}
              index={i}
              t={t}
            />
          ),
      )}
      <mesh position-y={(surface + level) / 2} scale-y={surface - level} renderOrder={2}>
        <cylinderGeometry args={[0.95, 0.95, 1, 80]} />
        <meshStandardMaterial
          color={water}
          transparent
          opacity={0.27 + 0.45 * Math.sqrt(cloud)}
          roughness={0.16}
          depthWrite={false}
        />
      </mesh>
      <mesh position-y={surface} rotation-x={Math.PI / 2}>
        <torusGeometry args={[0.948, 0.012, 6, 72]} />
        <meshBasicMaterial color={water} />
      </mesh>
    </>
  );
}
export function Bench({
  sand,
  clay,
  choose,
}: {
  sand: number;
  clay: number;
  choose: (a: number, b: number) => void;
}) {
  const source = useTexture("/field-guides/texture.png");
  const chart = useMemo(() => {
    const copy = source.clone();
    copy.colorSpace = T.SRGBColorSpace;
    copy.anisotropy = 4;
    copy.needsUpdate = true;
    return copy;
  }, [source]);
  useEffect(() => () => chart.dispose(), [chart]);
  const [u, v] = toPlate(sand, clay);
  const w = 3.02,
    h = (w * 878) / 916;
  return (
    <group position-y={-1.56}>
      <RoundedBox args={[6.12, 0.19, 2.5]} radius={0.078} position={[0, -0.125, 0]}>
        <meshStandardMaterial color="#25464a" roughness={0.38} />
      </RoundedBox>
      <RoundedBox args={[6.06, 0.056, 2.44]} radius={0.022} position={[0, -0.03, 0]}>
        <meshStandardMaterial color="#c7cec3" />
      </RoundedBox>
      <group position={[-1.74, 0, 0]}>
        <Vessel />
        <Contents sand={sand} clay={clay} />
        {Array.from({ length: 11 }, (_, i) => (
          <mesh key={i} position={[-0.66, bottom + i * 0.1 * column, 0.82]} rotation-y={-0.65}>
            <boxGeometry args={[i % 5 === 0 ? 0.22 : 0.11, 0.016, 0.015]} />
            <meshBasicMaterial color="#f9fff3" />
          </mesh>
        ))}
      </group>
      <group position={[1.19, 1.57, -0.18]} rotation-x={-0.18}>
        <RoundedBox args={[3.38, 3.18, 0.17]} radius={0.08}>
          <meshStandardMaterial color="#244447" roughness={0.42} />
        </RoundedBox>
        <RoundedBox args={[3.25, 3.05, 0.042]} radius={0.02} position-z={0.09}>
          <meshBasicMaterial color="#fffdf4" />
        </RoundedBox>
        <mesh
          position-z={0.115}
          onClick={(e) => {
            if (!e.uv || e.delta > 5) return;
            const sample = fromPlate(e.uv.x, e.uv.y);
            if (sample) {
              e.stopPropagation();
              choose(sample.sand, sample.clay);
            }
          }}
        >
          <planeGeometry args={[w, h]} />
          <meshBasicMaterial map={chart} transparent alphaTest={0.2} toneMapped={false} />
        </mesh>
        <group position={[(u - 0.5) * w, (v - 0.5) * h, 0.146]}>
          <mesh>
            <torusGeometry args={[0.086, 0.015, 12, 44]} />
            <meshBasicMaterial color="#11343b" />
          </mesh>
          <mesh>
            <sphereGeometry args={[0.054, 20, 12]} />
            <meshStandardMaterial color="#05e9df" roughness={0.23} />
          </mesh>
        </group>
      </group>
    </group>
  );
}
