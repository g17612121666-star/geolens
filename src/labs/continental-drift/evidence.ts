import { Vector3, Quaternion } from "three";
import { latLonToXYZ } from "../../lib/geo.ts";
export const step = (age: number) => Math.max(0, Math.min(25, Math.round(age / 10)));
export const unit = ([lat, lon]: number[]) => new Vector3(...latLonToXYZ(lat, lon));
export function measure(a: number[], b: number[]) {
  const first = unit(a),
    last = unit(b),
    angle = first.angleTo(last);
  const rotation = new Quaternion().setFromUnitVectors(first, last);
  const arc = Array.from({ length: 65 }, (_, i) =>
    first.clone().applyQuaternion(new Quaternion().slerp(rotation, i / 64)),
  );
  return { km: Math.round(6371 * angle), arc };
}
