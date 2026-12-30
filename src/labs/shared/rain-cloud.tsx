import { useEffect, useMemo } from "react";
import { Data3DTexture, LinearFilter, RedFormat } from "three";
import { ImprovedNoise } from "three/examples/jsm/math/ImprovedNoise.js";
import { useLabFrame } from "../tick";

// Sample a convective tower with a common condensation level and several
// rising lobes. The density field is shared by every time step and phase.
function density() {
  const w = 104,
    h = 68,
    d = 60,
    bytes = new Uint8Array(w * h * d);
  const noise = new ImprovedNoise();
  const lobes = [
    [0, 0.3, 0, 0.81, 0.225, 0.46],
    [0.12, 0.6, -0.02, 0.36, 0.4, 0.35],
    [-0.32, 0.45, -0.09, 0.34, 0.26, 0.35],
    [0.48, 0.41, -0.02, 0.29, 0.21, 0.33],
    [-0.09, 0.46, 0.21, 0.31, 0.25, 0.27],
  ];
  for (let k = 0, i = 0; k < d; k++)
    for (let j = 0; j < h; j++)
      for (let l = 0; l < w; l++, i++) {
        const x = (l / (w - 1)) * 2 - 1,
          y = (j / (h - 1)) * 1.26,
          z = (k / (d - 1)) * 1.24 - 0.62;
        let f = -2;
        for (const [a, b, c, rx, ry, rz] of lobes) {
          const v = 1 - Math.sqrt(((x - a) / rx) ** 2 + ((y - b) / ry) ** 2 + ((z - c) / rz) ** 2);
          f = Math.max(f, v);
        }
        if (f < -0.46) continue;
        const warp =
          0.33 * noise.noise(5 * x, 5 * y, 5 * z) +
          0.21 * noise.noise(11 * x, 11 * y, 11 * z) +
          0.11 * noise.noise(24 * x, 24 * y, 24 * z) +
          0.065 * noise.noise(46 * x, 46 * y, 46 * z);
        const edge = Math.min(
          1,
          (0.62 - Math.abs(z)) * 14,
          (1 - Math.abs(x)) * 10,
          (1.26 - y) * 10,
          y * 12,
        );
        bytes[i] = Math.round(
          255 * Math.min(1, Math.max(0, edge)) * Math.min(1, Math.max(0, (f + warp + 0.055) * 3)),
        );
      }
  const tex = new Data3DTexture(bytes, w, h, d);
  tex.format = RedFormat;
  tex.minFilter = tex.magFilter = LinearFilter;
  tex.needsUpdate = true;
  return tex;
}
export function RainCloud({ rain = 0.65 }: { rain?: number } = {}) {
  const uniforms = useMemo(
    () => ({ vapor: { value: density() }, phase: { value: 0 }, rain: { value: 0.65 } }),
    [],
  );
  useEffect(() => () => uniforms.vapor.value.dispose(), [uniforms]);
  useLabFrame((t) => {
    uniforms.rain.value = rain;
    uniforms.phase.value = t * Math.PI * 2;
  });
  return (
    <mesh position={[0, 1.32, -0.85]} scale={[2, 1.26, 1.24]}>
      <boxGeometry />
      <shaderMaterial
        transparent
        depthWrite={false}
        uniforms={uniforms}
        vertexShader={`
 varying vec3 local,eye;
 void main(){
 local=position+.5;
 eye=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz+.5;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`}
        fragmentShader={`
 uniform highp sampler3D vapor;
 uniform float phase,rain;
 varying vec3 local,eye;
 void main(){
 vec3 dir=normalize(local-eye);
 vec3 end=(step(vec3(0.),dir)-local)/mix(vec3(.000001),dir,greaterThan(abs(dir),vec3(.000001)));
 float stepSize=min(end.x,min(end.y,end.z))/36.;
 vec4 sum=vec4(0.);
 for(int i=0;i<36;i++){
 vec3 p=local+dir*((float(i)+.5)*stepSize);
 p.x+=.018*sin(phase*2.+p.y*6.)*p.y;
 float v=texture(vapor,p).r;
 if(v<.005)continue;
 vec3 sun=vec3(-.049,.095,.039);
 float shade=texture(vapor,p+sun).r*.6+texture(vapor,p+sun*2.).r*.4;
 float light=clamp(.44+(.65-rain)*.35+p.y*.73-shade*.55,0.,1.);
 vec3 c=mix(vec3(.14,.21,.32),vec3(1.,.987,.96),light);
 float a=(1.-exp(-v*stepSize*13.))*(1.-sum.a);
 sum+=vec4(c*a,a);
 if(sum.a>.992)break;
 }
 if(sum.a<.009)discard;
 gl_FragColor=vec4(sum.rgb/sum.a,sum.a);
 #include <colorspace_fragment>
 }`}
      />
    </mesh>
  );
}
