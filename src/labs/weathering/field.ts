import * as T from "three";
import { landscapeNoise as noise, landscapeRandom as rand } from "../shared/landscape-noise.ts";
import { freezingJoint } from "../../lib/weathering-science.ts";

const { sin, cos, min, max } = Math;
export const H = 1.4;
export const clamp = (x: number) => min(1, max(0, x));
// A horizontal translation of matching irregular faces leaves exactly the prescribed
// cross-sectional area at every height. The width is in half-metre scene units.
export function stateAt(t: number, real: boolean) {
  const f = freezingJoint(t);
  return {
    gap: 0.04 + (f.jointWidth - 0.02) * 2 * (real ? 1 : 10),
    level: (H * f.liquidVolume) / (f.liquidVolume + f.iceVolume),
  };
}
export const joint = (y: number, z: number) =>
  0.072 * sin(5 * y + 1.3 * z) +
  0.097 * (y - 0.7) +
  0.042 * (noise(8 * y, z * 4) - 0.5) +
  0.016 * (noise(23 * y, 14 * z) - 0.5);
export const bed = (x: number, y: number, z: number) =>
  y + 0.098 * x - 0.064 * z + 0.022 * sin(5 * x + z * 2) + 0.014 * noise(6 * x, 6 * z);
export const ledge = (v: number) =>
  0.019 * (1 - Math.exp(-18 * Math.pow(sin(v * 12 + 0.56 * sin(7 * v)), 2))) + 0.012 * sin(v * 25);
