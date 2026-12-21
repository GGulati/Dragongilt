// Build a single indexed mesh. Duplicate vertices at face boundaries for flat
// lighting. The fourth colour channel identifies interactive architecture.
export type Point = [number, number, number];
export const tau = Math.PI * 2;
export const enum Surface {
  Plaster,
  Roof,
  Paving,
  Stone,
  Window,
  Metal,
  Lamp,
  Timber,
  Canvas,
  Leaf,
  Bank,
  Tavern,
  Warehouse,
  Journal,
  Clock,
  Port,
  Atlas,
  Chart,
}
export class Model {
  normals: number[] = [];
  uv: number[] = [];
  surface = Surface.Plaster;
  using(surface: Surface, build: () => void) {
    const prev = this.surface;
    this.surface = surface;
    build();
    this.surface = prev;
  }
  // A flat painted or carved panel on the facade, textured corner to corner.
  panel(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    surface: Surface,
    color = 0xffffff,
  ) {
    this.using(surface, () =>
      this.face(
        color,
        [x - w / 2, y, z],
        [x + w / 2, y, z],
        [x + w / 2, y + h, z],
        [x - w / 2, y + h, z],
      ),
    );
  }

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
    const panel =
      this.surface === Surface.Window || this.surface >= Surface.Bank;
    const slope = Math.hypot(nx, nz);
    for (const [i, p] of ps.entries()) {
      this.positions.push(...p);
      this.normals.push(nx / length, ny / length, nz / length);
      if (panel) this.uv.push(i === 1 || i === 2 ? 1 : 0, i < 2 ? 1 : 0);
      else if (this.surface === Surface.Roof && slope > 0)
        this.uv.push(
          (p[0] * nz - p[2] * nx) / slope / 3,
          (-p[1] * length) / slope / 2.25,
        );
      else if (Math.abs(ny) > slope) this.uv.push(p[0] / 3.1, p[2] / 3.1);
      else
        this.uv.push(
          (Math.abs(nx) > Math.abs(nz) ? p[2] : p[0]) / 2.2,
          -p[1] / 2.2,
        );
      this.colors.push(
        ((color >> 16) & 255) / 255,
        ((color >> 8) & 255) / 255,
        (color & 255) / 255,
        this.id + 32 * this.surface,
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
    this.using(Surface.Roof, () =>
      this.band(this.rect(x, y, z, w, d), top, color),
    );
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
