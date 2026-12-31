import { useMemo, useRef, useEffect } from "react";
import * as T from "three";
import { landscapeRandom as random, landscapeNoise as noise } from "../shared/landscape-noise";
import { useLabFrame } from "../tick";
import { routes, sat } from "./province";
// A shared volume field keeps the bedding continuous across broken faces.
const vertex = `
 varying vec3 p;
 varying vec3 norm;
 uniform float molten;
 uniform float progress;
 void main(){
 p=position;
 norm=normalMatrix*normal;
 vec3 q=p;
 q.y*=1.-.36*molten;
 q.xz*=1.+.2*molten;
 q.y+=molten*.036*sin(5.*p.x+13.*progress)*sin(6.*p.z+7.*progress);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);
 }`;
const fragment = `
 varying vec3 p;
 varying vec3 norm;
 uniform float progress;
 uniform float molten;
 uniform float loose;
 uniform int sourceKind;
 uniform int targetKind;
 float hash(vec3 p){
 p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);
 }
 float n(vec3 x){
 vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 vec3 e=vec3(1.,0.,0.);
 return mix(mix(mix(hash(i),hash(i+e),f.x),mix(hash(i+e.yxy),hash(i+e.xxy),f.x),f.y),
 mix(mix(hash(i+e.yyx),hash(i+e.xyx),f.x),mix(hash(i+e.yxx),hash(i+1.),f.x),f.y),f.z);
 }
 vec3 mineral(int rock,vec3 q,float grain,float fleck) {
 if(rock==0){
 float k=n(13.*q+fleck*.9);
 vec3 base=mix(vec3(.91,.82,.72),vec3(.77,.43,.34),smoothstep(.32,.51,k));
 base=mix(base,vec3(.49,.47,.46),smoothstep(.55,.60,k));
 return mix(base,vec3(.115,.095,.105),smoothstep(.64,.7,k+.12*(grain-.5)));
 }
 if(rock==1||rock==3){
 float bed=q.y-.14*q.x+.032*sin(3.*q.x+q.z)+.04*n(4.*q);
 float crossBed=sin(91.*(bed+fract(3.*bed)*q.x*.092));
 float band=sin(bed*19.)+.32*crossBed+.3*grain;
 return mix(vec3(.53,.25,.13),vec3(1.,.79,.51),.49+.29*band);
 }
 if(rock==2){
 float fold=q.y+.17*sin(4.*q.x+q.z+3.*q.y)+.13*q.x+.08*n(q*6.)+.024*fleck;
 float peak=sin(24.*fold+1.4*sin(13.*fold))*.64+.31*sin(103.*fold)+.18*grain;
 return mix(vec3(.14,.15,.16),vec3(.93,.85,.73),smoothstep(-.53,.65,peak));
 }
 float stream=n(q*3.+progress*vec3(.4,-1.4,.2))+.24*n(12.*q+progress);
 return mix(vec3(.77,.11,.015),vec3(1.,.88,.28),smoothstep(.32,.91,stream));
 }
 void main(){
 float grain=n(p*117.);
 float fleck=n(p*44.);
 float field=n(p*4.)*.63+.24*n(p*13.)+.13*fleck;
 if(loose>0.&&field<loose*1.22-.11)discard;
 vec3 a=mineral(sourceKind,p,grain,fleck),b=mineral(targetKind,p,grain,fleck);
 float f=smoothstep(field*.91-.075,field*.91+.075,progress*1.22-.11);
 if(sourceKind==4||targetKind==4){
 float front=abs(field-.5)*1.85;
 float liquid=smoothstep(front-.08,front+.07,molten*1.25-.09);
 f=targetKind==4?liquid:1.-liquid;
 }
 vec3 col=mix(a,b,f);
 vec3 light=normalize(vec3(-.53,.84,.62));
 vec3 normalV=normalize(norm);
 float diffuse=.51+.6*max(0.,dot(normalV,light))+.11*normalV.y;
 float hot=sourceKind==4?1.-f:(targetKind==4?f:0.);
 float spec=pow(max(0.,dot(normalV,normalize(light+vec3(0.,0.,1.)))),12.);
 col*=mix(diffuse*(.78+.28*grain+.17*fleck),1.,hot);
 col+=spec*(.04+.19*step(.72,grain));
 gl_FragColor=vec4(pow(max(col,vec3(0.)),vec3(2.2)),1.);
 #include <colorspace_fragment>
 }`;
