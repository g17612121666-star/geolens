import * as THREE from "three";
import { useMemo } from "react";

// Keep the geometry in charge of the level. Surface ripples are optical only.
// The signed elevation on the transect distinguishes the crest and drawdown.
const vertex = `
varying vec3 p;
varying float slope;
void main(){
  p=position;
  slope=normal.x;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`;
const fragment = `
varying vec3 p;
varying float slope;
uniform float wind;
uniform float surge;
float hash(vec2 v){
 vec3 q=fract(v.xyx*vec3(.1031,.103,.0973));
 q+=dot(q,q.yzx+33.33);
 return fract((q.x+q.y)*q.z);
}
float noise2(vec2 q){
 vec2 i=floor(q),r=fract(q);
 r=r*r*(3.-2.*r);
 return mix(mix(hash(i),hash(i+vec2(1,0)),r.x),
            mix(hash(i+vec2(0,1)),hash(i+1.),r.x),r.y);
}
void main(){
 vec2 q=p.xz;
 float swell=noise2(q*vec2(7.,4.));
 float r=noise2(q*vec2(48.,12.)+swell*3.);
 float chop=noise2(q*vec2(115.,28.)+r*2.);
 float shallow=smoothstep(surge>.5?1.55:-.45,2.59,p.x+swell*.12);
 vec3 c=mix(vec3(.006,.074,.154),vec3(.017,.389,.37),shallow);
 c*=.83+.27*swell+.23*(chop-.5);
 if(surge>.5){
   c=mix(c,vec3(.042,.115,.158),wind*.58);
   float foam=smoothstep(.7,.93,r*.68+chop*.32)*wind;
   c+=vec3(.71,.87,.91)*foam;
 }else{
   c=mix(c,vec3(.06,.66,.74),smoothstep(.0,.114,p.y)*.94);
   c=mix(c,vec3(.003,.027,.096),smoothstep(.0,.046,-p.y)*.9);
   c*=1.+clamp(slope,-.5,.5)*.85;
   c+=vec3(.42,.76,.8)*smoothstep(.047,.16,p.y)*(.18+.25*r);
 }
 c+=vec3(.31,.49,.55)*smoothstep(.76,.95,chop)*(.12+wind*.45);
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
}`;
export function ShelfWater({ wind }: { wind?: number }) {
  const uniforms = useMemo(
    () => ({
      wind: { value: (wind ?? 0) / 45 },
      surge: { value: wind === undefined ? 0 : 1 },
    }),
    [wind],
  );
  return (
    <shaderMaterial
      vertexShader={vertex}
      fragmentShader={fragment}
      uniforms={uniforms}
      side={THREE.DoubleSide}
    />
  );
}

export function WaterSection({ depth, opacity = 1 }: { depth: number; opacity?: number }) {
  return (
    <shaderMaterial
      uniforms={{ depthExtent: { value: depth }, alpha: { value: opacity } }}
      transparent={opacity < 1}
      depthWrite={opacity === 1}
      side={THREE.DoubleSide}
      vertexShader={`varying float y;
      void main(){ y=position.y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`}
      fragmentShader={`varying float y;
      uniform float depthExtent;
      uniform float alpha;
      void main(){
        float t=clamp(-y/depthExtent,0.,1.);
        vec3 water=mix(vec3(.009,.246,.315), vec3(.004,.036,.097),sqrt(t));
        gl_FragColor=vec4(water,alpha);
        #include <colorspace_fragment>
      }`}
    />
  );
}
