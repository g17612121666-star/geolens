import { radiationBudget } from "../../lib/energy-wind-science.ts";
export function streams(a: number, on: boolean) {
  const b = radiationBudget(a, on ? 0.78 : 0);
  // Every path uses the same diameter per watt. At the two junctions flux
  // separates into shortwave absorption/reflection and IR absorption/transmission.
  return [
    {
      value: b.incoming,
      color: "#ffcc4f",
      via: [
        [-2.97, 1.2],
        [-2.45, 0.91],
        [-1.82, 0.59],
      ],
    },
    {
      value: b.reflected,
      color: "#a9f6ff",
      via: [
        [-1.82, 0.59],
        [-1.74, 1.18],
        [-1.46, 1.9],
        [-1.02, 2.5],
      ],
    },
    {
      value: b.absorbed,
      color: "#ffb31f",
      via: [
        [-1.82, 0.59],
        [-1.47, 0.4],
        [-1.14, 0.21],
      ],
    },
    {
      value: b.surfaceUp,
      color: "#ff6135",
      via: [
        [0.48, 1.07],
        [0.62, 1.44],
        [0.8, 1.84],
      ],
    },
    {
      value: b.window,
      color: "#ff8057",
      via: [
        [0.8, 1.84],
        [0.97, 2.24],
        [1.16, 2.7],
      ],
    },
    {
      value: b.atmosphereUp,
      color: "#64dfeb",
      via: [
        [1.76, 0.96],
        [2.37, 1.28],
        [3.06, 1.59],
      ],
    },
    {
      value: b.backRadiation,
      color: "#54baff",
      via: [
        [1.76, 0.96],
        [1.62, 0.57],
        [1.23, 0.24],
      ],
    },
  ];
}
