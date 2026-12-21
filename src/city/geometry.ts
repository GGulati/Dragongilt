// Build a single indexed mesh. Duplicate vertices at face boundaries for flat
// lighting. The fourth colour channel identifies interactive architecture.
export type Point = [number, number, number];
export const tau = Math.PI * 2;
export class Model {
  positions: number[] = [];
  colors: number[] = [];
  indices: number[] = [];
  id = 0;
  private origin: Point = [0, 0, 0];
  private yaw = 0;
  private scale = 1;
  private point([x, y, z]: Point): Point {
    const [a, b, c] = this.origin,
      s = Math.sin(this.yaw),
      k = Math.cos(this.yaw);
    return [
      a + (x * k - z * s) * this.scale,
      b + y * this.scale,
      c + (x * s + z * k) * this.scale,
    ];
  }
  at(
    x: number,
    y: number,
    z: number,
    yaw: number,
    scale: number,
    make: () => void,
  ) {
    const prev = this.origin,
      angle = this.yaw,
      size = this.scale;
    this.origin = this.point([x, y, z]);
    this.yaw += yaw;
    this.scale *= scale;
    make();
    this.origin = prev;
    this.yaw = angle;
    this.scale = size;
  }
  face(color: number, ...points: Point[]) {
    const start = this.positions.length / 3;
    const ps = points.map((p) => this.point(p));
    const [a, b, c] = ps;
    const ux = b[0] - a[0],
      uy = b[1] - a[1],
      uz = b[2] - a[2],
      vx = c[0] - a[0],
      vy = c[1] - a[1],
      vz = c[2] - a[2];
    const nx = uy * vz - uz * vy,
      ny = uz * vx - ux * vz,
      nz = ux * vy - uy * vx;
    const length = Math.hypot(nx, ny, nz) || 1;
    const sky = Math.max(0, ny / length);
    const sun = Math.max(0, (-nx + ny + 0.5 * nz) / length);
    const light = 0.67 + 0.13 * sky + 0.32 * sun;
    for (const p of ps) {
      this.positions.push(...p);
      const v = (light * (p[1] < 0.04 ? 0.94 : 1)) / 255;
      this.colors.push(
        ((color >> 16) & 255) * v,
        ((color >> 8) & 255) * v,
        (color & 255) * v + (1 - sun) * 0.045,
        this.id,
      );
    }
    for (let i = 2; i < ps.length; i++)
      this.indices.push(start, start + i - 1, start + i);
  }
  // Horizontal cross sections are ordered clockwise as seen from above.
  band(a: Point[], b: Point[], color: number) {
    for (let i = 0; i < a.length; i++) {
      const j = (i + 1) % a.length;
      this.face(color, a[i], b[i], b[j], a[j]);
    }
  }
  rect(x: number, y: number, z: number, w: number, d: number): Point[] {
    return [
      [x - w / 2, y, z - d / 2],
      [x + w / 2, y, z - d / 2],
      [x + w / 2, y, z + d / 2],
      [x - w / 2, y, z + d / 2],
    ];
  }
  box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: number,
  ) {
    const top = this.rect(x, y + h, z, w, d);
    if (h) this.band(this.rect(x, y, z, w, d), top, color);
    this.face(color, ...top.reverse());
  }
  roof(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: number,
    ridge = 0.55,
  ) {
    const top = this.rect(x, y + h, z, w * ridge, 0.025);
    this.band(this.rect(x, y, z, w, d), top, color);
    this.face(color, ...top.reverse());
  }
  ring(x: number, y: number, z: number, r: number, n: number): Point[] {
    return Array.from({ length: n }, (_, i) => [
      x + r * Math.cos((tau * i) / n),
      y,
      z + r * Math.sin((tau * i) / n),
    ]);
  }
  drum(
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    color: number,
    n = 12,
    top = r,
  ) {
    const end = this.ring(x, y + h, z, top, n);
    this.band(this.ring(x, y, z, r, n), end, color);
    this.face(color, ...end.reverse());
  }
  beam(a: Point, b: Point, r: number, color: number) {
    const [x, y, z] = a,
      dx = b[0] - x,
      dy = b[1] - y,
      dz = b[2] - z;
    const len = Math.hypot(dx, dy, dz),
      run = Math.hypot(dx, dz);
    const u = run ? dx / run : 1,
      v = run ? dz / run : 0;
    const cap = ([x, y, z]: Point) =>
      [-1, 1, 1, -1].map((i, k): Point => {
        const j = k < 2 ? -1 : 1;
        return [
          x + r * (i * v + (j * u * dy) / len),
          y - (r * j * run) / len,
          z + r * (-i * u + (j * v * dy) / len),
        ];
      });
    this.band(cap(a), cap(b), color);
  }
}
