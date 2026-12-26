// A horizontal water level clipped to the terrain mesh. This is a hypsometric
// exercise: every low patch fills, even if it has no connection to a river.
type Vertex = [number, number, number];
export function elevationGrid(height: (x: number, z: number) => number, n = 128) {
  return Array.from({ length: (n + 1) ** 2 }, (_, k): Vertex => {
    const x = (6 * (k % (n + 1))) / n - 3,
      z = (4 * Math.floor(k / (n + 1))) / n - 2;
    return [x, z, height(x, z)];
  });
}
export function waterFootprint(grid: Vertex[], level: number, unitM: number) {
  const n = Math.sqrt(grid.length) - 1;
  const positions: number[] = [],
    shore: number[] = [];
  let area = 0,
    volume = 0;
  function add(a: Vertex, b: Vertex, c: Vertex) {
    const size =
      (Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) * unitM * unitM) / 2;
    if (!size) return;
    area += size;
    volume += (size * (level - a[2] + (level - b[2]) + (level - c[2]))) / 3;
    positions.push(a[0], 0, a[1], b[0], 0, b[1], c[0], 0, c[1]);
  }
  function cut(a: Vertex, b: Vertex, c: Vertex) {
    if (a[2] >= level && b[2] >= level && c[2] >= level) return;
    if (a[2] < level && b[2] < level && c[2] < level) return add(a, b, c);
    const wet: Vertex[] = [],
      edge: Vertex[] = [];
    let prev = c;
    for (const v of [a, b, c]) {
      if (v[2] < level !== prev[2] < level) {
        const f = (level - prev[2]) / (v[2] - prev[2]);
        const cross: Vertex = [
          prev[0] + (v[0] - prev[0]) * f,
          prev[1] + (v[1] - prev[1]) * f,
          level,
        ];
        wet.push(cross);
        edge.push(cross);
      }
      if (v[2] < level) wet.push(v);
      prev = v;
    }
    add(wet[0], wet[1], wet[2]);
    if (wet.length === 4) add(wet[0], wet[2], wet[3]);
    for (const p of edge) shore.push(p[0], 0, p[1]);
  }
  // Three.js PlaneGeometry splits each cell along the SW to NE diagonal.
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const k = j * (n + 1) + i;
      cut(grid[k], grid[k + n + 1], grid[k + 1]);
      cut(grid[k + n + 1], grid[k + n + 2], grid[k + 1]);
    }
  return { positions: new Float32Array(positions), shore: new Float32Array(shore), area, volume };
}

// Close the four cut edges of the block. Heights are relative to the water surface.
export function waterSides(grid: Vertex[], level: number) {
  const n = Math.sqrt(grid.length) - 1,
    vertices: number[] = [];
  function edge(p: Vertex, q: Vertex) {
    const [a, b] = p[2] <= q[2] ? [p, q] : [q, p];
    if (a[2] >= level) return;
    const f = b[2] <= level ? 1 : (level - a[2]) / (b[2] - a[2]);
    const x = a[0] + f * (b[0] - a[0]),
      z = a[1] + f * (b[1] - a[1]);
    vertices.push(a[0], 0, a[1], x, 0, z, a[0], a[2] - level, a[1]);
    if (b[2] < level) vertices.push(x, 0, z, x, b[2] - level, z, a[0], a[2] - level, a[1]);
  }
  for (let i = 0; i < n; i++) {
    for (const k of [i, n * (n + 1) + i]) edge(grid[k], grid[k + 1]);
    for (const k of [i * (n + 1), i * (n + 1) + n]) edge(grid[k], grid[k + n + 1]);
  }
  return new Float32Array(vertices);
}
