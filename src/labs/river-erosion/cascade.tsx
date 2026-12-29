import { useMemo, useEffect, useRef } from "react";
import * as THREE from "three";
import { useLabFrame } from "../tick";
import { waterfallLip } from "@/lib/fluvial-science";
import { cascadePoint, riverSection } from "@/lib/waterfall-science";
import { landscapeRandom as random } from "../shared/landscape-noise";

type Part = "inlet" | "drop" | "pool";
function sheet(p: number, part: Part) {
  const lip = waterfallLip(p),
    pos: number[] = [],
    uv: number[] = [],
    indices: number[] = [];
  const rows = 90,
    cols = 48;
  for (let i = 0; i <= rows; i++)
    for (let j = 0; j <= cols; j++) {
      const t = i / rows,
        u = (2 * j) / cols - 1,
        k = i * (cols + 1) + j;
      if (part === "drop") {
        pos.push(...cascadePoint(p, u, t));
        uv.push(u, t);
      } else {
        const upper = part === "inlet",
          x = upper ? -3 + t * (lip + 3 + 0.065) : lip + 0.13 + t * (3 - lip - 0.13);
        const r = riverSection(x, p, upper);
        pos.push(x, r.surface, r.center + u * r.width);
        uv.push(u, x - lip);
      }
      if (i && j) indices.push(k - cols - 2, k - 1, k, k - cols - 2, k, k - cols - 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(indices);
  return g;
}

const vertex = /* glsl */ `
uniform float seconds;
varying vec2 coord;
void main(){
 coord=uv;
 vec3 p=position;
 #ifdef FALL
 float flutter=sin(uv.x*26.+sin(uv.x*14.)+4.*(uv.y-seconds*.64));
 p.x+=.026*flutter*uv.y;
 p.z+=.016*sin(13.*uv.x+6.*uv.y-4.*seconds)*uv.y;
 #else
 p.y+=.0035*sin(coord.x*7.+coord.y*35.-7.*seconds)*sin(coord.x*19.-3.*seconds);
 #endif
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`;
const fragment = /* glsl */ `
uniform float seconds;
varying vec2 coord;
float hash(vec2 p){
 vec3 v=fract(p.xyx*vec3(.1031,.103,.0973));
 v+=dot(v,v.yzx+33.33);return fract((v.x+v.y)*v.z);
}
float n(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
void main(){
 float x=coord.x,y=coord.y,t=seconds;
 vec3 c;
 float alpha=1.;
 #ifdef FALL
 // y is flight time, so a streak accelerates as it descends.
 float lane=x+.035*y*sin(12.*x+6.*y-4.*t);
 float ribs=n(vec2(lane*15.,y*.75-.36*t));
 float streak=n(vec2(lane*51.,y*5.-3.2*t));
 float lace=n(vec2(lane*84.,y*17.-10.88*t));
 float w=.4*ribs+.35*streak+.25*lace;
 float strand=smoothstep(.16,.76,w+.28*y);
 c=mix(vec3(.035,.26,.29),vec3(.79,.94,.96),strand);
 c+=.115*lace*y;
 alpha=smoothstep(.13,.53,w+.16*y)*(1.-smoothstep(.81,1.,abs(x)-.09*lace));
 alpha=mix(1.,alpha,smoothstep(.01,.35,y));
 #else
 float margin=smoothstep(.56,1.,abs(x));
 float s=y-.46*t;
 float broad=n(vec2(x*4.,s*5.));
 float chop=n(vec2(x*13.+broad*2.,s*18.+broad*5.));
 float glint=n(vec2(x*24.+chop*2.,s*36.));
 float foam=margin*.32+.12*smoothstep(.55,.83,chop);
 float shallow=margin;
 #ifdef POOL
 float dist=length(vec2((y-.62)*1.7,x*.86));
 float ring=sin(dist*39.-8.*t+broad*4.);
 foam+=1.04*(1.-smoothstep(.13,.62,dist+.24*(chop-.5)))+.17*ring*exp(-dist*1.4);
 shallow+=smoothstep(.88,1.7,y)*.56;
 #else
 foam+=.28*smoothstep(-.54,.06,y);
 shallow+=.43;
 #endif
 c=mix(vec3(.009,.103,.128),vec3(.04,.255,.248),clamp(shallow+.32*broad,0.,1.));
 c*=.68+.54*chop+.29*glint;
 c+=vec3(.23,.32,.39)*smoothstep(.76,.94,.45*glint+.55*chop);
 c=mix(c,vec3(.83,.98,1.),smoothstep(.46,.95,foam+.37*glint+.21*chop));
 #endif
 gl_FragColor=vec4(c,alpha);
 #include <colorspace_fragment>
}`;

const sprayVertex = /* glsl */ `
uniform float seconds;
attribute vec3 seed;
varying float fade;
void main(){
 float t=fract(seed.x+seconds*(.72+seed.z*.91));
 vec3 p=position;
 p.x+=t*(.09+seed.y*.47);
 p.z+=(seed.x-.5)*.58*t;
 p.y+=4.*t*(1.-t)*(.055+.26*seed.z);
 fade=sin(t*3.14159);
 vec4 v=modelViewMatrix*vec4(p,1.);
 gl_Position=projectionMatrix*v;
 gl_PointSize=(seed.y>.87?100.:18.)/max(1.,-v.z);
}`;
const sprayFragment = /* glsl */ `
varying float fade;
void main(){
 vec2 d=gl_PointCoord*2.-1.;
 gl_FragColor=vec4(.85,.98,1.,.54*fade*pow(max(0.,1.-dot(d,d)),2.));
}`;

export function Cascade({ progress }: { progress: number }) {
  // Fiber copies uniform descriptors onto each shader. Drive the actual
  // materials so the inlet, falling sheet, foam and spray stay in sync.
  const materials = useRef<Partial<Record<Part | "spray", THREE.ShaderMaterial | null>>>({});
  useLabFrame((t) => {
    for (const key of ["inlet", "drop", "pool", "spray"] as const) {
      const shader = materials.current[key];
      if (shader) shader.uniforms.seconds.value = t * 45;
    }
  });
  const meshes = useMemo(() => {
    const spray = new THREE.BufferGeometry(),
      pos: number[] = [],
      seed: number[] = [];
    for (let i = 0; i < 460; i++) {
      const [x, y, z] = cascadePoint(progress, random(i + 230) * 1.9 - 0.95, 1);
      pos.push(x + random(i + 922) * 0.15 - 0.06, y, z);
      seed.push(random(i + 1477), random(i + 761), random(i + 2138));
    }
    spray.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    spray.setAttribute("seed", new THREE.Float32BufferAttribute(seed, 3));
    return {
      inlet: sheet(progress, "inlet"),
      drop: sheet(progress, "drop"),
      pool: sheet(progress, "pool"),
      spray,
    };
  }, [progress]);
  useEffect(
    () => () => {
      Object.values(meshes).forEach((g) => g.dispose());
    },
    [meshes],
  );
  return (
    <>
      {(["inlet", "pool", "drop"] as const).map((part) => (
        <mesh key={part} geometry={meshes[part]} renderOrder={part === "drop" ? 1 : 0}>
          <shaderMaterial
            vertexShader={vertex}
            fragmentShader={fragment}
            side={THREE.DoubleSide}
            ref={(material) => {
              materials.current[part] = material;
            }}
            uniforms={{ seconds: { value: 0 } }}
            defines={{ [part === "drop" ? "FALL" : part.toUpperCase()]: 1 }}
            transparent={part === "drop"}
            depthWrite={part !== "drop"}
          />
        </mesh>
      ))}
      <points geometry={meshes.spray} renderOrder={2}>
        <shaderMaterial
          ref={(material) => {
            materials.current.spray = material;
          }}
          uniforms={{ seconds: { value: 0 } }}
          vertexShader={sprayVertex}
          fragmentShader={sprayFragment}
          transparent
          depthWrite={false}
        />
      </points>
    </>
  );
}