export function wall(side: number, u: number, y: number, z: number) {
  const s = side * u,
    l = bed(s, y, z),
    m = noise(4 * s + z, 4 * y),
    d = noise(s * 15 + z * 4, y * 13 + z * 6);
  const wear =
    0.104 * (m - 0.5) +
    0.048 * (d - 0.5) +
    0.017 * (noise(42 * s + 13 * z, 34 * y) - 0.5) +
    ledge(l);
  const r = clamp(1.6 * u);
  const x =
    joint(y, z) +
    s *
      (1.15 -
        0.14 * y +
        0.12 * sin(4 * z + side) +
        wear -
        0.11 * Math.pow(2 * z, 6) -
        0.17 * Math.pow(y / H, 6));
  const height =
    y + r * (0.28 * m + 0.092 * d - 0.146 - 0.14 * u + 0.074 * side) * Math.pow(y / H, 5);
  const depth =
    z * (1 + r * (0.21 + wear * 1.55 - 0.36 * Math.pow(u, 9) - 0.16 * Math.pow(y / H, 10)));
  return [x, height, depth] as const;
}
export function cliff(side: number) {
  const g = new T.BoxGeometry(1, H, 1, 48, 84, 46),
    p = g.attributes.position;
  const colors = [];
  for (let i = 0; i < p.count; i++) {
    const u = clamp(0.5 + p.getX(i) * side),
      y = max(0, p.getY(i) + H / 2),
      z = p.getZ(i);
    const [x, h, w] = wall(side, u, y, z);
    p.setXYZ(i, x, h, w);
    const f = bed(u * side, y, z),
      v = sin(f * 24 + 0.99 * sin(f * 14)) + 0.22 * sin(f * 102) + 0.13 * sin(f * 207);
    const weather = noise(x * 9 + z, y * 12) + 0.48 * noise(x * 36 + z * 4, y * 42);
    const cut = Math.abs(sin(10 * x + 1.8 * y + 0.6 * noise(x * 8, y * 6) + 2 * z));
    const hairline = clamp((0.135 - cut) * 8) * clamp((weather - 0.48) * 3);
    const face = Math.floor(i / ((84 + 1) * (46 + 1)));
    if (face < 2) g.attributes.uv.setXY(i, 0.5 + z * 0.68, h * 0.57 + 0.08);
    else if (i < 2 * 85 * 47 + 2 * 49 * 47)
      g.attributes.uv.setXY(i, 0.5 + x * 0.33, 0.5 + z * 0.61);
    else g.attributes.uv.setXY(i, 0.5 + x * 0.33, h * 0.57 + 0.08);
    const col = new T.Color("#b09b88")
      .lerp(new T.Color("#ede3cb"), clamp(0.44 + 0.34 * v))
      .lerp(new T.Color("#776757"), clamp((0.013 - ledge(f)) * 22));
    col.multiplyScalar(
      (0.68 + 0.69 * weather) *
        (1 - 0.58 * hairline) *
        5.1 *
        (0.46 + 0.54 * clamp(h * 4)) *
        (0.64 + 0.36 * clamp(u * 12)),
    );
    colors.push(...col.toArray());
  }
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  g.computeVertexNormals();
  return g;
}
// Morph targets are translations in x only. Wall and fluid use the same y,z grid.
export function seam() {
  const g = new T.BoxGeometry(0.04, H, 1, 2, 84, 46),
    p = g.attributes.position,
    wider = p.clone();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i) + H / 2,
      z = p.getZ(i),
      c = joint(y, z);
    p.setXYZ(i, x + c, y, z);
    wider.setXYZ(i, c + 2 * x, y, z);
  }
  g.morphAttributes.position = [wider];
  g.computeVertexNormals();
  return g;
}
export const rootWidth = (t: number) => 0.038 + 0.162 * t * t;
export function rootPoint(t: number, u: number, k: number) {
  const j = k === 0 ? 0 : k % 2 ? 1 : -1,
    a = k === 0 ? 0 : 0.05 + 0.46 * rand(k + 4);
  const v = clamp((t * 0.85 + 0.15 - a) / (1 - a)) * u;
  const y = H - 1.31 * a - (k === 0 ? 1.31 : 0.58) * v;
  const z =
    0.41 -
    0.15 * a +
    0.029 * sin(11 * (a + v)) -
    (k === 0 ? 0.15 : 0.4 + 0.31 * rand(k + 11)) * v +
    0.035 * j * sin(7 * v);
  return [joint(y, z), y, z] as const;
}
// Signed volume of a closed, non-indexed triangle mesh in scene units.
export function volume(p: T.BufferAttribute) {
  let total = 0;
  const a = new T.Vector3(),
    b = new T.Vector3(),
    c = new T.Vector3();
  for (let i = 0; i < p.count; i += 3)
    total += a
      .fromBufferAttribute(p, i)
      .dot(b.fromBufferAttribute(p, i + 1).cross(c.fromBufferAttribute(p, i + 2)));
  return Math.abs(total) / 6;
}
export function limestone() {
  const g = new T.IcosahedronGeometry(1, 38),
    p = g.attributes.position as T.BufferAttribute,
    etched = p.clone(),
    colors = [];
  const pits = Array.from({ length: 60 }, (_, k) => {
    const z = rand(k * 3 + 1) * 2 - 1,
      phi = rand(k * 3 + 2) * Math.PI * 2,
      r = Math.sqrt(1 - z * z);
    return [r * cos(phi), r * sin(phi), z, 0.006 + 0.026 * rand(k * 3 + 3)];
  });
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    let relief = 0;
    for (const [a, b, c, r] of pits) {
      const h = clamp(1 - (1 - x * a - y * b - z * c) / r);
      relief = max(relief, h * h);
    }
    const grain = noise(23 * x + 8 * z, 17 * y + 7 * x);
    const q = 1 + 0.033 * (grain - 0.5) + 0.019 * sin(8 * x + 3 * y + z);
    p.setXYZ(i, x * q, y * q, z * q);
    const e = q - 0.24 * relief - 0.047 * grain;
    etched.setXYZ(i, x * e, y * e, z * e);
    const tint = new T.Color("#fff7dd").lerp(new T.Color("#775842"), 0.84 * relief + 0.22 * grain);
    colors.push(...tint.toArray());
  }
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  // Volume is cubic in a linear interpolation. Sample at four progress values
  // for exact, constant-time normalization, even between the two end shapes.
  const mix = p.clone();
  const values = [0, 1, 2, 3].map((k) => {
    for (let i = 0; i < mix.array.length; i++)
      mix.array[i] = p.array[i] + ((etched.array[i] - p.array[i]) * k) / 3;
    return volume(mix);
  });
  const scale = (t: number) => {
    let v = 0;
    for (let j = 0; j < 4; j++) {
      let term = values[j];
      for (let k = 0; k < 4; k++) if (j !== k) term *= (3 * t - k) / (j - k);
      v += term;
    }
    return Math.cbrt((4 * Math.PI) / (3 * v));
  };
  g.computeVertexNormals();
  const other = new T.BufferGeometry().setAttribute("position", etched);
  other.computeVertexNormals();
  g.morphAttributes.position = [etched];
  g.morphAttributes.normal = [other.attributes.normal as T.BufferAttribute];
  return { g, scale };
}
