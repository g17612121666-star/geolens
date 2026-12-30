import { useEffect, useMemo } from "react";
import { DoubleSide, type BufferGeometry } from "three";
import { useLabFrame } from "../tick";

// Perturb the optical normal only. Depth probes and the temperature field
// must stay on the calibrated section even while the wave crests travel.
export function Swell({
  geometry,
  shadow = 9,
  thermal = false,
  bay = false,
}: {
  geometry: BufferGeometry;
  shadow?: number;
  thermal?: boolean;
  bay?: boolean;
}) {
  const uniforms = useMemo(
    () => ({
      phase: { value: 0 },
      cloud: { value: shadow },
      thermal: { value: thermal },
      bay: { value: bay },
    }),
    [shadow, thermal, bay],
  );
  useLabFrame((t) => {
    uniforms.phase.value = 2 * Math.PI * t;
  });
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <mesh geometry={geometry}>
      <shaderMaterial
        vertexColors
        uniforms={uniforms}
        side={DoubleSide}
        vertexShader={`
 varying vec3 tint;
 varying vec3 p;
 varying vec2 st;
 varying vec3 ray;
 void main(){
  p=position;tint=color;st=uv;
  vec4 view=modelViewMatrix*vec4(position,1.);
  ray=mat3(modelViewMatrix)*vec3(0.,1.,0.);
  ray=vec3(dot(normalize(-view.xyz),normalize(ray)),0.,0.);
  gl_Position=projectionMatrix*view;
 }`}
        fragmentShader={`
 varying vec3 tint;
 varying vec3 p;
 varying vec2 st;
 varying vec3 ray;
 uniform float phase,cloud;
 uniform bool thermal,bay;
 void main(){
  vec2 q=p.xz;
  float h=sin(q.x*11.+q.y*15.-phase*3.)+.43*sin(q.x*29.-q.y*31.+phase*5.);
  float a=sin(q.y*58.+q.x*7.+2.9*h+phase*8.);
  float b=cos(q.y*126.-q.x*22.+a*1.25-phase*11.);
  float fine=sin(q.x*72.+q.y*43.+phase*6.+h*3.);
  float s=.47*a+.29*b+.24*fine;
  float glint=smoothstep(.76,.99,s);
  float edge=min(st.x,1.-st.x);
  float shelf=1.-smoothstep(.0,.085,edge);
  float caustic=1.-smoothstep(0.,.008,abs(edge-.016-.004*h));
  vec3 c=tint*(.97+.12*s);
  if(bay)caustic=0.;
  if(!thermal&&!bay)c=mix(c,vec3(.014,.51,.53),shelf*.72);
  float fresnel=pow(1.-clamp(abs(ray.x),0.,1.),4.);
  c=mix(c,vec3(.47,.81,.95),fresnel*(thermal?.09:.38));
  c+=vec3(.89,.96,1.)*(glint*.25+caustic*(.08+.07*s));
  vec2 d=(q-vec2(cloud+.18,-.84))*vec2(1.65,2.5);
  c*=1.-.26*exp(-dot(d,d));
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
 }`}
      />
    </mesh>
  );
}
