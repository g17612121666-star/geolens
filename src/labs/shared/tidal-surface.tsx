import { useEffect, useMemo, useLayoutEffect, useRef } from "react";
import * as T from "three";
import { patch, type Ground } from "./relief-geometry";
import { contour } from "./shores";
import { useLabFrame } from "../tick";

const vertex = `
attribute float bottomY;
varying vec3 p;
varying float depth, rim;
void main(){
 rim=step(.4999,max(abs(uv.x-.5),abs(uv.y-.5)));
 p=position;
 depth=p.y-bottomY;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`;
const fragment = `
varying vec3 p;
varying float depth, rim;
uniform float clockTime, wind, wave, mud;
float hash(vec2 p){
 vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
 q+=dot(q,q.yzx+33.33);
 return fract((q.x+q.y)*q.z);
}
float noise(vec2 p){
 vec2 i=floor(p),q=fract(p);
 q=q*q*(3.-2.*q);
 return mix(mix(hash(i),hash(i+vec2(1,0)),q.x),mix(hash(i+vec2(0,1)),hash(i+1.),q.x),q.y);
}
void main(){
 if(depth<-.001)discard;
 vec2 q=p.xz+vec2(-clockTime*.006,clockTime*.017);
 float a=noise(q*vec2(5.,7.));
 float b=noise(q*vec2(12.,36.)+2.7*a);
 float c=noise(q*vec2(26.,98.)+1.9*b);
 float shoal=1.-smoothstep(.0,.37,depth);
 vec3 sea=mix(vec3(.005,.071,.15),vec3(.025,.43,.41),shoal);
 sea=mix(sea,vec3(.062,.136,.194),.44*wind);
 sea=mix(sea,vec3(.29,.216,.089),mud*(.38+.43*shoal));
 sea*=.72+.2*a+.23*b+.12*c;
 float edge=(1.-smoothstep(.003,.055,depth))*(.45+.5*b);
 float roll=sin(145.*depth+clockTime+2.*a);
 float surf=smoothstep(.55,.95,roll)*shoal*shoal*smoothstep(.3,.7,b);
 float foam=max(edge,surf*.78)*(1.-.85*mud);
 foam+=wind*smoothstep(.69,.91,.55*b+.45*c);
 sea=mix(sea,vec3(.84,.97,.98),clamp(foam,0.,1.));
 sea+=vec3(.34,.42,.41)*smoothstep(.77,.95,c)*(.25+wind);
 if(wave>.5){
   sea=mix(sea,vec3(.018,.66,.81),smoothstep(.005,.16,p.y));
   sea=mix(sea,vec3(.002,.022,.076),smoothstep(.0,.09,-p.y));
 }
 gl_FragColor=vec4(mix(sea,vec3(.009,.091,.136),smoothstep(.0,.07,rim)),1.);
 #include <colorspace_fragment>
}`;
const zero = () => 0;
export function TidalSurface({
  bed,
  level = zero,
  wind = 0.17,
  mud = 0,
  wave = false,
  wet,
}: {
  bed: Ground;
  level?: Ground;
  wind?: number;
  mud?: number;
  wave?: boolean;
  wet?: (x: number, z: number) => boolean;
}) {
  const material = useRef<T.ShaderMaterial>(null);
  const uniforms = useMemo(
    () => ({
      wind: { value: wind },
      mud: { value: mud },
      wave: { value: wave ? 1 : 0 },
      clockTime: { value: 0 },
    }),
    [wind, mud, wave],
  );
  useLabFrame((t) => {
    if (material.current) material.current.uniforms.clockTime.value = t * 48;
  });
  const mesh = useMemo(() => {
    const g = patch(202, 146, (u, v, c) => {
      const [x, z] = contour(
        Math.min(1, Math.max(0, (u * 202 - 1) / 200)),
        Math.min(1, Math.max(0, (v * 146 - 1) / 144)),
      );
      c.set(0xffffff);
      return [x, 0, z];
    });
    const p = g.attributes.position,
      heights = new Float32Array(p.count);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        z = p.getZ(i);
      heights[i] = wet && !wet(x, z) ? 10 : bed(x, z);
    }
    g.setAttribute("bottomY", new T.BufferAttribute(heights, 1));
    return g;
  }, [bed, wet]);
  useLayoutEffect(() => {
    const p = mesh.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const y = level(p.getX(i), p.getZ(i));
      const side = i % 203 === 0 || i % 203 === 202 || i < 203 || i >= 146 * 203;
      p.setY(i, side ? Math.min(y, mesh.attributes.bottomY.getX(i)) : y);
    }
    p.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [mesh, level]);
  useEffect(() => () => mesh.dispose(), [mesh]);
  return (
    <mesh geometry={mesh}>
      <shaderMaterial
        ref={material}
        uniforms={uniforms}
        vertexShader={vertex}
        fragmentShader={fragment}
        side={T.DoubleSide}
      />
    </mesh>
  );
}