function stone() {
  const g = new T.IcosahedronGeometry(1, 38);
  const a = g.attributes.position;
  for (let i = 0; i < a.count; i++) {
    const x = a.getX(i),
      y = a.getY(i),
      z = a.getZ(i);
    const face = Math.max(
      0.68,
      Math.abs(0.88 * x + 0.34 * y),
      Math.abs(0.93 * y - 0.13 * z),
      Math.abs(0.95 * z - 0.2 * x),
      0.81 * x - 0.61 * y + 0.4 * z,
    );
    const d =
      (0.89 +
        0.135 * noise(3 * x + z, 4 * y - z) +
        0.057 * noise(17 * x + 7 * z, 12 * y - 6 * z) +
        0.024 * noise(39 * x, 34 * y + 27 * z)) /
      face;
    a.setXYZ(i, 1.32 * x * d, 0.81 * y * d, z * d);
  }
  g.computeVertexNormals();
  return g;
}
export function Sample({ route }: { route: number }) {
  const [from, to] = routes[route];
  const material = useRef<T.ShaderMaterial>(null),
    mesh = useRef<T.Mesh>(null),
    grains = useRef<T.InstancedMesh>(null);
  const shape = useMemo(stone, []);
  useEffect(() => () => shape.dispose(), [shape]);
  const uniforms = useMemo(
    () => ({
      progress: { value: 0 },
      molten: { value: 0 },
      loose: { value: 0 },
      sourceKind: { value: from },
      targetKind: { value: to },
    }),
    [from, to],
  );
  const particles = useMemo(
    () =>
      Array.from({ length: 1600 }, (_, i) => {
        const r = Math.sqrt(random(i * 7 + 1)),
          angle = random(i * 7 + 2) * Math.PI * 2;
        return {
          x: r * Math.cos(angle),
          z: r * Math.sin(angle),
          h: random(i * 7 + 3),
          s: 0.038 + 0.067 * random(i * 7 + 4),
          a: random(i * 7 + 5) * 6.28,
        };
      }),
    [],
  );
  const d = useMemo(() => new T.Object3D(), []);
  useLabFrame((t) => {
    const loose = from === 3 ? 1 - t : to === 3 ? t : 0;
    material.current!.uniforms.progress.value = t;
    material.current!.uniforms.molten.value = from === 4 ? 1 - t : to === 4 ? t : 0;
    material.current!.uniforms.loose.value = loose;
    mesh.current!.visible = loose < 0.91;
    const inst = grains.current;
    if (!inst) return;
    inst.visible = loose > 0.08;
    if (!inst.visible) return;
    particles.forEach(({ x, z, h, s, a }, i) => {
      const r = Math.hypot(x, z);
      d.position.set(
        x * (1.32 + 0.69 * loose),
        -0.81 + s + h * ((1 - loose) * 1.62 + loose * 1.03 * (1 - r)),
        z * (1 + 0.36 * loose),
      );
      d.rotation.set(a + loose * 3, 9 * h, 2 * a - loose);
      d.scale.set(1, 0.74, 0.93).multiplyScalar(s * sat((loose - 0.08) * 3));
      d.updateMatrix();
      inst.setMatrixAt(i, d.matrix);
      if (!inst.instanceColor || !inst.userData.colored)
        inst.setColorAt(
          i,
          new T.Color(["#bc713b", "#d39954", "#eabe83", "#9a643d", "#f3d5ae", "#724632"][i % 6]),
        );
    });
    inst.userData.colored = true;
    inst.instanceMatrix.needsUpdate = true;
  });
  return (
    <>
      {/* Reserve the full extent of both the spreading melt and loose pile before playback. */}
      <mesh visible={false} userData={{ fitProxy: true }}>
        <boxGeometry args={[4.22, 1.86, 2.94]} />
      </mesh>
      <mesh ref={mesh} geometry={shape}>
        <shaderMaterial
          ref={material}
          vertexShader={vertex}
          fragmentShader={fragment}
          uniforms={uniforms}
        />
      </mesh>
      {(from === 3 || to === 3) && (
        <instancedMesh
          ref={grains}
          args={[undefined, undefined, particles.length]}
          frustumCulled={false}
        >
          <icosahedronGeometry args={[1, 0]} />
          <meshStandardMaterial roughness={0.89} flatShading />
        </instancedMesh>
      )}
    </>
  );
}
